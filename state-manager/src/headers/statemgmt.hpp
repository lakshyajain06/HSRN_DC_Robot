#ifndef STATEMGMT_HPP
#define STATEMGMT_HPP

#include "meeting.hpp"
#include "user.hpp"
#include <cstdint>
#include <string>
#include <mutex>

class StateManager {
    
public:
    StateManager();

    int8_t createUser(std::string uid, enum Role role = user);
    int8_t deleteUser(std::string uid);

    int8_t createMeeting(std::string hostid);
    int8_t deleteMeeting(std::string meetingid);

    int8_t joinMeeting(std::string uid, std::string meetingid);
    int8_t leaveMeeting(std::string uid, std::string meetingid);

    ~StateManager();

private:
    std::vector<User> listAllUsers = {};
    std::vector<Meeting> listAllMeetings = {};
    // follow strict locking order to avoid deadlocks
    std::mutex meeting_mtx;
    std::mutex user_mtx;

    int findUser(std::string uid);
    int findMeeting(std::string meetingid);
};

#endif