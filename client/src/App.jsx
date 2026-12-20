import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext.jsx";
import { useAuth } from "./auth/useAuth";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import AppShell from "./components/AppShell";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import DiscoverPage from "./pages/DiscoverPage";
import MusicianProfilePage from "./pages/MusicianProfilePage";
import OpeningsPage from "./pages/OpeningsPage";
import CollaborationsPage from "./pages/CollaborationsPage";
import AuditionsPage from "./pages/AuditionsPage";
import ProfilePage from "./pages/ProfilePage";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading" aria-label="Loading" />;
  return <Navigate to={user ? "/dashboard" : "/"} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/musicians/:id" element={<MusicianProfilePage />} />
          <Route path="/openings" element={<OpeningsPage />} />
          <Route path="/collaborations" element={<CollaborationsPage />} />
          <Route path="/auditions" element={<AuditionsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="/home" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
