#include <rclcpp/rclcpp.hpp>
#include <sensor_msgs/msg/image.hpp>
#include <sensor_msgs/image_encodings.hpp>

#include <cv_bridge/cv_bridge.h>
#include <opencv2/highgui.hpp>
#include <opencv2/imgproc.hpp>

class Mlx90640Receiver : public rclcpp::Node
{
public:
    Mlx90640Receiver()
        : Node("mlx90640_receiver")
    {
        sub_ = this->create_subscription<sensor_msgs::msg::Image>(
            "/mlx90640/image_rgb",
            10,
            std::bind(&Mlx90640Receiver::imageCallback, this, std::placeholders::_1));

        cv::namedWindow("MLX90640 RGB", cv::WINDOW_AUTOSIZE);
        RCLCPP_INFO(this->get_logger(), "MLX90640 Receiver started, listening on /mlx90640/image_rgb");
    }

    ~Mlx90640Receiver()
    {
        cv::destroyAllWindows();
    }

private:
    void imageCallback(const sensor_msgs::msg::Image::SharedPtr msg)
    {
        try
        {
            // Our publisher uses encoding "rgb8"
            cv_bridge::CvImageConstPtr cv_ptr =
                cv_bridge::toCvShare(msg, sensor_msgs::image_encodings::RGB8);

            // OpenCV expects BGR for normal display; convert RGB -> BGR
            cv::Mat bgr;
            cv::cvtColor(cv_ptr->image, bgr, cv::COLOR_RGB2BGR);

            cv::imshow("MLX90640 RGB", bgr);
            // waitKey(1) is needed to keep the window responsive
            cv::waitKey(1);

            RCLCPP_DEBUG(this->get_logger(),
                         "Got image %dx%d", msg->width, msg->height);
        }
        catch (cv_bridge::Exception &e)
        {
            RCLCPP_ERROR(this->get_logger(), "cv_bridge exception: %s", e.what());
        }
    }

    rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr sub_;
};

int main(int argc, char **argv)
{
    rclcpp::init(argc, argv);
    auto node = std::make_shared<Mlx90640Receiver>();
    rclcpp::spin(node);
    rclcpp::shutdown();
    return 0;
}
