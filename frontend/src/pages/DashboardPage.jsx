import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { apiRequest, money } from '../api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

export default function DashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/dashboard', { token }).then(setData).catch(() => {});
  }, [token]);

  if (!data) return <div className="panel">Carregando dashboard...</div>;

  return (
    <div className="page-grid">
      <section className="stats-grid">
        <StatCard title="Faturamento total" value={data.summary.totalRevenue} type="success" />
        <StatCard title="Faturamento de hoje" value={data.summary.todayRevenue} type="success" />
        <StatCard title="Lucro estimado" value={data.summary.estimatedProfit} type="success" />
        <StatCard title="Total de vendas" value={data.summary.totalSales} currency={false} />
        <StatCard title="Alertas de estoque" value={data.summary.lowStockCount} currency={false} type="warning" />
        <StatCard title="Lotes vencidos" value={data.summary.expiredLotsCount} currency={false} type="danger" />
      </section>

      <section className="panel chart-panel">
        <div className="panel-header">
          <h2>Vendas diárias</h2>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.salesByDay}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip formatter={(value) => money.format(Number(value))} />
              <Line type="monotone" dataKey="total" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel chart-panel">
        <div className="panel-header">
          <h2>Vendas mensais</h2>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.salesByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip formatter={(value) => money.format(Number(value))} />
              <Bar dataKey="total" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Produtos mais vendidos</h2>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Qtd.</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {data.topProducts.length === 0 ? (
                <tr>
                  <td colSpan="3">Nenhuma venda registrada ainda.</td>
                </tr>
              ) : (
                data.topProducts.map((item) => (
                  <tr key={item.product_name}>
                    <td>{item.product_name}</td>
                    <td>{item.quantity}</td>
                    <td>{money.format(Number(item.total))}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Alertas operacionais</h2>
        </div>
        <div className="alert-list">
          {data.stockAlerts.map((item) => (
            <div key={item.name} className="mini-alert warning">
              ⚠️ {item.name} com estoque {item.total_stock} / mínimo {item.stock_min}
            </div>
          ))}
          {data.expiredProducts.map((item) => (
            <div key={`${item.name}-${item.lot_code}`} className="mini-alert danger">
              ❌ {item.name} - lote {item.lot_code} vencido
            </div>
          ))}
          {data.stockAlerts.length === 0 && data.expiredProducts.length === 0 ? (
            <div className="mini-alert success">Tudo sob controle no momento.</div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
