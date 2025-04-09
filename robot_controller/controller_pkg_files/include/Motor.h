#ifndef MOTOR_H
#define MOTOR_H

#include <iostream>
#include <SerialMotorCommunicator.h>

class Motor
{
public:
    Motor(uint8_t id, SerialMotorCommunicator& serialMotorCommunicator);

    void move_to_pos(float pos);

    uint8_t get_id() const;
    float get_pos() const;

private:
    uint8_t ID;
    SerialMotorCommunicator& serialMotorCommunicator;
    float position;  
};

#endif