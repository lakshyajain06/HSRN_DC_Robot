#ifndef THERMALCAMERANODE_H
#define THERMALCAMERANODE_H

#include <atomic>
#include <string>
#include <thread>

#include "opencv2/opencv.hpp"
#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/image.hpp"

#include "CommonCamFunc.h"

/// Node which captures images from a thermal camera using OpenCV and publishes them.
class ThermalCameraNode final : public rclcpp::Node
{
public:
  explicit ThermalCameraNode(
    int width = 320,
    int height = 240);

  ~ThermalCameraNode();

private:
  void loop();

  rclcpp::Publisher<sensor_msgs::msg::Image>::SharedPtr pub_;
  std::thread thread_;
  std::atomic<bool> canceled_;

  cv::VideoCapture cap_;
  cv::Mat frame_;
};


#endif

