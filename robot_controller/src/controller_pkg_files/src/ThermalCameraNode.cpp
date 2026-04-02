#include "ThermalCameraNode.h"

#include <cstring>
#include <iostream>
#include <stdexcept>

namespace {
constexpr uint8_t MLX_ADDR = 0x33;
constexpr int SENSOR_W = 32;
constexpr int SENSOR_H = 24;
constexpr int PIXELS = SENSOR_W * SENSOR_H;
}  // namespace

ThermalCameraNode::ThermalCameraNode()
    : rclcpp::Node("thermal_camera_node"),
      running_(true)
{
  uint16_t ee[832];

  MLX90640_SetDeviceMode(MLX_ADDR, 0);
  MLX90640_SetSubPageRepeat(MLX_ADDR, 0);
  MLX90640_SetRefreshRate(MLX_ADDR, 0b100);  // 8 FPS
  MLX90640_SetChessMode(MLX_ADDR);

  if (MLX90640_DumpEE(MLX_ADDR, ee) != 0) {
    throw std::runtime_error("MLX90640_DumpEE failed — check I2C wiring and permissions.");
  }
  MLX90640_ExtractParameters(ee, &mlx_params_);

  temps_.resize(PIXELS);
  rgba_.resize(static_cast<size_t>(PIXELS) * 4);

  pub_ = this->create_publisher<sensor_msgs::msg::Image>(
      "/thermal_cam_data",
      rclcpp::SensorDataQoS());

  thread_ = std::thread([this]() { this->loop(); });

  RCLCPP_INFO(this->get_logger(), "Publishing thermal frames on /thermal_cam_data (32FC1)");
}

ThermalCameraNode::~ThermalCameraNode()
{
  running_.store(false);
  if (thread_.joinable()) {
    thread_.join();
  }
}

void ThermalCameraNode::loop()
{
  uint16_t frame[834];

  while (rclcpp::ok() && running_.load()) {
    if (MLX90640_GetFrameData(MLX_ADDR, frame) < 0) {
      continue;
    }

    MLX90640_GetImage(frame, &mlx_params_, temps_.data());

    auto msg = std::make_unique<sensor_msgs::msg::Image>();
    msg->header.stamp = this->get_clock()->now();
    msg->header.frame_id = "thermal_frame";
    msg->height = SENSOR_H;
    msg->width = SENSOR_W;
    msg->encoding = "32FC1";
    msg->is_bigendian = false;
    msg->step = SENSOR_W * sizeof(float);
    msg->data.resize(PIXELS * sizeof(float));
    std::memcpy(msg->data.data(), temps_.data(), PIXELS * sizeof(float));

    pub_->publish(std::move(msg));
  }
}
