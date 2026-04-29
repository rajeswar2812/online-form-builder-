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