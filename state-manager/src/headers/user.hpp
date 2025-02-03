#ifndef USER_HPP
#define USER_HPP

#include "constants.hpp"
#include <string>
#include <vector>

enum Role {
    admin,
    robot,
    user
};

class User {

public:
    User(std::string uid, enum Role role, std::string password = "");

    int8_t auth(std::string password);
    std::string getUid();
    std::string getReceiverID();
    enum Role getRole();

    int8_t setUid(std::string newUid);
    int8_t setPassword(std::string oldPassword, std::string newPassword);
    int8_t addMeeting(std::string meetingid);
    int8_t rmMeeting(std::string meetingid);

    ~User();

private:
    std::string uid;
    enum Role role;
    std::string password;
    std::string receiverID; // does nothing for now
    std::vector<std::string> listMeetingids;
};

#endif