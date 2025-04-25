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

int SerialMotorCommunicator::readMotorCommand(uint8_t motorId)
{
    // LibSerial::DataBuffer buffer(10, 0xFF); // header

    LibSerial::DataBuffer buffer;
    buffer.push_back(0x55);
    buffer.push_back(0x55);

    buffer.push_back(0x04); // length of buffer (num servos * 3 + 5)
    buffer.push_back(0x15); // command (read motor)
    buffer.push_back(0x01); // num servos

    buffer.push_back(motorId); // motor ID

    serialPort.Write(buffer);

    std::vector<uint8_t> data;
    uint8_t currByte = 0;

    serialPort.ReadByte(currByte, 20); //read one byte if it comes in 5 miliseconds
    
    if (currByte == 0x55)
    {
        data.push_back(currByte);
        for (size_t i = 0; i < 7; ++i)
        {
            serialPort.ReadByte(currByte);
            data.push_back(currByte);
        }
        std::cout << std::endl;
    }
    else
    {
        std::cerr << "No data received" << std::endl;
    }
    
    if (data[3] == 0x15)
    {
        return 0xffff & (data[6] | (0xff00 & (data[7] << 8)));
    }
    else
    {
        std::cout << "Reading wrong command" << std::endl;
        return -1;
    }    
}
