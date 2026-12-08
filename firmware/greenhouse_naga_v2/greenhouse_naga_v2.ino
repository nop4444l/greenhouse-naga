/*
  ============================================================
  Prototype Greenhouse Buah Naga Kuning - v2.0 (v1.2 + WiFi + MQTT)
  ============================================================
  Logika alat SAMA dengan v1.2 (sudah teruji):
    - AUTO   : pompa dikendalikan sensor soil moisture (hysteresis ON/OFF)
               + batas lama pompa menyala + jeda minimum antar penyiraman otomatis
    - MANUAL : push button DITAHAN -> pompa ON, DILEPAS -> pompa OFF
               (pengaman: maksimal 30 detik per sekali tekan)
    - DHT22  : monitoring suhu & kelembapan (tampil di LCD + Serial)
    - Float switch (opsional): pompa dikunci OFF kalau air tangki habis

  Tambahan v2:
    - WiFi + MQTT lewat TLS ke HiveMQ Cloud (port 8883)
    - Data tiap 10 detik ke   greenhouse/naga/data    (JSON, nama field = kolom tabel Supabase `readings`)
    - Kejadian pompa ke       greenhouse/naga/event   (JSON, nama field = kolom tabel `pump_events`)
    - Status online/offline   greenhouse/naga/status  ("online"/"offline", retained, offline lewat LWT)
    - Perintah dari Node-RED  greenhouse/naga/cmd     ("ON" / "OFF") -> mode REMOTE, maks 20 detik
    - Alat TETAP bekerja walau WiFi/MQTT putus. Jaringan tidak pernah menahan logika pompa:
      sambung ulang MQTT tidak dilakukan saat pompa menyala.

  LCD baris 2:  S:xx% AUTO ON   -> pompa disiram otomatis
                S:xx% AUTO OFF  -> tanah cukup basah, pompa diam
                S:xx% AUTO TGU  -> tanah kering tapi sedang masa jeda (menunggu air meresap)
                S:xx% MAN  ON   -> tombol sedang ditahan
                S:xx% REM  ON   -> pompa dinyalakan dari Node-RED

  Wiring (label board ESP32 DevKit V1): sama dengan v1.2
    DHT22 (modul 3-pin) : VCC->3V3, OUT->D4, GND->GND
    Soil MH (modul)     : VCC->D25, GND->GND, AO->D34, DO->tidak dipakai
    Push button         : satu kaki->D32, kaki lain->GND
    Relay 1CH (CW-019)  : S->D26, +->5V, -->GND ; COM<-12V(+), NO->pompa(+), NC kosong
    LCD I2C             : VCC->5V, GND->GND, SDA->D21, SCL->D22
    Float switch (ops.) : D33 dan GND

  Library:
    - DHT sensor library (Adafruit) + Adafruit Unified Sensor
    - LiquidCrystal I2C (Frank de Brabander)
    - PubSubClient (Nick O'Leary)          <- baru di v2
  Board: ESP32 core 3.x (esp32 by Espressif), pilih "DOIT ESP32 DEVKIT V1"

  Kredensial WiFi & HiveMQ: isi di bagian "WIFI & MQTT" di bawah.
  PERHATIAN: repository GitHub publik. Jangan commit/push file ini setelah password asli diisi.

  Serial Monitor: 115200 baud
*/

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <WiFi.h>
#include <NetworkClientSecure.h>
#include <PubSubClient.h>

// ================== WIFI & MQTT (ISI DI SINI) ==================
// Ganti teks di dalam kurung siku, tanda kutip tetap ada.
// WiFi: ESP32 hanya bisa 2.4 GHz, nama harus persis sama (huruf besar-kecil & spasi).
#define WIFI_SSID      "[nama WiFi]"
#define WIFI_PASSWORD  "[password WiFi]"
// HiveMQ Cloud: Cluster URL tanpa "mqtts://" dan tanpa port, contoh: abc123.s1.eu.hivemq.cloud
#define MQTT_HOST      "[cluster URL HiveMQ]"
#define MQTT_PORT      8883
// Credentials dari HiveMQ Cloud > Access Management (bukan login akun HiveMQ)
#define MQTT_USER      "[username MQTT ESP32]"
#define MQTT_PASS      "[password MQTT ESP32]"

