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