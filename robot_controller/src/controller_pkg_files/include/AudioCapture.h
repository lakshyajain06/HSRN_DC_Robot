#ifndef AUDIOCAPTURE_H
#define AUDIOCAPTURE_H

#include <alsa/asoundlib.h>
#include <vector>
#include <string>
#include <atomic>
#include <thread>
#include <functional>

class AudioCapture 
{
public:
    AudioCapture();
    ~AudioCapture();

    // Initialize audio capture device
    bool init(const std::string& deviceName = "default", 
              unsigned int sampleRate = 48000,
              unsigned int channels = 1);

    // Start capturing audio
    bool start(std::function<void(const std::vector<int16_t>&)> callback);

    // Stop capturing audio
    void stop();

    // Check if currently capturing
    bool isCapturing() const { return capturing_.load(); }

    // Get current configuration
    unsigned int getSampleRate() const { return sampleRate_; }
    unsigned int getChannels() const { return channels_; }

private:
    void captureLoop();

    snd_pcm_t* captureHandle_;
    unsigned int sampleRate_;
    unsigned int channels_;
    unsigned int framesPerPeriod_;
    
    std::atomic<bool> capturing_;
    std::thread captureThread_;
    std::function<void(const std::vector<int16_t>&)> callback_;

    bool initialized_;
};

#endif
