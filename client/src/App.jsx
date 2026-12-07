import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Spinner from './components/ui/Spinner';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RoleRoute from './components/layout/RoleRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ContractsList from './pages/ContractsList';
import ContractNew from './pages/ContractNew';
import ContractEdit from './pages/ContractEdit';
import ContractDetail from './pages/ContractDetail';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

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
  );
}

export default App;
