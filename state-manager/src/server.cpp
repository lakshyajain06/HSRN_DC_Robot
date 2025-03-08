#ifndef CORELINK_USE_TCP
#define CORELINK_USE_TCP
#endif

#include "headers/statemgmt.hpp"
#include "corelink_all.hpp"
#include <csignal>
#include <mutex>

#define UNUSED(x) (void)(x)
#define print_delim std::cout << "-------------------------------------------\n"

#ifndef HOST_IP // Keep compiler happy
#define HOST_IP "127.0.0.1"
#define USERNAME ""
#define PASSWORD ""
#endif

#define TCP_CONTROL_PORT 20010
#define TCP_DATA_PORT 20011
#define WS_CONTROL_PORT 20012
#define WS_DATA_PORT 20013

std::mutex mtx;
std::condition_variable cv;
std::mutex handler_mtx;
std::condition_variable handler_cv;

inline void wait_for_signal() {
    std::unique_lock<std::mutex> lock(mtx);
    cv.wait(lock);
}

inline void signal() {
    cv.notify_one();
}

class Server {

private:

    bool authenticated;
    corelink::client::corelink_classic_client client;
    corelink::client::corelink_client_connection_info info;
    corelink::core::network::channel_id_type control_channel_id{};
    corelink::core::network::channel_id_type receiver_channel_id{};
    corelink::core::network::channel_id_type sender_channel_id{};
    corelink::utils::containers::concurrent_queue<int> task_queue{};

public:

    Server() {
        std::cout << "Server instance created" << std::endl;

        authenticated = 0;

#ifdef CORELINK_USE_TCP
    auto info = corelink::client::corelink_client_connection_info(
        corelink::core::network::constants::protocols::tcp);
#else 
    std::cout << "Tcp protocol not specified" << std::endl;
    std::exit(1);
#endif

    };

    ~Server() = default;

    void set_info(std::string username, std::string password, std::string endpoint, int port) {
        info.set_username(username)
            .set_password(password)
            .set_port_number(port)
            .set_endpoint(endpoint)
            .set_certificate_path("");
    };

    corelink::core::network::channel_id_type get_control_channel_id() {
        return this->control_channel_id;
    };

    corelink::core::network::channel_id_type get_receiver_channel_id() {
        return this->receiver_channel_id;
    };

    corelink::core::network::channel_id_type get_sender_channel_id() {
        return this->sender_channel_id;
    };

