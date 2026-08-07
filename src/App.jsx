import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/app/Dashboard';
import Identify from './pages/app/Identify';
import History from './pages/app/History';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* App Routes */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/identify" element={<Identify />} />
        <Route path="/history" element={<History />} />
        
        {/* Default redirect to login for now */}
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
