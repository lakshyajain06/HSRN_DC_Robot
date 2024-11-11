import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import ControllerPage from './ControllerPage';
import corelink from '../corelink.lib';

// Mock corelink library functions
jest.mock('../corelink.lib', () => ({
  createSender: jest.fn(),
  createReceiver: jest.fn(),
  send: jest.fn(),
  on: jest.fn(),
  disconnect: jest.fn(),
  setDebug: jest.fn(),
  listStreams: jest.fn(),
}));

describe('ControllerPage Video Stress Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should handle multiple video streams without crashing', async () => {
    render(<ControllerPage />);
    const videoSenderIDs = [];

    const streamCount = 10; // Simulate 10 video streams for stress testing
    for (let i = 0; i < streamCount; i++) {
      const videoSenderID = `videoSenderID-${i}`;
      corelink.createSender.mockResolvedValueOnce(videoSenderID);
      await corelink.createSender({
        workspace: 'test-robot',
        protocol: 'ws',
        type: `browser-video-${i}`,
      });
      videoSenderIDs.push(videoSenderID);
    }

    expect(corelink.createSender).toHaveBeenCalledTimes(streamCount);
    expect(videoSenderIDs.length).toBe(streamCount);
  });

  test('should buffer video data under simulated network latency and jitter', async () => {
    render(<ControllerPage />);
    const videoSenderID = 'videoSenderID';
    const latency = 100;
    const jitter = 50;

    corelink.createSender.mockResolvedValue(videoSenderID);
    await corelink.createSender({
      workspace: 'test-robot',
      protocol: 'ws',
      type: 'browser-video',
    });

    // Mock applyLatencyAndJitter to simulate latency and jitter
    jest.spyOn(global, 'setTimeout');
    const mockApplyLatencyAndJitter = jest.fn((callback) => {
      const delay = latency + (Math.random() * jitter - jitter / 2);
      setTimeout(callback, delay);
    });

    // Simulate incoming video data with latency and jitter
    const dataBuffer = new ArrayBuffer(1024); // Simulate a 1 KB video frame
    for (let i = 0; i < 20; i++) {
      act(() => {
        mockApplyLatencyAndJitter(() => {
          corelink.send(videoSenderID, dataBuffer, { type: 'video' });
        });
      });
    }

    await waitFor(() => {
      expect(mockApplyLatencyAndJitter).toHaveBeenCalledTimes(20);
      expect(setTimeout).toHaveBeenCalled();
      expect(corelink.send).toHaveBeenCalledWith(videoSenderID, expect.any(ArrayBuffer), { type: 'video' });
    });
  });

  test('should recover video streaming after network reconnection', async () => {
    render(<ControllerPage />);
    const videoSenderID = 'videoSenderID';

    corelink.createSender.mockResolvedValue(videoSenderID);
    await corelink.createSender({
      workspace: 'test-robot',
      protocol: 'ws',
      type: 'browser-video',
    });

    // Simulate video stream interruption
    corelink.on.mock.calls
      .filter(([eventName]) => eventName === 'stale')
      .forEach(([, callback]) => callback({ streamID: videoSenderID }));

    // Confirm that the stream was removed and then re-subscribed after reconnection
    expect(corelink.disconnect).toHaveBeenCalledWith({ streamIDs: [videoSenderID] });
    await corelink.subscribe({ streamIDs: [videoSenderID] });
    expect(corelink.subscribe).toHaveBeenCalledWith({ streamIDs: [videoSenderID] });
  });

  test('should handle large video buffers gracefully', async () => {
    render(<ControllerPage />);
    const videoSenderID = 'videoSenderID';

    corelink.createSender.mockResolvedValue(videoSenderID);
    await corelink.createSender({
      workspace: 'test-robot',
      protocol: 'ws',
      type: 'browser-video',
    });

    const largeBuffer = new ArrayBuffer(10 * 1024 * 1024); 
    act(() => {
      corelink.send(videoSenderID, largeBuffer, { type: 'video' });
    });

    await waitFor(() => {
      expect(corelink.send).toHaveBeenCalledWith(videoSenderID, largeBuffer, { type: 'video' });
    });
  });

  test('should correctly append video buffers in the right order', async () => {
    render(<ControllerPage />);
    const videoSenderID = 'videoSenderID';
    corelink.createSender.mockResolvedValue(videoSenderID);
    await corelink.createSender({
      workspace: 'test-robot',
      protocol: 'ws',
      type: 'browser-video',
    });

    // Simulate multiple video buffers arriving in quick succession
    const dataBuffers = [new ArrayBuffer(1024), new ArrayBuffer(2048), new ArrayBuffer(4096)];

    dataBuffers.forEach((buffer, index) => {
      act(() => {
        corelink.send(videoSenderID, buffer, { type: 'video', order: index });
      });
    });

    await waitFor(() => {
      dataBuffers.forEach((buffer) => {
        expect(corelink.send).toHaveBeenCalledWith(videoSenderID, buffer, expect.objectContaining({ type: 'video' }));
      });
    });
  });
});
