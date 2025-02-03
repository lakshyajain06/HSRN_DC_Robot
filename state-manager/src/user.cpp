#include "headers/user.hpp"
#include <algorithm>
#include <assert.h>

User::User(std::string uid, enum Role role, std::string password) :
uid(uid), role(role), password(password), listMeetingids() {
    assert(!uid.empty() && uid.length() <= MAX_UID_LEN);  // TODO: throw exception instead
    receiverID = "";
}

User::~User() {
    // TODO: Implement destructor
}

int8_t
User::auth(std::string password) {
    if (password.compare(this->password) == 0) {
        return 0;
    }
    return -1;
}

std::string
User::getUid() {
    return uid;
}

std::string
User::getReceiverID() {
    return receiverID;
}

enum Role
User::getRole() {
    return role;
}

int8_t
User::setUid(std::string newUid) {
    if (newUid.empty() || newUid.length() > MAX_UID_LEN) {
        return -1;
    }
    uid = newUid;
    return 0;
}

int8_t
User::setPassword(std::string oldPassword, std::string newPassword) {
    if (auth(oldPassword) == 0) {
        password = newPassword;
        return 0;
    }
    return -1;
}

int8_t
User::addMeeting(std::string meetingid) {
    listMeetingids.push_back(meetingid);
    return 0;
}

int8_t
User::rmMeeting(std::string meetingid) {
    for (auto it = listMeetingids.begin(); it != listMeetingids.end(); it++) {
        if (*it == meetingid) {
            listMeetingids.erase(it);
        }
    }
    return 0; // Success even if meetingid not found
}

