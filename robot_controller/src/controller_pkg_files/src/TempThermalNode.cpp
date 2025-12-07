#include "TempThermalNode.h"

#include <sstream>
#include <stdexcept>
#include <utility>

TempThermalNode::TempThermalNode(
    int width,
    int height)
    : Node("Thermal_Cam_Node", rclcpp::NodeOptions().use_intra_process_comms(true)),
      canceled_(false)
{

  // Use thermal-specific parameter names to avoid conflicts with CameraNode
  this->declare_parameter("thermal_local_cam", true);
  this->declare_parameter("thermal_cam_num", 0);
  this->declare_parameter("thermal_url", "tcp://host.docker.internal:8081");

  bool local = this->get_parameter("thermal_local_cam").as_bool();
  int device = this->get_parameter("thermal_cam_num").as_int();
  std::string url = this->get_parameter("thermal_url").as_string();

  std::cout << "Thermal Camera Node: local_cam=" << local 
            << ", cam_num=" << device 
            << ", url=" << url << std::endl;

  // add stream url if exists as an env var
  const char *envUrl = std::getenv("THERMAL_STREAM_URL");
  if (envUrl != nullptr)
  {
    url = std::string(envUrl);
    std::cout << "Using THERMAL_STREAM_URL from environment: " << url << std::endl;
  }

  // Initialize OpenCV
  if (local)
  {
    std::cout << "Opening thermal camera device: /dev/video" << device << std::endl;
    // Force V4L2 backend for local cameras to avoid GStreamer issues
    cap_.open(device, cv::CAP_V4L2);
  }
  else
  {
    cap_.open(url, cv::CAP_FFMPEG);
  }
  cap_.set(cv::CAP_PROP_FRAME_WIDTH, static_cast<double>(width));
  cap_.set(cv::CAP_PROP_FRAME_HEIGHT, static_cast<double>(height));

  if (!cap_.isOpened())
  {
    throw std::runtime_error("Could not open thermal video stream!");
  }

  // Publisher - publishes to thermal_data topic
  pub_ = this->create_publisher<sensor_msgs::msg::Image>(
      "/thermal_data",
      rclcpp::SensorDataQoS());

  // Camera loop thread
  thread_ = std::thread(std::bind(&TempThermalNode::loop, this));
}

TempThermalNode::~TempThermalNode()
{
  canceled_.store(true);
  if (thread_.joinable())
  {
    thread_.join();
  }
}

void TempThermalNode::loop()
{
  while (rclcpp::ok() && !canceled_.load())
  {

    cap_ >> frame_;
    if (frame_.empty())
    {
      continue;
    }

    auto msg = std::make_unique<sensor_msgs::msg::Image>();

    msg->header.frame_id = "thermal_camera_frame";
    msg->height = frame_.rows;
    msg->width = frame_.cols;
    msg->encoding = mat_type2encoding(frame_.type());
    msg->is_bigendian = false;
    msg->step = static_cast<sensor_msgs::msg::Image::_step_type>(frame_.step);
    msg->data.assign(frame_.datastart, frame_.dataend);

    pub_->publish(std::move(msg));
  }
}


