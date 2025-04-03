#include <iostream>
#include "Motor.h"

using namespace std;

Motor::Motor(uint8_t id) : ID(id), position(0.0)
{
    cout << "Motor " << ID << " initialized." << endl;
}

void Motor::move_to_pos(float pos)
{
    position = pos;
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
