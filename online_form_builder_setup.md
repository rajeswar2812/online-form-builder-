# Online Form Builder - Complete Setup Guide

This document contains everything you need to implement the **Online Form Builder** project from scratch on another system. It includes the directory structure, terminal commands, and the complete source code for both the backend (Node.js/SQLite) and frontend (React).

---

## 1. Prerequisites
Ensure you have the following installed on your system:
- **Node.js** (v14 or higher)
- **npm** (comes with Node.js)

---

## 2. Project Initialization
Open your terminal and create the main project folder:

```bash
mkdir online-form-builder
cd online-form-builder
```

---

## 3. Backend Setup (Server)

### 3.1 Initialize Server
```bash
mkdir server
cd server
npm init -y
npm install express cors sqlite3
```

Update the `package.json` in the `server` folder to include the start script:
```json
{
  "name": "server",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "express": "^5.2.1",
    "sqlite3": "^6.0.1"
  }
}
```

### 3.2 Create `db.js`
Create a file named `db.js` inside the `server` folder and paste this code:
```javascript
const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./forms.db");

db.serialize(() => {
  // WAL mode = much better concurrency; no "database is locked" on writes
  db.run("PRAGMA journal_mode = WAL;");
  // Wait up to 5 seconds before giving up on a locked db, instead of failing instantly
  db.run("PRAGMA busy_timeout = 5000;");
  db.run("PRAGMA foreign_keys = ON;");
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS forms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      form_id INTEGER,
      label TEXT,
      type TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      form_id INTEGER,
      data TEXT
    )
  `);
});

module.exports = db;
```

### 3.3 Create `server.js`
Create a file named `server.js` inside the `server` folder and paste this code:
```javascript
const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = 5000;

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function sendError(res, err, status = 500) {
  console.error(err);
  return res.status(status).json({ error: err.message || err });
}

function insertFields(formId, fields, callback) {
  if (!fields || fields.length === 0) {
    return callback();
  }

  let remaining = fields.length;
  let hasError = false;

  fields.forEach((field) => {
    db.run(
      "INSERT INTO fields (form_id, label, type) VALUES (?, ?, ?)",
      [formId, field.label, field.type],
      function (err) {
        if (hasError) return;
        if (err) {
          hasError = true;
          return callback(err);
        }

        remaining -= 1;
        if (remaining === 0) {
          callback();
        }
      }
    );
  });
}

/* Get All Forms */
app.get("/forms", (req, res) => {
  db.all("SELECT * FROM forms ORDER BY id DESC", [], (err, rows) => {
    if (err) {
      return sendError(res, err);
    }
    res.json(rows);
  });
});

/* Create Form */
app.post("/forms", (req, res) => {
  const { title, fields } = req.body;

  if (!title) {
    return res.status(400).json({ error: "Title required" });
  }

  db.run("INSERT INTO forms (title) VALUES (?)", [title], function (err) {
    if (err) {
      return sendError(res, err);
    }

    const formId = this.lastID;

    insertFields(formId, fields, (fieldErr) => {
      if (fieldErr) {
        return sendError(res, fieldErr);
      }

      res.json({ id: formId, message: "Saved" });
    });
  });
});

/* Get Form by ID */
app.get("/forms/:id", (req, res) => {
  const id = req.params.id;

  db.get("SELECT * FROM forms WHERE id = ?", [id], (err, form) => {
    if (err) {
      return sendError(res, err);
    }
    if (!form) {
      return res.status(404).json({ error: "Not found" });
    }

    db.all("SELECT * FROM fields WHERE form_id = ?", [id], (err, fields) => {
      if (err) {
        return sendError(res, err);
      }

      res.json({ ...form, fields });
    });
  });
});

/* Submit Response */
app.post("/responses", (req, res) => {
  const { form_id, data } = req.body;

  if (!form_id) {
    return res.status(400).json({ error: "form_id is required" });
  }

  if (data === undefined || data === null) {
    return res.status(400).json({ error: "data is required" });
  }

  db.get("SELECT id FROM forms WHERE id = ?", [form_id], (err, form) => {
    if (err) {
      return sendError(res, err);
    }
    if (!form) {
      return res.status(404).json({ error: "Form not found" });
    }

    db.run(
      "INSERT INTO responses (form_id, data) VALUES (?, ?)",
      [form_id, JSON.stringify(data)],
      function (err) {
        if (err) {
          return sendError(res, err);
        }

        res.json({ message: "Submitted" });
      }
    );
  });
});

