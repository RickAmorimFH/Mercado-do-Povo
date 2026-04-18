import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../api';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ expired: [], nearExpiry: [], total: 0 });

  useEffect(() => {
    if (!token) return;
    const load = () => apiRequest('/notifications', { token }).then(setData).catch(() => {});
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [token]);

  return (
    <div className="notification-wrapper">
      <button className="icon-button" onClick={() => setOpen((current) => !current)}>
        🔔
        {data.total > 0 && <span className="notification-badge">{data.total}</span>}
      </button>
      {open && (
        <div className="notification-dropdown">
          <h4>Notificações inteligentes</h4>
          <div className="notification-group">
            <p>❌ Produtos vencidos</p>
            {data.expired.length === 0 ? (
              <small>Nenhum lote vencido.</small>
            ) : (
              data.expired.map((item) => (
                <div key={`expired-${item.id}`} className="notification-item danger">
                  <strong>{item.product_name}</strong>
                  <span>Lote: {item.lot_code}</span>
                  <span>Validade: {formatDate(item.expiry_date)}</span>
                </div>
              ))
            )}
          </div>
          <div className="notification-group">
            <p>⚠️ Próximos do vencimento</p>
            {data.nearExpiry.length === 0 ? (
              <small>Nenhum lote próximo do vencimento.</small>
            ) : (
              data.nearExpiry.map((item) => (
                <div key={`near-${item.id}`} className="notification-item warning">
                  <strong>{item.product_name}</strong>
                  <span>Lote: {item.lot_code}</span>
                  <span>Validade: {formatDate(item.expiry_date)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
