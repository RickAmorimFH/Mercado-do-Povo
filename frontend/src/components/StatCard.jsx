import { money } from '../api';

export default function StatCard({ title, value, type = 'neutral', currency = true }) {
  return (
    <div className={`stat-card ${type}`}>
      <span>{title}</span>
      <strong>{currency ? money.format(Number(value || 0)) : value}</strong>
    </div>
  );
}
