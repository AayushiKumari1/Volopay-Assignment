import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Dashboard from "./Dashboard.jsx";
import Editor from "./Editor.jsx";
import Share from "./Share.jsx";
import "./style.css";

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    addEventListener("hashchange", update);
    return () => removeEventListener("hashchange", update);
  }, []);

  const [, page, id] = hash.split("/");
  if (page === "share") return <Share key={id} token={id} />;
  return <Owner>{page === "r" ? <Editor key={id} id={id} /> : <Dashboard />}</Owner>;
}

function Owner({ children }) {
  const [signedIn, setSignedIn] = useState(!!sessionStorage.getItem("key"));
  if (signedIn) return children;
  return (
    <main>
      <h1>ChangeLog</h1>
      <form className="card" onSubmit={(e) => {
        e.preventDefault();
        sessionStorage.setItem("key", e.target.key.value);
        setSignedIn(true);
      }}>
        <input name="key" type="password" placeholder="Admin key" required />
        <button>Open dashboard</button>
      </form>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
