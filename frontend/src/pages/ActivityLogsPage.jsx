import { useEffect, useState } from 'react';
import { apiRequest, formatDateTime } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ActivityLogsPage() {
  const { token } = useAuth();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    apiRequest('/logs', { token }).then(setLogs).catch(() => {});
  }, [token]);

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Log de atividades</h2>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Quando</th>
              <th>Usuário</th>
              <th>Módulo</th>
              <th>Ação</th>
              <th>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{formatDateTime(log.created_at)}</td>
                <td>{log.user_name || 'Sistema'}</td>
                <td>{log.module_name}</td>
                <td>{log.action}</td>
                <td>{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
