#ifndef MOTOR_H
#define MOTOR_H

#include <iostream>
#include <SerialMotorCommunicator.h>

class Motor
{
public:
    Motor(uint8_t id, SerialMotorCommunicator& serialMotorCommunicator, float maxPos, float minPos, float startPos);

    void move_to_pos(float pos);
    void move_to_pos_time(float pos, int time);

    double get_actual_pos() const;

    uint8_t get_id() const;
    float get_pos() const;

private:
    uint8_t ID;
    SerialMotorCommunicator& serialMotorCommunicator;
    float position;
    float maxPos;
    float minPos;
};

#endif