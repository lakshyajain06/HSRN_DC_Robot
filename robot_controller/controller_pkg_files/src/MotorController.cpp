#include <memory>
#include <iostream>
#include <vector>

#include "rclcpp/rclcpp.hpp"
#include "robot_controller_interfaces/msg/servo_poses.hpp"

#include "Motor.h"

class motor_controller : public rclcpp::Node
{
public:
    motor_controller()
        : Node("motor_controller"), serialMotorCommunicator("/dev/ttyS0", 9600)
    {
        for (int i = 0; i < numOfMotors; ++i)
        {
            motors.emplace_back(i, serialMotorCommunicator);
        }
        subscription_ = this->create_subscription<robot_controller_interfaces::msg::ServoPoses>(
            "motor_data", 10, std::bind(&motor_controller::topic_callback, this, std::placeholders::_1));
    }

private:
    void topic_callback(const robot_controller_interfaces::msg::ServoPoses &msg)
    {
        if (msg.command == 'm')
        {
            move_motors(msg.id, msg.motor_pos);
        }
        else if (msg.command == 'r')
        {
            // read_motors();
        }
    }

    void move_motors(const uint8_t ID, const double &pos)
    {
        std::cout << "moving motor: " << static_cast<int>(ID) << " to position: " << pos << std::endl;
        motors[ID].move_to_pos(pos);
    }

    // void read_motors() const
    // {
    //     //doesnt work yet
    //     std::cout << "reading motors positions" << std::endl;
    // }

    rclcpp::Subscription<robot_controller_interfaces::msg::ServoPoses>::SharedPtr subscription_;
    uint8_t numOfMotors = 4;
    std::vector<Motor> motors;
    SerialMotorCommunicator serialMotorCommunicator;
};

int main(int argc, char *argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<motor_controller>());
    rclcpp::shutdown();
    return 0;
}