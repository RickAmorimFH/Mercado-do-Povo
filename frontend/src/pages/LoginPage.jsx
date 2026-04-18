import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, token } = useAuth();
  const [form, setForm] = useState({ username: 'admin', password: 'admin123' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to="/" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div>
          <h1>Mercado do Povo</h1>
          <p>Sistema profissional de gestão, estoque, PDV e financeiro.</p>
        </div>
        <label>
          Usuário
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="Digite o usuário"
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Digite a senha"
          />
        </label>
        {error ? <div className="alert error">{error}</div> : null}
        <button className="btn success" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
        <div className="demo-access">
          <strong>Acessos demo</strong>
          <span>admin / admin123</span>
          <span>gerente / gerente123</span>
          <span>caixa / caixa123</span>
        </div>
      </form>
    </div>
  );
}
