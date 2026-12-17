export default function LoadingState({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center text-center p-4 ${
        fullScreen ? 'min-vh-100' : 'py-5'
      }`}
    >
      <div className="spinner-border text-indigo mb-3" role="status" aria-hidden="true" />
      <p className="text-muted mb-0">{message}</p>
    </div>
  );
}