// ================== PILIHAN HARDWARE ==================
#define RELAY_ACTIVE_LOW  0   // 0 = relay ON saat sinyal HIGH (high trigger). Ubah ke 1 kalau terbalik
#define USE_FLOAT_SWITCH  0   // ubah ke 1 kalau float switch sudah dipasang
#define FLOAT_OK_LEVEL    LOW // level pin saat AIR ADA (balik ke HIGH kalau float-mu terbalik)

// ================== PIN ==================
#define PIN_DHT       4
#define PIN_SOIL_AO   34   // ADC1 (wajib ADC1 karena WiFi aktif)
#define PIN_SOIL_VCC  25
#define PIN_PUMP      26   // ke pin S relay
#define PIN_BUTTON    32
#define PIN_FLOAT     33

#define LCD_ADDR      0x27 // kalau LCD tidak tampil, coba 0x3F

// ================== KALIBRASI SENSOR TANAH ==================
// Lihat nilai "raw" di Serial Monitor, lalu isi:
const int SOIL_RAW_DRY = 4095;  // [isi] raw saat probe di udara / tanah sangat kering
const int SOIL_RAW_WET = 1500;  // [isi] raw saat probe dicelup air

// ================== SETPOINT (nilai awal prototype, BUKAN rekomendasi agronomi) ==================
// Kalau diubah, ubah juga web/src/lib/config.js supaya penjelasan di website tetap benar.
const int SOIL_ON_BELOW  = 30;  // % -> pompa ON kalau tanah di bawah nilai ini
const int SOIL_OFF_ABOVE = 45;  // % -> pompa OFF kalau tanah di atas nilai ini

// ================== PENGAMAN ==================
const unsigned long PUMP_MAX_ON_MS = 20UL * 1000;      // AUTO: pompa maksimal 20 detik sekali jalan
const unsigned long PUMP_REST_MS   = 5UL * 60 * 1000;  // jeda 5 menit setelah penyiraman OTOMATIS (untuk tes boleh dikecilkan, mis. 30UL * 1000)
const unsigned long MANUAL_MAX_MS  = 30UL * 1000;      // MANUAL: maksimal 30 detik per sekali tekan
const unsigned long REMOTE_MAX_MS  = 20UL * 1000;      // REMOTE: maksimal 20 detik per perintah ON
#define MANUAL_TRIGGERS_REST 0   // 0 = setelah manual, AUTO langsung aktif lagi | 1 = AUTO ikut menunggu PUMP_REST_MS
#define REMOTE_TRIGGERS_REST 0   // sama, untuk perintah remote dari Node-RED

// ================== INTERVAL ==================
const unsigned long DHT_INTERVAL   = 2500;
const unsigned long SOIL_INTERVAL  = 2000;
const unsigned long FLOAT_INTERVAL = 200;
const unsigned long LCD_INTERVAL   = 1000;

// ================== JARINGAN ==================
#define TOPIC_DATA    "greenhouse/naga/data"
#define TOPIC_EVENT   "greenhouse/naga/event"
#define TOPIC_STATUS  "greenhouse/naga/status"
#define TOPIC_CMD     "greenhouse/naga/cmd"

const unsigned long DATA_INTERVAL       = 10UL * 1000;  // kirim data tiap 10 detik (Node-RED menyimpan 1 per 60 detik)
const unsigned long MQTT_RETRY_INTERVAL = 5UL * 1000;   // jeda antar percobaan sambung MQTT
const unsigned long WIFI_RETRY_INTERVAL = 30UL * 1000;  // kalau WiFi belum tersambung selama ini, mulai ulang

