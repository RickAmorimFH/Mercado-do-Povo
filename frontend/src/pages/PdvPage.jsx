import { useEffect, useMemo, useState } from 'react';
import { apiRequest, money } from '../api';
import { useAuth } from '../context/AuthContext';
import CouponModal from '../components/CouponModal';

export default function PdvPage() {
  const { token } = useAuth();
  const [barcode, setBarcode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [paymentDetails, setPaymentDetails] = useState('');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [coupon, setCoupon] = useState(null);

  useEffect(() => {
    apiRequest('/products', { token }).then(setProducts).catch(() => {});
  }, [token]);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.total, 0), [cart]);

  const addToCart = (productInfo) => {
    setCart((current) => {
      const existing = current.find((item) => item.productId === productInfo.product.id);
      if (existing) {
        return current.map((item) =>
          item.productId === productInfo.product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total: (item.quantity + 1) * item.unitPrice,
              }
            : item
        );
      }
      return [
        ...current,
        {
          productId: productInfo.product.id,
          productName: productInfo.product.name,
          quantity: 1,
          unitPrice: Number(productInfo.product.salePrice),
          total: Number(productInfo.product.salePrice),
          lotId: productInfo.selectedLot.id,
        },
      ];
    });
  };

  const handleBarcodeSearch = async () => {
    if (!barcode) return;
    setError('');
    setFeedback('');
    try {
      const data = await apiRequest(`/pdv/product-by-barcode/${barcode}`, { token });
      addToCart(data);
      setFeedback(`Produto ${data.product.name} adicionado usando FEFO.`);
      setBarcode('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleManualAdd = async (event) => {
    const value = event.target.value;
    if (!value) return;
    const product = products.find((item) => String(item.id) === value);
    if (!product) return;
    setBarcode(product.barcode);
    try {
      const data = await apiRequest(`/pdv/product-by-barcode/${product.barcode}`, { token });
      addToCart(data);
      setFeedback(`Produto ${data.product.name} adicionado ao carrinho.`);
    } catch (err) {
      setError(err.message);
    }
    event.target.value = '';
  };

  const updateQuantity = (productId, quantity) => {
    setCart((current) =>
      current
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity, total: quantity * item.unitPrice }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const finalizeSale = async () => {
    setError('');
    setFeedback('');
    try {
      const response = await apiRequest('/sales', {
        method: 'POST',
        token,
        body: {
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          paymentMethod,
          paymentDetails,
        },
      });
      setCoupon(response.sale);
      setCart([]);
      setFeedback(response.message);
      const refreshedProducts = await apiRequest('/products', { token });
      setProducts(refreshedProducts);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid two-columns">
      <section className="panel pdv-panel">
        <div className="panel-header">
          <h2>PDV profissional</h2>
        </div>
        <div className="pdv-actions">
          <input
            className="barcode-input"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="Digite ou escaneie o código de barras"
            onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSearch()}
          />
          <button className="btn success" onClick={handleBarcodeSearch}>
            Ler código
          </button>
          <select onChange={handleManualAdd} defaultValue="">
            <option value="">Adicionar manualmente</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </div>

        {feedback ? <div className="alert success">{feedback}</div> : null}
        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qtd.</th>
                <th>Unit.</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {cart.length === 0 ? (
                <tr>
                  <td colSpan="4">Nenhum item no carrinho.</td>
                </tr>
              ) : (
                cart.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.productName}</td>
                    <td>
                      <input
                        className="qty-input"
                        type="number"
                        min="0"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                      />
                    </td>
                    <td>{money.format(item.unitPrice)}</td>
                    <td>{money.format(item.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Finalização</h2>
        </div>
        <div className="summary-box">
          <strong>Total da venda</strong>
          <h3>{money.format(total)}</h3>
        </div>
        <div className="form-grid">
          <label>
            Forma de pagamento
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option>PIX</option>
              <option>DINHEIRO</option>
              <option>CARTÃO DE CRÉDITO</option>
              <option>CARTÃO DE DÉBITO</option>
              <option>BOLETO</option>
            </select>
          </label>
          <label>
            Detalhes do pagamento
            <input value={paymentDetails} onChange={(e) => setPaymentDetails(e.target.value)} placeholder="Ex.: troco, parcelas, bandeira" />
          </label>
        </div>
        <button className="btn success large" onClick={finalizeSale} disabled={cart.length === 0}>
          Finalizar venda
        </button>
        <p className="hint">Produtos vencidos são bloqueados e a venda usa FEFO automaticamente.</p>
      </section>

      <CouponModal sale={coupon} onClose={() => setCoupon(null)} />
    </div>
  );
}
