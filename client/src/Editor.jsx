import { useEffect, useState } from "react";
import { api } from "./api.js";
import Problem from "./Problem.jsx";

const toForm = (d) => ({ ...d, items: d.items.map((i) => ({ ...i, id: i._id })) });

export default function Editor({ id }) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [dirty, setDirty] = useState(false);

  const show = (d) => { setDoc(toForm(d)); setDirty(false); setError(null); };
  useEffect(() => { api(`/requests/${id}`).then(show).catch(setError); }, [id]);

  if (!doc) return <main><a href="#/">← Back</a><Problem error={error} /></main>;

  const change = (next) => { setDoc({ ...doc, ...next }); setDirty(true); };
  const changeItem = (n, next) =>
    change({ items: doc.items.map((i, x) => (x === n ? { ...i, ...next } : i)) });

  const save = () => api(`/requests/${id}`, "PUT", {
    client: doc.client, title: doc.title, dueDate: doc.dueDate,
    items: doc.items.map(({ id, title, description, priority }) => ({ id, title, description, priority })),
  }).then(show).catch(setError);
  const publish = () => api(`/requests/${id}/publish`, "POST").then(show).catch(setError);
  const link = `${location.origin}/#/share/${doc.shareToken}`;

  return (
    <main>
      <a href="#/">← Back</a>
      <h1>Edit request <span className="badge">{doc.published ? "Published" : "Draft"}</span></h1>
      <div className="card">
        <label>Client<input value={doc.client} onChange={(e) => change({ client: e.target.value })} /></label>
        <label>Title<input value={doc.title} onChange={(e) => change({ title: e.target.value })} /></label>
        <label>Due date<input type="date" value={doc.dueDate} onChange={(e) => change({ dueDate: e.target.value })} /></label>
      </div>

      {doc.items.map((item, n) => (
        <div className="card" key={item.id || item.key}>
          <span className={`badge ${item.decision}`}>{item.decision || "new"}</span>
          {item.comment && <p>Client says: {item.comment}</p>}
          <input aria-label="Change title" value={item.title} onChange={(e) => changeItem(n, { title: e.target.value })} />
          <textarea aria-label="Description" rows="3" value={item.description} onChange={(e) => changeItem(n, { description: e.target.value })} />
          <select aria-label="Priority" value={item.priority} onChange={(e) => changeItem(n, { priority: e.target.value })}>
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          {doc.items.length > 1 && (
            <button className="plain" onClick={() => change({ items: doc.items.filter((_, x) => x !== n) })}>Remove</button>
          )}
        </div>
      ))}

      <button className="plain" onClick={() => change({ items: [...doc.items, { key: Date.now(), title: "", description: "", priority: "medium" }] })}>Add change</button>
      <Problem error={error} />
      <div>
        <button onClick={save} disabled={!dirty}>Save</button>
        <button onClick={publish} disabled={dirty || doc.published}>Publish</button>
      </div>

      {doc.published && <p className="card">Send this link to your client:<br /><a href={link}>{link}</a></p>}

      <h2>History</h2>
      <ul>
        {doc.history.map((h) => <li key={h._id}>{new Date(h.at).toLocaleString()} · {h.by}: {h.action}</li>)}
      </ul>
    </main>
  );
}