/* View Responses */
app.get("/responses/:formId", (req, res) => {
  db.all(
    "SELECT * FROM responses WHERE form_id = ?",
    [req.params.formId],
    (err, rows) => {
      if (err) {
        return sendError(res, err);
      }
      res.json(rows);
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

---

## 4. Frontend Setup (Client)

### 4.1 Initialize React App
Open a new terminal window in the root `online-form-builder` folder:

```bash
npx create-react-app client
cd client
npm install react-router-dom axios react-icons
```

Remove all files inside `client/src/` to start fresh, and recreate them according to this structure:
```
client/
└── src/
    ├── components/
    │   └── Layout.js
    ├── pages/
    │   ├── CreateForm.js
    │   ├── FillForm.js
    │   ├── Home.js
    │   └── Responses.js
    ├── api.js
    ├── App.css
    ├── App.js
    ├── index.css
    └── index.js
```

### 4.2 Create `src/api.js`
```javascript
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000",
});

export default api;
```

### 4.3 Create `src/index.js`
```javascript
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### 4.4 Create `src/App.js`
```javascript
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import CreateForm from "./pages/CreateForm";
import FillForm from "./pages/FillForm";
import Responses from "./pages/Responses";
import "./index.css";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      {/* Navbar */}
      <nav className="navbar">
        <h2>Online Form Builder</h2>

        <div>
          <Link to="/">Home</Link>
          <Link to="/create">Create Form</Link>
        </div>
      </nav>

      {/* Pages */}
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreateForm />} />
          <Route path="/fill/:id" element={<FillForm />} />
          <Route path="/responses/:formId" element={<Responses />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
```

### 4.5 Create Components & Pages

**`src/components/Layout.js`**
```javascript
import { NavLink, Outlet } from "react-router-dom";
import { FaHome, FaPlusCircle, FaClipboardList } from "react-icons/fa";

const navItems = [
  { to: "/", label: "Home", icon: <FaHome /> },
  { to: "/create", label: "Create Form", icon: <FaPlusCircle /> },
  { to: "/responses", label: "Responses", icon: <FaClipboardList /> },
];

export default function Layout() {
  return (
    <div className="app-shell">
      <div className="bg-overlay" />
      <nav className="site-nav">
        <div className="brand-link">
          <div className="brand-mark">OFB</div>
          <div>
            <h1>Online Form Builder</h1>
            <p>Create forms, collect responses, and impress judges.</p>
          </div>
        </div>
        <div className="nav-links">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
```

**`src/pages/Home.js`**
```javascript
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Home() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
```

**`src/pages/CreateForm.js`**
```javascript
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function CreateForm() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [fields, setFields] = useState([]);

  const addField = () => {
    setFields([...fields, { label: "", type: "text" }]);
  };

  const updateField = (index, key, value) => {
    const updated = [...fields];
    updated[index][key] = value;
    setFields(updated);
  };

  const removeField = (index) => {
    const updated = fields.filter((_, i) => i !== index);
    setFields(updated);
  };

  const saveForm = async () => {
    if (!title.trim()) {
      alert("Enter form title");
      return;
    }
    if (fields.length === 0) {
      alert("Add at least one field");
      return;
    }
    for (let field of fields) {
      if (!field.label.trim()) {
        alert("Enter all field labels");
        return;
      }
    }

    try {
      const res = await api.post("/forms", {
        title,
        fields,
      });
      alert("Form Saved! ID: " + res.data.id + "\nRedirecting you to fill the form...");
      setTitle("");
      setFields([]);
      navigate(`/fill/${res.data.id}`);
    } catch (error) {
      console.log(error);
      alert(error.response?.data?.error || "Error saving form");
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Create Form</h2>

        <label>Form Title</label>
        <input
          type="text"
          placeholder="Enter form title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <button className="btn btn-primary" onClick={addField}>
          Add Field
        </button>

        <br /><br />

        {fields.map((field, index) => (
          <div className="field-row" key={index}>
            <input
              type="text"
              placeholder="Field Label"
              value={field.label}
              onChange={(e) => updateField(index, "label", e.target.value)}
            />

            <select
              value={field.type}
              onChange={(e) => updateField(index, "type", e.target.value)}
            >
              <option value="text">Text</option>
              <option value="email">Email</option>
              <option value="number">Number</option>
            </select>

            <button className="btn btn-danger" onClick={() => removeField(index)}>
              X
            </button>
          </div>
        ))}

        <br />

        <button className="btn btn-primary" onClick={saveForm}>
          Save Form
        </button>
      </div>
    </div>
  );
}
```

**`src/pages/FillForm.js`**
```javascript
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";

export default function FillForm() {
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/forms/${id}`)
      .then((res) => {
        setForm(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError("Could not load form. Make sure the form ID is correct.");
        setLoading(false);
      });
  }, [id]);

  const submitForm = async () => {
    if (form.fields.some((f) => !answers[f.label])) {
      alert("Please fill in all fields before submitting.");
      return;
    }

    try {
      await api.post("/responses", {
        form_id: parseInt(id, 10),
        data: answers,
      });
      setSubmitted(true);
    } catch (err) {
      alert("Submission failed: " + (err.response?.data?.error || err.message || "Unknown error"));
    }
  };

  if (loading) return <p className="loading-msg">Loading form...</p>;
  if (error) return <p className="error-msg">{error}</p>;

  if (submitted) {
    return (
      <div className="success-card">
        <h2>✅ Submitted Successfully!</h2>
        <p>Thank you for filling out <strong>{form.title}</strong>.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{form.title}</h2>

      {form.fields.map((field) => (
        <div key={field.id} className="field-group">
          <label>{field.label}</label>
          <input
            type={field.type}
            placeholder={`Enter ${field.label}`}
            value={answers[field.label] || ""}
            onChange={(e) => setAnswers({ ...answers, [field.label]: e.target.value })}
          />
        </div>
      ))}

      <button className="btn btn-primary" onClick={submitForm}>
        Submit
      </button>
    </div>
  );
}
```

**`src/pages/Responses.js`**
```javascript
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api";

export default function Responses() {
  const { formId } = useParams();
  const [responses, setResponses] = useState([]);

  useEffect(() => {
    api.get(`/responses/${formId}`).then((res) => {
      setResponses(res.data);
    });
  }, [formId]);

  return (
    <div style={{ padding: "20px" }}>
      <h2>Responses</h2>

      {responses.length === 0 ? (
        <p>No responses yet</p>
      ) : (
        responses.map((item) => {
          const data = JSON.parse(item.data);

          return (
            <div
              key={item.id}
              style={{
                border: "1px solid gray",
                marginBottom: "10px",
                padding: "10px",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.05)"
              }}
            >
              {Object.entries(data).map(([key, value]) => (
                <p key={key}>
                  <strong>{key}:</strong> {value}
                </p>
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}
```

### 4.6 Add Styles

**`src/index.css`**
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: Arial, sans-serif;
  background: linear-gradient(135deg, #0f172a, #1e1b4b, #111827);
  min-height: 100vh;
  color: white;
}

.container {
  max-width: 1100px;
  margin: auto;
  padding: 25px;
}

.navbar {
  background: rgba(255,255,255,0.08);
  backdrop-filter: blur(10px);
  padding: 15px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}

.navbar h2 { font-size: 24px; color: #ffffff; }
.navbar a {
  color: #e2e8f0; text-decoration: none; margin-left: 18px; font-weight: bold; transition: 0.3s;
}
.navbar a:hover { color: #38bdf8; }

.card {
  background: rgba(255,255,255,0.08);
  backdrop-filter: blur(14px);
  border-radius: 18px;
  padding: 25px;
  margin-top: 25px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.25);
}

h1, h2, h3 { margin-bottom: 15px; }
p { color: #cbd5e1; margin-bottom: 10px; }

input, select, textarea {
  width: 100%; padding: 12px; margin-top: 8px; margin-bottom: 15px;
  border: 1px solid rgba(255,255,255,0.15); border-radius: 12px;
  background: rgba(255,255,255,0.05); color: white; outline: none;
}
input::placeholder, textarea::placeholder { color: #cbd5e1; }

.btn {
  padding: 12px 18px; border: none; border-radius: 12px; font-weight: bold;
  cursor: pointer; transition: 0.3s; margin-right: 10px;
}
.btn-primary { background: #6366f1; color: white; }
.btn-primary:hover { background: #4f46e5; transform: translateY(-2px); }
.btn-secondary { background: #06b6d4; color: white; }
.btn-secondary:hover { background: #0891b2; }
.btn-danger { background: #ef4444; color: white; }
.btn-danger:hover { background: #dc2626; }

.field-row {
  display: grid; grid-template-columns: 2fr 1fr auto; gap: 12px;
  align-items: center; margin-bottom: 12px;
}

.field-group { margin-bottom: 16px; }
.field-group label { display: block; font-weight: bold; margin-bottom: 4px; color: #e2e8f0; }

.success-card {
  background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.4);
  border-radius: 18px; padding: 40px; text-align: center; margin-top: 40px;
}
.success-card h2 { font-size: 28px; color: #86efac; margin-bottom: 12px; }

.error-msg { color: #f87171; padding: 20px; text-align: center; font-size: 16px; }
.loading-msg { color: #94a3b8; padding: 20px; text-align: center; font-size: 16px; }
```

**`src/App.css`**
```css
:root {
  color-scheme: dark;
  font-family: Inter, "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI Emoji", sans-serif;
  font-size: 16px;
  background: #05060f;
  color: #eef2ff;
}
.app-shell {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
}
.bg-overlay {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.08), transparent 18%),
    radial-gradient(circle at 80% 15%, rgba(0, 214, 255, 0.12), transparent 18%),
    linear-gradient(135deg, rgba(9, 12, 25, 0.8), rgba(4, 6, 18, 0.95));
  pointer-events: none;
}
.site-nav {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  backdrop-filter: blur(20px);
  background: rgba(5, 8, 20, 0.75);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.brand-link { display: flex; align-items: center; gap: 0.95rem; color: #f7f8ff; text-decoration: none; }
.brand-link h1 { margin: 0; font-size: 1.05rem; letter-spacing: 0.03em; }
.brand-link p { margin: 0.15rem 0 0; color: rgba(238, 242, 255, 0.72); font-size: 0.9rem; }
.brand-mark {
  width: 52px; height: 52px; display: grid; place-items: center; border-radius: 16px;
  background: linear-gradient(135deg, #7c5cff 0%, #00d6ff 100%);
  font-weight: 900; color: #fff; box-shadow: 0 20px 50px rgba(124, 92, 255, 0.28);
}
.nav-links { display: flex; flex-wrap: wrap; gap: 0.65rem; }
.nav-link {
  display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem;
  border-radius: 14px; text-decoration: none; color: rgba(238, 242, 255, 0.8);
  font-size: 0.94rem; transition: all 0.25s ease;
}
.nav-link:hover, .nav-link.active {
  background: rgba(255, 255, 255, 0.08); color: #ffffff; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.16);
}
.nav-icon { display: grid; place-items: center; }
.page-content { position: relative; z-index: 1; padding: 2rem 1.5rem 4rem; max-width: 1180px; margin: 0 auto; }

@media (max-width: 640px) {
  .site-nav { flex-direction: column; align-items: stretch; }
  .nav-links { justify-content: center; }
  .page-content { padding: 1.25rem; }
}
```

---

## 5. Running the Application

### 5.1 Start the Server (Backend)
Open a terminal, navigate to the `server` directory, and run:
```bash
cd server
npm start
```
The server will run on **http://localhost:5000**. The SQLite database (`forms.db`) will be automatically created in the server folder upon starting.

### 5.2 Start the Client (Frontend)
Open another terminal, navigate to the `client` directory, and run:
```bash
cd client
npm start
```
The React app will open in your browser at **http://localhost:3000**.

You're all set! You have successfully recreated the entire application from scratch.
