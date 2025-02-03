#ifndef CORELINK_USE_TCP
#define CORELINK_USE_TCP
#endif

#include "headers/statemgmt.hpp"
#include "corelink_all.hpp"
#include <mutex>

#define UNUSED(x) (void)(x)
#define print_delim std::cout << "-------------------------------------------\n"

bool done = false;
std::mutex mtx;
std::condition_variable con_var;

void create_receiver(
    std::string workspace, 
    std::string stream_type, 
    std::string meta, 
    corelink::client::corelink_classic_client& client, 
    corelink::core::network::channel_id_type host_id,
    corelink::core::network::channel_id_type *receiver_channel_id
    )
{
    // we need to construct a request object for the request object to ask for a receiver stream to be created
    auto create_receiver_request =
        std::make_shared<corelink::client::request_response::requests::modify_receiver_stream_request>(
            corelink::core::network::constants::protocols::tcp);

    create_receiver_request->alert = true;
    create_receiver_request->echo = true;
    create_receiver_request->workspace = workspace;
    create_receiver_request->stream_type = stream_type;
    create_receiver_request->meta = meta;
    create_receiver_request->on_init = [&](corelink::core::network::channel_id_type channel_id)
    {
        std::cout << "Network channel for receiver data channel ID " << channel_id << " is set up.\n";
        *receiver_channel_id = channel_id;
        print_delim;
        con_var.notify_one();
    };
    create_receiver_request->on_error = [](corelink::core::network::channel_id_type channel_id,
        corelink::in<std::string> err)
    {
        std::cerr << "Error while receiving data on the data channel ID: " << channel_id << " Error: " << err
            << "\n";
        print_delim;
    };

    // Note: avoid intensive processing if using udp protocol
    create_receiver_request->on_receive = [](
        corelink::core::network::channel_id_type channel_id,
        corelink::in<corelink::client::constants::corelink_stream_id_type> stream_id,
        corelink::in<corelink::utils::json> headers,
        corelink::in<std::vector<uint8_t >> data)
    {
        std::cout << "Received some data from data channel: " << channel_id
            << " corresponding to Corelink Stream ID: "
            << stream_id << '\n';

        if (!data.empty())
        {
            std::string s(data.begin(), data.end());
            std::cout << "Data: " << s << "\n";
        }
        else
        {
            std::cout << "Data is empty!!!!!!!\n";
        }
        if (!headers().ObjectEmpty())
        {
            std::cout << "Headers: " << headers.to_string(true) << '\n';
        }
        else
        {
            std::cout << "Header is empty!!!!!!!\n";
        }
        print_delim;
    };
    client.
        request(
            host_id,
            corelink::client::corelink_functions::create_receiver,
            create_receiver_request,
            [&](corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                UNUSED(channel_id);
                UNUSED(msg);
                UNUSED(response);
                std::cout << "Create receiver request completed! \n";
                print_delim;
            }
    );
}

inline void wait_for_signal_from_app()
{
	std::unique_lock<std::mutex> lock(mtx);
	con_var.wait(
		lock
	);
}


/*
STATE MANAGEMENT SERVER MAIN FUNCTION
*/

int main() {
    StateManager sm = StateManager();
    sm.createUser("admin", admin);
    sm.createUser("robot", robot);
    sm.createUser("Fang");

#ifdef CORELINK_USE_TCP
    auto info = corelink::client::corelink_client_connection_info(
        corelink::core::network::constants::protocols::tcp);
#else 
    std::cout << "Tcp protocol not specified" << std::endl;
    return 0;
#endif

    // Hard coded for now // IMPORTANT: Change endpoint to the Corelink server's IP address
    info.set_username("Testuser")
            .set_password("Testpassword")
            .set_endpoint("corelink.hpc.nyu.edu");      

    corelink::client::corelink_classic_client client;
    if (!client.init_protocols()) {
        std::cerr <<  "Failed to initialize protocol information. Please contact corelink development";
    } else {
        std::cout << "Initialized protocol information" << std::endl;
    }

    client.add_control_channel(
            info.protocol,
            info.endpoint,
            info.port_number,
            info.client_certificate_path,   // None in tcp
            [](corelink::core::network::channel_id_type host_id,
               corelink::in<std::string> err)
            {
                std::cerr << "Error reported by host id: " << host_id << "\n" << err << "\n";
            },
            [&](corelink::core::network::channel_id_type host_id)
            {
                std::cout << "Host id: " << host_id << " connected. Attempting authentication..\n";

                client.request(
                        host_id,
                        corelink::client::corelink_functions::authenticate,
                        std::make_shared<corelink::client::request_response::requests::authenticate_client_request>(
                                info.username,
                                info.password),
                        [&](corelink::core::network::channel_id_type host_id,
                            corelink::in<std::string> /*msg*/,
                            corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
                        )
                        {
                            if (response->status_code != 0)
                            {
                                std::cout << "Authentication failed!\n" << response->message;
                            }
                            std::cout << "Authentication succeeded!\n" << response->message;

                            corelink::core::network::channel_id_type receiver_channel_id = 0;
                            create_receiver("NYU", "statemgmt", "Receiver for the SM", client, host_id, &receiver_channel_id);
                            wait_for_signal_from_app();
                            std::cout << "Receiver channel ID: " << receiver_channel_id << "\n";


                            std::cout << "Destroying client\n";
                            client.~corelink_classic_client();
                            done = true;
                        }
                );
            },
            [](corelink::core::network::channel_id_type host_id)
            {
                std::cout << "Host id: " << host_id << " disconnected\n";
                done = true;
            }
    );


    // this is just to make sure that the app does not exit before everything is finished
    while (!done);

    std::cout << "Exiting\n";
    return 0;

    return 0;
}

