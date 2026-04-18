import { useEffect, useState } from 'react';
import { apiRequest, formatDate, formatDateTime, money } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ReportsPage() {
  const { token } = useAuth();
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });
  const [data, setData] = useState(null);

  const load = async () => {
    const query = filters.startDate && filters.endDate ? `?startDate=${filters.startDate}&endDate=${filters.endDate}` : '';
    const response = await apiRequest(`/reports/overview${query}`, { token });
    setData(response);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [token]);

  return (
    <div className="page-grid">
      <section className="panel">
        <div className="panel-header">
          <h2>Filtros do relatório</h2>
        </div>
        <div className="filters-row">
          <label>
            Início
            <input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
          </label>
          <label>
            Fim
            <input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
          </label>
          <button className="btn success" onClick={load}>
            Atualizar
          </button>
        </div>
      </section>

      {data && (
        <>
          <section className="panel">
            <div className="panel-header">
              <h2>Vendas por período</h2>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Qtde. vendas</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.salesByPeriod.map((row) => (
                    <tr key={row.date}>
                      <td>{formatDate(row.date)}</td>
                      <td>{row.sales_count}</td>
                      <td>{money.format(Number(row.total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                    <th>Quantidade</th>
                    <th>Receita</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((row) => (
                    <tr key={row.product_name}>
                      <td>{row.product_name}</td>
                      <td>{row.quantity}</td>
                      <td>{money.format(Number(row.revenue))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Produtos vencidos e perdas</h2>
            </div>
            <div className="summary-box warning">
              <strong>Perda financeira estimada</strong>
              <h3>{money.format(Number(data.losses.total_loss || 0))}</h3>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Lote</th>
                    <th>Validade</th>
                    <th>Saldo</th>
                    <th>Perda</th>
                  </tr>
                </thead>
                <tbody>
                  {data.expiredProducts.map((row) => (
                    <tr key={`${row.product_name}-${row.lot_code}`}>
                      <td>{row.product_name}</td>
                      <td>{row.lot_code}</td>
                      <td>{formatDate(row.expiry_date)}</td>
                      <td>{row.quantity_available}</td>
                      <td>{money.format(Number(row.estimated_loss))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Relatório de caixa</h2>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Categoria</th>
                    <th>Descrição</th>
                    <th>Valor</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cashFlow.map((row, index) => (
                    <tr key={`${row.created_at}-${index}`}>
                      <td>{row.type}</td>
                      <td>{row.category}</td>
                      <td>{row.description}</td>
                      <td>{money.format(Number(row.amount))}</td>
                      <td>{formatDateTime(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
