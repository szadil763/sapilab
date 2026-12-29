#pragma once
#include "Arduino.h"
struct BLECharacteristic; struct BLEServer;
struct BLECharacteristicCallbacks { virtual ~BLECharacteristicCallbacks() {} virtual void onWrite(BLECharacteristic*) {} };
struct BLEServerCallbacks { virtual ~BLEServerCallbacks() {} virtual void onConnect(BLEServer*) {} virtual void onDisconnect(BLEServer*) {} };
struct BLE2902 {};
extern std::string SAIDA; extern BLECharacteristicCallbacks* ENTRA; extern BLEServerCallbacks* LIGA;
struct BLECharacteristic { enum { PROPERTY_NOTIFY = 1, PROPERTY_WRITE = 2, PROPERTY_WRITE_NR = 4 }; std::string v; void setValue(uint8_t* p, size_t n) { v.assign((char*)p, n); } void notify() { SAIDA += v; } uint8_t* getData() { return (uint8_t*)v.data(); } size_t getLength() { return v.size(); } void addDescriptor(BLE2902*) {} void setCallbacks(BLECharacteristicCallbacks* c) { ENTRA = c; } };
struct BLEService { BLECharacteristic* createCharacteristic(const char*, int) { return new BLECharacteristic; } void start() {} };
struct BLEServer { void setCallbacks(BLEServerCallbacks* c) { LIGA = c; } BLEService* createService(const char*) { return new BLEService; } };
struct BLEAdvertising { void addServiceUUID(const char*) {} void setScanResponse(bool) {} };
struct BLEDevice { static void init(const char*) {} static BLEServer* createServer() { return new BLEServer; } static BLEAdvertising* getAdvertising() { static BLEAdvertising a; return &a; } static void startAdvertising() {} };
