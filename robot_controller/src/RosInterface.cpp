#include "RosInterface.h"

RosInterface::RosInterface() : Node("create3_controller") 
{
    publisher = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    timer = this->create_wall_timer(std::chrono::milliseconds(100), std::bind(&RosInterface::timer_callback, this));
}

float& RosInterface::getRefX()
{
    return vel_x;
}


float& RosInterface::getRefY()
{
    return vel_y;
}

void RosInterface::timer_callback()
{
    auto cmd = geometry_msgs::msg::Twist();
    if (std::abs(vel_x) > std::abs(vel_y))
    {
        cmd.linear.x = vel_x;
        cmd.linear.y = 0;
    }
    else
    {
        cmd.linear.x = 0;
        cmd.linear.y = vel_y;
    }

    std::cout << "publishing linear: " << vel_y << ", angular: " << vel_x << std::endl;

    publisher->publish(cmd);
}