    bool isAuth() {
        return this->authenticated;
    };

    
    void add_on_update_handler() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::server_callback_on_update,
            nullptr,
            [&] (
                corelink::core::network::channel_id_type /*host_id*/,
                corelink::in<std::string> /*msg*/,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                if (response->status_code != 0) {
                    std::cout << "Update: Failed response.\n" << response->message;
                    return;
                }

                auto on_update_response = std::static_pointer_cast<corelink::client::request_response::responses::server_cb_on_update_response>(response);
                std::cout << "Update received\n";
                print_delim;

                std::cout << "Receiver ID: " << on_update_response->receiver_id << "\n";
                std::cout << "Stream ID: " << on_update_response->stream_id << "\n";
                std::cout << "Type: " << on_update_response->type << "\n";
                std::cout << "Meta: " << on_update_response->meta << "\n";
                print_delim;

                if (on_update_response->type == "user") {
                    std::cout << "New User\n";
                } else if (on_update_response->type == "statemgmt") {
                    std::cout << "New State Management Sender\n";\
                }
                subscribe(on_update_response->receiver_id, on_update_response->stream_id);
            }
        );
    }

    void add_on_subscribed_handler() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::server_callback_on_subscribed,
            nullptr,
            [&](corelink::core::network::channel_id_type /*host_id*/,
            corelink::in<std::string> /*msg*/,
            corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                if (response->status_code != 0) {
                    std::cout << "Failed to get response from subscribe.\n";
                }
            }
        );
    }

    void add_on_stale_handler() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::server_callback_on_stale,
            nullptr,
            [&](corelink::core::network::channel_id_type /*host_id*/,
                corelink::in<std::string> /*msg*/,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            ){
                if (response->status_code != 0) {
                    std::cout << "Failed to get response from stale handler.\n";
                }
            }
        );
    }

    void add_on_dropped_handler() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::server_callback_on_dropped,
            nullptr,
            [&](corelink::core::network::channel_id_type /*host_id*/,
                corelink::in<std::string> /*msg*/,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            ){
                if (response->status_code != 0) {
                    std::cout << "Failed to get response from stale handler.\n";
                }
            }
        );
    }

    void connect_and_authenticate() {
        if (!client.init_protocols()) {
            std::cerr <<  "Failed to initialize protocol information. Please contact corelink development" << std::endl;
        } else {
            std::cout << "Initialized protocol information" << std::endl;
        };

        control_channel_id = client.add_control_channel(
            info.protocol,
            info.endpoint,
            info.port_number,
            info.client_certificate_path,   // None in tcp
            [](corelink::core::network::channel_id_type channel_id,
               corelink::in<std::string> err
            )
            {
            std::cout << "An error was reported on the control channel id: " << channel_id << "\n";
                std::cout << err << "\n";
                print_delim;
            },
            [&](corelink::core::network::channel_id_type channel_id)
            {
                std::cout << "Control channel with ID " << channel_id
                            << " was connected.\n";
                print_delim;
                add_on_update_handler();
                add_on_subscribed_handler();
                add_on_stale_handler();
                add_on_dropped_handler();
                authenticate();
            },
            [](corelink::core::network::channel_id_type channel_id)
            {
                std::cout << "Control channel connection with ID " << channel_id << " was disconnected.\n";
                print_delim;
            }
        );
    };

    void authenticate() {
        std::cout << "Attempting authentication...\n";
        
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::authenticate,
            std::make_shared<corelink::client::request_response::requests::authenticate_client_request>(
                info.username,
                info.password
            ),
            [&](corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            ) {
                if (response->status_code != 0) {
                    std::cout << "Authentication failed!\n" << response->message;
                } else {
                    std::cout << "Authentication succeeded!\n" << response->message;
                    authenticated = true;
                }
                print_delim;
                signal();
            }
        );
    }
    
    void create_receiver(
        std::string workspace, 
        std::string stream_type, 
        std::string meta
    ) {
        // we need to construct a request object for the request object to ask for a receiver stream to be created
        auto create_receiver_request =
            std::make_shared<corelink::client::request_response::requests::modify_receiver_stream_request>(
                corelink::core::network::constants::protocols::tcp);

        create_receiver_request->alert = true;
        create_receiver_request->echo = true;
        create_receiver_request->workspace = workspace;
        create_receiver_request->stream_type = stream_type;
        create_receiver_request->meta = meta;

        create_receiver_request->on_init = [&](
            corelink::core::network::channel_id_type channel_id
        ) {
            std::cout << "Network channel for receiver data channel ID " << channel_id << " is set up.\n";
            this->receiver_channel_id = channel_id;
            print_delim;
            signal();
        };

        create_receiver_request->on_error = [](
            corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> err
        ) {
            std::cerr << "Error while receiving data on the data channel ID: " << channel_id << " Error: " << err
                << "\n";
            print_delim;
        };

        create_receiver_request->on_receive = [this](
            corelink::core::network::channel_id_type channel_id,
            corelink::in<corelink::client::constants::corelink_stream_id_type> stream_id,
            corelink::in<corelink::utils::json> headers,
            corelink::in<std::vector<uint8_t >> data
        ) {
            std::cout << "Received some data from data channel: " << channel_id
                << " corresponding to Corelink Stream ID: "
                << stream_id << '\n';

            if (!data.empty())
            {
                std::string s(data.begin(), data.end());
                std::cout << "Data: " << s << "\n";
                task_queue.push(1);
                handler_cv.notify_one();

            }
            else
            {
                std::cout << "Data is empty.\n";
            }
            if (!headers().ObjectEmpty())
            {
                std::cout << "Headers: " << headers.to_string(true) << '\n';
            }
            else
            {
                std::cout << "Header is empty.\n";
            }
            print_delim;
        };

        std::cout << "Creating receiver for workspace: " << workspace << " stream type: " << stream_type << " meta: " << meta << "\n";
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::create_receiver,
            create_receiver_request,
            [&](corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                UNUSED(channel_id);
                UNUSED(msg);
                UNUSED(response);
                std::cout << "Create receiver request completed! " << "\n";
                print_delim;
            }
        );
    }

    void create_sender(
        std::string workspace,
        std::string stream_type,
        std::string meta
    ) {
        auto create_sender_request =
            std::make_shared<corelink::client::request_response::requests::modify_sender_stream_request>(
                corelink::core::network::constants::protocols::tcp);

        create_sender_request->alert = true;
        create_sender_request->echo = true;
        create_sender_request->workspace = workspace;
        create_sender_request->stream_type = stream_type;
        create_sender_request->meta = meta;
        create_sender_request->on_init = [&](corelink::core::network::channel_id_type channel_id)
        {
            std::cout << "Network channel for sender data channel ID " << channel_id << " is set up.\n";
            this->sender_channel_id = channel_id;
            print_delim;
            signal();
        };
        create_sender_request->on_error = [](corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> err)
        {
            std::cerr << "Error while sending data on the data channel ID: " << channel_id 
                      << " Error: " << err << "\n";
            print_delim;
        };
        create_sender_request->on_send = [](corelink::core::network::channel_id_type channel_id, size_t bytes_sent)
        {
            std::cout << "Sent out [" << bytes_sent << "] bytes on channel id: " << channel_id << "\n";
            print_delim;
        };


        std::cout << "Creating sender for workspace: " << workspace << " stream type: " << stream_type << " meta: " << meta << "\n";
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::create_sender,
            create_sender_request,
            [&](corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                UNUSED(channel_id);
                UNUSED(msg);
                UNUSED(response);
                std::cout << "Create sender request completed! \n";
                print_delim;
            }
        );
    }

    void list_streams(
        std::string workspace,
        std::string type,
        std::string *str_response
    ) {
        auto list_streams_request = std::make_shared<corelink::client::request_response::requests::list_streams_request>();

        list_streams_request->workspaces.push_back(workspace);
        list_streams_request->types.push_back(type);
        corelink::utils::json ret;
        
        std::cout << "Listing streams for workspace: " << workspace << " stream type: " << type << "\n";
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::list_streams,
            list_streams_request,
            [&](corelink::core::network::channel_id_type channel_id,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            )
            {
                auto json_response = std::static_pointer_cast<corelink::client::request_response::responses::corelink_server_response_json>(response);
                *str_response = json_response->response.to_string();

                std::cout << json_response->response.to_string() << "\n\n";
                if (response->status_code == 0) {
                    std::cout << "List streams request completed! \n";
                    print_delim;
                } else {
                    std::cout << "List streams failed!\n" << response->message;
                }
                signal();
            }
        );

        wait_for_signal();
    }

    void subscribe(
        corelink::client::constants::corelink_stream_id_type receiver_id,
        corelink::client::constants::corelink_stream_id_type stream_id
    ) {
        std::cout << "Subscribing to " << stream_id << "...\n";
        auto subscribe_request = std::make_shared<corelink::client::request_response::requests::modify_stream_subscription_request>();

        subscribe_request->receiver_id = receiver_id;
        subscribe_request->stream_ids.push_back(stream_id);

        client.request(
            control_channel_id,
            corelink::client::corelink_functions::subscribe,
            subscribe_request,
            [&](corelink::core::network::channel_id_type /*channel_id*/,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            )
            {
                // UNUSED(channel_id);
                UNUSED(response);
                UNUSED(response);
                if (response->status_code != 0) {
                    std::cout << "Failed to subscribe to stream.\n" << response->message;
                } else {
                    std::cout << "Subcription success.\n";
                }
                print_delim;
            }
        );
    }

    void subscribe_all(corelink::client::constants::corelink_stream_id_type receiver_id) {
        std::string list_streams_response = "";
        list_streams("Holodeck", "statemgmt", &list_streams_response);
        rapidjson::Document json;
        json.Parse(list_streams_response.c_str());
        
        if (json["senderList"].IsArray()) {
            std::cout << "Initiating subscriptions for receiver " << receiver_id << "\n";
            print_delim;
            const auto& senderList = json["senderList"].GetArray();
            
            if (senderList.Empty()) {
                std::cerr << "Empty response from list_streams\n";
                print_delim;
                return;
            }
        
            for (const auto& stream : senderList) {
                if (stream.HasMember("streamID") && stream["streamID"].IsUint64()) {
                    corelink::core::network::channel_id_type streamID = stream["streamID"].GetUint64();
                    subscribe(receiver_id, streamID);
                } else {
                    std::cerr << "Invalid streamID in senderList\n";
                }
            }
        }
    }

    void stream_info(    //TODO: Fix this
        corelink::core::network::channel_id_type channel_id
    ) {
        auto stream_info_request = std::make_shared<corelink::client::request_response::requests::stream_info_request>();

        stream_info_request->stream_id = channel_id;

        client.request(
            control_channel_id,
            corelink::client::corelink_functions::stream_info,
            stream_info_request,
            [&](corelink::core::network::channel_id_type /*channel_id*/,
                corelink::in<std::string> msg,
                corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            ) {
                auto info_response = std::static_pointer_cast<corelink::client::request_response::responses::corelink_server_response_json>(response);
                if (response->status_code == 0) {
                    std::cout << "List streams request completed! \n";
                    std::cout << "Stream info for " << channel_id << ": \n";
                    std::cout << info_response->response.to_string() << "\n";
                } else {
                    std::cout << "List streams failed!\n" << response->message;
                }
                print_delim;
                
                signal();
            }
        );
    };

    void send_data(
        corelink::rvref<std::vector<uint8_t>> data,
        corelink::rvref<corelink::utils::json> headers
    ) {
        client.send_data(
            sender_channel_id,
            std::forward<std::vector<uint8_t>>(data),
            std::forward<corelink::utils::json>(headers)
        );
        signal();
    };

    void keep_alive() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::keep_alive,
            nullptr,
            [](corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> msg,
            corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response
            ) {
                UNUSED(channel_id);
                UNUSED(msg);
                UNUSED(response);
                print_delim;
            }
        );
    }

    void disconnect() {
        client.request(
            control_channel_id,
            corelink::client::corelink_functions::disconnect,
            std::make_shared<corelink::client::request_response::requests::disconnect_streams_request>(),
            [](corelink::core::network::channel_id_type channel_id,
            corelink::in<std::string> /*msg*/,
            corelink::in<std::shared_ptr<corelink::client::request_response::responses::corelink_server_response_base>> response)
            {
                if (response->status_code == 0)
                {
                    std::cout << "Channel session with ID " << channel_id << " was purged\n";
                    print_delim;
                    
                }
                std::cout << "Exiting\n";
                print_delim;
                std::exit(0);
            }
        );
    }

    void createMeeting(StateManager* state){
      state->createMeeting("Testuser");
      std::cout << "Creating meeting\n";
    }

    void handle_state(StateManager* state){
      if(task_queue.empty()){
        return;
      }
      int task = 0;
      task = task_queue.peek();
      task_queue.pop();
      std::cout << "Handling state...\n";
        switch(task){
          case 1:
            //create meeting
            createMeeting(state);
          //case 2:
            //TODO: delete meeting
          //case 3:
            //TODO: join meeting
        }
        print_delim;
    }
};