// ================== OBJEK & STATE ==================
DHT dht(PIN_DHT, DHT22);
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);
NetworkClientSecure tlsClient;
PubSubClient mqtt(tlsClient);

bool pumpOn = false;
unsigned long pumpOnSince = 0;
unsigned long restSince = 0;       // waktu mulai jeda; 0 = tidak sedang jeda

bool manualActive = false;         // true selama tombol ditahan & pompa manual jalan
bool manualLocked = false;         // true kalau manual dihentikan pengaman; reset saat tombol dilepas
unsigned long manualSince = 0;

bool remoteActive = false;         // true selama perintah ON dari Node-RED berjalan
unsigned long remoteSince = 0;

float tempC = NAN, humid = NAN;
int soilRaw = 0, soilPct = 0;
bool tankOk = true;

unsigned long tDht = 0, tSoil = 0, tFloat = 0, tLcd = 0;
unsigned long tData = 0, tMqttTry = 0, tWifiBegin = 0;
bool wifiWasConnected = false;
char clientId[32];

// ================== MQTT: KIRIM ==================
const char* modeName() {
  if (manualActive) return "MANUAL";
  if (remoteActive) return "REMOTE";
  return "AUTO";
}

// Kejadian pompa -> tabel pump_events (state, source, reason).
// Kalau MQTT sedang putus, kejadian ini tidak terkirim (status pompa tetap tercatat di data berkala).
void publishEvent(bool on, const char* source, const char* reason) {
  if (!mqtt.connected()) return;
  char buf[200];
  snprintf(buf, sizeof(buf), "{\"state\":\"%s\",\"source\":\"%s\",\"reason\":\"%s\"}",
           on ? "on" : "off", source, reason);
  mqtt.publish(TOPIC_EVENT, buf);
}

// Data berkala -> tabel readings. Nilai yang tidak terbaca dikirim sebagai null.
void publishData() {
  if (!mqtt.connected()) return;
  char t[12], h[12], buf[256];
  if (isnan(tempC)) strcpy(t, "null"); else snprintf(t, sizeof(t), "%.1f", tempC);
  if (isnan(humid)) strcpy(h, "null"); else snprintf(h, sizeof(h), "%.1f", humid);
#if USE_FLOAT_SWITCH
  const char* tank = tankOk ? "true" : "false";
#else
  const char* tank = "null";        // float switch belum dipasang: jangan klaim air tersedia
#endif
  snprintf(buf, sizeof(buf),
           "{\"temp_c\":%s,\"rh\":%s,\"soil_pct\":%d,\"soil_raw\":%d,\"pump_on\":%s,\"mode\":\"%s\",\"tank_ok\":%s}",
           t, h, soilPct, soilRaw, pumpOn ? "true" : "false", modeName(), tank);
  if (!mqtt.publish(TOPIC_DATA, buf)) Serial.println("[MQTT] Gagal kirim data");
}

// ================== OUTPUT POMPA ==================
void writeRelay(bool on) {
  bool level = RELAY_ACTIVE_LOW ? !on : on;
  digitalWrite(PIN_PUMP, level ? HIGH : LOW);
}

// source: "auto" | "manual" | "remote" (sama dengan kolom pump_events.source)
void setPump(bool on, const char* reason, const char* source) {
  if (on == pumpOn) return;
  pumpOn = on;
  if (on) pumpOnSince = millis();
  writeRelay(on);
  Serial.printf("[POMPA] %s  (%s, %s)\n", on ? "ON" : "OFF", source, reason);
  publishEvent(on, source, reason);
}

void startRest() {
  restSince = millis();
  if (restSince == 0) restSince = 1;   // 0 dipakai sebagai tanda "tidak jeda"
}

bool isResting() {
  if (restSince == 0) return false;
  if (millis() - restSince >= PUMP_REST_MS) {
    restSince = 0;
    return false;
  }
  return true;
}

