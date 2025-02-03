#include "headers/statemgmt.hpp"
#include <stdexcept>
#include <iostream>

StateManager::StateManager() :
listAllUsers(), listAllMeetings(), meeting_mtx(), user_mtx() {
}

StateManager::~StateManager() 
{
    listAllUsers.clear();
    listAllMeetings.clear();
}

int8_t
StateManager::createUser(std::string uid, enum Role role)   // role defaults to user
{
    const std::lock_guard<std::mutex> lock_u(user_mtx);

    if (uid.empty() || uid.length() > MAX_UID_LEN) {
        throw std::invalid_argument("uid must be between 1 and " + std::to_string(MAX_UID_LEN) + " characters");
    }
    if (findUser(uid) >= 0) {
        return -1;
    }
    try {
        listAllUsers.push_back(User(uid, role));
    } catch (std::exception& e) {
        std::cerr << "Error creating user " << uid << ": " << e.what() << std::endl;
        return -1;
    }
    return 0;
}

int8_t
StateManager::deleteUser(std::string uid) 
{
    const std::lock_guard<std::mutex> lock_u(user_mtx);

    int position = findUser(uid);
    if (position >= 0) {
        listAllUsers.erase(listAllUsers.begin() + position);  
    }
    return 0;
}

/* PRIVATE findUser() -- Calling function must hold user_mtx
 * returns position in listAllUsers, -1 if not found 
 * not thread-safe to prevent recursive complexity
 */
int
StateManager::findUser(std::string uid) 
{
    int position = 0;
    for (User user : listAllUsers) {
        if (uid.compare(user.getUid()) == 0) {
            return position;
        }
        position++;
    }
    return -1;
}

int8_t
StateManager::createMeeting(std::string hostid) 
{
    const std::lock_guard<std::mutex> lock_m(meeting_mtx);
    const std::lock_guard<std::mutex> lock_u(user_mtx);

    int position = findUser(hostid);
    if (position < 0) {
        return -1;
    }
    User* host = &listAllUsers[position];
    listAllMeetings.push_back(Meeting(host));

    return 0;
}

int8_t
StateManager::deleteMeeting(std::string meetingid) 
{
    const std::lock_guard<std::mutex> lock_m(meeting_mtx);

    int position = findMeeting(meetingid);
    if (position >= 0) {
        listAllMeetings.erase(listAllMeetings.begin() + position);  
    }
    return 0;
}

/* PRIVATE findMeeting() -- Calling function must hold meeting_mtx
 * returns position in listAllUsers, -1 if not found 
 * not thread-safe to prevent recursive complexity
 */

int
StateManager::findMeeting(std::string meetingid) 
{
    const std::lock_guard<std::mutex> lock_m(meeting_mtx);

    int position = 0;
    for (Meeting meeting : listAllMeetings) {
        if (meetingid.compare(meeting.getMeetingid()) == 0) {
            return position;
        }
        position++;
    }
    return -1;
}

int8_t
StateManager::joinMeeting(std::string uid, std::string meetingid) 
{
    const std::lock_guard<std::mutex> lock_m(meeting_mtx);
    const std::lock_guard<std::mutex> lock_u(user_mtx);

    int userPosition = findUser(uid);
    User* user = &listAllUsers[userPosition];
    int meetingPosition = findMeeting(meetingid);
    Meeting* meeting = &listAllMeetings[meetingPosition];

    if (userPosition < 0 || meetingPosition < 0) {
        return -1;
    }
    if (meeting->getStatus() == offline) {
        std::cerr << "Meeting is offline." << std::endl;
        return -1;
    }

    meeting->addUser(user);
    user->addMeeting(meeting->getMeetingid());
    return 0;
}

int8_t
StateManager::leaveMeeting(std::string uid, std::string meetingid) 
{
    const std::lock_guard<std::mutex> lock_m(meeting_mtx);
    const std::lock_guard<std::mutex> lock_u(user_mtx);

    int userPosition = findUser(uid);
    User* user = &listAllUsers[userPosition];
    int meetingPosition = findMeeting(meetingid);
    Meeting* meeting = &listAllMeetings[meetingPosition];

    if (userPosition < 0 || meetingPosition < 0) {
        return -1;
    }
    meeting->rmUser(user);
    user->rmMeeting(meeting->getMeetingid());
    return 0;
}