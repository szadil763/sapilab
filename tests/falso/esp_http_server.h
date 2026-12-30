// Servidor de mentira: guarda as rotas e entrega o que o teste mandar.
#pragma once
#include "Arduino.h"
#include <vector>
typedef int esp_err_t; typedef void* httpd_handle_t;
#define ESP_OK 0
#define ESP_FAIL -1
#define HTTP_GET 1
enum { HTTPD_WS_TYPE_TEXT = 1 };
struct httpd_ws_frame_t { bool final, fragmented; int type; uint8_t* payload; size_t len; };
struct httpd_req_t { int method; char uri[513]; int fd; std::string dados; std::string tipo, status, corpo; bool gzip; };
struct httpd_uri_t { const char* uri; int method; esp_err_t (*handler)(httpd_req_t*); void* ctx; bool is_websocket; };
struct httpd_config_t { bool lru_purge_enable; void (*close_fn)(httpd_handle_t, int); bool (*uri_match_fn)(const char*, const char*, size_t); };
#define HTTPD_DEFAULT_CONFIG() httpd_config_t()
extern httpd_config_t CFG; extern std::vector<httpd_uri_t> ROTAS; extern std::map<int, std::string> WS;
inline bool httpd_uri_match_wildcard(const char*, const char*, size_t) { return true; }
inline int httpd_start(httpd_handle_t* h, httpd_config_t* c) { CFG = *c; *h = &CFG; return ESP_OK; }
inline int httpd_register_uri_handler(httpd_handle_t, httpd_uri_t* u) { ROTAS.push_back(*u); return ESP_OK; }
inline int httpd_req_to_sockfd(httpd_req_t* q) { return q->fd; }
inline int httpd_ws_recv_frame(httpd_req_t* q, httpd_ws_frame_t* f, size_t max) { f->len = q->dados.size(); if (max) memcpy(f->payload, q->dados.data(), f->len); return ESP_OK; }
inline int httpd_ws_send_frame(httpd_req_t* q, httpd_ws_frame_t* f) { WS[q->fd].append((char*)f->payload, f->len); return ESP_OK; }
inline int httpd_ws_send_data(httpd_handle_t, int fd, httpd_ws_frame_t* f) { WS[fd].append((char*)f->payload, f->len); return ESP_OK; }
inline int httpd_resp_set_type(httpd_req_t* q, const char* t) { q->tipo = t; return 0; }
inline int httpd_resp_set_status(httpd_req_t* q, const char* t) { q->status = t; return 0; }
inline int httpd_resp_set_hdr(httpd_req_t* q, const char* k, const char*) { if (!strcmp(k, "Content-Encoding")) q->gzip = true; return 0; }
inline int httpd_resp_send(httpd_req_t* q, const char* p, size_t n) { q->corpo.assign(p, n); return 0; }
