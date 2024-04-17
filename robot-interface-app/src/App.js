import './App.css';
import {useState} from 'react';
import React from 'react';
import ControllerPage from './pages/ControllerPage';
import SignInPage from './pages/SignInPage'; 
import SignUpPage from './pages/SignUpPage';

function App() {
  const [currentPage, setCurrentPage] = useState('signin');
  
  const handlePageChange = (page) => {
    setCurrentPage(page);
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'controller':
        return <ControllerPage/>
      case 'signin':
        return <SignInPage handlePageChange = {handlePageChange}/>
      default:
        return <SignInPage handlePageChange = {handlePageChange}/>
    }
  }
  
  return (
    <div>
      {renderPage()}
    </div>
  );
}

export default App;
