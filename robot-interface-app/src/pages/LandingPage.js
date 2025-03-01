import React, { useEffect } from 'react';
import "../styles/LandingPage.css"
import CreateMeetingModal from "../components/modals/CreateMeetingModal"
import JoinMeetingModal from "../components/modals/JoinMeetingModal"
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';

export default function LandingPage( {connection, updateConnection} ){
    
    const navigate = useNavigate();
    useEffect(() => {
        if (!connection.senderID) {
            navigate('/prelanding');
        }
    }, []);

    return (
        <div>
            <div>
                <Typography component="h1" variant="h4" className="header">
                    Welcome, {connection.user}
                </Typography>
            </div>
            {/* Create and Join modals */}
            <div className='modals'>
                {/* Workspace gets added to connection state hook */}
                <CreateMeetingModal
                    label="Create Meeting Room"
                    title="Create Meeting Room"
                    description="Create a meeting by defining a workspace. A meeting link will be generated upon submitting this workspace."
                    connection={connection} updateConnection={updateConnection}/>
                <JoinMeetingModal
                    label="Join Meeting Room"
                    title="Join Workspace"
                    description="Join a meeting by workspace. Alternatively, join the meeting through the meeting link generated when the workspace was created."
                    connection={connection} updateConnection={updateConnection}
                />
            </div>
        </div>
    );
}