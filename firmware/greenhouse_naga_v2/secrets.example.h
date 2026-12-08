// Contoh isi secrets.h. Salin file ini menjadi secrets.h (di folder yang sama) lalu isi nilainya.
// secrets.h TIDAK ikut ke GitHub (ada di .gitignore). Jangan taruh password di file lain.
#pragma once

// WiFi (ESP32 hanya bisa 2.4 GHz)
#define WIFI_SSID      "[nama WiFi]"
#define WIFI_PASSWORD  "[password WiFi]"

// HiveMQ Cloud: Cluster URL tanpa "mqtts://" dan tanpa port, contoh: abc123.s1.eu.hivemq.cloud
#define MQTT_HOST      "[cluster URL HiveMQ]"
#define MQTT_PORT      8883
// Credentials dari HiveMQ Cloud > Access Management (buat khusus untuk ESP32)
#define MQTT_USER      "[username MQTT ESP32]"
#define MQTT_PASS      "[password MQTT ESP32]"
