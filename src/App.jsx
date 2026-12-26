import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from './context/SettingsContext';
import AppLayout from './components/AppLayout';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import LiveWorkout from './pages/LiveWorkout';
import AIChat from './pages/AIChat';
import Analytics from './pages/Analytics';
import WorkoutHistory from './pages/WorkoutHistory';
import WorkoutReport from './pages/WorkoutReport';
import Settings from './pages/Settings';

export default function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          {/* Public landing page */}
          <Route path="/" element={<LandingPage />} />

          {/* Main application workspace (automatic deviceId isolation, no login required) */}
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="workout" element={<LiveWorkout />} />
            <Route path="chat" element={<AIChat />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="history" element={<WorkoutHistory />} />
            <Route path="reports" element={<WorkoutReport />} />
            <Route path="reports/:id" element={<WorkoutReport />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
