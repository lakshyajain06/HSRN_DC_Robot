import React, { useEffect } from 'react';
import "../styles/LandingPage.css"
import CreateMeetingModal from "../components/modals/CreateMeetingModal"
import JoinMeetingModal from "../components/modals/JoinMeetingModal"
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';
import { Button, Box, Card, CardContent, Stack } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import corelink from "../corelink.lib"   // added import


export default function LandingPage( {connection, updateConnection} ){
    
    const navigate = useNavigate();
    useEffect(() => {
        if (!connection.smSenderID) {
            navigate('/prelanding');
        }
    }, [connection.smSenderID, navigate]);

    // Clear relevant connection fields and navigate to login/root
    const handleSignOut = async () => {
        console.log('Signing out...');
        
        // 1) Properly reset corelink connection and clear all state
        try {
            if (corelink && typeof corelink.reset === 'function') {
                await corelink.reset();
                console.log('Corelink reset successful');
            }
        } catch (err) {
            console.warn('corelink.reset() failed on sign out', err);
        }

        // 2) Remove persisted auth/connection data
        const keysToClear = ['authToken', 'token', 'connection', 'smSenderID', 'user'];
        try {
            keysToClear.forEach(k => localStorage.removeItem(k));
            keysToClear.forEach(k => sessionStorage.removeItem(k));
        } catch (err) {
            console.warn('Error clearing storage on sign out', err);
        }

        // 3) Reset connection state to initial values
        updateConnection({
            smSenderID: "",
            user: "",
            socket: null,
            ws: null,
            token: null,
            workspace: ""
        });

        // 4) Navigate to login page
        navigate('/');
        
        console.log('Sign out complete');
    };

    return (
        <Box sx={{ p: 4, bgcolor: '#f9fafc', minHeight: '100vh' }}>
            {/* Header Section */}
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                {/* Welcome Section */}
                <Typography variant="h4">
                    Welcome, <span style={{ color: 'blue' }}>{connection.user}</span>
                </Typography>
                <Button
                    variant="outlined"
                    color="error"
                    onClick={handleSignOut}
                >
                    Sign Out
                </Button>
            </Box>
            {/* Create and Join modals */}
            <Typography variant="subtitle1" sx={{ mb: 3, fontWeight: 600 }}>
                Select an action to manage Data Center Robots:
            </Typography>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
                {/* Create Meeting Room */}
                <Card sx={{ flex: 1, p: 2, boxShadow: 3, borderRadius: 3 }}>
                <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                    <AddCircleOutlineIcon color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Create Meeting Room
                    </Typography>
                    </Box>
                    {/* Trigger Create Modal */}
                    <CreateMeetingModal
                    label="Create Room →"
                    title="Create Meeting Room"
                    description="Create a meeting by choosing a workspace corresponding to a data center robot."
                    connection={connection}
                    updateConnection={updateConnection}
                    />
                </CardContent>
                </Card>

                {/* Join Meeting Room */}
                <Card sx={{ flex: 1, p: 2, boxShadow: 3, borderRadius: 3 }}>
                <CardContent>
                    <Box display="flex" alignItems="center" mb={1}>
                    <GroupAddIcon color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        Join Meeting Room
                    </Typography>
                    </Box>
                    {/* Trigger Join Modal */}
                    <JoinMeetingModal
                    label="Join Room →"
                    title="Join Meeting Room"
                    description="Join a meeting by workspace. Alternatively, join the meeting through the meeting link generated when the workspace was created."
                    connection={connection}
                    updateConnection={updateConnection}
                    />
                </CardContent>
                </Card>
            </Stack>
        </Box>
    );
}