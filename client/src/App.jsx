// App.jsx - routes of the single-page application.
// AI-assisted: generated with Claude (Anthropic), reviewed by the student.
import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import BananaRain from './components/BananaRain.jsx';
import JungleBackdrop from './components/JungleBackdrop.jsx';
import VideoPanel from './components/VideoPanel.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Game from './pages/Game.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  const [showVideo, setShowVideo] = useState(false);

  return (
    <>
      <JungleBackdrop />
      <BananaRain />
      <NavBar videoOpen={showVideo} onToggleVideo={() => setShowVideo((open) => !open)} />
      {showVideo && <VideoPanel onClose={() => setShowVideo(false)} />}
      <main className="container">
        <Routes>
          <Route path="/" element={<ProtectedRoute><Game /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
