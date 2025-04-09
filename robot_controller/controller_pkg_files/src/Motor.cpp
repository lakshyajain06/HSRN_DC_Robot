#include <iostream>
#include "Motor.h"

using namespace std;

Motor::Motor(uint8_t id, SerialMotorCommunicator& serialMotorCommunicator) 
: ID(id), serialMotorCommunicator(serialMotorCommunicator), position(0.0)
{
    cout << "Motor " << ID << " initialized." << endl;
}

void Motor::move_to_pos(float pos)
{
    if (pos < 0 || pos > 270)
    {
        cout << "Invalid position. Position must be between 0 and 270." << endl;
        return;
    }

    position = pos;
    int pulsePos = static_cast<int>(pos * 100 / 27); // Convert position to pulse value
    serialMotorCommunicator.sendMoveMotorCommand(ID, pulsePos, 500); // Send command to move motor
    cout << "Motor position set to." << pos << endl;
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
