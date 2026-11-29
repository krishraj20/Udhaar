import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StampCard from './StampCard';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <StampCard className="text-center py-8 px-10">
          <p className="font-heading text-subheading animate-pulse text-ink">
            Loading your account…
          </p>
        </StampCard>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

