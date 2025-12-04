#ifndef AUDIOENCODER_H
#define AUDIOENCODER_H

#include <opus/opus.h>
#include <vector>
#include <cstdint>

class AudioEncoder 
{
public:
    AudioEncoder();
    ~AudioEncoder();

    // Initialize Opus encoder
    bool init(int sampleRate = 48000, 
              int channels = 1,
              int application = OPUS_APPLICATION_VOIP);

    // Encode PCM audio to Opus
    // Returns the number of bytes written to output, or negative on error
    int encode(const std::vector<int16_t>& pcmData, 
               std::vector<uint8_t>& output);

    // Get maximum packet size
    int getMaxPacketSize() const { return maxPacketSize_; }

    // Check if encoder is initialized
    bool isInitialized() const { return initialized_; }

private:
    OpusEncoder* encoder_;
    int sampleRate_;
    int channels_;
    int frameSize_;       // Samples per channel per frame
    int maxPacketSize_;   // Maximum output packet size
    bool initialized_;
};

#endif
