#ifndef AUDIOCAPTURETCP_H
#define AUDIOCAPTURETCP_H

#include <vector>
#include <string>
#include <atomic>
#include <thread>
#include <functional>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>

class AudioCaptureTCP 
{
public:
    AudioCaptureTCP();
    ~AudioCaptureTCP();

    // Initialize TCP audio capture
    bool init(const std::string& host = "host.docker.internal", 
              unsigned int port = 8081,
              unsigned int sampleRate = 48000,
              unsigned int channels = 1);

    // Start capturing with callback
    bool start(std::function<void(const std::vector<int16_t>&)> callback);

    // Stop capturing
    void stop();

    // Check if currently capturing
    bool isCapturing() const { return capturing_.load(); }

    // Get configuration
    unsigned int getSampleRate() const { return sampleRate_; }
    unsigned int getChannels() const { return channels_; }

    std::vector<int16_t> read_blocking();

private:
    void captureLoop();

    std::string host_;
    unsigned int port_;
    int sockfd_;
    unsigned int sampleRate_;
    unsigned int channels_;
    unsigned int framesPerPeriod_;
    
    std::atomic<bool> capturing_;
    std::thread captureThread_;
    std::function<void(const std::vector<int16_t>&)> callback_;

    bool initialized_;
};

#endif
