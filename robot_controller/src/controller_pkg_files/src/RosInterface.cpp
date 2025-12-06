#include "RosInterface.h"

RosInterface::RosInterface() : Node("create3_controller", rclcpp::NodeOptions().use_intra_process_comms(true)) 
{
    corelink_.setRosInterfacePointer(this);
    corelink_.createControlChannel();

    std::cout << "Setting up video sender..." << std::endl;
    corelink_.createVideoSender();

    std::cout << "Setting up thermal sender..." << std::endl;
    corelink_.createThermalSender();

    navPublisher_ = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    motorPublisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);

    cameraSubscriber_ = this->create_subscription<sensor_msgs::msg::Image>(
        "cam_data",
        rclcpp::SensorDataQoS(),
        std::bind(&RosInterface::camera_subscribe_callback, this, std::placeholders::_1));

    thermalSubscriber_ = this->create_subscription<sensor_msgs::msg::Image>(
        "thermal_data",
        rclcpp::SensorDataQoS(),
        std::bind(&RosInterface::thermal_subscribe_callback, this, std::placeholders::_1));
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

void RosInterface::camera_subscribe_callback(sensor_msgs::msg::Image::ConstSharedPtr msg)
{
    cv::Mat cv_mat(
          msg->height, msg->width,
          encoding2mat_type(msg->encoding),
          const_cast<unsigned char *>(msg->data.data()));

    corelink_.sendVideoFrame(cv_mat);
}


void RosInterface::thermal_subscribe_callback(sensor_msgs::msg::Image::ConstSharedPtr msg)
{
    cv::Mat cv_mat(
          msg->height, msg->width,
          encoding2mat_type(msg->encoding),
          const_cast<unsigned char *>(msg->data.data()));

    corelink_.sendThermalVideoFrame(cv_mat);
}
