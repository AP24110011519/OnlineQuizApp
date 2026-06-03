import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import AuthPage from './pages/AuthPage';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import QuizPage from './pages/QuizPage';
import ResultPage from './pages/ResultPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AdminQuizManager from './pages/AdminQuizManager';
import AdminQuestionManager from './pages/AdminQuestionManager';
import StudentHistory from './pages/StudentHistory';

// Components
import LoadingScreen from './components/common/LoadingScreen';
import Layout from './components/common/Layout';

const ProtectedRoute = ({ children, role }) => {
  const { user, token, initialized } = useAuth();
  if (!initialized) return <LoadingScreen />;
  if (!token || !user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, token, initialized } = useAuth();
  if (!initialized) return <LoadingScreen />;
  if (token && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="/login" element={<PublicRoute><AuthPage /></PublicRoute>} />

    {/* Student Routes */}
    <Route path="/dashboard" element={
      <ProtectedRoute role="student">
        <Layout><StudentDashboard /></Layout>
      </ProtectedRoute>
    } />
    <Route path="/quiz/:id" element={
      <ProtectedRoute role="student">
        <QuizPage />
      </ProtectedRoute>
    } />
    <Route path="/result/:attemptId" element={
      <ProtectedRoute role="student">
        <Layout><ResultPage /></Layout>
      </ProtectedRoute>
    } />
    <Route path="/leaderboard" element={
      <ProtectedRoute role="student">
        <Layout><LeaderboardPage /></Layout>
      </ProtectedRoute>
    } />
    <Route path="/history" element={
      <ProtectedRoute role="student">
        <Layout><StudentHistory /></Layout>
      </ProtectedRoute>
    } />

    {/* Admin Routes */}
    <Route path="/admin" element={
      <ProtectedRoute role="admin">
        <Layout><AdminDashboard /></Layout>
      </ProtectedRoute>
    } />
    <Route path="/admin/quizzes" element={
      <ProtectedRoute role="admin">
        <Layout><AdminQuizManager /></Layout>
      </ProtectedRoute>
    } />
    <Route path="/admin/quizzes/:quizId/questions" element={
      <ProtectedRoute role="admin">
        <Layout><AdminQuestionManager /></Layout>
      </ProtectedRoute>
    } />

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
