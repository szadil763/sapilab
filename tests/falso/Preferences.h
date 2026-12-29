#pragma once
#include <map>
#include <string>
struct Preferences { std::map<std::string, int> m; void begin(const char*, bool) {} int getInt(const char* k, int d) { return m.count(k) ? m[k] : d; } void putInt(const char* k, int v) { m[k] = v; } };
