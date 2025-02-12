// #define CORELINK_USE_TCP
// #define CORELINK_USE_CONCURRENT_COUNTER
// #define CORELINK_USE_CONCURRENT_QUEUE
// #define CORELINK_ENABLE_STRING_UTIL_FUNCTIONS

#include "corelink_all.hpp"

template<typename t> using in = corelink::in<t>;
template<typename t> using out = corelink::out<t>;

corelink::core::network::channel_id_type mHostId;
corelink::core::network::channel_id_type mControlChannelId;
corelink::client::corelink_classic_client mClient;
corelink::client::corelink_client_connection_info mInfo = corelink::client::corelink_client_connection_info(corelink::core::network::constants::protocols::tcp).set_certificate_path("");
