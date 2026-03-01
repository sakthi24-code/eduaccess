const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// MySQL connection
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: process.env.DB_PASSWORD || "Sakthi@1430$",
    database: "eduaccess"
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err);
    } else {
        console.log("✅ Connected to MySQL");
    }
});

// ── Login API ─────────────────────────────────────────────────────
app.post("/login", (req, res) => {
    const { role, email, password } = req.body;
    const sql = "SELECT * FROM users WHERE role=? AND email=? AND password=?";
    db.query(sql, [role, email, password], (err, result) => {
        if (err) return res.json({ success: false });
        if (result.length > 0) {
            res.json({ success: true, role: result[0].role });
        } else {
            res.json({ success: false });
        }
    });
});

// ── Get all students ──────────────────────────────────────────────
app.get("/students", (req, res) => {
    db.query("SELECT * FROM students", (err, result) => {
        if (err) return res.status(500).json({ error: err });
        res.json(result);
    });
});

// ── Get students by class ─────────────────────────────────────────
app.get("/students/:class", (req, res) => {
    const className = req.params.class;
    db.query("SELECT * FROM students WHERE class=?", [className], (err, result) => {
        if (err) return res.status(500).json({ error: err });
        res.json(result);
    });
});

// ── Save quiz result ──────────────────────────────────────────────
app.post("/quiz-result", (req, res) => {
    const { student_name, class: className, score, total } = req.body;
    const sql = "INSERT INTO quiz_results (student_name, class, score, total, date) VALUES (?, ?, ?, ?, NOW())";
    db.query(sql, [student_name, className, score, total], (err) => {
        if (err) return res.json({ success: false });
        res.json({ success: true });
    });
});

// ── Home route ────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Start server ──────────────────────────────────────────────────
app.listen(5000, () => {
    console.log("🚀 Server running on http://localhost:5000");
});