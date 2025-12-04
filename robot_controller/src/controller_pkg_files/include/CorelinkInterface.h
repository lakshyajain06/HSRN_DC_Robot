#ifndef CORELINKINTERFACE_H
#define CORELINKINTERFACE_H

#ifndef HOST_IP
#define HOST_IP "corelink.hpc.nyu.edu"
#endif

#include "corelink_all.hpp"
#include <thread>
#include <chrono>
#include <atomic>
#include <string>
#include <opencv2/opencv.hpp>
#include "AudioCaptureTCP.h"
#include "AudioEncoder.h"


template<typename t> using in = corelink::in<t>;
template<typename t> using out = corelink::out<t>;

class RosInterface;

class CorelinkInterface 
{

public:

    CorelinkInterface();

    void setRosInterfacePointer(RosInterface* ptr);

    void onChannelInit(corelink::core::network::channel_id_type channelId);
    void onChannelUninit(corelink::core::network::channel_id_type channelId);
    void onError(corelink::core::network::channel_id_type channelId, in<std::string> err);

    void createControlChannel();
    void disconnectControlChannel();


    void createReceiver();
    void createSender();
    void sendData(corelink::rvref<std::vector<uint8_t>> data,
                   corelink::rvref<corelink::utils::json> headers);
    void addOnUpdateHandler();
    
    void startHeartbeat();
    void stopHeartbeat();
    void sendHeartbeat();

    void createVideoSender();
    void startVideoStreaming(const std::string& streamUrl = "tcp://host.docker.internal:8080");
    void stopVideoStreaming();
    void sendVideoFrame(const cv::Mat& frame);

    void createAudioSender();
    void startAudioStreaming(const std::string& audioDevice = "default");
    void stopAudioStreaming();
    void sendAudioData(const std::vector<int16_t>& pcmData);

private:

    corelink::client::corelink_classic_client client;
    corelink::core::network::channel_id_type controlChannelId;
    corelink::core::network::channel_id_type senderChannelId;
    corelink::client::corelink_client_connection_info info = corelink::client::corelink_client_connection_info(corelink::core::network::constants::protocols::tcp).set_certificate_path("");
    
    bool done = false;

    std::string workspace = "Chalktalk";
    std::string streamType = "robot-control";

    std::string username = "Testuser";
    std::string password = "Testpassword";
    // std::string endpoint = "corelink.hpc.nyu.edu";
    std::string endpoint = HOST_IP;

    RosInterface* rosController;
    
    // Heartbeat 
    std::thread heartbeatThread;
    std::atomic<bool> heartbeatRunning;
    int heartbeatCounter;
    
    // Video Streaming 
    corelink::core::network::channel_id_type videoSenderChannelId;
    std::string videoStreamType = "browser-video";  
    std::thread videoStreamThread;
    std::atomic<bool> videoStreamRunning;
    cv::VideoCapture videoCap;
    
    // Audio Streaming
    corelink::core::network::channel_id_type audioSenderChannelId;
    std::string audioStreamType = "robot-audio";
    AudioCaptureTCP audioCapture_;
    AudioEncoder audioEncoder_;
    std::atomic<bool> audioStreamRunning;
};


#endif
