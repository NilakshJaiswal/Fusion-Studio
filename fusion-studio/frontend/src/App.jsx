import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import ProtectedRoute from '@/components/ProtectedRoute';
import PublicOnlyRoute from '@/components/PublicOnlyRoute';
import DashboardLayout from '@/layouts/DashboardLayout';

import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';
import Studio from '@/pages/Studio';
import AnimateReplace from '@/pages/AnimateReplace';
import Campaigns from '@/pages/Campaigns';
import Credits from '@/pages/Credits';
import Upgrade from '@/pages/Upgrade';
import Training from '@/pages/Training';
import Bonuses from '@/pages/Bonuses';
import Support from '@/pages/Support';
import Profile from '@/pages/Profile';
import NotFound from '@/pages/NotFound';

const App = () => (
  <>
    <Routes>
      <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
      <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
      <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
      <Route path="/reset-password/:token" element={<PublicOnlyRoute><ResetPassword /></PublicOnlyRoute>} />

      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/animate-replace" element={<AnimateReplace />} />
        <Route path="/all-videos" element={<Campaigns />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/credits" element={<Credits />} />
        <Route path="/upgrade" element={<Upgrade />} />
        <Route path="/training" element={<Training />} />
        <Route path="/bonuses" element={<Bonuses />} />
        <Route path="/support" element={<Support />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>

    <ToastContainer position="bottom-right" theme="dark" autoClose={4000} newestOnTop pauseOnHover />
  </>
);

export default App;
