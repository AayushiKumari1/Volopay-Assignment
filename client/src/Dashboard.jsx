import { useEffect, useState } from "react";
import { api } from "./api.js";
import Problem from "./Problem.jsx";

export default function Dashboard() {
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { api("/requests").then(setList).catch(setError); }, []);

  async function create() {
    try {
      const doc = await api("/requests", "POST", {
        client: "New client", title: "New change request", items: [{ title: "First change" }],
      });
      location.hash = `#/r/${doc._id}`;
    } catch (e) { setError(e); }
  }

  return (
    <main>
      <h1>ChangeLog</h1>
      <Problem error={error} />
      <button onClick={create}>New request</button>
      {list?.length === 0 && <p>No requests yet. Ask Claude to create one.</p>}
      {list?.map((r) => (
        <div className="card" key={r._id}>
          <a href={`#/r/${r._id}`}><b>{r.title}</b></a>
          <div>{r.client} · {r.published ? "Published" : "Draft"} · {r.items.filter((i) => i.decision === "approved").length}/{r.items.length} approved</div>
        </div>
      ))}
    </main>
  );
}
