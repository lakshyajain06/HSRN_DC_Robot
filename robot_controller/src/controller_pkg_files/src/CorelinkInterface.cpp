#include "CorelinkInterface.h"
#include "RosInterface.h"

// constructor for the CorelinkInterface class
CorelinkInterface::CorelinkInterface() 
    : heartbeatRunning(false), heartbeatCounter(0), audioStreamRunning(false) {}

void CorelinkInterface::setRosInterfacePointer(RosInterface* ptr)
{
    rosController = ptr;
}


void CorelinkInterface::onChannelInit(corelink::core::network::channel_id_type channelId) 
{
    std::cout << "Channel id: " << channelId << " connected\n";
    done = true;
}

void CorelinkInterface::onChannelUninit(corelink::core::network::channel_id_type channelId)
{
    std::cout << "Channel id: " << channelId << " disconnected\n";
    done = true;
}
void CorelinkInterface::onError(corelink::core::network::channel_id_type channelId, in<std::string> err)
{
    std::cerr << "Error in channel id: " << channelId << "\n" << err << "\n";
    done = true;
}

void CorelinkInterface::createControlChannel()
{
    info.set_username(username)
            .set_password(password)
            .set_endpoint(endpoint)
            .set_certificate_path("");

    if (!client.init_protocols())
    {
        throw std::runtime_error("Failed to initialize protocol information. Please contact corelink development");
    }

    controlChannelId = client.add_control_channel(
            info.protocol,
            info.endpoint,
            info.port_number,
            info.client_certificate_path,
            std::bind(&CorelinkInterface::onError, this, std::placeholders::_1, std::placeholders::_2),
            std::bind(&CorelinkInterface::onChannelInit, this, std::placeholders::_1),
            std::bind(&CorelinkInterface::onChannelUninit, this, std::placeholders::_1)
    );

    while(!done);
    done = false;
    
    auto val = std::make_shared<corelink::client::request_response::requests::authenticate_client_request>(username, password);

    client.request(controlChannelId,
                    corelink::client::corelink_functions::authenticate,
                    val,
                    [&](corelink::core::network::channel_id_type host_id,
                        in<std::string> /*msg*/,
                        in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>>)
                    {
                        std::cout << "Authentication seems okay...\n";
                        addOnUpdateHandler();
                        createReceiver();
                        createSender();
                    }
    );
}

