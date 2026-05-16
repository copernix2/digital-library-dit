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

app.get("/health", (_, res) => res.json({ service: "user-service", status: "ok" }));

app.get("/users", async (_, res) => {
  try {
    const result = await pool.query("SELECT * FROM users_table ORDER BY id");
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/users/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM users_table WHERE id=$1", [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: "User not found" });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/users", async (req, res) => {
  try {
    const { fullname, email, role } = req.body;
    const result = await pool.query(
      "INSERT INTO users_table (fullname, email, role) VALUES ($1,$2,$3) RETURNING *",
      [fullname, email, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put("/users/:id", async (req, res) => {
  try {
    const { fullname, email, role } = req.body;
    const result = await pool.query(
      `UPDATE users_table SET fullname=$1, email=$2, role=$3 WHERE id=$4 RETURNING *`,
      [fullname, email, role, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: "User not found" });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/users/:id", async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM users_table WHERE id=$1 RETURNING *", [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: "User not found" });
    res.json({ message: "User deleted", user: result.rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(3002, () => console.log("user-service running on 3002"));
