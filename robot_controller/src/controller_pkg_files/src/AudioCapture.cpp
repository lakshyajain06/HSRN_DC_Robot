#include "AudioCapture.h"
#include <iostream>
#include <cstring>
#include <alsa/asoundlib.h>


AudioCapture::AudioCapture()
    : captureHandle_(nullptr)
    , sampleRate_(48000)
    , channels_(1)
    , framesPerPeriod_(960)  // 20ms at 48kHz
    , capturing_(false)
    , initialized_(false)
{
}

AudioCapture::~AudioCapture()
{
    stop();
    if (captureHandle_) {
        snd_pcm_close(captureHandle_);
        captureHandle_ = nullptr;
    }
}

bool AudioCapture::init(const std::string& deviceName, 
                        unsigned int sampleRate,
                        unsigned int channels)
{
    if (initialized_) {
        std::cerr << "AudioCapture already initialized\n";
        return false;
    }

    sampleRate_ = sampleRate;
    channels_ = channels;
    
    // Open PCM device for recording
    int rc = snd_pcm_open(&captureHandle_, deviceName.c_str(), 
                          SND_PCM_STREAM_CAPTURE, 0);
    if (rc < 0) {
        std::cerr << "Unable to open PCM device: " << snd_strerror(rc) << "\n";
        return false;
    }

    // Allocate hardware parameters object
    snd_pcm_hw_params_t* params;
    snd_pcm_hw_params_alloca(&params);

    // Fill with default values
    snd_pcm_hw_params_any(captureHandle_, params);

    // Set parameters
    snd_pcm_uframes_t bufferSize = framesPerPeriod_ * 4;
    rc = snd_pcm_hw_params_set_buffer_size_near(captureHandle_, params, &bufferSize);
    if (rc < 0) {
        std::cerr << "Unable to set buffer size: " << snd_strerror(rc) << "\n";
    }

    // Interleaved mode
    snd_pcm_hw_params_set_access(captureHandle_, params, 

                                   SND_PCM_ACCESS_RW_INTERLEAVED);

    // Signed 16-bit little-endian format
    snd_pcm_hw_params_set_format(captureHandle_, params, 
                                  SND_PCM_FORMAT_S16_LE);

    // Number of channels
    snd_pcm_hw_params_set_channels(captureHandle_, params, channels_);

    // Sample rate
    unsigned int actual_rate = sampleRate_;
    snd_pcm_hw_params_set_rate_near(captureHandle_, params, 
                                      &actual_rate, 0);
    if (actual_rate != sampleRate_) {
        std::cout << "Sample rate adjusted from " << sampleRate_ 
                  << " to " << actual_rate << "\n";
        sampleRate_ = actual_rate;
    }

    // Period size (frames per read)
    snd_pcm_uframes_t frames = framesPerPeriod_;
    snd_pcm_hw_params_set_period_size_near(captureHandle_, params, 
                                             &frames, 0);
    framesPerPeriod_ = frames;

    // Write parameters to device
    rc = snd_pcm_hw_params(captureHandle_, params);
    if (rc < 0) {
        std::cerr << "Unable to set hw parameters: " << snd_strerror(rc) << "\n";
        snd_pcm_close(captureHandle_);
        captureHandle_ = nullptr;
        return false;
    }

    std::cout << "Audio capture initialized:\n"
              << "  Device: " << deviceName << "\n"
              << "  Sample rate: " << sampleRate_ << " Hz\n"
              << "  Channels: " << channels_ << "\n"
              << "  Frames per period: " << framesPerPeriod_ << "\n";

    initialized_ = true;
    return true;
}

bool AudioCapture::start(std::function<void(const std::vector<int16_t>&)> callback)
{
    if (!initialized_) {
        std::cerr << "AudioCapture not initialized\n";
        return false;
    }

    if (capturing_.load()) {
        std::cerr << "AudioCapture already running\n";
        return false;
    }

    callback_ = callback;
    capturing_.store(true);

    captureThread_ = std::thread(&AudioCapture::captureLoop, this);

    return true;
}

void AudioCapture::stop()
{
    if (!capturing_.load()) {
        return;
    }

    capturing_.store(false);

    if (captureThread_.joinable()) {
        captureThread_.join();
    }

    std::cout << "Audio capture stopped\n";
}

void AudioCapture::captureLoop()
{
    std::cout << "Audio capture thread started\n";

    // Buffer to hold audio samples (frames * channels)
    std::vector<int16_t> buffer(framesPerPeriod_ * channels_);

    int errorCount = 0;
    const int maxErrors = 10;

    while (capturing_.load()) {
        // Read audio samples from device
        int rc = snd_pcm_readi(captureHandle_, buffer.data(), framesPerPeriod_);

        if (rc == -EPIPE) {
            // Overrun occurred
            std::cerr << "Audio overrun occurred\n";
            snd_pcm_prepare(captureHandle_);
            errorCount++;
        } else if (rc < 0) {
            std::cerr << "Error reading from PCM device: " << snd_strerror(rc) << "\n";
            errorCount++;
        } else if (rc != (int)framesPerPeriod_) {
            std::cerr << "Short read, read " << rc << " frames\n";
        } else {
            // Successfully read frames, invoke callback
            if (callback_) {
                callback_(buffer);
            }
            errorCount = 0;  // Reset error count on success
        }

        if (errorCount >= maxErrors) {
            std::cerr << "Too many audio capture errors, stopping\n";
            capturing_.store(false);
            break;
        }
    }

    std::cout << "Audio capture thread stopped\n";
}