void CorelinkInterface::disconnectControlChannel() {
    stopHeartbeat();
    client.request(controlChannelId,
                    corelink::client::corelink_functions::disconnect,
                    std::make_shared<corelink::client::request_response::requests::disconnect_streams_request>(),
                    [&](corelink::core::network::channel_id_type channel_id,
                      in<std::string>,
                      in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
                    {
                        if (response->status_code == 0) {
                            std::cout << "Channel session with ID " << channel_id << " was purged\n";
                        }
                    }
    );
}

void CorelinkInterface::createReceiver()
{
    auto request = std::make_shared<corelink::client::request_response::requests::modify_receiver_stream_request>(
                    corelink::core::network::constants::protocols::udp);

    request->alert = true;
    request->echo = true;
    request->workspace = workspace;
    request->stream_type = "['" + streamType + "']\n";
//request-->
    request->on_init = [](corelink::core::network::channel_id_type /*host_id*/)
    {
        std::cout << "Receiver init\n";
    };

    request->on_uninit = [](corelink::core::network::channel_id_type /*host_id*/)
    {
        std::cout << "Receiver uninit\n";
    };

    request->on_error = [](corelink::core::network::channel_id_type /*host_id*/, in<std::string> err)
    {
        std::cerr << "Error while receiving data on the data channel: " << err << "\n";
    };

    request->on_receive = [this](corelink::core::network::channel_id_type host_id,
                             in<corelink::client::constants::corelink_stream_id_type> stream_id,
                             in<corelink::utils::json> headers,
                             in<std::vector<uint8_t >>
                             data)
    {
        
        // std::cout << "Received some data from data channel: " << host_id << " corresponding to Corelink Stream ID: "
        //           << stream_id << '\n';

        if (!data.empty())
        {
            std::string s(data.begin(), data.end());
            corelink::utils::json decoder(s);
            std::string type = decoder.get_str("controlType");
            
            if (type == "nav")
            {
                rosController->publishNavData(decoder.get_double("x"), decoder.get_double("y"));
            }
            else if (type == "motor")
            {
                
                std::cout << "motor id: : " << decoder.get_int("id") << "\n";
                std::cout << "motor id: : " << decoder.get_int("pos") << "\n";
		if (decoder.get_int("pos") !=0)
		{
                    rosController->publishMotorData(decoder.get_int("id"), decoder.get_int("pos"));
		}
		else if (decoder.get_double("pos") != 0)
		{
                    rosController->publishMotorData(decoder.get_int("id"), decoder.get_double("pos"));
		}
		else {
                    rosController->publishMotorData(decoder.get_int("id"), 0);
		}

            }
            else
            {
                std::cout << "Unknown Control Type Received: " << type << "\n";
            }
        }
        else
        {
            std::cout << "Data is empty!!!!!!!\n";
        }
        if (!headers().ObjectEmpty())
        {
            // std::cout << "Headers: " << headers.to_string(true) << '\n';
        }
        else
        {
            std::cout << "Header is empty!!!!!!!\n";
        }
        std::cout.flush();
    };

    client.request(
            controlChannelId,
            corelink::client::corelink_functions::create_receiver,
            request,
            [&](corelink::core::network::channel_id_type /*host_id*/,
                in<std::string> /*msg*/,
                in<std::shared_ptr<
                        corelink::client::request_response::responses::corelink_server_response_base>> /*response*/)
            {
                std::cout << "Created Receiver\n";
            }
    );
}

    void CorelinkInterface::createSender()
    {

        auto create_sender_request = std::make_shared<
                corelink::client::request_response::requests::modify_sender_stream_request>(
                corelink::core::network::constants::protocols::udp
        );

        create_sender_request->alert = true;
        create_sender_request->echo = true;
        create_sender_request->workspace = workspace;
        create_sender_request->stream_type = "['" + streamType + "']\n";

        // this is a callback that will be called if there is an error while sending data
        create_sender_request->on_error = [](
                corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> err)
        {
            std::cerr << "Error while sending data on the data channel ID: " << channel_id << " Error: " << err << "\n";
        };

        // the socket is created and open. you want to capture your sender channel ID in this callback
        create_sender_request->
                on_init = [this](corelink::core::network::channel_id_type dataChannelId)
        {
            senderChannelId = dataChannelId;
            std::cout << "Network channel for sender data channel ID " << senderChannelId << " is set up.\n";
            // Start heartbeat only after sender is fully initialized
            startHeartbeat();
        };

        // now that we have established how we want to handle our sender creation, we just pass this along to the request
        // function to set up and remember
        client.request(
                controlChannelId,
                corelink::client::corelink_functions::create_sender,
                create_sender_request,
                [](corelink::core::network::channel_id_type controlChannelId,
                   corelink::in<std::string> msg,
                   corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
                {
                    std::cout << "Create sender request completed! \n";
                    return;
                }
        );
    }

void CorelinkInterface::sendData(corelink::rvref<std::vector<uint8_t>> data,
                corelink::rvref<corelink::utils::json> headers)
{
    client.send_data(
            senderChannelId,
            std::forward<std::vector<uint8_t>>(data),
            std::forward<corelink::utils::json>(headers)
    );
}

void CorelinkInterface::addOnUpdateHandler()
{
    client.request(
        controlChannelId,
        corelink::client::corelink_functions::server_callback_on_update,
        nullptr,
        [&](
                corelink::core::network::channel_id_type host_id,
                in<std::string> /*msg*/,
                in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
        {
            if (response->status_code != 0) 
            {
                std::cout << "Failed to get response from update.\n";
            }

            auto on_update_response = std::static_pointer_cast< corelink::client::request_response::responses::server_cb_on_update_response>(response);
            std::string newStreamType = on_update_response->type;

            std::cout << "New stream type: " << newStreamType << "\n";

            if (newStreamType == streamType)
            {
                auto subscribe_request = std::make_shared<corelink::client::request_response::requests::modify_stream_subscription_request>(
                    on_update_response->receiver_id, std::vector<corelink::client::constants::corelink_stream_id_type>{on_update_response->stream_id});
                
                client.request(
                    host_id,
                    corelink::client::corelink_functions::subscribe,
                    subscribe_request,
                    [&](corelink::core::network::channel_id_type hostId,
                        in<std::string> msg,
                        in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
                    {
                        if (response->status_code == 0) {
                            std::cout << "Subscribed to stream id: " << on_update_response->stream_id << "\n";
                        } else {
                            std::cout << "Subscribe failed. 1\n";
                        }
                    }
                );
            }
        }
    );
}

void CorelinkInterface::startHeartbeat()
{
    if (heartbeatRunning.load()) {
        std::cout << "Heartbeat already running\n";
        return;
    }
    
    heartbeatRunning.store(true);
    heartbeatCounter = 0;
    
    heartbeatThread = std::thread([this]() {
        std::cout << "Heartbeat thread started - will send data every 3 seconds\n";
        
        while (heartbeatRunning.load()) {
            sendHeartbeat();
            std::this_thread::sleep_for(std::chrono::seconds(3));
        }
        
        std::cout << "Heartbeat thread stopped\n";
    });
}

void CorelinkInterface::stopHeartbeat()
{
    if (!heartbeatRunning.load()) {
        return;
    }
    
    heartbeatRunning.store(false);
    
    if (heartbeatThread.joinable()) {
        heartbeatThread.join();
    }
    
    std::cout << "Heartbeat stopped after " << heartbeatCounter << " beats\n";
}

void CorelinkInterface::sendHeartbeat()
{
    heartbeatCounter++;
    
    corelink::utils::json heartbeatJson;
    heartbeatJson.append("type", std::string("heartbeat"));
    heartbeatJson.append("counter", heartbeatCounter);
    heartbeatJson.append("timestamp", std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count());
    
    std::string jsonStr = heartbeatJson.to_string();
    std::vector<uint8_t> data(jsonStr.begin(), jsonStr.end());
    
    corelink::utils::json headers;
    headers.append("content-type", std::string("application/json"));
    headers.append("heartbeat", std::string("true"));
    
    std::cout << "Sending heartbeat #" << heartbeatCounter << ": " << jsonStr << "\n";
    
    sendData(std::move(data), std::move(headers));
}

void CorelinkInterface::createVideoSender()
{
    auto create_video_sender_request = std::make_shared<
            corelink::client::request_response::requests::modify_sender_stream_request>(
            corelink::core::network::constants::protocols::udp
    );

    create_video_sender_request->alert = true;
    create_video_sender_request->echo = true;
    create_video_sender_request->workspace = workspace;
    create_video_sender_request->stream_type = "['" + videoStreamType + "']\n";

    create_video_sender_request->on_error = [](
            corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> err)
    {
        std::cerr << "Error while sending video data on channel ID: " << channel_id << " Error: " << err << "\n";
    };

    create_video_sender_request->on_init = [this](corelink::core::network::channel_id_type dataChannelId)
    {
        videoSenderChannelId = dataChannelId;
        std::cout << "Video sender channel ID " << videoSenderChannelId << " is set up.\n";
    };

    client.request(
            controlChannelId,
            corelink::client::corelink_functions::create_sender,
            create_video_sender_request,
            [this](corelink::core::network::channel_id_type controlChannelId,
               corelink::in<std::string> msg,
               corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                std::cout << "Create video sender request completed!\n";
            }
    );
}

void CorelinkInterface::startVideoStreaming(const std::string& streamUrl)
{
    if (videoStreamRunning.load()) {
        std::cout << "Video streaming already running\n";
        return;
    }
    
    std::cout << "Connecting to TCP video stream: " << streamUrl << std::endl;
    
    videoCap.open(streamUrl, cv::CAP_FFMPEG);
    
    if (!videoCap.isOpened()) {
        std::cerr << "Error: Could not connect to video stream at " << streamUrl << std::endl;
        std::cerr << "Make sure the ffmpeg TCP server is running on the host" << std::endl;
        return;
    }
    
    double streamWidth = videoCap.get(cv::CAP_PROP_FRAME_WIDTH);
    double streamHeight = videoCap.get(cv::CAP_PROP_FRAME_HEIGHT);
    double streamFps = videoCap.get(cv::CAP_PROP_FPS);
    
    std::cout << "Stream properties - Width: " << streamWidth 
              << ", Height: " << streamHeight 
              << ", FPS: " << streamFps << std::endl;
    
    videoStreamRunning.store(true);
    
    videoStreamThread = std::thread([this]() {
        std::cout << "Video streaming thread started\n";
        cv::Mat frame;
        
        static int framesRead = 0;
        while (videoStreamRunning.load()) {
            if (videoCap.read(frame)) {
                framesRead++;
                if (!frame.empty()) {
                    sendVideoFrame(frame);
                } else {
                    std::cerr << "️ Video Stream: Warning: Received empty frame #" << framesRead << " from stream" << std::endl;
                }
            } else {
                std::cerr << " Video Stream: Warning: Failed to read frame from stream (attempt #" << framesRead << ")" << std::endl;
                std::this_thread::sleep_for(std::chrono::milliseconds(100));
            }
        }
        
        std::cout << "Video streaming thread stopped\n";
    });
}

void CorelinkInterface::stopVideoStreaming()
{
    if (!videoStreamRunning.load()) {
        return;
    }
    
    videoStreamRunning.store(false);
    
    if (videoStreamThread.joinable()) {
        videoStreamThread.join();
    }
    
    if (videoCap.isOpened()) {
        videoCap.release();
    }
    
    std::cout << "Video streaming stopped\n";
}

void CorelinkInterface::sendVideoFrame(const cv::Mat& frame)
{
    static int frameCount = 0;
    frameCount++;
    
    cv::Mat resizedFrame;
    cv::resize(frame, resizedFrame, cv::Size(400, 300)); // VIDEO_W x VIDEO_H
    
    std::vector<uchar> buffer;
    std::vector<int> compression_params;
    compression_params.push_back(cv::IMWRITE_WEBP_QUALITY);
    compression_params.push_back(50);
    
    if (cv::imencode(".webp", resizedFrame, buffer, compression_params)) {
        std::vector<uint8_t> data(buffer.begin(), buffer.end());
        
        corelink::utils::json headers;
        headers.append("content-type", std::string("image/webp"));
        headers.append("type", std::string("video"));
        
        std::cout << " Video Stream: Frame #" << frameCount 
                  << " sent to frontend - Size: " << data.size() 
                  << " bytes, Channel: " << videoSenderChannelId << std::endl;
        
        client.send_data(
            videoSenderChannelId,
            std::move(data),
            std::move(headers)
        );
    } else {
        std::cerr << " Video Stream: Failed to encode frame #" << frameCount << " as WebP" << std::endl;
    }
}

void CorelinkInterface::createAudioSender()
{
    std::cout << "[DEBUG] Creating audio sender channel..." << std::endl;
    
    auto create_audio_sender_request = std::make_shared<
            corelink::client::request_response::requests::modify_sender_stream_request>(
            corelink::core::network::constants::protocols::udp
    );

    create_audio_sender_request->alert = true;
    create_audio_sender_request->echo = true;
    create_audio_sender_request->workspace = workspace;
    create_audio_sender_request->stream_type = "['" + audioStreamType + "']\n";

    create_audio_sender_request->on_error = [](
            corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> err)
    {
        std::cerr << "[ERROR] Error while sending audio data on channel ID: " << channel_id << " Error: " << err << "\n";
    };

    create_audio_sender_request->on_init = [this](corelink::core::network::channel_id_type dataChannelId)
    {
        audioSenderChannelId = dataChannelId;
        std::cout << "[DEBUG] Audio sender channel ID " << audioSenderChannelId << " is set up.\n";
        
        // NOW start audio streaming - channel is ready!
        std::cout << "[DEBUG] Audio channel ready, starting audio streaming..." << std::endl;
        startAudioStreaming();
    };

    client.request(
            controlChannelId,
            corelink::client::corelink_functions::create_sender,
            create_audio_sender_request,
            [this](corelink::core::network::channel_id_type controlChannelId,
               corelink::in<std::string> msg,
               corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                std::cout << "[DEBUG] Create audio sender request completed!\n";
            }
    );
}

void CorelinkInterface::startAudioStreaming(const std::string& audioDevice)
{
    std::cout << "[DEBUG] startAudioStreaming() called" << std::endl;
    
    if (audioStreamRunning.load()) {
        std::cout << "[DEBUG] Audio streaming already running, skipping\n";
        return;
    }

    std::cout << "[DEBUG] Audio sender channel ID: " << audioSenderChannelId << std::endl;
    
    if (audioSenderChannelId == 0) {
        std::cerr << "[ERROR] Audio sender channel not initialized! Cannot start streaming." << std::endl;
        return;
    }

    std::cout << "[DEBUG] Initializing TCP audio capture..." << std::endl;

    // Use TCP audio capture instead of ALSA
    // audioDevice parameter is now host:port format (e.g., "host.docker.internal:8081")
    std::string host = "host.docker.internal";
    unsigned int port = 8081;
    
    // Parse audioDevice if it contains host:port
    size_t colonPos = audioDevice.find(':');
    if (colonPos != std::string::npos) {
        host = audioDevice.substr(0, colonPos);
        port = std::stoi(audioDevice.substr(colonPos + 1));
    }

    // Initialize TCP audio capture (48kHz, mono)
    if (!audioCapture_.init(host, port, 48000, 1)) {
        std::cerr << "Failed to initialize TCP audio capture\n";
        std::cerr << "Make sure ffmpeg is running on macOS host:\n";
        std::cerr << "  ffmpeg -f avfoundation -i \":0\" -f s16le -ar 48000 -ac 1 tcp://0.0.0.0:8081?listen=1\n";
        return;
    }

    // Initialize Opus encoder (48kHz, mono, VOIP application)
    if (!audioEncoder_.init(48000, 1, OPUS_APPLICATION_VOIP)) {
        std::cerr << "Failed to initialize audio encoder\n";
        return;
    }

    audioStreamRunning.store(true);

    // Start audio capture with callback
    audioCapture_.start([this](const std::vector<int16_t>& pcmData) {
        if (audioStreamRunning.load()) {
            sendAudioData(pcmData);
        }
    });

    std::cout << "Audio streaming started\n";
}

void CorelinkInterface::stopAudioStreaming()
{
    if (!audioStreamRunning.load()) {
        return;
    }

    audioStreamRunning.store(false);
    audioCapture_.stop();

    std::cout << "Audio streaming stopped\n";
}

void CorelinkInterface::sendAudioData(const std::vector<int16_t>& pcmData)
{
    static int packetCount = 0;
    packetCount++;

    if (packetCount == 1) {
        std::cout << "[DEBUG] sendAudioData() called for first packet" << std::endl;
        std::cout << "[DEBUG] Channel ID: " << audioSenderChannelId << std::endl;
    }

    // Encode PCM to Opus
    std::vector<uint8_t> encodedData;
    int encodedBytes = audioEncoder_.encode(pcmData, encodedData);

    if (encodedBytes > 0) {
        corelink::utils::json headers;
        headers.append("content-type", std::string("audio/opus"));
        headers.append("type", std::string("audio"));
        headers.append("sample-rate", 48000);
        headers.append("channels", 1);

        if (packetCount <= 3 || packetCount % 50 == 0) {  // Log first 3 and every 50th packet
            std::cout << "🔊 Audio Stream: Packet #" << packetCount 
                      << " sent - Encoded size: " << encodedBytes 
                      << " bytes, Channel: " << audioSenderChannelId << std::endl;
        }

        client.send_data(
            audioSenderChannelId,
            std::move(encodedData),
            std::move(headers)
        );
    } else {
        std::cerr << "🔊 Audio Stream: Failed to encode audio packet #" << packetCount << std::endl;
    }
}
