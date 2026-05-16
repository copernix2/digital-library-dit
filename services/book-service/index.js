const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

app.get("/health", (_, res) => res.json({ service: "book-service", status: "ok" }));

app.get("/books", async (req, res) => {
  try {
    const { q, category } = req.query;
    let query = "SELECT * FROM books WHERE 1=1";
    const values = [];

    if (q) {
      values.push(`%${q}%`);
      query += ` AND (title ILIKE $${values.length} OR author ILIKE $${values.length})`;
    }
    if (category) {
      values.push(category);
      query += ` AND category = $${values.length}`;
    }

    query += " ORDER BY id";
    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/books/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM books WHERE id = $1", [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: "Book not found" });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/books", async (req, res) => {
  try {
    const { title, author, category, isbn, published_year, available_copies } = req.body;
    const result = await pool.query(
      `INSERT INTO books (title, author, category, isbn, published_year, available_copies)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [title, author, category, isbn, published_year, available_copies ?? 1]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/books/:id", async (req, res) => {
  try {
    const { title, author, category, isbn, published_year, available_copies } = req.body;
    const result = await pool.query(
      `UPDATE books
       SET title=$1, author=$2, category=$3, isbn=$4, published_year=$5, available_copies=$6
       WHERE id=$7 RETURNING *`,
      [title, author, category, isbn, published_year, available_copies, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Book not found" });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/books/:id", async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM books WHERE id=$1 RETURNING *", [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: "Book not found" });
    res.json({ message: "Book deleted", book: result.rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(3001, () => console.log("book-service running on 3001"));
