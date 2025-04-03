#include <iostream>

class Motor
{
public:
    Motor(uint8_t id);

    void move_to_pos(float pos);

    uint8_t get_id() const;
    float get_pos() const;

private:
    uint8_t ID;
    float position;  
};