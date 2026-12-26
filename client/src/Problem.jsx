export default function Problem({ error }) {
  if (!error) return null;
  return (
    <p className="error">
      {error.message}{" "}
      {error.status === 401 && (
        <button className="plain" onClick={() => { sessionStorage.clear(); location.reload(); }}>
          Enter key again
        </button>
      )}
    </p>
  );
}
