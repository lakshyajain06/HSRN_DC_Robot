import './App.css';
import ControllerPage from './pages/ControllerPage';
import SignInPage from './pages/SignInPage'; 
import {useState} from 'react';
import React from 'react';

function App() {
  const [currentPage, setCurrentPage] = useState('sign-in');
  
  const handlePageChange = (page) => {
    setCurrentPage(page);
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'controller':
        return <ControllerPage/>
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
