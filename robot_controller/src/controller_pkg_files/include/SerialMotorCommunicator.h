#ifndef SERIAL_MOTOR_COMMUNICATOR_H
#define SERIAL_MOTOR_COMMUNICATOR_H

#include <libserial/SerialPort.h>
#include <vector>
#include <iostream>
#include <thread>
#include <chrono>

class SerialMotorCommunicator
{
public:
    SerialMotorCommunicator(const std::string& portName, int baudRate);
    ~SerialMotorCommunicator();

    void sendMoveMotorCommand(uint8_t motorId, int position, int time);
    int readMotorCommand(uint8_t motorId);

private:
    LibSerial::SerialPort serialPort;
};

#endif