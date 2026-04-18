import { useEffect, useState } from 'react';
import { apiRequest, formatDate, money } from '../api';
import { useAuth } from '../context/AuthContext';

const initialForm = {
  productId: '',
  lotCode: '',
  expiryDate: '',
  quantity: '',
  purchasePrice: '',
};

export default function LotsPage() {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [lots, setLots] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [productsData, lotsData] = await Promise.all([
      apiRequest('/products', { token }),
      apiRequest('/lots', { token }),
    ]);
    setProducts(productsData);
    setLots(lotsData);
  };

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback('');
    setError('');
    try {
      await apiRequest(`/products/${form.productId}/lots`, {
        method: 'POST',
        token,
        body: form,
      });
      setForm(initialForm);
      setFeedback('Lote cadastrado com sucesso.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid two-columns">
      <section className="panel">
        <div className="panel-header">
          <h2>Cadastrar lote com validade</h2>
        </div>
        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Produto
            <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required>
              <option value="">Selecione</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Código do lote
            <input value={form.lotCode} onChange={(e) => setForm({ ...form, lotCode: e.target.value })} required />
          </label>
          <label>
            Data de validade
            <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} required />
          </label>
          <label>
            Quantidade
            <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
          </label>
          <label>
            Preço de compra do lote
            <input type="number" step="0.01" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} />
          </label>
          {feedback ? <div className="alert success">{feedback}</div> : null}
          {error ? <div className="alert error">{error}</div> : null}
          <button className="btn success">Salvar lote</button>
        </form>
      </section>

      <section className="panel wide-panel">
        <div className="panel-header">
          <h2>Lotes e validade</h2>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Lote</th>
                <th>Validade</th>
                <th>Saldo</th>
                <th>Custo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {lots.map((lot) => (
                <tr key={lot.id}>
                  <td>{lot.product_name}</td>
                  <td>{lot.lot_code}</td>
                  <td>{formatDate(lot.expiry_date)}</td>
                  <td>{lot.quantity_available}</td>
                  <td>{money.format(Number(lot.purchase_price || 0))}</td>
                  <td>
                    <span className={`status-pill ${lot.status === 'VENCIDO' ? 'danger' : lot.status === 'PROXIMO' ? 'warning' : 'success'}`}>
                      {lot.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
