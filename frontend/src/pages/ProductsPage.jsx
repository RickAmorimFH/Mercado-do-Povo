import { useEffect, useState } from 'react';
import { apiRequest, formatDate, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';

const initialForm = {
  name: '',
  barcode: '',
  category: '',
  salePrice: '',
  costPrice: '',
  stockMin: 1,
};

export default function ProductsPage() {
  const { token } = useAuth();
  const { can } = usePermissions();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadProducts = () => apiRequest('/products', { token }).then(setProducts).catch((err) => setError(err.message));

  useEffect(() => {
    loadProducts();
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/products', { method: 'POST', body: form, token });
      setForm(initialForm);
      setFeedback('Produto cadastrado com sucesso.');
      loadProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/products/${id}`, { method: 'DELETE', token });
      loadProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid two-columns">
      {can('products', 'create') && (
        <section className="panel">
          <div className="panel-header">
            <h2>Novo produto</h2>
          </div>
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Nome
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Código de barras
              <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} required />
            </label>
            <label>
              Categoria
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </label>
            <label>
              Preço de venda
              <input type="number" step="0.01" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} required />
            </label>
            <label>
              Custo
              <input type="number" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} />
            </label>
            <label>
              Estoque mínimo
              <input type="number" value={form.stockMin} onChange={(e) => setForm({ ...form, stockMin: e.target.value })} />
            </label>
            {feedback ? <div className="alert success">{feedback}</div> : null}
            {error ? <div className="alert error">{error}</div> : null}
            <button className="btn success">Salvar produto</button>
          </form>
        </section>
      )}

      <section className="panel wide-panel">
        <div className="panel-header">
          <h2>Produtos cadastrados</h2>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Código</th>
                <th>Categoria</th>
                <th>Preço</th>
                <th>Estoque</th>
                <th>Próx. validade</th>
                {can('products', 'delete') ? <th>Ações</th> : null}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.barcode}</td>
                  <td>{product.category || '-'}</td>
                  <td>{money.format(Number(product.sale_price))}</td>
                  <td>{product.total_stock}</td>
                  <td>{product.next_expiry ? formatDate(product.next_expiry) : '-'}</td>
                  {can('products', 'delete') ? (
                    <td>
                      <button className="btn danger small" onClick={() => handleDelete(product.id)}>
                        Inativar
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
