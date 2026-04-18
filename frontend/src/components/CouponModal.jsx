import { formatDateTime, money } from '../api';

export default function CouponModal({ sale, onClose }) {
  if (!sale) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal coupon-modal">
        <div id="coupon-print-area">
          <div className="coupon-header">
            <h3>Mercado do Povo</h3>
            <p>Cupom fiscal simulado</p>
            <p>Venda nº {sale.saleNumber}</p>
            <p>{formatDateTime(sale.createdAt)}</p>
          </div>
          <div className="coupon-body">
            {sale.items.map((item, index) => (
              <div key={`${item.productId}-${index}`} className="coupon-line">
                <div>
                  <strong>{item.productName}</strong>
                  <span>
                    {item.quantity} x {money.format(item.unitPrice)}
                  </span>
                </div>
                <strong>{money.format(item.total)}</strong>
              </div>
            ))}
          </div>
          <div className="coupon-footer">
            <p>Forma de pagamento: {sale.paymentMethod}</p>
            {sale.paymentDetails ? <p>Detalhes: {sale.paymentDetails}</p> : null}
            <p>Total: {money.format(sale.total)}</p>
            <p>Obrigado pela preferência!</p>
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn success" onClick={() => window.print()}>
            Imprimir / PDF
          </button>
          <button className="btn secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