/*
STATE MANAGEMENT SERVER MAIN FUNCTION
*/
Server server = Server();
StateManager sm = StateManager();

void handle_signal(int signum) {
    UNUSED(signum);
    std::cout << "Signal received, disconnecting server...\n";
    server.disconnect();
}

int main() {

    std::signal(SIGINT, handle_signal);
    
    sm.createUser("admin", admin);
    sm.createUser("robot", robot);
    sm.createUser("Fang");
    
    std::cout << "HOST_IP = " << HOST_IP << "\n";

    server.set_info(
        USERNAME,
        PASSWORD,
        HOST_IP, TCP_CONTROL_PORT
    );

    /* 
        workspaces: "Holodeck", "Infinite"
        types: "statemgmt", "video", "audio", "sensor", "control"
    */

    server.connect_and_authenticate();
    wait_for_signal();

    
    if (server.isAuth()) {
        server.create_receiver("Holodeck", "statemgmt", "SM Receiver");
        wait_for_signal();

        server.create_sender("Holodeck", "statemgmt", "SM Sender");
        wait_for_signal();

        // for (int some_num = 0; some_num < 5; ++some_num) // Test Sender
        // {
        //     std::string msg{"Hello World"};
        //     corelink::utils::json head;
        //     head.append("counter", some_num);
            
        //     server.send_data(
        //         std::vector<uint8_t>(msg.begin(), msg.end()),
        //         std::move(head)
        //     );
        // }

        //wait_for_signal();
        std::unique_lock<std::mutex> h_lock(handler_mtx);
        while(true){
          server.handle_state(&sm);
          handler_cv.wait(h_lock);
        }
    }

    return 0;
}