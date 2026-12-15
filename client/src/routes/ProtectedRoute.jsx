import { Navigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading your workspace"
        className="flex min-h-dvh items-center justify-center bg-bg"
      >
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
