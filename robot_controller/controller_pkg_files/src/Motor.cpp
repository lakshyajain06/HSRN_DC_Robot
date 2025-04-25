#include <iostream>
#include "Motor.h"

using namespace std;

Motor::Motor(uint8_t id, SerialMotorCommunicator& serialMotorCommunicator, float maxPos, float minPos, float startPos)
    : ID(id), serialMotorCommunicator(serialMotorCommunicator), maxPos(maxPos), minPos(minPos), position(startPos)
{
    cout << "Motor " << ID << " initialized." << endl;
}

void Motor::move_to_pos(float pos)
{
    if (pos < minPos || pos > maxPos)
    {
        cout << "Invalid position. Position must be between 0 and 270." << endl;
        return;
    }

    position = pos;
    int pulsePos = static_cast<int>(pos * 100 / 27); // Convert position to pulse value
    serialMotorCommunicator.sendMoveMotorCommand(ID, pulsePos, 0); // Send command to move motor
    cout << "Motor position set to." << pos << endl;
}

void Motor::move_to_pos_time(float pos, int time)
{
    if (pos < minPos || pos > maxPos)
    {
        cout << "Invalid position. Position must be between 0 and 270." << endl;
        return;
    }

    position = pos;
    int pulsePos = static_cast<int>(pos * 100 / 27); // Convert position to pulse value
    serialMotorCommunicator.sendMoveMotorCommand(ID, pulsePos, time); // Send command to move motor
    cout << "Motor position set to." << pos << endl;
}

double Motor::get_actual_pos() const
{
    int pulsePos = serialMotorCommunicator.readMotorCommand(ID); // Get the actual position from the motor
    double tempPosition = static_cast<float>(pulsePos) * 27 / 100; // Convert pulse value back to position
    cout << "Motor " << ID << " actual position is " << tempPosition << endl;
    return tempPosition;
}

uint8_t Motor::get_id() const
{
    cout << "Motor ID is " << ID << endl;
    return ID;
}

float Motor::get_pos() const
{
    cout << "Motor " << ID << " position is " << position << endl;
    return position;
}
