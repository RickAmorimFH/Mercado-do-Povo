import { useEffect, useState } from 'react';
import { apiRequest, formatDateTime } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

const initialForm = { name: '', username: '', password: '', role: 'CAIXA' };

export default function UsersPage() {
  const { token } = useAuth();
  const { can } = usePermissions();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = () => apiRequest('/users', { token }).then(setUsers).catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await apiRequest('/users', { method: 'POST', token, body: form });
      setFeedback('Usuário criado com sucesso.');
      setForm(initialForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid two-columns">
      {can('users', 'create') && (
        <section className="panel">
          <div className="panel-header">
            <h2>Novo usuário</h2>
          </div>
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Nome
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Login
              <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            </label>
            <label>
              Senha
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </label>
            <label>
              Perfil
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="ADMIN">ADMIN</option>
                <option value="GERENTE">GERENTE</option>
                <option value="CAIXA">CAIXA</option>
              </select>
            </label>
            {feedback ? <div className="alert success">{feedback}</div> : null}
            {error ? <div className="alert error">{error}</div> : null}
            <button className="btn success">Criar usuário</button>
          </form>
        </section>
      )}

      <section className="panel wide-panel">
        <div className="panel-header">
          <h2>Controle de usuários</h2>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Login</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Criado em</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>{user.active ? 'Ativo' : 'Inativo'}</td>
                  <td>{formatDateTime(user.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
