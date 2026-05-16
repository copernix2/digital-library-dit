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

app.get("/health", (_, res) => res.json({ service: "loan-service", status: "ok" }));

app.get("/loans", async (_, res) => {
  try {
    const result = await pool.query(`
      SELECT l.*, u.fullname, b.title
      FROM loans l
      LEFT JOIN users_table u ON u.id = l.user_id
      LEFT JOIN books b ON b.id = l.book_id
      ORDER BY l.id
    `);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/loans/user/:userId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT l.*, b.title
       FROM loans l
       LEFT JOIN books b ON b.id = l.book_id
       WHERE l.user_id = $1
       ORDER BY l.id`,
      [req.params.userId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/loans/overdue/list", async (_, res) => {
  try {
    const result = await pool.query(`
      SELECT l.*, u.fullname, b.title
      FROM loans l
      LEFT JOIN users_table u ON u.id = l.user_id
      LEFT JOIN books b ON b.id = l.book_id
      WHERE l.return_date IS NULL AND l.due_date < CURRENT_DATE
      ORDER BY l.due_date
    `);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/loans", async (req, res) => {
  const client = await pool.connect();
  try {
    const { user_id, book_id, due_date } = req.body;
    await client.query("BEGIN");

    const bookResult = await client.query("SELECT * FROM books WHERE id=$1 FOR UPDATE", [book_id]);
    if (!bookResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Book not found" });
    }

    const book = bookResult.rows[0];
    if (book.available_copies < 1) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "No available copies" });
    }

    const loanResult = await client.query(
      `INSERT INTO loans (user_id, book_id, due_date, status)
       VALUES ($1,$2,$3,'borrowed') RETURNING *`,
      [user_id, book_id, due_date]
    );

    await client.query(
      "UPDATE books SET available_copies = available_copies - 1 WHERE id=$1",
      [book_id]
    );

    await client.query("COMMIT");
    res.status(201).json(loanResult.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

app.post("/loans/:id/return", async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const loanResult = await client.query("SELECT * FROM loans WHERE id=$1 FOR UPDATE", [req.params.id]);
    if (!loanResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Loan not found" });
    }

    const loan = loanResult.rows[0];
    if (loan.return_date) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Loan already returned" });
    }

    const updated = await client.query(
      `UPDATE loans
       SET return_date = CURRENT_DATE, status = 'returned'
       WHERE id=$1 RETURNING *`,
      [req.params.id]
    );

    await client.query(
      "UPDATE books SET available_copies = available_copies + 1 WHERE id=$1",
      [loan.book_id]
    );

    await client.query("COMMIT");
    res.json(updated.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

app.listen(3003, () => console.log("loan-service running on 3003"));
