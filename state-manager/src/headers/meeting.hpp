#ifndef MEETING_HPP
#define MEETING_HPP

#include "constants.hpp"
#include "user.hpp"

#include <string>
#include <vector>

enum Status {
    offline,
    online,
    suspended
};

class Meeting {
    
public:
    Meeting(User* host);
    Meeting(User* host, std::string meetingid);
    int8_t start();
    int8_t end();

    std::string getMeetingid();
    std::string getHostid();
    int8_t getUids(std::vector<std::string>& listUids);
    enum Status getStatus();

    std::string setHost(std::string newHostid);
    int8_t addUser(User* userp);
    int8_t rmUser(User* userp);
    int8_t rmUser(std::string uid);

    int isInMeeting(std::string uid);   

    ~Meeting();

private:
    std::string meetingid;
    // Note: hostid instead of user* assumes no change in hostid in the life of the meeting
    std::string hostid;     
    std::vector<User*> listUsers;
    enum Status status;
};

#endif