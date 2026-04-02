#include <memory>
#include "rclcpp/rclcpp.hpp"

#include "ThermalCameraNode.h"

int main(int argc, char *argv[])
{
  rclcpp::init(argc, argv);

  auto node = std::make_shared<ThermalCameraNode>();
  rclcpp::spin(node);

  rclcpp::shutdown();
  return 0;
}