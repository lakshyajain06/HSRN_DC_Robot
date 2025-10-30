#include "InverseKinematics.h"


InverseKinematics() : Node("InverseKinematics"), count_(0)
{
   publisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);
   subscription_ = this->create_subscription<robot_controller_interfaces::msg::ServoPoses>(
      "/arm_pos", 10, std::bind(&InverseKinematics::topic_callback, this, _1));
}

void InverseKinematics::publishMotorData()
{
    auto message = robot_controller_interfaces::msg::ServoPoses();
    //do calculations
    publisher_->publish(message);
}

void topic_callback(const robot_controller_interfaces::msg::ServoPoses::SharedPtr & msg) const
{
    //print message
    std::cout << msg->header.frame_id << std::endl;
}

int main(int argc, char **argv[])
{
    rclcpp::init(argc, argv);
    rclcpp::spin(std::make_shared<InverseKinematics>());
    rclcpp::shutdown();
    return 0;
}

