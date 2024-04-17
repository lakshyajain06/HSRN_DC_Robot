import './App.css';
import {useState} from 'react';
import React from 'react';
import ControllerPage from './pages/ControllerPage';
import SignInPage from './pages/SignInPage'; 

function App() {
  const [currentPage, setCurrentPage] = useState('signin');
  const [connection, setConnection] = useState({
    user : '',
  });
  
  const handlePageChange = (page) => {
    setCurrentPage(page);
  }

  const updateConnection = (newConn) => {
    setConnection(conn => ({
      ...conn,
      ...newConn
    }));
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'controller':
        return <ControllerPage/>
      case 'signin':
        return <SignInPage handlePageChange={handlePageChange} connection={connection} updateConnection={updateConnection}/>
      default:
        return <SignInPage handlePageChange={handlePageChange}/>
    }
  }
  
  return (
    <div>
      {renderPage()}
    </div>
  );
}

export default App;
