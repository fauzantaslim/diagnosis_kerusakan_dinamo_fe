import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/app/Dashboard';
import Identify from './pages/app/Identify';
import IdentifyDetail from './pages/app/IdentifyDetail';
import History from './pages/app/History';
import Dataset from './pages/app/Dataset';
import Evaluation from './pages/app/Evaluation';
import './App.css';

// Helper to check token expiration
const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // payload.exp is in seconds
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return true;
    }
    return false;
  } catch (e) {
    return true; // invalid token
  }
};

// Route wrapper for protected pages (require login)
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  
  if (!token || isTokenExpired(token)) {
    // If expired, clear storage and redirect
    if (token) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    }
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Route wrapper for auth pages (hide if already logged in)
const AuthRoute = ({ children }) => {
  const token = localStorage.getItem('access_token');
  if (token && !isTokenExpired(token)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
        
        {/* App Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/identify" element={<ProtectedRoute><Identify /></ProtectedRoute>} />
        <Route path="/identify/detail/:sessionId" element={<ProtectedRoute><IdentifyDetail /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/dataset" element={<ProtectedRoute><Dataset /></ProtectedRoute>} />
        <Route path="/evaluation" element={<ProtectedRoute><Evaluation /></ProtectedRoute>} />
        
        {/* Default redirect to login for now */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
