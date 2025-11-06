#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "rclcpp_components/register_node_macro.hpp"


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
                    }
    );
}

void CorelinkInterface::disconnectControlChannel() {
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
