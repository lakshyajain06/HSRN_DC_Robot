#include "CameraNode.h"


class ThermalCameraNode: public CameraNode{

  // Publisher
  pub_ = this->create_publisher<sensor_msgs::msg::Image>(
      "/thermal_data",
      rclcpp::SensorDataQoS());
  
};


