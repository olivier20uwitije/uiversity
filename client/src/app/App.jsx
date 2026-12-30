import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { LoadingState } from '../components/common/UI.jsx';
import LandingPage from '../pages/LandingPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import RegisterPage from '../pages/RegisterPage.jsx';
import ForgotPasswordPage from '../pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../pages/ResetPasswordPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import CoursesPage from '../pages/CoursesPage.jsx';
import LearningPage from '../pages/LearningPage.jsx';
import PlannerPage from '../pages/PlannerPage.jsx';
import TasksPage from '../pages/TasksPage.jsx';
import SkillsPage from '../pages/SkillsPage.jsx';
import CareerPage from '../pages/CareerPage.jsx';
import OpportunitiesPage from '../pages/OpportunitiesPage.jsx';
import ProjectsPage from '../pages/ProjectsPage.jsx';
import PortfolioPage from '../pages/PortfolioPage.jsx';
import CommunityPage from '../pages/CommunityPage.jsx';
import StudyGroupsPage from '../pages/StudyGroupsPage.jsx';
import MentorshipPage from '../pages/MentorshipPage.jsx';
import FinancePage from '../pages/FinancePage.jsx';
import AnnouncementsPage from '../pages/AnnouncementsPage.jsx';
import NotificationsPage from '../pages/NotificationsPage.jsx';
import ReportsPage from '../pages/ReportsPage.jsx';
import SettingsPage from '../pages/SettingsPage.jsx';
import AdminPage from '../pages/AdminPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="p-8"><LoadingState label="Checking your session..." /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (!user?.role?.includes('admin')) return <Navigate to="/dashboard" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Loading..." />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        element={
          <PublicOnly>
            <AuthLayout />
          </PublicOnly>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>
      <Route path="/reset-password/:token?" element={<ResetPasswordPage />} />

      <Route
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/learning" element={<LearningPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/career" element={<CareerPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/study-groups" element={<StudyGroupsPage />} />
        <Route path="/mentorship" element={<MentorshipPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminPage />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
