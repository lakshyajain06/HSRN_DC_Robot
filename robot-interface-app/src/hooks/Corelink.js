import React, {useState, useEffect, useRef, useCallback} from 'react';
import corelink from "../corelink.lib"

import {useMeeting} from '../contexts/MeetingContext';
import useConnect from './Connect';

const useCorelink = ({connection, mediaRecorder, audioMediaRecorder, metadata}) => {
    corelink.setDebug(false);
    
    const { 
        videoSenderID, setVideoSenderID, 
        audioSenderID, setAudioSenderID, 
        controlSenderID, setControlSenderID,
        receiverIDs, setReceiverIDs,
        initMediaSource,
        mediaSources, mediaSourceBuffers, 
        updateBuffers
    } = useMeeting();

    const {
        authenticated, setAuthenticated,
        myReceiverID
    } = useConnect({connection});


    corelink.setDebug(false);

    useEffect(() => {
        const initCorelinkData = async () => {
            
            await corelink.createSender({
                workspace: 'test-robot', protocol: 'ws', type: 'browser-video', meta: metadata
            }).then((id) => setVideoSenderID(id)).catch(e => console.log(e));

            const senderID = await corelink.createSender({
                workspace: 'test-robot', protocol: 'ws', type: 'robotControl', meta: metadata
            }).then((id) => setControlSenderID(id)).catch(e => console.log(e));

            await corelink.createSender({
                workspace: 'test-robot', protocol: 'ws', type: 'browser-audio', meta: metadata
            }).then((id) => setAudioSenderID(id)).catch(e => console.log(e));

            await corelink.createReceiver({
                workspace: "test-robot", protocol: "ws", echo: true, alert: true, subscribe: false
            }).then(response => {
                console.log(response);
                myReceiverID.current = response.streamID;
                response.streamList.map(async stream => {
                    if (stream.user !== connection.user) {
                        try {
                            if (stream.meta.meetingID == metadata.meetingID) {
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
                            }
                        } catch (e) {
                            console.error('Error subscribing to stream:', e);
                        }
                    }
                });
                setReceiverIDs(response.streamList)
            }).catch(e => console.log(e));

            // await corelink.addWorkspace("test-robot");
        }

        corelink.on('receiver', async (data) => {
            if (data.streamID && (data.type === 'browser-video' || data.type === 'browser-audio')) {
                const existingStream = receiverIDs.find(stream => stream.streamID === data.streamID);
                if (!existingStream && data.streamID !== videoSenderID && data.streamID !== audioSenderID) {
                    try {
                        if (data.meta.meetingID == metadata.meetingID) { 
                            await corelink.subscribe({ streamIDs: [data.streamID] });
            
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
                        }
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
        if (header.type === 'video' || header.type === 'audio') {
            const index = receiverIDs.findIndex(x => x.streamID === streamID);
            if (mediaSourceBuffers.current[index]
                && !mediaSourceBuffers.current[index].updating
                && updateBuffers.current[index].length === 0
                && mediaSources.current[index].readyState === 'open'
            ) {
            try {
                mediaSourceBuffers.current[index].appendBuffer(data);
            } catch (e) {
                // console.log('videoElement error = ', mediaRefs.current[index].error);
                console.log('videoElement error = ', e)
            };
            } else if (mediaSourceBuffers.current[index]) {
            updateBuffers.current[index].push(data);
            }
        }
        });

        if (initMediaSource && receiverIDs.length === 0) initCorelinkData();
    }, [initMediaSource, receiverIDs]);


    const unloadCorelink = () => {
        corelink.disconnect({types: 'browser-video'});
        corelink.disconnect({types: 'browser-audio'});
        corelink.disconnect({types: 'robotControl'});
        corelink.disconnect({workspaces: 'Holodeck'});
        corelink.disconnect({workspaces: 'test-robot', types: 'robotControl'});
        corelink.disconnect({types: 'browser-video', workspaces: 'test-robot'});
        corelink.disconnect({types: 'browser-audio', workspaces: 'test-robot'});
    }

    return {
        receiverIDs, setReceiverIDs,
        authenticated, setAuthenticated,

        unloadCorelink
    };
}


export default useCorelink;