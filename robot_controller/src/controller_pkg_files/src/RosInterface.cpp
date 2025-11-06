#include "RosInterface.h"
#include "rclcpp_components/register_node_macro.hpp"

RosInterface::RosInterface() : Node("create3_controller") 
{
    corelink_.setRosInterfacePointer(this);
    corelink_.createControlChannel();

    navPublisher_ = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    motorPublisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);
}

RosInterface::RosInterface(const rclcpp::NodeOptions & options) : Node("create3_controller", options) 
{
    corelink_.setRosInterfacePointer(this);
    corelink_.createControlChannel();

    navPublisher_ = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    motorPublisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);
}

RosInterface::~RosInterface()
{
    corelink_.disconnectControlChannel();
}

void RosInterface::publishNavData(float x, float y)
{
    auto cmd = geometry_msgs::msg::Twist();
    
    cmd.linear.x = y;
    cmd.angular.z = -x;

    std::cout << "publishing linear: " << y << ", angular: " << x << std::endl;

    navPublisher_->publish(cmd);
}

void RosInterface::publishMotorData(uint8_t id, double position)
{
    auto cmd = robot_controller_interfaces::msg::ServoPoses();
    cmd.motor_pos = position;
    cmd.id = id;
    cmd.command = 'm';

    std::cout << "publishing motor id: " << static_cast<int>(id) << ", pos: " << position << std::endl;

    motorPublisher_->publish(cmd);
}


RCLCPP_COMPONENTS_REGISTER_NODE(RosInterface)