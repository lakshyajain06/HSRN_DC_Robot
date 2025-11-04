#include <memory>
#include <iostream>
#include <vector>

#include "rclcpp/rclcpp.hpp"
#include "robot_controller_interfaces/msg/servo_poses.hpp"

#include "Motor.h"

class motor_controller : public rclcpp::Node
{

const double startPos[5] = {140, 270, 135, 108, 270};
const double upperPos[5] = {220, 270, 270, 255, 270};
const double lowerPos[5] = {30, 0, 0, 15, 164};

public:
    motor_controller()
        : Node("motor_controller"), serialMotorCommunicator("/dev/ttyS0", 9600)
    {
        for (int i = 1; i < (numOfMotors + 1); ++i)
        {
            motors.emplace_back(i, serialMotorCommunicator, upperPos[i-1], lowerPos[i-1], startPos[i-1]);
            motors[i-1].move_to_pos_time(startPos[i-1], 1000);
        }
        subscription_ = this->create_subscription<robot_controller_interfaces::msg::ServoPoses>(
            "motor_data", 10, std::bind(&motor_controller::topic_callback, this, std::placeholders::_1));
    }

private:
    void topic_callback(const robot_controller_interfaces::msg::ServoPoses &msg)
    {
        if (msg.command == 'm')
        {
            move_motors(msg.id - 1, msg.motor_pos);
        }
        else if (msg.command == 'r')
        {
            read_motors(msg.id - 1);
        }
    }

    void move_motors(const uint8_t id, const double &pos)
    {
        std::cout << "moving motor: " << static_cast<int>(id) << " to position: " << pos << std::endl;
        motors[id].move_to_pos(pos);
    }

    double read_motors(const uint8_t id) const
    {
        //doesnt work yet
        std::cout << "reading motor: " << id << " position" << std::endl;
        return motors[id].get_actual_pos();
    }

    rclcpp::Subscription<robot_controller_interfaces::msg::ServoPoses>::SharedPtr subscription_;
    uint8_t numOfMotors = 5;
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
