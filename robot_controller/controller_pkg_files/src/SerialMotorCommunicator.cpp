#include "SerialMotorCommunicator.h"

SerialMotorCommunicator::SerialMotorCommunicator(const std::string& portName, int baudRate)
{
    serialPort.Open(portName);
    if (baudRate == 9600)
    {
        serialPort.SetBaudRate(LibSerial::BaudRate::BAUD_9600);
    }
    else
    {
        std::cerr << "Invalid BAUD RATE as of yet" << std::endl;
    }
}

SerialMotorCommunicator::~SerialMotorCommunicator()
{
    serialPort.Close();
}

void SerialMotorCommunicator::sendMoveMotorCommand(uint8_t motorId, int position, int time = 500)
{
    // LibSerial::DataBuffer buffer(10, 0xFF); // header

    LibSerial::DataBuffer buffer;
    buffer.push_back(0x55);
    buffer.push_back(0x55);

    buffer.push_back(0x08); // length of buffer (num servos * 3 + 5)
    buffer.push_back(0x03); // command (move motor)
    buffer.push_back(0x01); // num servos
    
    buffer.push_back(0xff & time); // time (lower byte)
    buffer.push_back(0xFF & (time >> 8)); // time (upper byte)
    buffer.push_back(motorId); // motor ID
    buffer.push_back(0xFF & position); // position (lower byte)
    buffer.push_back(0xFF & (position >> 8)); // position (upper byte)

    serialPort.Write(buffer);
}
