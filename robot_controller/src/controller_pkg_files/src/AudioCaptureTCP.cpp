#include "AudioCaptureTCP.h"
#include <iostream>
#include <cstring>
#include <netdb.h>
#include <errno.h>

AudioCaptureTCP::AudioCaptureTCP()
    : sockfd_(-1)
    , sampleRate_(48000)
    , channels_(1)
    , framesPerPeriod_(960)  // 20ms at 48kHz
    , capturing_(false)
    , initialized_(false)
{
}

AudioCaptureTCP::~AudioCaptureTCP()
{
    stop();
    if (sockfd_ >= 0) {
        close(sockfd_);
        sockfd_ = -1;
    }
}

bool AudioCaptureTCP::init(const std::string& host, 
                           unsigned int port,
                           unsigned int sampleRate,
                           unsigned int channels)
{
    if (initialized_) {
        std::cerr << "AudioCaptureTCP already initialized\n";
        return false;
    }

    host_ = host;
    port_ = port;
    sampleRate_ = sampleRate;
    channels_ = channels;
    
    // Connect to TCP audio stream
    sockfd_ = socket(AF_INET, SOCK_STREAM, 0);
    if (sockfd_ < 0) {
        std::cerr << "Failed to create socket: " << strerror(errno) << "\n";
        return false;
    }

    // Resolve hostname
    struct hostent* server = gethostbyname(host_.c_str());
    if (server == nullptr) {
        std::cerr << "Failed to resolve host: " << host_ << "\n";
        close(sockfd_);
        sockfd_ = -1;
        return false;
    }

    // Connect to server
    struct sockaddr_in serv_addr;
    memset(&serv_addr, 0, sizeof(serv_addr));
    serv_addr.sin_family = AF_INET;
    memcpy(&serv_addr.sin_addr.s_addr, server->h_addr, server->h_length);
    serv_addr.sin_port = htons(port_);

    std::cout << "Connecting to TCP audio stream at " << host_ << ":" << port_ << "...\n";
    
    if (connect(sockfd_, (struct sockaddr*)&serv_addr, sizeof(serv_addr)) < 0) {
        std::cerr << "Failed to connect to audio stream: " << strerror(errno) << "\n";
        std::cerr << "Make sure ffmpeg is running on the host with:\n";
        std::cerr << "  ffmpeg -f avfoundation -i \":0\" -f s16le -ar 48000 -ac 1 tcp://0.0.0.0:8081?listen=1\n";
        close(sockfd_);
        sockfd_ = -1;
        return false;
    }

    std::cout << "TCP audio capture initialized:\n"
              << "  Host: " << host_ << "\n"
              << "  Port: " << port_ << "\n"
              << "  Sample rate: " << sampleRate_ << " Hz\n"
              << "  Channels: " << channels_ << "\n"
              << "  Frames per period: " << framesPerPeriod_ << "\n";

    initialized_ = true;
    return true;
}

/*
bool AudioCaptureTCP::start(std::function<void(const std::vector<int16_t>&)> callback)
{
    if (!initialized_) {
        std::cerr << "AudioCaptureTCP not initialized\n";
        return false;
    }

    if (capturing_.load()) {
        std::cerr << "AudioCaptureTCP already running\n";
        return false;
    }

    callback_ = callback;
    capturing_.store(true);

    captureThread_ = std::thread(&AudioCaptureTCP::captureLoop, this);

    return true;
}*/

void AudioCaptureTCP::stop()
{
    if (sockfd_ >= 0) {
        shutdown(sockfd_, SHUT_RDWR);
        close(sockfd_);
        sockfd_ = -1;
    }
    initialized_ = false;
    std::cout << "TCP audio capture stopped\n";
}

void AudioCaptureTCP::captureLoop()
{
    std::cout << "TCP audio capture thread started\n";

    // Buffer to hold audio samples (frames * channels)
    std::vector<int16_t> buffer(framesPerPeriod_ * channels_);
    size_t bytesToRead = buffer.size() * sizeof(int16_t);

    int errorCount = 0;
    const int maxErrors = 10;

    while (capturing_.load()) {
        // Read audio samples from TCP stream
        ssize_t totalBytesRead = 0;
        
        while (totalBytesRead < (ssize_t)bytesToRead && capturing_.load()) {
            ssize_t bytesRead = recv(sockfd_, 
                                     ((char*)buffer.data()) + totalBytesRead,
                                     bytesToRead - totalBytesRead,
                                     0);

            if (bytesRead < 0) {
                if (errno == EINTR) {
                    continue;  // Interrupted, retry
                }
                std::cerr << "Error reading from TCP stream: " << strerror(errno) << "\n";
                errorCount++;
                break;
            } else if (bytesRead == 0) {
                std::cerr << "TCP connection closed by host\n";
                capturing_.store(false);
                break;
            } else {
                totalBytesRead += bytesRead;
                errorCount = 0;  // Reset on successful read
            }
        }

        if (totalBytesRead == (ssize_t)bytesToRead && callback_) {
            callback_(buffer);
        }

        if (errorCount >= maxErrors) {
            std::cerr << "Too many TCP audio errors, stopping\n";
            capturing_.store(false);
            break;
        }
    }

    std::cout << "TCP audio capture thread stopped\n";
}

std::vector<int16_t> AudioCaptureTCP::read_blocking()
{
    if (!initialized_ || sockfd_ < 0) {
        return {};
    }

    std::vector<int16_t> buffer(framesPerPeriod_ * channels_);
    size_t bytesToRead = buffer.size() * sizeof(int16_t);
    ssize_t totalBytesRead = 0;

    while (totalBytesRead < (ssize_t)bytesToRead) {
        ssize_t bytesRead = recv(sockfd_,
                                 ((char*)buffer.data()) + totalBytesRead,
                                 bytesToRead - totalBytesRead,
                                 0);

        if (bytesRead < 0) {
          	std::cerr << "Stopped or failure.";
            return {};
        }
        else if (bytesRead == 0) {
            std::cerr << "TCP connection closed by host\n";
            stop();
            return {};
        }
        else {
            totalBytesRead += bytesRead;
        }
    }

    return buffer;
}
