import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FullScreenLoader } from './Loader';

interface GuardProps {
  children: ReactNode;
}

/**
 * Guard for the learner area. Admins have their own dashboard and cannot
 * browse learner pages — they are redirected to /admin.
 */
export function RequireAuth({ children }: GuardProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoader />;
  }
  if (!user) {
    return <Navigate to="/landing" state={{ from: location.pathname }} replace />;
  }
  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: GuardProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullScreenLoader />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function PublicOnly({ children }: GuardProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <FullScreenLoader />;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
