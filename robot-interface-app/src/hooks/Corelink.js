import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"

import {useMeeting} from '../contexts/MeetingContext';
import useConnect from './Connect';
import useUnloadCorelink from './Unload';

const useCorelink = ({user, workspace, mediaRecorder, audioMediaRecorder, mediaSources, mediaSourceBuffers, updateBuffers}) => {
    corelink.setDebug(false);

    const {
        videoSenderID, setVideoSenderID,
        audioSenderID, setAudioSenderID,
        controlSenderID, setControlSenderID,
        receiverIDs, setReceiverIDs,
        initMediaSource
    } = useMeeting();

    const receiverIDsRef = useRef(receiverIDs);

    useEffect(() => {
        receiverIDsRef.current = receiverIDs;
    }, [receiverIDs]);

    const myReceiverID = useRef(null);
    const startedInit = useRef(false);

    useEffect(() => {
        const initCorelinkStreams = async () => {
            if (startedInit.current) {
                return;
            }
            startedInit.current = true;

            // Create receiver
            try {
                console.log("Creating Receiver...");
                const response = await corelink.createReceiver({
                    workspace: workspace, protocol: "ws", echo: false, alert: true, subscribe: false
                });

                myReceiverID.current = response.streamID;
                console.log("createReceiver:", response.streamList);
                for (const stream of response.streamList) {
                    if (stream.user !== user) {
                        try {
                            await corelink.subscribe({ streamIDs: [stream.streamID] });

                            const newStream = {
                                streamID: stream.streamID,
                                type: stream.type,
                                meta: stream.meta || '',
                                user: stream.user || '',
                                apps: stream.apps || []
                            };

                            setReceiverIDs(prev => {
                                console.log('Current receiverIDs:', prev);
                                console.log('Adding new stream:', newStream);
                                return [...prev, newStream];
                            });
                        } catch (e) {
                            console.error('Error subscribing to stream:', e);
                        }
                    }
                }
                setReceiverIDs(response.streamList);
            } catch (e) {
                console.log(e);
            }

            // Create senders
            try {
                const videoSenderID = await corelink.createSender({
                    workspace: workspace, protocol: 'ws', type: 'browser-video'
                });
                setVideoSenderID(videoSenderID);

                const controlSenderID = await corelink.createSender({
                    workspace: workspace, protocol: 'ws', type: 'robot-control'
                });
                setControlSenderID(controlSenderID);

                const audioSenderID = await corelink.createSender({
                    workspace: workspace, protocol: 'ws', type: 'browser-audio'
                });
                setAudioSenderID(audioSenderID);
            } catch (e) {
                console.log(e);
            }
        }

        const initCorelinkData = async () => {
            initCorelinkStreams().then(() => {

                corelink.on('receiver', async (data) => {
                    if (data.streamID && (data.type === 'browser-video' || data.type === 'browser-audio')) {
                        const existingStream = receiverIDsRef.current.find(stream => stream.streamID === data.streamID);
                        if (!existingStream && data.streamID !== videoSenderID && data.streamID !== audioSenderID) {
                            try {
                                await corelink.subscribe({  streamIDs: [data.streamID] });

                                const newStream = {
                                    streamID: data.streamID,
                                    type: data.type,
                                    meta: data.meta || '',
                                    user: data.user || '',
                                    apps: data.apps || []
                                };

                                setReceiverIDs(prev => {
                                    console.log('Current receiverIDs:', prev);
                                    console.log('Adding new stream:', newStream);
                                    return [...prev, newStream];
                                });
                            } catch (e) {
                                console.error('Error subscribing to stream:', e);
                            }
                        } else {
                            console.log(`Stream ${data.streamID} already exists or is own sender`);
                        }
                    }
                });

                corelink.on('sender', async (data) => {
                    if (mediaRecorder.current) {
                        mediaRecorder.current.stop();
                        mediaRecorder.current.start(1000);
                    }
                    if (audioMediaRecorder.current) {
                        audioMediaRecorder.current.stop();
                        audioMediaRecorder.current.start(10);
                    }
                });

                corelink.on('data', (streamID, data, header) => {
                    console.log('Data receiverIDs:', receiverIDsRef.current);
                    if (header.type === 'video' || header.type === 'audio') {
                        const index = receiverIDsRef.current.findIndex(x => x.streamID === streamID);
                        if (mediaSourceBuffers.current[index]
                            && !mediaSourceBuffers.current[index].updating
                            && updateBuffers.current[index].length === 0
                            && mediaSources.current[index].readyState === 'open'
                        ) {
                        try {
                            mediaSourceBuffers.current[index].appendBuffer(data);
                        } catch (e) {
                            console.log('videoElement error = ', e)
                        };
                        } else if (mediaSourceBuffers.current[index]) {
                        updateBuffers.current[index].push(data);
                        }
                    }
                });
            });
        }

        if (initMediaSource && receiverIDsRef.current && receiverIDsRef.current.length === 0) {
            initCorelinkData();
        }

    }, [initMediaSource, setReceiverIDs, receiverIDsRef, myReceiverID]);

    const { unloadCorelink } = useUnloadCorelink(workspace);

    return {
        unloadCorelink
    };
}

export default useCorelink;