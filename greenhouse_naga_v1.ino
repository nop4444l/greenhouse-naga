/*
  ============================================================
  Prototype Greenhouse Buah Naga Kuning - Versi Sederhana (v1.2)
  ============================================================
  Logika:
    - AUTO   : pompa dikendalikan sensor soil moisture (hysteresis ON/OFF)
               + batas lama pompa menyala + jeda minimum antar penyiraman otomatis
    - MANUAL : push button DITAHAN -> pompa ON, DILEPAS -> pompa OFF
               (pengaman: maksimal 30 detik per sekali tekan)
               Setelah tombol dilepas, AUTO langsung aktif lagi (bisa diubah, lihat MANUAL_TRIGGERS_REST)
    - DHT22  : monitoring suhu & kelembapan (tampil di LCD + Serial)
    - Float switch (opsional): pompa dikunci OFF kalau air tangki habis

  LCD baris 2:  S:xx% AUTO ON   -> pompa disiram otomatis
                S:xx% AUTO OFF  -> tanah cukup basah, pompa diam
                S:xx% AUTO TGU  -> tanah kering tapi sedang masa jeda (menunggu air meresap)
                S:xx% MAN  ON   -> tombol sedang ditahan

  Wiring (label board ESP32 DevKit V1):
    DHT22 (modul 3-pin) : VCC->3V3, OUT->D4, GND->GND
    Soil MH (modul)     : VCC->D25, GND->GND, AO->D34, DO->tidak dipakai
    Push button         : satu kaki->D32, kaki lain->GND
    Relay 1CH (CW-019)  : S->D26, +->5V, -->GND ; COM<-12V(+), NO->pompa(+), NC kosong
    LCD I2C             : VCC->5V, GND->GND, SDA->D21, SCL->D22
    Float switch (ops.) : D33 dan GND

  Library:
    - DHT sensor library (Adafruit) + Adafruit Unified Sensor
    - LiquidCrystal I2C (Frank de Brabander)

  Serial Monitor: 115200 baud
*/

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

// ================== PILIHAN HARDWARE ==================
#define RELAY_ACTIVE_LOW  0   // 0 = relay ON saat sinyal HIGH (high trigger). Ubah ke 1 kalau terbalik
#define USE_FLOAT_SWITCH  0   // ubah ke 1 kalau float switch sudah dipasang
#define FLOAT_OK_LEVEL    LOW // level pin saat AIR ADA (balik ke HIGH kalau float-mu terbalik)

// ================== PIN ==================
#define PIN_DHT       4
#define PIN_SOIL_AO   34   // ADC1 (wajib ADC1 kalau nanti pakai WiFi)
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
const int SOIL_ON_BELOW  = 30;  // % -> pompa ON kalau tanah di bawah nilai ini
const int SOIL_OFF_ABOVE = 45;  // % -> pompa OFF kalau tanah di atas nilai ini

// ================== PENGAMAN ==================
const unsigned long PUMP_MAX_ON_MS = 20UL * 1000;      // AUTO: pompa maksimal 20 detik sekali jalan
const unsigned long PUMP_REST_MS   = 5UL * 60 * 1000;  // jeda 5 menit setelah penyiraman OTOMATIS (untuk tes boleh dikecilkan, mis. 30UL * 1000)
const unsigned long MANUAL_MAX_MS  = 30UL * 1000;      // MANUAL: maksimal 30 detik per sekali tekan
#define MANUAL_TRIGGERS_REST 0   // 0 = setelah manual, AUTO langsung aktif lagi | 1 = AUTO ikut menunggu PUMP_REST_MS

// ================== INTERVAL ==================
const unsigned long DHT_INTERVAL   = 2500;
const unsigned long SOIL_INTERVAL  = 2000;
const unsigned long FLOAT_INTERVAL = 200;
const unsigned long LCD_INTERVAL   = 1000;

// ================== OBJEK & STATE ==================
DHT dht(PIN_DHT, DHT22);
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);

bool pumpOn = false;
unsigned long pumpOnSince = 0;
unsigned long restSince = 0;       // waktu mulai jeda; 0 = tidak sedang jeda

bool manualActive = false;         // true selama tombol ditahan & pompa manual jalan
bool manualLocked = false;         // true kalau manual dihentikan pengaman; reset saat tombol dilepas
unsigned long manualSince = 0;

float tempC = NAN, humid = NAN;
int soilRaw = 0, soilPct = 0;
bool tankOk = true;

unsigned long tDht = 0, tSoil = 0, tFloat = 0, tLcd = 0;

// ================== OUTPUT POMPA ==================
void writeRelay(bool on) {
  bool level = RELAY_ACTIVE_LOW ? !on : on;
  digitalWrite(PIN_PUMP, level ? HIGH : LOW);
}

void setPump(bool on, const char* reason) {
  if (on == pumpOn) return;
  pumpOn = on;
  if (on) pumpOnSince = millis();
  writeRelay(on);
  Serial.printf("[POMPA] %s  (%s)\n", on ? "ON" : "OFF", reason);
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
  setPump(false, reason);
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

// ================== LOGIKA KONTROL ==================
void controlLogic() {
  unsigned long now = millis();

  // 1) Pengaman utama: tangki kosong -> pompa wajib OFF
  if (!tankOk) {
    setPump(false, "air tangki habis");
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
      setPump(true, "manual (tombol ditahan)");
    }
    return;
  }

  // 3) AUTO: hysteresis soil moisture
  if (pumpOn) {
    if (soilPct >= SOIL_OFF_ABOVE) {
      setPump(false, "tanah sudah cukup basah");
      startRest();
    } else if (now - pumpOnSince >= PUMP_MAX_ON_MS) {
      setPump(false, "batas lama nyala tercapai, tunggu meresap");
      startRest();
    }
  } else {
    if (soilPct < SOIL_ON_BELOW && !isResting()) {
      setPump(true, "tanah kering");
    }
  }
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
    snprintf(buf, sizeof(buf), "S:%3d%% %s %s", soilPct,
             manualActive ? "MAN " : "AUTO", st);
  }
  snprintf(l2, sizeof(l2), "%-16s", buf);

  lcd.setCursor(0, 0); lcd.print(l1);
  lcd.setCursor(0, 1); lcd.print(l2);
}

void logSerial() {
  Serial.printf("[DATA] T=%.1fC RH=%.1f%% | soil raw=%d (%d%%) | mode=%s | pompa=%s | jeda=%lus | tangki=%s\n",
                tempC, humid, soilRaw, soilPct,
                manualActive ? "MANUAL" : "AUTO",
                pumpOn ? "ON" : "OFF",
                restRemainingSec(),
                tankOk ? "OK" : "HABIS");
}

// ================== SETUP & LOOP ==================
void setup() {
  // Matikan relay SECEPATNYA supaya pompa tidak menyala sesaat waktu boot
  writeRelay(false);
  pinMode(PIN_PUMP, OUTPUT);
  writeRelay(false);

  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== Greenhouse Buah Naga - Prototype v1.2 ===");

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

  if (now - tLcd >= LCD_INTERVAL)     { tLcd   = now; updateLCD(); }
}
