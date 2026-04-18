import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import LotsPage from './pages/LotsPage';
import PdvPage from './pages/PdvPage';
import ReportsPage from './pages/ReportsPage';
import FinancePage from './pages/FinancePage';
import UsersPage from './pages/UsersPage';
import ActivityLogsPage from './pages/ActivityLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <ProtectedRoute moduleName="dashboard">
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="produtos" element={<ProtectedRoute moduleName="products"><ProductsPage /></ProtectedRoute>} />
            <Route path="lotes" element={<ProtectedRoute moduleName="lots"><LotsPage /></ProtectedRoute>} />
            <Route path="pdv" element={<ProtectedRoute moduleName="pdv"><PdvPage /></ProtectedRoute>} />
            <Route path="relatorios" element={<ProtectedRoute moduleName="reports"><ReportsPage /></ProtectedRoute>} />
            <Route path="financeiro" element={<ProtectedRoute moduleName="finance"><FinancePage /></ProtectedRoute>} />
            <Route path="usuarios" element={<ProtectedRoute moduleName="users"><UsersPage /></ProtectedRoute>} />
            <Route path="logs" element={<ProtectedRoute moduleName="logs"><ActivityLogsPage /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
