#include "AudioEncoder.h"
#include <iostream>

AudioEncoder::AudioEncoder()
    : encoder_(nullptr)
    , sampleRate_(48000)
    , channels_(1)
    , frameSize_(960)  // 20ms at 48kHz
    , maxPacketSize_(4000)
    , initialized_(false)
{
}

AudioEncoder::~AudioEncoder()
{
    if (encoder_) {
        opus_encoder_destroy(encoder_);
        encoder_ = nullptr;
    }
}

bool AudioEncoder::init(int sampleRate, int channels, int application)
{
    if (initialized_) {
        std::cerr << "AudioEncoder already initialized\n";
        return false;
    }

    sampleRate_ = sampleRate;
    channels_ = channels;

    // Calculate frame size (20ms of audio)
    frameSize_ = sampleRate_ * 20 / 1000;

    // Create Opus encoder
    int error;
    encoder_ = opus_encoder_create(sampleRate_, channels_, application, &error);
    
    if (error != OPUS_OK || encoder_ == nullptr) {
        std::cerr << "Failed to create Opus encoder: " << opus_strerror(error) << "\n";
        return false;
    }

    // Configure encoder for low latency
    opus_encoder_ctl(encoder_, OPUS_SET_BITRATE(64000));  // 64 kbps
    opus_encoder_ctl(encoder_, OPUS_SET_VBR(1));          // Variable bitrate
    opus_encoder_ctl(encoder_, OPUS_SET_COMPLEXITY(5));   // Medium complexity

    std::cout << "Opus encoder initialized:\n"
              << "  Sample rate: " << sampleRate_ << " Hz\n"
              << "  Channels: " << channels_ << "\n"
              << "  Frame size: " << frameSize_ << " samples\n"
              << "  Application: " << (application == OPUS_APPLICATION_VOIP ? "VOIP" : "Audio") << "\n";

    initialized_ = true;
    return true;
}

int AudioEncoder::encode(const std::vector<int16_t>& pcmData, 
                         std::vector<uint8_t>& output)
{
    if (!initialized_) {
        std::cerr << "AudioEncoder not initialized\n";
        return -1;
    }

    // Ensure input has correct number of samples
    int expectedSamples = frameSize_ * channels_;
    if (pcmData.size() != (size_t)expectedSamples) {
        std::cerr << "Invalid PCM data size. Expected " << expectedSamples 
                  << " samples, got " << pcmData.size() << "\n";
        return -1;
    }

    // Resize output buffer to max packet size
    output.resize(maxPacketSize_);

    // Encode the PCM data
    int encodedBytes = opus_encode(encoder_, 
                                    pcmData.data(), 
                                    frameSize_,
                                    output.data(), 
                                    maxPacketSize_);

    if (encodedBytes < 0) {
        std::cerr << "Opus encoding failed: " << opus_strerror(encodedBytes) << "\n";
        return encodedBytes;
    }

    // Resize output to actual encoded size
    output.resize(encodedBytes);

    return encodedBytes;
}
