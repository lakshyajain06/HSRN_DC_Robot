import React, { useEffect, useState, useRef } from 'react';
import corelink from "../corelink.lib";
import { useNavigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';

export default function PreLandingPage ( {connection, updateConnection} ){
    
    const [senderID, setSenderID] = useState(connection.senderID);
    const startedInit = useRef(false);  // ensure only one sender request sent
    const navigate = useNavigate();

    useEffect(() => {
        const sendState = async () => {
            if (startedInit.current) {
                return;
            }
            startedInit.current = true;

            const corelink_consts = {
                tcp_control_port: 20010,
                ws_control_port: 20012,
                ws_data_port: 20013,
            }
            const protocol = "ws";  // only option

            try {
                let sender_metadata = "User";
                let sender = await corelink.createSender({
                    workspace: 'Holodeck', // TODO: change from hardcoded
                    type: 'statemgmt',
                    protocol,
                    port: corelink_consts.ws_data_port,
                    metadata: sender_metadata
                });
                setSenderID(sender);
                console.log("SenderID: " + sender); // streamID
                
            } catch (err) {
                console.log(err);
                startedInit.current = false;
            }    
        }

        console.log("Creating states sender: " + connection.user);
        sendState();
    }, []);

    useEffect(() => {
        if (senderID) {
            updateConnection({senderID: senderID});
            navigate('/landing');
        }
    }, [senderID]);

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <CircularProgress />
        </Box>
    );
}