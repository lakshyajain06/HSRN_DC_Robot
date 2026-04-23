#include "AudioNode.h"

#include <sstream>
#include <stdexcept>
#include <utility>
#include <alsa/asoundlib.h>


AudioNode::AudioNode()
    : Node("Audio_Node", rclcpp::NodeOptions().use_intra_process_comms(true))
{
  this->declare_parameter("capture_mode", "tcp");
  capture_mode_ = this->get_parameter("capture_mode").as_string();

  this->declare_parameter("sample-rate", 48000);
  this->declare_parameter("channels", 1);

  int sampleRate = this->get_parameter("sample-rate").as_int();
  int channels = this->get_parameter("channels").as_int();

  if (capture_mode_ == "mic") {
        RCLCPP_INFO(this->get_logger(), "Starting in ALSA Microphone Mode");

        std::string hw_device = "hw:3,0"; // use actual brio index here

        if (!robotcapture_.init(hw_device, sampleRate, channels)) {
            RCLCPP_ERROR(this->get_logger(), "Failed to initialize ALSA audio capture");
            return;
        }
  }else{
    RCLCPP_INFO(this->get_logger(), "Starting in FFmpeg TCP Mode");

    this->declare_parameter("host", "host.docker.internal");
    this->declare_parameter("port", 8081);
    std::string host = this->get_parameter("host").as_string();
    int port = this->get_parameter("port").as_int();

    if (!capture_.init(host, port, sampleRate, channels)) {
        RCLCPP_ERROR(this->get_logger(), "Failed to initialize TCP audio capture");
        return;
    }
  }

  /* add stream url if exists as an env var
  const char *envUrl = std::getenv("AUDIO_STREAM_URL");
  if (envUrl != nullptr)
  {
    device = std::string(envUrl);
  }*/
  // Publisher
  rclcpp::QoS audio_qos(10);
  audio_qos.durability_volatile();
  audio_qos.reliable();
  pub_ = this->create_publisher<std_msgs::msg::UInt8MultiArray>(
        "/audio_data",
        audio_qos);

  if (!encoder_.init(sampleRate, channels, OPUS_APPLICATION_AUDIO)) {
        RCLCPP_ERROR(this->get_logger(), "Failed to initialize Opus encoder");
        return;
  }

  RCLCPP_INFO(this->get_logger(), "Audio node initialized successfully.");

  is_running_ = true;
  capture_thread_ = std::thread(&AudioNode::captureLoop, this);
}

AudioNode::~AudioNode() {
  	is_running_ = false;
    if (capture_mode_ == "tcp") {
        capture_.stop();
    } else if (capture_mode_ == "mic") {
        robotcapture_.stop();
    }

    if (capture_thread_.joinable()) {
        capture_thread_.join();
    }
}

void AudioNode::captureLoop() {
    while (rclcpp::ok() && is_running_) {
        std::vector<int16_t> raw_audio;
        if (capture_mode_ == "mic") {
            raw_audio = robotcapture_.read_blocking();
        } else if (capture_mode_ == "tcp") {
            raw_audio = capture_.read_blocking();
        }

        if (raw_audio.empty()) {
            continue;
        }

        std::vector<uint8_t> encoded_audio;

        int bytes_written = encoder_.encode(raw_audio, encoded_audio);

        if (bytes_written > 0) {

            //auto msg = std_msgs::msg::Int16MultiArray();
            auto msg = std_msgs::msg::UInt8MultiArray();
            msg.data = encoded_audio;
            pub_->publish(msg);
        } else {
            RCLCPP_WARN(this->get_logger(), "Encoding failed");
        }
    }
}
