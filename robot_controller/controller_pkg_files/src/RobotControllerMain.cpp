#include "CorelinkInterface.h"
#include "RosInterface.h"
#include "InverseKinematicsNode.py"

int main(int argc, char * argv[])
{
    rclcpp::init(argc, argv);

    auto node = std::make_shared<RosInterface>();

    std::cout << "Program running ..." << std::endl;

    CorelinkInterface controlData(node);
    controlData.createControlChannel();   

    rclcpp::spin(node);

    controlData.disconnectControlChannel();
    rclcpp::shutdown();
    std::cout << "Exiting\n";
    return 0;
}
