import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Home() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch all forms from server
    api
      .get("/forms")
      .then((res) => {
        setForms(res.data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div style={{ padding: "30px", textAlign: "center" }}>
      <h1>Online Form Builder</h1>
      <p>Create forms and collect responses easily</p>

      <Link to="/create">
        <button className="btn btn-primary">+ Create New Form</button>
      </Link>

      <hr style={{ margin: "30px auto", maxWidth: "600px" }} />

      <h2>Your Forms</h2>

      {loading && <p>Loading forms...</p>}

      {!loading && forms.length === 0 && (
        <p>No forms yet. Click "Create New Form" to get started!</p>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "16px",
          justifyContent: "center",
          marginTop: "16px",
        }}
      >
        {forms.map((form) => (
          <div
            key={form.id}
            className="card"
            style={{ maxWidth: "300px", textAlign: "left" }}
          >
            <h3 style={{ marginBottom: "8px" }}>{form.title}</h3>
            <p style={{ fontSize: "0.85rem", color: "#888" }}>
              Form ID: {form.id}
            </p>
            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
              <Link to={`/fill/${form.id}`}>
                <button className="btn btn-primary">Fill</button>
              </Link>
              <Link to={`/responses/${form.id}`}>
                <button className="btn btn-secondary">Responses</button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}