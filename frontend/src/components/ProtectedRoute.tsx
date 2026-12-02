import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading || user) return;
    navigate('/login', { state: { from: location.pathname + location.search }, replace: true });
  }, [user, loading, location.pathname + location.search, navigate]);

  if (loading) return null;
  if (!user) return null;
  return children;
}