unsigned long restRemainingSec() {
  if (!isResting()) return 0;
  return (PUMP_REST_MS - (millis() - restSince)) / 1000;
}

// ================== SENSOR ==================
void readDHT() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(h) || isnan(t)) Serial.println("[DHT22] Gagal baca");
  humid = h;
  tempC = t;
}

void readSoil() {
  digitalWrite(PIN_SOIL_VCC, HIGH);   // nyalakan sensor hanya saat baca -> probe tidak cepat korosi
  delay(100);
  long sum = 0;
  for (int i = 0; i < 10; i++) {
    sum += analogRead(PIN_SOIL_AO);
    delay(5);
  }
  digitalWrite(PIN_SOIL_VCC, LOW);

  soilRaw = sum / 10;
  soilPct = constrain(map(soilRaw, SOIL_RAW_DRY, SOIL_RAW_WET, 0, 100), 0, 100);
}

void readFloat() {
#if USE_FLOAT_SWITCH
  tankOk = (digitalRead(PIN_FLOAT) == FLOAT_OK_LEVEL);
#else
  tankOk = true;
#endif
}

// ================== PUSH BUTTON (tahan = pompa ON) ==================
bool buttonHeld() {
  static int lastRead = HIGH, stable = HIGH;
  static unsigned long lastChange = 0;
  int r = digitalRead(PIN_BUTTON);
  if (r != lastRead) {
    lastRead = r;
    lastChange = millis();
  }
  if (millis() - lastChange > 50) stable = r;   // debounce 50 ms
  return stable == LOW;                         // INPUT_PULLUP: ditekan = LOW
}

void endManual(const char* reason) {
  manualActive = false;
  setPump(false, reason, "manual");
#if MANUAL_TRIGGERS_REST
  startRest();
#endif
  Serial.println("[MODE] Kembali ke AUTO");
}

void handleButton() {
  bool held = buttonHeld();

  if (held && !manualActive && !manualLocked) {
    if (!tankOk) {
      Serial.println("[MANUAL] Ditolak: air tangki habis");
      manualLocked = true;          // jangan spam pesan selama tombol masih ditahan
    } else {
      if (remoteActive) {           // tombol di alat selalu menang atas perintah remote
        remoteActive = false;
        Serial.println("[REMOTE] Dibatalkan: tombol manual ditekan");
      }
      manualActive = true;
      manualSince = millis();
      Serial.println("[MANUAL] Tombol ditahan -> pompa ON");
    }
  }

  if (!held) {
    if (manualActive) endManual("tombol dilepas");
    manualLocked = false;           // siap untuk tekan berikutnya
  }
}

// ================== PERINTAH REMOTE (Node-RED) ==================
void startRemote() {
  if (!tankOk)       { Serial.println("[REMOTE] Ditolak: air tangki habis"); return; }
  if (manualActive)  { Serial.println("[REMOTE] Ditolak: tombol manual sedang ditahan"); return; }
  if (remoteActive)  return;        // ON berulang tidak memperpanjang batas 20 detik
  remoteActive = true;
  remoteSince = millis();
  Serial.println("[REMOTE] Perintah ON dari Node-RED");
}

void endRemote(const char* reason) {
  remoteActive = false;
  setPump(false, reason, "remote");
#if REMOTE_TRIGGERS_REST
  startRest();
#endif
  Serial.println("[MODE] Kembali ke AUTO");
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  // Ambil huruf saja lalu jadikan kapital: "on", " ON ", "\"on\"" -> "ON"
  char cmd[8];
  unsigned int n = 0;
  for (unsigned int i = 0; i < length && n < sizeof(cmd) - 1; i++) {
    if (isalpha(payload[i])) cmd[n++] = toupper(payload[i]);
  }
  cmd[n] = '\0';

  if (strcmp(cmd, "ON") == 0) startRemote();
  else if (strcmp(cmd, "OFF") == 0) { if (remoteActive) endRemote("perintah OFF dari Node-RED"); }
  else Serial.printf("[MQTT] Perintah tidak dikenal di %s: %s\n", topic, cmd);
}

