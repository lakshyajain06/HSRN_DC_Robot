#include <stdint.h>
#include <iostream>
#include <cstring>
#include <chrono>
#include <thread>
#include <math.h>

#include "headers/MLX90640_API.h"

#include <rclcpp/rclcpp.hpp>
#include <sensor_msgs/msg/image.hpp>

using namespace std::chrono_literals;

#define MLX_I2C_ADDR 0x33
#define SENSOR_W 32
#define SENSOR_H 24

// Frame rate settings
#define FPS 8
#define FRAME_TIME_MICROS (1000000 / FPS)
#define OFFSET_MICROS 850

uint32_t pixels[SENSOR_W * SENSOR_H];

void false_colour_pixel(int x, int y, double v)
{
    const int NUM_COLORS = 7;
    static float color[NUM_COLORS][3] = {
        {0, 0, 0},
        {0, 0, 1},
        {0, 1, 0},
        {1, 1, 0},
        {1, 0, 0},
        {1, 0, 1},
        {1, 1, 1}};

    int idx1, idx2;
    float fract = 0;
    float vmin = 5.0;
    float vmax = 50.0;

    v = (v - vmin) / (vmax - vmin);

    if (v <= 0)
        idx1 = idx2 = 0;
    else if (v >= 1)
        idx1 = idx2 = NUM_COLORS - 1;
    else
    {
        v *= (NUM_COLORS - 1);
        idx1 = floor(v);
        idx2 = idx1 + 1;
        fract = v - idx1;
    }

    int r = ((color[idx2][0] - color[idx1][0]) * fract + color[idx1][0]) * 255;
    int g = ((color[idx2][1] - color[idx1][1]) * fract + color[idx1][1]) * 255;
    int b = ((color[idx2][2] - color[idx1][2]) * fract + color[idx1][2]) * 255;

    int offset = y * SENSOR_W + x;
    pixels[offset] = (b << 16) | (g << 8) | (r << 0);
}

int main(int argc, char **argv)
{
    rclcpp::init(argc, argv);

    auto node = rclcpp::Node::make_shared("mlx90640_publisher");
    auto pub = node->create_publisher<sensor_msgs::msg::Image>("/mlx90640/image_rgb", 10);

    // MLX90640 buffers
    uint16_t eeMLX90640[832];
    uint16_t frame[834];
    float mlx90640To[SENSOR_W * SENSOR_H];
    float eTa;
    float emissivity = 1;

    paramsMLX90640 mlx90640;

    // MLX Setup
    MLX90640_SetDeviceMode(MLX_I2C_ADDR, 0);
    MLX90640_SetSubPageRepeat(MLX_I2C_ADDR, 0);

    switch (FPS)
    {
    case 1:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b001);
        break;
    case 2:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b010);
        break;
    case 4:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b011);
        break;
    case 8:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b100);
        break;
    case 16:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b101);
        break;
    case 32:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b110);
        break;
    case 64:
        MLX90640_SetRefreshRate(MLX_I2C_ADDR, 0b111);
        break;
    default:
        std::cout << "Unsupported FPS" << std::endl;
        return 1;
    }

    MLX90640_SetChessMode(MLX_I2C_ADDR);
    MLX90640_DumpEE(MLX_I2C_ADDR, eeMLX90640);
    MLX90640_ExtractParameters(eeMLX90640, &mlx90640);

    std::cout << "MLX90640 RGB Publisher started." << std::endl;

    auto frame_delay = std::chrono::microseconds(FRAME_TIME_MICROS + OFFSET_MICROS);

    while (rclcpp::ok())
    {
        MLX90640_GetFrameData(MLX_I2C_ADDR, frame);

        eTa = MLX90640_GetTa(frame, &mlx90640);
        MLX90640_CalculateTo(frame, &mlx90640, emissivity, eTa, mlx90640To);

        // Bad pixel corrections
        MLX90640_BadPixelsCorrection(mlx90640.brokenPixels, mlx90640To, 1, &mlx90640);
        MLX90640_BadPixelsCorrection(mlx90640.outlierPixels, mlx90640To, 1, &mlx90640);

        // Convert to RGB false colour
        for (int y = 0; y < SENSOR_H; y++)
        {
            for (int x = 0; x < SENSOR_W; x++)
            {
                false_colour_pixel(x, y, mlx90640To[y * SENSOR_W + x]);
            }
        }

        // Build ROS message
        sensor_msgs::msg::Image msg;
        msg.header.stamp = node->now();
        msg.header.frame_id = "mlx90640_frame";
        msg.height = SENSOR_H;
        msg.width = SENSOR_W;
        msg.encoding = "rgb8";
        msg.is_bigendian = false;
        msg.step = SENSOR_W * 3;
        msg.data.resize(SENSOR_W * SENSOR_H * 3);

        for (int i = 0; i < SENSOR_W * SENSOR_H; i++)
        {
            uint32_t p = pixels[i];
            msg.data[i * 3 + 0] = p & 0xFF;         // R
            msg.data[i * 3 + 1] = (p >> 8) & 0xFF;  // G
            msg.data[i * 3 + 2] = (p >> 16) & 0xFF; // B
        }

        pub->publish(msg);
        rclcpp::spin_some(node);

        std::this_thread::sleep_for(frame_delay);
    }

    rclcpp::shutdown();
    return 0;
}
