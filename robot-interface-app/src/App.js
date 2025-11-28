import './styles/App.css';
// import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import {useState} from 'react';
import React from 'react';
import ControllerPage from './pages/ControllerPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import PreLandingPage from './pages/PreLandingPage';
import LandingPage from './pages/LandingPage';
import NoPage from './pages/NoPage';

import { SM_WORKSPACE } from './constants/corelink_const';

function App() {
  // Connection will hold relevant info that can be shared between pages. For example, on sign in page we can store the username which can be displayed in a greeting on the landing page. The workspace is also stored here (on landing page), which can be used in controller page.
  const [connection, setConnection] = useState({
    user: 'Test',
    smWorkspace: SM_WORKSPACE,  // state management workspace
    smSenderID: "",
    workspace: ""
  });

  // Function to update connection (makes changes to the attributes of connection you want to update, leaves rest the same)
  const updateConnection = (newConn) => {
    setConnection(conn => ({
      ...conn,
      ...newConn
    }));
  }

  return (
    // Routing, default page is sign in page
    // Note: Reloading is buggy, TODO
    <BrowserRouter>
      <Routes>
        <Route path = "/" element={<SignInPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path = "/signup" element={<SignUpPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/prelanding" element={<PreLandingPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/landing" element={<LandingPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="/controller" element={<ControllerPage connection={connection} updateConnection={updateConnection}/>} />
        <Route path="*" element={<NoPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
