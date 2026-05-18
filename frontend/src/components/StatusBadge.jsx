export default function StatusBadge({ status }) {
  const s = (status || 'pending').toLowerCase();
  return (
    <span className={`status-badge ${s}`}>
      <span className="dot" />
      {s}
    </span>
  );
}
