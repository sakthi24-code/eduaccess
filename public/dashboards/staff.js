// ── Section Navigation ────────────────────────────────────────────
function showSection(id) {
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll(".sidebar ul li").forEach(li => li.classList.remove("active"));

    document.getElementById(id).classList.add("active");

    const items = document.querySelectorAll(".sidebar ul li");
    const map = { dashboard: 0, students: 1, quizzes: 2, attendance: 3 };
    if (map[id] !== undefined) items[map[id]].classList.add("active");
}

// ── Logout ────────────────────────────────────────────────────────
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        window.location.href = "/login.html";
    }
}

// ── Load Stats from Backend ───────────────────────────────────────
async function loadStats() {
    try {
        const res = await fetch("http://localhost:5000/students");
        const students = await res.json();

        document.getElementById("total-students").innerText = students.length;

        const present = students.filter(s => s.status === "present").length;
        document.getElementById("present-today").innerText = present;

        loadStudentTable(students);

    } catch (err) {
        // Fallback sample data if backend is not running
        document.getElementById("total-students").innerText = "10";
        document.getElementById("present-today").innerText = "8";
        loadStudentTable(getSampleStudents());
    }
}

// ── Sample Students (fallback) ────────────────────────────────────
function getSampleStudents() {
    return [
        { name: "Aanya",  class: "prekg",  age: 3, status: "present" },
        { name: "Rishi",  class: "prekg",  age: 4, status: "present" },
        { name: "Meera",  class: "lkg",    age: 4, status: "absent"  },
        { name: "Arjun",  class: "lkg",    age: 5, status: "present" },
        { name: "Priya",  class: "ukg",    age: 5, status: "present" },
        { name: "Dev",    class: "ukg",    age: 6, status: "present" },
        { name: "Sara",   class: "grade1", age: 6, status: "absent"  },
        { name: "Kiran",  class: "grade1", age: 7, status: "present" },
        { name: "Nila",   class: "grade2", age: 7, status: "present" },
        { name: "Rohan",  class: "grade2", age: 8, status: "present" },
    ];
}

// ── Student Table ─────────────────────────────────────────────────
let allStudents = [];

function loadStudentTable(students) {
    allStudents = students;
    renderStudents(students);
}

function renderStudents(students) {
    const tbody = document.getElementById("student-list");

    if (students.length === 0) {
        tbody.innerHTML = "<tr><td colspan='4'>No students found.</td></tr>";
        return;
    }

    const classLabels = {
        prekg: "Pre-KG", lkg: "LKG", ukg: "UKG",
        grade1: "1st Standard", grade2: "2nd Standard"
    };

    tbody.innerHTML = students.map(s => `
        <tr>
            <td>${s.name}</td>
            <td>${classLabels[s.class] || s.class}</td>
            <td>${s.age}</td>
            <td><span class="badge ${s.status}">
                ${s.status === "present" ? "✅ Present" : "❌ Absent"}
            </span></td>
        </tr>
    `).join("");
}

function filterStudents() {
    const filter = document.getElementById("classFilter").value;
    if (filter === "all") {
        renderStudents(allStudents);
    } else {
        renderStudents(allStudents.filter(s => s.class === filter));
    }
}

// ── Attendance ────────────────────────────────────────────────────
function loadAttendance() {
    const selectedClass = document.getElementById("attendanceClass").value;
    if (!selectedClass) return;

    const classStudents = allStudents.filter(s => s.class === selectedClass);
    const container = document.getElementById("attendance-list");

    if (classStudents.length === 0) {
        container.innerHTML = "<p>No students in this class.</p>";
        return;
    }

    container.innerHTML = classStudents.map((s, i) => `
        <div class="attend-item">
            <span>${s.name}</span>
            <button class="attend-btn ${s.status}" onclick="toggleAttendance(${i}, '${selectedClass}')">
                ${s.status === "present" ? "✅ Present" : "❌ Absent"}
            </button>
        </div>
    `).join("");
}

function toggleAttendance(index, className) {
    const student = allStudents.filter(s => s.class === className)[index];
    student.status = student.status === "present" ? "absent" : "present";
    loadAttendance();

    // Update stats
    const present = allStudents.filter(s => s.status === "present").length;
    document.getElementById("present-today").innerText = present;
}

// ── Start ─────────────────────────────────────────────────────────
loadStats();