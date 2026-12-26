import { useEffect, useState } from "react";
import { api } from "./api.js";

export default function Share({ token }) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  const [comments, setComments] = useState({});
  const [busy, setBusy] = useState(false);

  const load = () => api(`/share/${token}`).then(setDoc).catch((e) => { setDoc(null); setError(e.message); });
  useEffect(() => { load(); }, []);

  async function decide(itemId, decision) {
    setBusy(true);
    try {
      setDoc(await api(`/share/${token}/items/${itemId}`, "POST", {
        decision, comment: comments[itemId] || "", version: doc.version,
      }));
      setError("");
    } catch (e) {
      setError(e.message);
      await load();
    }
    setBusy(false);
  }

  if (!doc) return <main><p>{error || "Loading..."}</p></main>;

  return (
    <main>
      <h1>{doc.title}</h1>
      <p>For {doc.client}{doc.dueDate && ` · Due ${doc.dueDate}`}. Please approve or reject each change.</p>
      {error && <p className="error">{error}</p>}
      {doc.items.map((i) => (
        <div className="card" key={i._id}>
          <b>{i.title}</b> <span className={`badge ${i.decision}`}>{i.decision}</span>
          <p>{i.description}</p>
          <small>Priority: {i.priority}</small>
          {i.comment && <p>Your comment: {i.comment}</p>}
          <input placeholder="Comment (optional)" maxLength="500" value={comments[i._id] || ""}
            onChange={(e) => setComments({ ...comments, [i._id]: e.target.value })} />
          <button disabled={busy} onClick={() => decide(i._id, "approved")}>Approve</button>
          <button disabled={busy} className="plain" onClick={() => decide(i._id, "rejected")}>Reject</button>
        </div>
      ))}
    </main>
  );
}
