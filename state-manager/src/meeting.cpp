#include "headers/meeting.hpp"

#ifdef USE_TIME_FOR_MEETINGID
#include <chrono>
#include <iomanip>

// More intentional approach, but assumes that no two meetings are created in the same microsecond
std::string toBase32(uint64_t val) {
    const char base32Chars[] = "0123456789abcdefghijklmnopqrstuv";
    std::string result;
    do {
        result = base32Chars[val % 32] + result;
        val /= 32;
    } while (val > 0);
    return result;
}
std::string generateID() {     
    auto now = std::chrono::system_clock::now();
    auto now_micros = std::chrono::duration_cast<std::chrono::microseconds>(now.time_since_epoch()).count();
    return toBase32(now_micros);
}

#else
#include <random>

std::string generateID() {
    const std::string characters = "0123456789abcdefghijklmnopqrstuvwxyz";
    std::random_device rand;
    std::mt19937 generator(rand()); 
    std::uniform_int_distribution<> distribution(0, characters.size() - 1);
    std::string newMeetingid;
    for (size_t i = 0; i < MEETINGID_LEN; ++i) {
        newMeetingid += characters[distribution(generator)];
    }
    return newMeetingid;
}

#endif

Meeting::Meeting(User* host) :
listUsers(1, host), status(offline) {
    // Precond: generated meetingid is unique
    meetingid = generateID();
    hostid = host->getUid();
}

Meeting::Meeting(User* host, std::string meetingid) :
meetingid(meetingid), listUsers(1, host), status(offline) {
    hostid = host->getUid();
}

Meeting::~Meeting() {
    listUsers.clear();
    // TODO: implement destructor
}

/* returns 0 on success */
int8_t 
Meeting::start() {  
    // TODO: NOTIFY USERS AND INITIALIZE MEETING CONNECTIONS
    status = online;
    return 0;
}

std::string
Meeting::getMeetingid() {
    return meetingid;
}

std::string
Meeting::getHostid() {
    return hostid;
}

int8_t
Meeting::getUids(std::vector<std::string>& listUids) {
    int count = 0;
    listUids.clear();
    for (User* user : listUsers) {
        listUids.push_back(user->getUid());
        count++;
    }
    return count;
}

enum Status
Meeting::getStatus() {
    return status;
}

std::string 
Meeting::setHost(std::string newHostid) {
    std::string oldHostid;
    hostid = newHostid;
    return oldHostid;
}

int8_t
Meeting::addUser(User* userp) {
    if (isInMeeting(userp->getUid()) >= 0) {
        return -1;
    }
    listUsers.push_back(userp);
    return 0;
}

int8_t
Meeting::rmUser(User* userp) {
    return rmUser(userp->getUid());
}

int8_t
Meeting::rmUser(std::string uid) {
    int position = isInMeeting(uid);
    if (position >= 0) {
        listUsers.erase(listUsers.begin() + position);  
    }
    return 0;
}

/* returns position in listUser, -1 if not found */
int
Meeting::isInMeeting(std::string uid) { 
    int position = 0;
    for (User* user : listUsers) {
        if (uid.compare(user->getUid()) == 0) {
            return true;
        }
        position++;
    }
    return -1;
}