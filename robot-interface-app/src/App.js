import './styles/App.css';
import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ControllerPage from './pages/ControllerPage';
import SignUpPage from './pages/SignUpPage';
import SignInPage from './pages/SignInPage';
import PreLandingPage from './pages/PreLandingPage';
import LandingPage from './pages/LandingPage';
import NoPage from './pages/NoPage';

function App() {
  const [connection, setConnection] = useState({
    user : 'Test',
    workspaces : [],
    meetingIDs : [],
    activeMeeting : "",
    senderID: ""
  });

  const updateConnection = (newConn) => {
    setConnection(conn => ({
      ...conn,
      ...newConn
    }));
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Add a redirect from root to signin */}
        <Route path="/" element={<Navigate to="/signin" replace />} />
        <Route path="/signup" element={<SignUpPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/signin" element={<SignInPage connection={connection} updateConnection={updateConnection} />} />
        <Route path = "/" element={<SignInPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/prelanding" element={<PreLandingPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/landing" element={<LandingPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/controller" element={<ControllerPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="*" element={<NoPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
