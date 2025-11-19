#ifndef CAMERANODE_H
#define CAMERANODE_H

#include <atomic>
#include <string>
#include <thread>

#include "opencv2/opencv.hpp"
#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/image.hpp"

#include "CommonCamFunc.h"

/// Node which captures images from a camera using OpenCV and publishes them.
class CameraNode final : public rclcpp::Node
{
public:
  explicit CameraNode(
    // bool local,
    // int device = 0,
    // std::string url = "tcp://host.docker.internal:8080",
    int width = 320,
    int height = 240);

  ~CameraNode();

private:
  void loop();

  rclcpp::Publisher<sensor_msgs::msg::Image>::SharedPtr pub_;
  std::thread thread_;
  std::atomic<bool> canceled_;
  bool watermark_;

  cv::VideoCapture cap_;
  cv::Mat frame_;
};


#endif