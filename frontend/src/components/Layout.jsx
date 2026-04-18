import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import NotificationBell from './NotificationBell';

const menuItems = [
  { to: '/', label: 'Dashboard', moduleName: 'dashboard' },
  { to: '/produtos', label: 'Produtos', moduleName: 'products' },
  { to: '/lotes', label: 'Lotes', moduleName: 'lots' },
  { to: '/pdv', label: 'PDV', moduleName: 'pdv' },
  { to: '/relatorios', label: 'Relatórios', moduleName: 'reports' },
  { to: '/financeiro', label: 'Financeiro', moduleName: 'finance' },
  { to: '/usuarios', label: 'Usuários', moduleName: 'users' },
  { to: '/logs', label: 'Logs', moduleName: 'logs' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { can } = usePermissions();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span>🛒</span>
          <div>
            <strong>Mercado do Povo</strong>
            <small>ERP + PDV SaaS</small>
          </div>
        </Link>
        <nav>
          {menuItems
            .filter((item) => can(item.moduleName, 'read'))
            .map((item) => (
              <NavLink key={item.to} to={item.to} end className="nav-link">
                {item.label}
              </NavLink>
            ))}
        </nav>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div>
            <h1>Olá, {user?.name}</h1>
            <p>
              Perfil: <strong>{user?.role}</strong>
            </p>
          </div>
          <div className="topbar-actions">
            <NotificationBell />
            <button className="btn secondary" onClick={logout}>
              Sair
            </button>
          </div>
        </header>
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
