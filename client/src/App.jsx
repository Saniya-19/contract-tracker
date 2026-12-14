import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Spinner from './components/ui/Spinner';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RoleRoute from './components/layout/RoleRoute';

const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ContractsList = lazy(() => import('./pages/ContractsList'));
const ContractNew = lazy(() => import('./pages/ContractNew'));
const ContractEdit = lazy(() => import('./pages/ContractEdit'));
const ContractDetail = lazy(() => import('./pages/ContractDetail'));
const Notifications = lazy(() => import('./pages/Notifications'));
const NotFound = lazy(() => import('./pages/NotFound'));

function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Spinner fullPage label="Checking session..." />;
  }

  if (isAuthenticated) {
    const fromLocation = location.state?.from;
    const redirectTo = fromLocation?.pathname
      ? `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`
      : '/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export function App() {
  return (
    <Suspense fallback={<Spinner fullPage label="Loading page..." />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected routes inside the authenticated app shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/contracts" element={<ContractsList />} />

            {/* Freelancer-only contract creation & draft builder */}
            <Route element={<RoleRoute allowedRoles={['freelancer']} />}>
              <Route path="/contracts/new" element={<ContractNew />} />
              <Route path="/contracts/:id/edit" element={<ContractEdit />} />
            </Route>

            <Route path="/contracts/:id" element={<ContractDetail />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>
        </Route>

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default App;
