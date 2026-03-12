import React, { useEffect, useState, useCallback } from 'react';
import "../styles/LandingPage.css"
import CreateMeetingModal from "../components/modals/CreateMeetingModal"
import JoinMeetingModal from "../components/modals/JoinMeetingModal"
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';
import { Button, Box, Card, CardContent, Stack, Chip, CircularProgress } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import PeopleIcon from '@mui/icons-material/People';
import corelink from "../corelink.lib"   // added import
import { clearCorelinkCredentials } from '../utils/corelinkUtils';
import { MEETING_WORKSPACES, VIDEO_TYPE } from '../constants/corelink_const';


export default function LandingPage( {connection, updateConnection} ){
    
    const navigate = useNavigate();
    const [activeWorkspaces, setActiveWorkspaces] = useState([]);
    const [inactiveWorkspaces, setInactiveWorkspaces] = useState([]);
    const [userCounts, setUserCounts] = useState({});
    const [loading, setLoading] = useState(true);

    const checkMeetingSessions = useCallback(async () => {
        setLoading(true);
        try {
            const active = [];
            const inactive = [];
            const counts = {};

            for (const ws of MEETING_WORKSPACES) {
                try {
                    const streams = await corelink.listStreams({ workspaces: ws });
                    const senders = streams?.senderList || [];
                    const videoSenders = senders.filter(s => {
                        const type = Array.isArray(s.type) ? s.type[0] : s.type;
                        return type === VIDEO_TYPE;
                    });
                    if (videoSenders.length > 0) {
                        active.push(ws);
                        counts[ws] = videoSenders.length;
                    } else {
                        inactive.push(ws);
                    }
                } catch (err) {
                    console.log(`Error checking workspace ${ws}:`, err);
                    inactive.push(ws);
                }
            }

            setActiveWorkspaces(active);
            setInactiveWorkspaces(inactive);
            setUserCounts(counts);
        } catch (err) {
            console.error('Error checking meeting sessions:', err);
            setInactiveWorkspaces([...MEETING_WORKSPACES]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!connection.smSenderID) {
            navigate('/prelanding');
        }
    }, [connection.smSenderID, navigate]);

    useEffect(() => {
        if (connection.smSenderID) {
            checkMeetingSessions();
        }
    }, [connection.smSenderID, checkMeetingSessions]);

    const handleSignOut = async () => {
        console.log('Signing out...');
        try {
            if (corelink && typeof corelink.exit === 'function') {
                await corelink.exit();
                console.log('Corelink exit successful');
            }
        } catch (err) {
            console.log('Corelink exit skipped or disconnected:', err?.message);
        }

        clearCorelinkCredentials();

        updateConnection({
            smSenderID: "",
            user: "",
            socket: null,
            ws: null,
            token: null,
            workspace: ""
        });
        
        window.location.href = '/';
        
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
            {/* Active meetings summary */}
            {loading ? (
                <Box display="flex" alignItems="center" gap={1} mb={3}>
                    <CircularProgress size={20} />
                    <Typography variant="subtitle1">Checking active meetings...</Typography>
                </Box>
            ) : (
                <>
                    <Typography variant="subtitle1" sx={{ mb: 3, fontWeight: 600 }}>
                        Select an action to manage Data Center Robots:
                    </Typography>
                    {activeWorkspaces.length > 0 && (
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                Active meetings:
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap">
                                {activeWorkspaces.map(ws => (
                                    <Chip
                                        key={ws}
                                        icon={<PeopleIcon />}
                                        label={`${ws} (${userCounts[ws] || 0} user${userCounts[ws] !== 1 ? 's' : ''})`}
                                        color="success"
                                        variant="outlined"
                                    />
                                ))}
                            </Stack>
                        </Box>
                    )}
                </>
            )}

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
                    <CreateMeetingModal
                    label="Create Meeting Room"
                    title="Create Meeting Room"
                    description="Create a meeting by choosing a workspace corresponding to a data center robot. "
                    connection={connection} updateConnection={updateConnection}
                    availableWorkspaces={inactiveWorkspaces}
                    loading={loading}/>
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
                    <JoinMeetingModal
                    label="Join Meeting Room"
                    title="Join Meeting Room"
                    description="Join a meeting by workspace. Alternatively, join the meeting through the meeting link generated when the workspace was created."
                    connection={connection} updateConnection={updateConnection}
                    activeWorkspaces={activeWorkspaces}
                    userCounts={userCounts}
                    loading={loading}
                    />
                </CardContent>
                </Card>
            </Stack>
        </Box>
    );
}