export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="ss-card p-5 text-center">
      {icon && <div className="fs-1 text-indigo mb-3">{icon}</div>}
      <h5 className="fw-semibold mb-2">{title}</h5>
      <p className="text-muted mb-3 mx-auto" style={{ maxWidth: '420px' }}>
        {description}
      </p>
      {action}
    </div>
  );
}
