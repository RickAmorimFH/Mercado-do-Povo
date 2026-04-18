import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

export default function ProtectedRoute({ children, moduleName, action = 'read' }) {
  const { token, loading } = useAuth();
  const { can } = usePermissions();

  if (loading) return <div className="page-loading">Carregando...</div>;
  if (!token) return <Navigate to="/login" replace />;
  if (moduleName && !can(moduleName, action)) {
    return <div className="page-loading">Você não possui permissão para acessar esta tela.</div>;
  }

  return children;
}
