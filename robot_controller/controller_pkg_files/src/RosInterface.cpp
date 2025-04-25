#include "RosInterface.h"

RosInterface::RosInterface() : Node("create3_controller") 
{
    navPublisher = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    motorPublisher = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);
}

void RosInterface::publishNavData(float x, float y)
{
    auto cmd = geometry_msgs::msg::Twist();
    
    cmd.linear.x = y;
    cmd.angular.z = -x;

    std::cout << "publishing linear: " << y << ", angular: " << x << std::endl;

    navPublisher->publish(cmd);
}

void RosInterface::publishMotorData(uint8_t id, double position)
{
    auto cmd = robot_controller_interfaces::msg::ServoPoses();
    cmd.motor_pos = position;
    cmd.id = id;
    cmd.command = 'm';

    std::cout << "publishing motor id: " << static_cast<int>(id) << ", pos: " << position << std::endl;

    motorPublisher->publish(cmd);
}
