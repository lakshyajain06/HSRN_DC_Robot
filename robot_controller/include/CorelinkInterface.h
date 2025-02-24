#ifndef CORELINKINTERFACE_H
#define CORELINKINTERFACE_H

#ifndef HOST_IP
#define HOST_IP "127.0.0.1"
#endif

#include "corelink_all.hpp"


template<typename t> using in = corelink::in<t>;
template<typename t> using out = corelink::out<t>;

class CorelinkInterface 
{

public:

    CorelinkInterface(float& x, float& y);

    void onChannelInit(corelink::core::network::channel_id_type channelId);
    void onChannelUninit(corelink::core::network::channel_id_type channelId);
    void onError(corelink::core::network::channel_id_type channelId, in<std::string> err);

    void createControlChannel();
    void disconnectControlChannel();


    void createReceiver();
    void addOnUpdateHandler();

private:

    corelink::client::corelink_classic_client client;
    corelink::core::network::channel_id_type controlChannelId;
    corelink::client::corelink_client_connection_info info = corelink::client::corelink_client_connection_info(corelink::core::network::constants::protocols::tcp).set_certificate_path("");
    
    bool done = false;

    std::string workspace = "Holodeck";
    std::string streamType = "robotControl";

    std::string username = "Testuser";
    std::string password = "Testpassword";
    // std::string endpoint = "corelink.hpc.nyu.edu";
    std::string endpoint = HOST_IP;

    float& x_pos;
    float& y_pos;

};


#endif