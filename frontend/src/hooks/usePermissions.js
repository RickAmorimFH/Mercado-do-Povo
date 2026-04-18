import { useAuth } from '../context/AuthContext';

export function usePermissions() {
  const { user } = useAuth();

  function can(moduleName, action) {
    return user?.permissions?.[moduleName]?.includes(action) ?? false;
  }

  return { can, role: user?.role };
}
