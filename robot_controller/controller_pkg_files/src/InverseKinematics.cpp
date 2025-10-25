#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.h"
#include "robot_controller_interfaces/msg/servo_poses.hpp"
#include <chrono>
#include <memory>
#include <functional>

using namespace std::chrono_literals;

class InverseKinematics : public rclcpp::Node
{
public:
    InverseKinematics()
    : Node("InverseKinematics"), count_(0)
    {
        publisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);
        timer_ = this->create_wall_timer(
            500ms, std::bind(&InverseKinematics::timer_callback, this));
        subscription_ = this->create_subscription<robot_controller_interfaces::msg::ServoPoses>(
      "/arm_pos", 10, std::bind(&InverseKinematics::topic_callback, this, _1));
    }
private:
    void timer_callback()
    {
        auto message = robot_controller_interfaces::msg::ServoPoses();
        //do calculations
        publisher_->publish(message);
    }
    rclcpp::TimerBase::SharedPtr timer_;
    rclcpp::Publisher<robot_controller_interfaces::msg::ServoPoses>::SharedPtr publisher_;
    size_t count;
    void topic_callback(const robot_controller_interfaces::msg::ServoPoses::SharedPtr & msg) const
    {
        //receive arm position
    }
    rclcpp::Subscription<robot_controller_interfaces::msg::ServoPoses>::SharedPtr subscription_;
};

int main(int argc, char **argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<InverseKinematics>());
    rclcpp::shutdown();
    return 0;
}

