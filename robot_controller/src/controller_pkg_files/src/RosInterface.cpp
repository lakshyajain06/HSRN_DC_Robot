#include "RosInterface.h"

#include <opencv2/imgproc.hpp>

RosInterface::RosInterface() : Node("create3_controller", rclcpp::NodeOptions().use_intra_process_comms(true)) 
{
    corelink_.setRosInterfacePointer(this);
    std::cout << "Connecting Corelink (thermal sender registers after auth; stream type: thermal-image)..." << std::endl;
    corelink_.createControlChannel();

    navPublisher_ = this->create_publisher<geometry_msgs::msg::Twist>("/cmd_vel", 10);
    motorPublisher_ = this->create_publisher<robot_controller_interfaces::msg::ServoPoses>("/motor_data", 10);

    thermalSubscriber_ = this->create_subscription<sensor_msgs::msg::Image>(
        "/thermal_cam_data",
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

void RosInterface::thermal_subscribe_callback(sensor_msgs::msg::Image::ConstSharedPtr msg)
{
    if (msg->encoding != "32FC1" || msg->data.size() < static_cast<size_t>(msg->height * msg->step)) {
        std::cerr << "thermal_subscribe_callback: expected 32FC1 thermal image\n";
        return;
    }

    const cv::Mat thermal(static_cast<int>(msg->height), static_cast<int>(msg->width), CV_32FC1,
                          const_cast<float *>(reinterpret_cast<const float *>(msg->data.data())));

    cv::Mat norm8;
    cv::normalize(thermal, norm8, 0, 255, cv::NORM_MINMAX, CV_8UC1);

    cv::Mat color_bgr;
    cv::applyColorMap(norm8, color_bgr, cv::COLORMAP_INFERNO);

    corelink_.sendThermalFrame(color_bgr);
}