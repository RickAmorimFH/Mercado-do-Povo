import { useEffect, useState } from 'react';
import { apiRequest, formatDateTime, money } from '../api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

const initialForm = {
  type: 'SAIDA',
  amount: '',
  category: '',
  description: '',
};

export default function FinancePage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = () => apiRequest('/finance/summary', { token }).then(setSummary).catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback('');
    setError('');
    try {
      await apiRequest('/finance/transactions', { method: 'POST', token, body: form });
      setForm(initialForm);
      setFeedback('Lançamento financeiro registrado com sucesso.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid two-columns">
      <section className="panel">
        <div className="panel-header">
          <h2>Lançamento financeiro</h2>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Tipo
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="ENTRADA">Entrada</option>
              <option value="SAIDA">Saída</option>
            </select>
          </label>
          <label>
            Valor
            <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          </label>
          <label>
            Categoria
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
          </label>
          <label>
            Descrição
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          {feedback ? <div className="alert success">{feedback}</div> : null}
          {error ? <div className="alert error">{error}</div> : null}
          <button className="btn success">Lançar</button>
        </form>
      </section>

      <section className="panel wide-panel">
        <div className="panel-header">
          <h2>Resumo financeiro</h2>
        </div>
        {summary && (
          <>
            <div className="stats-grid compact">
              <StatCard title="Entradas" value={summary.entries} type="success" />
              <StatCard title="Saídas" value={summary.exits} type="danger" />
              <StatCard title="Saldo" value={summary.balance} type="warning" />
              <StatCard title="Lucro diário" value={summary.dailyProfit} type="success" />
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Categoria</th>
                    <th>Descrição</th>
                    <th>Valor</th>
                    <th>Responsável</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.transactions.map((item) => (
                    <tr key={item.id}>
                      <td>{item.type}</td>
                      <td>{item.category}</td>
                      <td>{item.description}</td>
                      <td>{money.format(Number(item.amount))}</td>
                      <td>{item.created_by_name || '-'}</td>
                      <td>{formatDateTime(item.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