// ================== LOGIKA KONTROL ==================
void controlLogic() {
  unsigned long now = millis();

  // 1) Pengaman utama: tangki kosong -> pompa wajib OFF
  if (!tankOk) {
    setPump(false, "air tangki habis", "auto");
    remoteActive = false;
    if (manualActive) {
      manualActive = false;
      manualLocked = true;
    }
    return;
  }

  // 2) MANUAL: selama tombol ditahan, pompa ON (maks MANUAL_MAX_MS)
  if (manualActive) {
    if (now - manualSince >= MANUAL_MAX_MS) {
      manualLocked = true;          // harus lepas tombol dulu untuk menyiram lagi
      endManual("batas 30 detik manual, lepas tombol dulu");
    } else {
      setPump(true, "manual (tombol ditahan)", "manual");
    }
    return;
  }

  // 3) REMOTE: perintah ON dari Node-RED, maks REMOTE_MAX_MS
  if (remoteActive) {
    if (now - remoteSince >= REMOTE_MAX_MS) {
      endRemote("batas 20 detik remote");
    } else {
      setPump(true, "perintah ON dari Node-RED", "remote");
    }
    return;
  }

  // 4) AUTO: hysteresis soil moisture
  if (pumpOn) {
    if (soilPct >= SOIL_OFF_ABOVE) {
      setPump(false, "tanah sudah cukup basah", "auto");
      startRest();
    } else if (now - pumpOnSince >= PUMP_MAX_ON_MS) {
      setPump(false, "batas lama nyala tercapai, tunggu meresap", "auto");
      startRest();
    }
  } else {
    if (soilPct < SOIL_ON_BELOW && !isResting()) {
      setPump(true, "tanah kering", "auto");
    }
  }
}

// ================== JARINGAN ==================
bool connectMqtt() {
  Serial.printf("[MQTT] Menghubungkan ke %s:%d sebagai %s ...\n", MQTT_HOST, MQTT_PORT, clientId);
  // LWT: kalau ESP32 hilang tanpa pamit, broker mengirim "offline" ke TOPIC_STATUS
  bool ok = mqtt.connect(clientId, MQTT_USER, MQTT_PASS, TOPIC_STATUS, 1, true, "offline");
  if (!ok) {
    // -4 timeout | -2 gagal konek (host/port/TLS) | 4 username/password salah | 5 tidak diizinkan
    Serial.printf("[MQTT] Gagal, kode %d\n", mqtt.state());
    return false;
  }
  Serial.println("[MQTT] Terhubung");
  mqtt.publish(TOPIC_STATUS, "online", true);
  mqtt.subscribe(TOPIC_CMD);
  tData = millis();
  publishData();
  return true;
}

void handleNetwork() {
  unsigned long now = millis();
  bool wifiOk = (WiFi.status() == WL_CONNECTED);

  if (wifiOk != wifiWasConnected) {
    wifiWasConnected = wifiOk;
    if (wifiOk) Serial.printf("[WIFI] Terhubung ke %s, IP %s, sinyal %d dBm\n",
                              WIFI_SSID, WiFi.localIP().toString().c_str(), WiFi.RSSI());
    else Serial.println("[WIFI] Terputus, mencoba lagi...");
  }

  if (!wifiOk) {
    if (now - tWifiBegin >= WIFI_RETRY_INTERVAL) {   // WiFi.begin tidak menunggu, aman untuk logika pompa
      tWifiBegin = now;
      WiFi.disconnect();
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    }
    return;
  }

  if (mqtt.connected()) {
    mqtt.loop();
    if (now - tData >= DATA_INTERVAL) { tData = now; publishData(); }
    return;
  }

  // Sambung MQTT (TLS) bisa menahan program beberapa detik. Jangan dilakukan saat pompa
  // menyala supaya batas lama nyala pompa tetap tepat.
  if (pumpOn) return;
  if (now - tMqttTry < MQTT_RETRY_INTERVAL) return;
  tMqttTry = now;
  connectMqtt();
}

