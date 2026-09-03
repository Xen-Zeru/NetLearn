import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { PublicOnly, RequireAdmin, RequireAuth } from './components/common/RouteGuards';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/user/Dashboard';
import Topics from './pages/user/Topics';
import TopicDetails from './pages/user/TopicDetails';
import LessonViewer from './pages/user/LessonViewer';
import Leaderboard from './pages/user/Leaderboard';
import Achievements from './pages/user/Achievements';
import Profile from './pages/user/Profile';
import Quizzes from './pages/user/Quizzes';
import QuizTake from './pages/user/QuizTake';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/Users';
import AdminTopics from './pages/admin/Topics';
import AdminLessons from './pages/admin/Lessons';
import AdminQuizzes from './pages/admin/Quizzes';
import AdminAchievements from './pages/admin/Achievements';
import Analytics from './pages/admin/Analytics';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      {/* Landing page — always public */}
      <Route path="/landing" element={<Landing />} />

      {/* Public auth routes */}
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />

      {/* User routes (any authenticated user) */}
      <Route
        element={
          <RequireAuth>
            <Layout variant="user" />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="topics" element={<Topics />} />
        <Route path="topics/:topicId" element={<TopicDetails />} />
        <Route path="lessons/:lessonId" element={<LessonViewer />} />
        <Route path="quizzes" element={<Quizzes />} />
        <Route path="quizzes/:quizId" element={<QuizTake />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="achievements" element={<Achievements />} />
        <Route path="profile" element={<Profile />} />
        <Route path="profile/:userId" element={<Profile />} />
      </Route>

      {/* Admin routes (ADMIN role only) */}
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <Layout variant="admin" />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="topics" element={<AdminTopics />} />
        <Route path="lessons" element={<AdminLessons />} />
        <Route path="quizzes" element={<AdminQuizzes />} />
        <Route path="achievements" element={<AdminAchievements />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
