import { useEffect, useRef, useState } from 'react';
import { OpusDecoder } from 'opus-decoder';

/**
 * Hook for handling robot audio playback with Opus decoding
 * 
 * The robot sends Opus-encoded audio packets that need to be decoded
 * and played through the Web Audio API
 */
const useRobotAudio = () => {
  const audioContextRef = useRef(null);
  const opusDecoderRef = useRef(null);
  const audioQueueRef = useRef([]);
  const isPlayingRef = useRef(false);
  const nextPlayTimeRef = useRef(0);
  const [isEnabled, setIsEnabled] = useState(true);
  const [volume, setVolume] = useState(1.0);
  const [decoderReady, setDecoderReady] = useState(false);
  const gainNodeRef = useRef(null);
  const statsRef = useRef({
    packetsReceived: 0,
    packetsPlayed: 0,
    packetsDropped: 0,
    lastPacketTime: 0,
  });

  // Initialize Web Audio API and Opus Decoder
  useEffect(() => {
    // Create AudioContext
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 48000, // Match backend sample rate
    });

    // Create gain node for volume control
    gainNodeRef.current = audioContextRef.current.createGain();
    gainNodeRef.current.gain.value = volume;
    gainNodeRef.current.connect(audioContextRef.current.destination);


    // Initialize Opus Decoder
    const initDecoder = async () => {
      try {
        opusDecoderRef.current = new OpusDecoder({
          sampleRate: 48000,
          channels: 1,
          streamCount: 1,
          coupledStreamCount: 0,
        });
        
        await opusDecoderRef.current.ready;
        
        setDecoderReady(true);
        console.log('[RobotAudio] Opus decoder ready');
      } catch (error) {
        console.error('[RobotAudio] Failed to initialize Opus decoder:', error.message);
      }
    };

    initDecoder();

    return () => {
      if (opusDecoderRef.current && opusDecoderRef.current.free) {
        try {
          opusDecoderRef.current.free();
        } catch (e) {
          // Cleanup failed, ignore
        }
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Update volume
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  /**
   * Decode Opus audio data using the opus-decoder library
   */
  const decodeOpusData = async (opusData) => {
    if (!opusDecoderRef.current) {
      console.warn('[RobotAudio] Opus decoder not ready yet');
      return null;
    }

    try {
      // Decode Opus packet to PCM
      const decoded = await opusDecoderRef.current.decodeFrame(opusData);

      if (decoded && decoded.channelData) {
        // Look at the first 10 samples of the decoded audio wave
        const samples = decoded.channelData[0].slice(0, 10);
        console.log("[Audio Wave Test]:", samples);
      }
      
      if (!decoded || !decoded.channelData || decoded.channelData.length === 0) {
        console.error('[RobotAudio] Decoding returned empty data');
        return null;
      }

      // Create AudioBuffer from decoded PCM data
      const audioBuffer = audioContextRef.current.createBuffer(
        1, // mono
        decoded.samplesDecoded,
        48000
      );

      // Copy decoded data to audio buffer
      const channelData = audioBuffer.getChannelData(0);
      channelData.set(decoded.channelData[0]);

      return audioBuffer;
    } catch (error) {
      console.error('[RobotAudio] Error decoding Opus data:', error);
      console.log('[RobotAudio] Opus data size:', opusData.byteLength);
      return null;
    }
  };

  /**
   * Play audio buffer
   */
  const playAudioBuffer = (audioBuffer) => {
    if (!audioContextRef.current || !isEnabled) {
      return;
    }

    try {
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(gainNodeRef.current);

      // Schedule playback
      const currentTime = audioContextRef.current.currentTime;
      const playTime = Math.max(currentTime, nextPlayTimeRef.current);
      
      source.start(playTime);
      
      // Update next play time
      nextPlayTimeRef.current = playTime + audioBuffer.duration;
      
      statsRef.current.packetsPlayed++;
      // Log first few packets, then every 200th
      if (statsRef.current.packetsPlayed <= 3 || statsRef.current.packetsPlayed % 200 === 0) {
        console.log(`[RobotAudio] Playing packet #${statsRef.current.packetsPlayed}`);
      }
    } catch (error) {
      console.error('[RobotAudio] Error playing audio buffer:', error);
      statsRef.current.packetsDropped++;
    }
  };

  /**
   * Handle incoming robot audio data
   */
  const handleRobotAudioData = async (data, header) => {
    if (!isEnabled) {
      return;
    }

    // Check decoder readiness directly from ref, not state (avoids React timing issues)
    if (!opusDecoderRef.current || !opusDecoderRef.current.ready) {
      if (statsRef.current.packetsReceived === 0) {
        console.warn('[RobotAudio] Decoder not ready yet, waiting...');
      }
      return;
    }

    statsRef.current.packetsReceived++;
    statsRef.current.lastPacketTime = Date.now();

    // Log first few packets, then every 200th
    if (statsRef.current.packetsReceived <= 3 || statsRef.current.packetsReceived % 200 === 0) {
      console.log(`[RobotAudio] Received packet #${statsRef.current.packetsReceived}:`, {
        size: data.byteLength,
        contentType: header['content-type'],
        sampleRate: header['sample-rate'],
        channels: header.channels,
      });
    }

    try {
      // Convert ArrayBuffer to Uint8Array for processing
      const opusData = new Uint8Array(data);
      
      // Decode the Opus data
      const audioBuffer = await decodeOpusData(opusData);
      
      if (audioBuffer) {
        playAudioBuffer(audioBuffer);
      } else {
        statsRef.current.packetsDropped++;
      }
    } catch (error) {
      console.error('[RobotAudio] Error handling audio data:', error);
      statsRef.current.packetsDropped++;
    }
  };

  /**
   * Alternative: Play raw PCM data (if backend sends unencoded audio)
   */
  const handleRawPCMData = (pcmData, sampleRate = 48000, channels = 1) => {
    if (!audioContextRef.current || !isEnabled) {
      return;
    }

    try {
      // Create audio buffer
      const audioBuffer = audioContextRef.current.createBuffer(
        channels,
        pcmData.length / channels,
        sampleRate
      );

      // Fill the buffer with PCM data
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < pcmData.length; i++) {
        channelData[i] = pcmData[i];
      }

      playAudioBuffer(audioBuffer);
    } catch (error) {
      console.error('[RobotAudio] Error playing raw PCM:', error);
    }
  };

  /**
   * Resume audio context (needed after user interaction)
   */
  const resumeAudio = async () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }
  };

  /**
   * Get playback stats
   */
  const getStats = () => {
    return {
      ...statsRef.current,
      isPlaying: isPlayingRef.current,
      isEnabled,
      volume,
      decoderReady,
      audioContextState: audioContextRef.current?.state,
      currentTime: audioContextRef.current?.currentTime,
      queueSize: audioQueueRef.current.length,
    };
  };

  /**
   * Toggle audio on/off
   */
  const toggleAudio = () => {
    setIsEnabled(prev => !prev);
  };

  return {
    handleRobotAudioData,
    handleRawPCMData,
    resumeAudio,
    getStats,
    toggleAudio,
    isEnabled,
    setIsEnabled,
    volume,
    setVolume,
  };
};

export default useRobotAudio;