// ================== TAMPILAN ==================
void updateLCD() {
  char l1[17], l2[17], buf[24];

  if (isnan(tempC) || isnan(humid)) snprintf(buf, sizeof(buf), "DHT22 ERROR");
  else snprintf(buf, sizeof(buf), "T:%4.1fC RH:%3.0f%%", tempC, humid);
  snprintf(l1, sizeof(l1), "%-16s", buf);

  if (!tankOk) {
    snprintf(buf, sizeof(buf), "AIR TANGKI HABIS");
  } else {
    const char* st;
    if (pumpOn) st = "ON";
    else if (!manualActive && soilPct < SOIL_ON_BELOW && isResting()) st = "TGU";
    else st = "OFF";
    const char* md = manualActive ? "MAN " : (remoteActive ? "REM " : "AUTO");
    snprintf(buf, sizeof(buf), "S:%3d%% %s %s", soilPct, md, st);
  }
  snprintf(l2, sizeof(l2), "%-16s", buf);

  lcd.setCursor(0, 0); lcd.print(l1);
  lcd.setCursor(0, 1); lcd.print(l2);
}

void logSerial() {
  Serial.printf("[DATA] T=%.1fC RH=%.1f%% | soil raw=%d (%d%%) | mode=%s | pompa=%s | jeda=%lus | tangki=%s | wifi=%s mqtt=%s\n",
                tempC, humid, soilRaw, soilPct,
                modeName(),
                pumpOn ? "ON" : "OFF",
                restRemainingSec(),
                tankOk ? "OK" : "HABIS",
                WiFi.status() == WL_CONNECTED ? "OK" : "PUTUS",
                mqtt.connected() ? "OK" : "PUTUS");
}

// ================== SETUP & LOOP ==================
void setup() {
  // Matikan relay SECEPATNYA supaya pompa tidak menyala sesaat waktu boot
  writeRelay(false);
  pinMode(PIN_PUMP, OUTPUT);
  writeRelay(false);

  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== Greenhouse Buah Naga - Prototype v2.0 (WiFi + MQTT) ===");

  pinMode(PIN_SOIL_VCC, OUTPUT);
  digitalWrite(PIN_SOIL_VCC, LOW);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
#if USE_FLOAT_SWITCH
  pinMode(PIN_FLOAT, INPUT_PULLUP);
#endif
  analogReadResolution(12);

  dht.begin();
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0); lcd.print("Greenhouse Naga ");
  lcd.setCursor(0, 1); lcd.print("Memulai...      ");

  // Jaringan: mulai menyambung tanpa menunggu. Alat langsung bekerja walau WiFi belum ada.
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  uint8_t mac[6];
  WiFi.macAddress(mac);
  snprintf(clientId, sizeof(clientId), "greenhouse-naga-%02X%02X%02X", mac[3], mac[4], mac[5]);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  tWifiBegin = millis();

  tlsClient.useBuiltinCACertBundle();   // verifikasi sertifikat HiveMQ Cloud dengan CA bawaan core ESP32
  tlsClient.setHandshakeTimeout(10);
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(512);
  mqtt.setKeepAlive(30);
  mqtt.setSocketTimeout(10);

  delay(2000);

  readSoil();
  readDHT();
  readFloat();
}

void loop() {
  unsigned long now = millis();

  handleButton();

  if (now - tFloat >= FLOAT_INTERVAL) { tFloat = now; readFloat(); }
  if (now - tDht   >= DHT_INTERVAL)   { tDht   = now; readDHT(); }
  if (now - tSoil  >= SOIL_INTERVAL)  { tSoil  = now; readSoil(); logSerial(); }

  controlLogic();
  handleNetwork();

  if (now - tLcd >= LCD_INTERVAL)     { tLcd   = now; updateLCD(); }
}
