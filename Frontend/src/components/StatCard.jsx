export default function StatCard({ label, value, hint, icon }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <strong>{value ?? 0}</strong>
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
      <span className="stat-accent" />
    </article>
  );
}
