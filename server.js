const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "your_mysql_password",
    database: "eduaccess"
});

db.connect((err) => {
    if(err) {
        console.log("❌ Database connection failed:", err);
    } else {
        console.log("✅ Connected to MySQL");
    }
});

// ── Login ─────────────────────────────────────────────────────────
app.post("/login", (req, res) => {
    const { role, email, password } = req.body;
    const sql = "SELECT * FROM users WHERE role=? AND email=? AND password=?";
    db.query(sql, [role, email, password], (err, result) => {
        if(err) return res.json({ success: false });
        if(result.length > 0) {
            res.json({ success: true, role: result[0].role });
        } else {
            res.json({ success: false });
        }
    });
});

// ── Get all students ──────────────────────────────────────────────
app.get("/students", (req, res) => {
    db.query("SELECT * FROM students", (err, result) => {
        if(err) return res.status(500).json({ error: err });
        res.json(result);
    });
});

// ── Add student ───────────────────────────────────────────────────
app.post("/students/add", (req, res) => {
    const {
        child_id, staff_id, name, class: cls,
        age, dob, gender, parentName,
        parentRelation, phone, admissionDate, address
    } = req.body;

    if(!phone || !/^\d{10}$/.test(phone)) {
        return res.json({
            success: false,
            error: "Invalid phone number - must be 10 digits"
        });
    }
    if(!age || age < 2 || age > 10) {
        return res.json({
            success: false,
            error: "Age must be between 2 and 10"
        });
    }

    const sql = `INSERT INTO students
        (child_id, staff_id, name, class, age, dob,
        gender, parentName, parentRelation, phone,
        admissionDate, address, status)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'present')`;

    db.query(sql, [
        child_id || null,
        staff_id || null,
        name, cls,
        age, dob || null,
        gender || 'Male',
        parentName || null,
        parentRelation || 'Mother',
        phone,
        admissionDate || null,
        address || null
    ], (err, result) => {
        if(err) {
            console.log("DB Error:", err.message);
            return res.json({ success: false, error: err.message });
        }
        res.json({ success: true, id: result.insertId });
    });
});

// ── Remove student ────────────────────────────────────────────────
app.delete("/students/remove/:id", (req, res) => {
    db.query("DELETE FROM students WHERE id=?",
    [req.params.id], (err) => {
        if(err) return res.json({ success: false });
        res.json({ success: true });
    });
});

// ── Get all quiz results ──────────────────────────────────────────
app.get("/quiz-results", (req, res) => {
    db.query("SELECT * FROM quiz_results", (err, result) => {
        if(err) return res.status(500).json({ error: err });
        res.json(result);
    });
});

// ── Save quiz result ──────────────────────────────────────────────
app.post("/quiz-result", (req, res) => {
    const { student_name, class: cls, score, total } = req.body;
    const sql = `INSERT INTO quiz_results
        (student_name, class, score, total, date)
        VALUES (?,?,?,?,NOW())`;
    db.query(sql, [student_name, cls, score, total], (err) => {
        if(err) return res.json({ success: false });
        res.json({ success: true });
    });
});

// ── Home ──────────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(5000, () => {
    console.log("🚀 Server running on http://localhost:5000");
});