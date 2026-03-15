const API = "http://localhost:5000";

const CLASS_LABELS = {prekg:"Pre-KG",lkg:"LKG",ukg:"UKG",grade1:"1st Standard",grade2:"2nd Standard"};
const CLASS_BADGE  = {prekg:"badge-pink",lkg:"badge-green",ukg:"badge-yellow",grade1:"badge-blue",grade2:"badge-purple"};
const CLASS_EMOJI  = {prekg:"🌸",lkg:"🌱",ukg:"🌻",grade1:"⭐",grade2:"🚀"};
const CLASS_GRAD   = {
    prekg:"linear-gradient(135deg,#ff6eb4,#ff9ed2)",
    lkg:"linear-gradient(135deg,#43e97b,#38f9d7)",
    ukg:"linear-gradient(135deg,#f9c74f,#f8961e)",
    grade1:"linear-gradient(135deg,#4cc9f0,#4361ee)",
    grade2:"linear-gradient(135deg,#a855f7,#ec4899)"
};
const TICKER_ITEMS = [
    "🎉 Welcome to EduAccess!",
    "📚 Students enrolled across 5 classes",
    "✅ Quizzes completed this month",
    "🏆 Check student reports for top scorers!",
    "📋 New Admission forms open for 2025 batch",
    "🎯 Quizzes scheduled for all classes",
    "📊 View individual student reports anytime!",
    "🌸 Pre-KG class welcoming new students!",
];
const allQuizzes = [
    {id:1,title:"Alphabet Recognition",cls:"prekg",questions:10,status:"Completed",date:"2024-11-10"},
    {id:2,title:"Number Counting",cls:"lkg",questions:15,status:"Completed",date:"2024-11-12"},
    {id:3,title:"Colors & Shapes",cls:"ukg",questions:20,status:"Completed",date:"2024-11-15"},
    {id:4,title:"Basic Addition",cls:"grade1",questions:25,status:"Pending",date:"2024-11-18"},
    {id:5,title:"Simple Sentences",cls:"grade2",questions:20,status:"Pending",date:"2024-11-20"},
    {id:6,title:"Animal Names",cls:"prekg",questions:10,status:"Completed",date:"2024-12-05"},
    {id:7,title:"Fruits & Vegetables",cls:"lkg",questions:15,status:"Completed",date:"2024-12-08"},
    {id:8,title:"Rhymes Quiz",cls:"ukg",questions:20,status:"Pending",date:"2024-12-10"},
    {id:9,title:"English Grammar",cls:"grade1",questions:25,status:"Pending",date:"2024-12-12"},
    {id:10,title:"Math Word Problems",cls:"grade2",questions:20,status:"Pending",date:"2024-12-15"},
];

// ── State ──────────────────────────────────────────────────────────
let allStudents      = [];
let quizResults      = {};
let bulkMode         = false;
let bulkSelected     = [];
let studentToRemove  = null;
let displayedStudents = [];
let selectedGender   = "Male";

// ── Init ───────────────────────────────────────────────────────────
window.onload = async function() {
    initTicker();
    setDefaultDate("adm-date");
    setDefaultDate("add-date");
    document.querySelectorAll(".section")
        .forEach(s => s.style.display = "none");
    document.getElementById("dashboard").style.display = "block";
    await loadStudentsFromDB();
    await loadQuizResultsFromDB();
    renderQuizTakenList(allQuizzes);
    renderQuizListBody(allQuizzes);
};

// ── Load Students ──────────────────────────────────────────────────
async function loadStudentsFromDB() {
    try {
        showToast("Loading students...","info");
        const res  = await fetch(`${API}/students`);
        const data = await res.json();
        allStudents = data.map(s => ({
            id:             "EDU-"+String(s.id).padStart(3,"0"),
            dbId:           s.id,
            childId:        s.child_id  || "CHILD-"+String(s.id).padStart(3,"0"),
            staffId:        s.staff_id  || "—",
            name:           s.name      || "",
            class:          s.class     || "prekg",
            age:            s.age       || 0,
            dob:            s.dob       || "—",
            gender:         s.gender    || "Male",
            parentName:     s.parentName    || s.parent_name    || "—",
            parentRelation: s.parentRelation || s.parent_relation || "—",
            phone:          s.phone     || "—",
            admissionDate:  s.admissionDate  || s.admission_date  || "—",
            address:        s.address   || "—",
            status:         s.status    || "present"
        }));
        updateAll();
        showToast("✅ Students loaded!","success");
    } catch(err) {
        console.error("Load error:",err);
        showToast("⚠️ Could not load students","error");
    }
}

// ── Load Quiz Results ──────────────────────────────────────────────
async function loadQuizResultsFromDB() {
    try {
        const res  = await fetch(`${API}/quiz-results`);
        const data = await res.json();
        quizResults = {};
        allStudents.forEach(s => { quizResults[s.id] = []; });
        data.forEach(r => {
            const sid = "EDU-"+String(r.student_id||"").padStart(3,"0");
            if(!quizResults[sid]) quizResults[sid] = [];
            const pct   = r.total>0 ? Math.round((r.score/r.total)*100) : 0;
            const grade = pct>=90?"A+":pct>=80?"A":pct>=70?"B+":pct>=60?"B":"C";
            quizResults[sid].push({
                quizId: r.id,
                title:  r.title || "Quiz",
                date:   r.date ? new Date(r.date).toISOString().slice(0,10) : "—",
                score:  r.score,
                total:  r.total,
                grade
            });
        });
        const total = Object.values(quizResults).reduce((s,a)=>s+a.length,0);
        const el = document.getElementById("total-attempts");
        if(el) el.innerText = total;
        renderStudentTable(allStudents);
    } catch(err) {
        console.error("Quiz results error:",err);
    }
}

// ── Ticker ─────────────────────────────────────────────────────────
function initTicker() {
    const inner = document.getElementById("ticker");
    if(!inner) return;
    const doubled = [...TICKER_ITEMS,...TICKER_ITEMS];
    inner.innerHTML = doubled.map(t =>
        `<span class="ticker-item">${t}
        <span class="ticker-sep">✦</span></span>`
    ).join("");
}

// ── Update All ─────────────────────────────────────────────────────
function updateAll() {
    document.getElementById("total-students").innerText =
        allStudents.length;
    document.getElementById("sidebar-count").innerText  =
        allStudents.length+" students";
    ["prekg","lkg","ukg","grade1","grade2"].forEach(cls => {
        const el = document.getElementById("qc-"+cls);
        if(el) el.innerText =
            allStudents.filter(s=>s.class===cls).length+
            " students";
    });
    const container = document.getElementById("enrollment-stats");
    if(container) {
        container.innerHTML = Object.keys(CLASS_LABELS).map(cls => {
            const cnt = allStudents.filter(s=>s.class===cls).length;
            const pct = Math.min(cnt/4*100,100);
            return `<div class="stat-bar-item">
                <div class="stat-bar-label">
                    <span>${CLASS_EMOJI[cls]} ${CLASS_LABELS[cls]}</span>
                    <span>${cnt}</span>
                </div>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill"
                        style="width:${pct}%"></div>
                </div>
            </div>`;
        }).join("");
    }
    renderStudentTable(allStudents);
}

// ── Section Nav ────────────────────────────────────────────────────
function showSection(id) {
    document.querySelectorAll(".section")
        .forEach(s => s.style.display = "none");
    const sec = document.getElementById(id);
    if(sec) sec.style.display = "block";
    document.querySelectorAll(".sidebar ul li")
        .forEach(li => li.classList.remove("active"));
    const map   = {dashboard:0,students:1,admission:2,quizzes:3};
    const items = document.querySelectorAll(".sidebar ul li");
    if(map[id] !== undefined)
        items[map[id]].classList.add("active");
}

function logout() {
    if(confirm("Are you sure you want to logout?"))
        window.location.href = "/login.html";
}

// ── Filter by Class from Dashboard ────────────────────────────────
function filterByClass(cls) {
    showSection("students");
    const dropdown = document.getElementById("classFilter");
    if(dropdown) dropdown.value = cls;
    const filtered = allStudents.filter(s => s.class === cls);
    renderStudentTable(filtered);
    const label = document.getElementById("student-count-label");
    if(label) label.innerText =
        filtered.length+" students in "+CLASS_LABELS[cls];
    showToast(CLASS_EMOJI[cls]+" Showing "+
        CLASS_LABELS[cls]+" students","info");
}

// ── Render Table ───────────────────────────────────────────────────
function renderStudentTable(students) {
    displayedStudents = students;
    const tbody     = document.getElementById("student-list");
    const noResults = document.getElementById("no-results");
    const tableWrap = document.getElementById("student-table-wrap");
    const label     = document.getElementById("student-count-label");
    if(label) label.innerText =
        students.length+" of "+allStudents.length+" students";
    if(students.length === 0) {
        if(noResults) noResults.style.display = "block";
        if(tableWrap) tableWrap.style.display = "none";
        return;
    }
    if(noResults) noResults.style.display = "none";
    if(tableWrap) tableWrap.style.display = "block";
    const bulkTh = document.getElementById("bulk-check-th");
    if(bulkTh) bulkTh.style.display = bulkMode?"table-cell":"none";
    tbody.innerHTML = students.map(s => {
        const res = quizResults[s.id] || [];
        const avg = res.length > 0
            ? Math.round(res.reduce((x,r) =>
                x+(r.score/r.total)*100,0)/res.length)
            : null;
        const avgColor = avg===null?"#94a3b8":
            avg>=80?"#15803d":avg>=60?"#b45309":"#dc2626";
        return `<tr>
            ${bulkMode?`<td><input type="checkbox"
                ${bulkSelected.includes(s.id)?"checked":""}
                onchange="toggleBulkSelect('${s.id}')"
                style="width:17px;height:17px;cursor:pointer;
                accent-color:#6366f1"></td>`:""}
            <td><span class="id-chip">${s.childId}</span></td>
            <td style="font-weight:800;font-size:14px;
                color:#0f172a">${s.name}</td>
            <td><span class="badge ${CLASS_BADGE[s.class]}">
                ${CLASS_EMOJI[s.class]}
                ${CLASS_LABELS[s.class]}
            </span></td>
            <td style="font-weight:700;color:#475569">
                ${s.age}
            </td>
            <td style="color:#475569;font-weight:600">
                ${s.gender==="Female"?"👧":"👦"} ${s.gender}
            </td>
            <td style="color:#475569;font-size:13px">
                ${s.parentName}
                <span style="font-size:11px;color:#94a3b8;
                    display:block">
                    ${s.parentRelation}
                </span>
            </td>
            <td style="color:#64748b;font-size:13px">
                ${s.phone}
            </td>
            <td>${res.length===0
                ?`<span style="color:#94a3b8;font-size:13px">
                    None yet
                  </span>`
                :`<span style="font-weight:700;font-size:13px">
                    <span style="color:#6366f1">
                        ${res.length} quiz${res.length>1?"zes":""}
                    </span>
                    ·
                    <span style="color:${avgColor}">
                        ${avg}% avg
                    </span>
                  </span>`}
            </td>
            <td>
                <div style="display:flex;gap:6px">
                    <button class="btn-purple"
                        style="padding:7px 13px;font-size:12px"
                        onclick="openReport('${s.id}')">
                        📊 Report
                    </button>
                    <button class="btn-red"
                        style="padding:7px 11px;font-size:13px"
                        onclick="openRemoveModal('${s.id}')">
                        🗑
                    </button>
                </div>
            </td>
        </tr>`;
    }).join("");
}

// ── Search & Filter ────────────────────────────────────────────────
function globalSearch(val) {
    const clear = document.getElementById("search-clear");
    if(clear) clear.style.display = val?"block":"none";
    if(val.trim()) {
        showSection("students");
        const si = document.getElementById("student-search");
        if(si) si.value = val;
        searchStudents(val);
    }
}
function clearSearch() {
    const gi = document.getElementById("global-search");
    const cl = document.getElementById("search-clear");
    if(gi) gi.value = "";
    if(cl) cl.style.display = "none";
}
function searchStudents(val) {
    const clear = document.getElementById("student-search-clear");
    if(clear) clear.style.display = val?"block":"none";
    const filter = document.getElementById("classFilter").value;
    let base = filter==="all" ? allStudents
        : allStudents.filter(s=>s.class===filter);
    if(val.trim()) {
        const q = val.toLowerCase();
        base = base.filter(s=>
            s.name.toLowerCase().includes(q)||
            s.id.toLowerCase().includes(q)||
            s.childId.toLowerCase().includes(q)||
            CLASS_LABELS[s.class].toLowerCase().includes(q)||
            s.parentName.toLowerCase().includes(q)
        );
    }
    renderStudentTable(base);
}
function clearStudentSearch() {
    const si = document.getElementById("student-search");
    const cl = document.getElementById("student-search-clear");
    if(si) si.value = "";
    if(cl) cl.style.display = "none";
    filterStudents();
}
function filterStudents() {
    const filter = document.getElementById("classFilter").value;
    const search = document.getElementById("student-search");
    const val    = search ? search.value : "";
    let base = filter==="all" ? allStudents
        : allStudents.filter(s=>s.class===filter);
    if(val.trim()) {
        const q = val.toLowerCase();
        base = base.filter(s=>
            s.name.toLowerCase().includes(q)||
            s.id.toLowerCase().includes(q)||
            CLASS_LABELS[s.class].toLowerCase().includes(q)||
            s.parentName.toLowerCase().includes(q)
        );
    }
    renderStudentTable(base);
}

// ── Bulk ───────────────────────────────────────────────────────────
function toggleBulkMode() {
    bulkMode = !bulkMode;
    bulkSelected = [];
    const btn = document.querySelector(".btn-orange");
    if(btn) btn.innerText = bulkMode?"✖ Cancel":"🗂 Bulk Remove";
    renderStudentTable(displayedStudents);
}
function toggleBulkSelect(id) {
    if(bulkSelected.includes(id))
        bulkSelected = bulkSelected.filter(x=>x!==id);
    else bulkSelected.push(id);
}
function toggleSelectAll(checked) {
    bulkSelected = checked
        ? displayedStudents.map(s=>s.id) : [];
    renderStudentTable(displayedStudents);
}

// ── Gender Select ──────────────────────────────────────────────────
function selectGender(gender) {
    selectedGender = gender;
    const el = document.getElementById("adm-gender");
    if(el) el.value = gender;
    document.querySelectorAll(".gender-btn")
        .forEach(b => b.classList.remove("active"));
    const map = {
        Male:"gender-male",
        Female:"gender-female",
        Other:"gender-other"
    };
    const btn = document.getElementById(map[gender]);
    if(btn) btn.classList.add("active");
}

// ── Phone Validation ───────────────────────────────────────────────
function validatePhone(input) {
    const val = input.value.replace(/\D/g,"");
    input.value = val;
    const hint = input.nextElementSibling;
    if(val.length === 0) {
        input.classList.remove("input-error","input-success");
        if(hint){hint.textContent="Enter 10-digit number";hint.className="field-hint";}
    } else if(val.length < 10) {
        input.classList.add("input-error");
        input.classList.remove("input-success");
        if(hint){hint.textContent=`${10-val.length} more digits needed`;hint.className="field-hint error";}
        // Auto clear after 4 seconds if still wrong
        clearTimeout(input._clearTimer);
        input._clearTimer = setTimeout(() => {
            if(input.value.length < 10) {
                input.value = "";
                input.classList.remove("input-error");
                if(hint){hint.textContent="Enter 10-digit number";hint.className="field-hint";}
            }
        }, 4000);
    } else {
        input.classList.add("input-success");
        input.classList.remove("input-error");
        clearTimeout(input._clearTimer);
        if(hint){hint.textContent="✅ Valid phone number";hint.className="field-hint success";}
    }
}

// ── Date Validation ────────────────────────────────────────────────
function validateDate(input) {
    const val   = input.value;
    const today = new Date().toISOString().slice(0,10);
    const hint  = input.nextElementSibling;

    if(!val) {
        input.classList.remove("input-error","input-success");
        if(hint) {
            hint.textContent = "Select today's date only";
            hint.className = "field-hint";
        }
        return;
    }

    if(val !== today) {
        // Clear the field immediately
        input.value = "";
        input.classList.add("input-error");
        input.classList.remove("input-success");
        if(hint) {
            hint.textContent = "❌ Wrong date! Select today only";
            hint.className = "field-hint error";
        }
        showToast("❌ Only today's date is accepted!","error");

        // Auto clear error after 3 seconds
        setTimeout(() => {
            input.classList.remove("input-error");
            if(hint) {
                hint.textContent = "Select today's date only";
                hint.className = "field-hint";
            }
        }, 3000);

    } else {
        input.classList.add("input-success");
        input.classList.remove("input-error");
        if(hint) {
            hint.textContent = "✅ Date confirmed!";
            hint.className = "field-hint success";
        }
    }
}

// ── Show Form Error ────────────────────────────────────────────────
function showFormError(msg) {
    const box = document.getElementById("adm-error");
    if(box) {
        box.textContent = "⚠️ "+msg;
        box.style.display = "block";
        setTimeout(() => { box.style.display = "none"; }, 4000);
    }
    showToast(msg,"error");
}

// ── Add Student Modal ──────────────────────────────────────────────
function openAddModal() {
    document.getElementById("add-modal").style.display = "flex";
    setDefaultDate("add-date");
}
function closeAddModal() {
    document.getElementById("add-modal").style.display = "none";
    ["add-name","add-age","add-parent","add-phone"]
        .forEach(id => {
            const el = document.getElementById(id);
            if(el) el.value = "";
        });
}
async function addStudent() {
    const name   = document.getElementById("add-name").value.trim();
    const age    = document.getElementById("add-age").value;
    const cls    = document.getElementById("add-class").value;
    const gender = document.getElementById("add-gender").value;
    const parent = document.getElementById("add-parent").value.trim();
    const phone  = document.getElementById("add-phone").value.trim();
    const date   = document.getElementById("add-date").value;

    if(!name||!age||!parent||!phone) {
        showToast("Please fill all required fields","error");
        return;
    }
    if(!/^\d{10}$/.test(phone)) {
        showToast("Phone must be 10 digits!","error");
        return;
    }
    try {
        const res = await fetch(`${API}/students/add`, {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({
                name, class:cls, age:parseInt(age),
                gender, parentName:parent,
                phone, admissionDate:date
            })
        });
        const data = await res.json();
        if(data.success) {
            closeAddModal();
            await loadStudentsFromDB();
            showSection("students");
            showToast("✅ "+name+" added successfully!");
        } else {
            showToast(data.error||"Failed to add","error");
        }
    } catch(err) {
        showToast("❌ Server error","error");
    }
}

// ── Admit Student ──────────────────────────────────────────────────
async function admitStudent() {
    const childId  = document.getElementById("adm-child-id").value.trim();
    const staffId  = document.getElementById("adm-staff-id").value.trim();
    const name     = document.getElementById("adm-name").value.trim();
    const dob      = document.getElementById("adm-dob").value;
    const age      = document.getElementById("adm-age").value;
    const cls      = document.getElementById("adm-class").value;
    const gender   = document.getElementById("adm-gender").value;
    const parent   = document.getElementById("adm-parent").value.trim();
    const relation = document.getElementById("adm-relation").value;
    const phone    = document.getElementById("adm-phone").value.trim();
    const date     = document.getElementById("adm-date").value;
    const address  = document.getElementById("adm-address").value.trim();
    const today    = new Date().toISOString().slice(0,10);

    // Clear all error styles
    ["adm-child-id","adm-staff-id","adm-name","adm-dob",
     "adm-age","adm-class","adm-parent","adm-phone","adm-date"]
    .forEach(id => {
        const el = document.getElementById(id);
        if(el) el.classList.remove("input-error");
    });

    // Validate all fields
    if(!childId) {
        showFormError("Child ID is required!");
        document.getElementById("adm-child-id")
            .classList.add("input-error");
        return;
    }
    if(!staffId) {
        showFormError("Staff ID is required!");
        document.getElementById("adm-staff-id")
            .classList.add("input-error");
        return;
    }
    if(!name || name.length < 2) {
        showFormError("Please enter child's full name!");
        document.getElementById("adm-name")
            .classList.add("input-error");
        return;
    }
    if(!/^[a-zA-Z\s]+$/.test(name)) {
        showFormError("Name should contain only letters!");
        document.getElementById("adm-name")
            .classList.add("input-error");
        return;
    }
    if(!age || age < 2 || age > 10) {
        showFormError("Age must be between 2 and 10 years!");
        document.getElementById("adm-age")
            .classList.add("input-error");
        return;
    }
    if(!cls) {
        showFormError("Please select a class!");
        document.getElementById("adm-class")
            .classList.add("input-error");
        return;
    }
    if(!parent || parent.length < 2) {
        showFormError("Please enter parent name!");
        document.getElementById("adm-parent")
            .classList.add("input-error");
        return;
    }
    if(!/^[a-zA-Z\s]+$/.test(parent)) {
        showFormError("Parent name letters only!");
        document.getElementById("adm-parent")
            .classList.add("input-error");
        return;
    }
    if(!/^\d{10}$/.test(phone)) {
        showFormError("Phone must be exactly 10 digits!");
        document.getElementById("adm-phone")
            .classList.add("input-error");
        return;
    }
    if(["0","1","2","3","4","5"].includes(phone[0])) {
        showFormError("Phone must start with 6, 7, 8 or 9!");
        document.getElementById("adm-phone")
            .classList.add("input-error");
        return;
    }
    if(!date) {
        showFormError("Please select admission date!");
        document.getElementById("adm-date")
            .classList.add("input-error");
        return;
    }
    if(date !== today) {
        showFormError("Admission date must be today only!");
        document.getElementById("adm-date").value = "";
        document.getElementById("adm-date")
            .classList.add("input-error");
        return;
    }

    try {
        const res = await fetch(`${API}/students/add`, {
            method: "POST",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify({
                child_id:childId, staff_id:staffId,
                name, dob, class:cls,
                age:parseInt(age), gender,
                parentName:parent,
                parentRelation:relation,
                phone, admissionDate:date, address
            })
        });
        const data = await res.json();
        if(data.success) {
            // Clear form
            ["adm-child-id","adm-staff-id","adm-name",
             "adm-dob","adm-age","adm-parent",
             "adm-phone","adm-address"]
            .forEach(id => {
                const el = document.getElementById(id);
                if(el) {
                    el.value = "";
                    el.classList.remove(
                        "input-error","input-success");
                }
            });
            document.getElementById("adm-class").value = "";
            selectGender("Male");
            setDefaultDate("adm-date");
            await loadStudentsFromDB();
            showToast("🎉 "+name+" admitted to "+
                CLASS_LABELS[cls]+"!");
        } else {
            showFormError(data.error||"Failed to admit student");
        }
    } catch(err) {
        console.error("Admit error:",err);
        showFormError("Server error! Please try again.");
    }
}

// ── Remove ─────────────────────────────────────────────────────────
function openRemoveModal(id) {
    studentToRemove = id;
    document.getElementById("remove-modal")
        .style.display = "flex";
}
function closeRemoveModal() {
    studentToRemove = null;
    document.getElementById("remove-modal")
        .style.display = "none";
}
async function confirmRemove() {
    if(!studentToRemove) return;
    const s = allStudents.find(x=>x.id===studentToRemove);
    try {
        const res = await fetch(
            `${API}/students/remove/${s.dbId}`,
            {method:"DELETE"}
        );
        const data = await res.json();
        if(data.success) {
            closeRemoveModal();
            await loadStudentsFromDB();
            showToast("🗑 "+s.name+" removed.","info");
        } else {
            showToast("❌ Failed to remove","error");
        }
    } catch(err) {
        showToast("❌ Server error","error");
    }
}

// ── Report ─────────────────────────────────────────────────────────
function openReport(id) {
    const student = allStudents.find(s=>s.id===id);
    const results = quizResults[id] || [];
    const taken   = results.length;
    const avg     = taken > 0
        ? Math.round(results.reduce((s,r) =>
            s+(r.score/r.total)*100,0)/taken) : 0;
    const best = taken > 0
        ? results.reduce((b,r) =>
            (r.score/r.total)>(b.score/b.total)?r:b,
            results[0])
        : null;
    const gc = results.reduce((a,r) => {
        a[r.grade] = (a[r.grade]||0)+1;
        return a;
    },{});
    const label = avg>=80?"Excellent 🌟":
        avg>=60?"Good 👍":"Needs Work ⚠️";
    const pc  = avg>=80?"#15803d":avg>=60?"#b45309":"#dc2626";
    const pbg = avg>=80?"#dcfce7":avg>=60?"#fef3c7":"#fee2e2";
    const grad = CLASS_GRAD[student.class];
    const gradeClass = {
        "A+":"grade-aplus","A":"grade-a",
        "B+":"grade-bplus","B":"grade-b","C":"grade-c"
    };

    document.getElementById("report-content").innerHTML = `
        <div class="report-banner" style="background:${grad}">
            <div class="report-banner-emoji">
                ${CLASS_EMOJI[student.class]}
            </div>
            <div style="display:flex;align-items:center;
                gap:14px;flex-wrap:wrap">
                <div style="font-size:52px">
                    ${student.gender==="Female"?"👧":"👦"}
                </div>
                <div style="flex:1">
                    <div class="report-name">
                        ${student.name}
                    </div>
                    <div class="report-meta">
                        ${student.parentRelation}:
                        ${student.parentName} ·
                        📞 ${student.phone}
                    </div>
                    <div class="report-chips">
                        <span class="id-chip">
                            ${student.childId}
                        </span>
                        <span class="report-chip">
                            ${CLASS_EMOJI[student.class]}
                            ${CLASS_LABELS[student.class]}
                        </span>
                        <span class="report-chip">
                            📅 ${student.admissionDate}
                        </span>
                        <span class="report-chip">
                            👤 Staff: ${student.staffId}
                        </span>
                    </div>
                </div>
                ${taken>0?`
                <div class="report-score"
                    style="background:${pbg}">
                    <div class="report-score-val"
                        style="color:${pc}">${avg}%</div>
                    <div class="report-score-label"
                        style="color:${pc}">${label}</div>
                </div>`:""}
            </div>
        </div>
        <div class="report-stats">
            <div class="report-stat">
                <div class="report-stat-icon">📝</div>
                <div class="report-stat-val"
                    style="color:#6366f1">${taken}</div>
                <div class="report-stat-label">
                    Quizzes Taken
                </div>
            </div>
            <div class="report-stat">
                <div class="report-stat-icon">📈</div>
                <div class="report-stat-val"
                    style="color:${pc}">
                    ${taken>0?avg+"%":"—"}
                </div>
                <div class="report-stat-label">Avg Score</div>
            </div>
            <div class="report-stat">
                <div class="report-stat-icon">🏆</div>
                <div class="report-stat-val"
                    style="color:#f59e0b">
                    ${best?Math.round(
                        (best.score/best.total)*100
                    )+"%":"—"}
                </div>
                <div class="report-stat-label">Best Score</div>
            </div>
        </div>
        ${taken>0?`
        <div style="font-size:11px;font-weight:800;
            color:#94a3b8;margin-bottom:10px;
            text-transform:uppercase;letter-spacing:.6px">
            Grade Distribution
        </div>
        <div style="display:flex;gap:7px;
            flex-wrap:wrap;margin-bottom:16px">
            ${Object.entries(gc).map(([g,c])=>
                `<span class="grade-badge ${gradeClass[g]||""}">
                    ${g} × ${c}
                </span>`
            ).join("")}
        </div>`:""}
        <div style="font-size:11px;font-weight:800;
            color:#94a3b8;margin-bottom:10px;
            text-transform:uppercase;letter-spacing:.6px">
            Quiz History
        </div>
        ${taken===0?`
        <div style="text-align:center;padding:36px;
            background:#f8fafc;border-radius:14px;
            border:2px dashed #e2e8f0">
            <div style="font-size:38px;margin-bottom:8px">
                📭
            </div>
            <div style="font-weight:700;color:#94a3b8">
                No quizzes taken yet
            </div>
        </div>`:`
        <div style="border-radius:14px;overflow:hidden;
            border:1.5px solid #e2e8f0">
            <table class="student-table">
                <thead>
                    <tr>
                        <th>Quiz Title</th>
                        <th>Date</th>
                        <th>Score</th>
                        <th>Grade</th>
                        <th>Performance</th>
                    </tr>
                </thead>
                <tbody>
                    ${results.map((r,i)=>{
                        const pct = Math.round(
                            (r.score/r.total)*100);
                        const bc = pct>=80?"#22c55e":
                            pct>=60?"#f59e0b":"#ef4444";
                        return `
                        <tr style="background:${
                            i%2===0?"#fff":"#fafcff"}">
                            <td style="font-weight:700;
                                color:#0f172a">
                                ${r.title}
                            </td>
                            <td style="color:#94a3b8;
                                font-size:12px">
                                ${r.date}
                            </td>
                            <td style="font-weight:700">
                                ${r.score}/${r.total}
                            </td>
                            <td>
                                <span class="grade-badge
                                ${gradeClass[r.grade]||""}">
                                    ${r.grade}
                                </span>
                            </td>
                            <td style="min-width:120px">
                                <div style="display:flex;
                                    align-items:center;gap:8px">
                                    <div style="flex:1;
                                        background:#f1f5f9;
                                        border-radius:99px;
                                        height:9px;
                                        overflow:hidden">
                                        <div style="width:${pct}%;
                                            background:${bc};
                                            height:100%;
                                            border-radius:99px">
                                        </div>
                                    </div>
                                    <span style="font-size:12px;
                                        font-weight:800;
                                        color:${bc}">
                                        ${pct}%
                                    </span>
                                </div>
                            </td>
                        </tr>`;
                    }).join("")}
                </tbody>
            </table>
        </div>`}
    `;
    document.getElementById("report-modal")
        .style.display = "flex";
}
function closeReportModal() {
    document.getElementById("report-modal")
        .style.display = "none";
}

// ── Quiz Lists ─────────────────────────────────────────────────────
function renderQuizTakenList(quizzes) {
    const tbody = document.getElementById("quiz-taken-list");
    if(!tbody) return;
    tbody.innerHTML = quizzes.map((q,i) => {
        const att = Object.values(quizResults)
            .filter(a=>a.some(r=>r.quizId===q.id)).length;
        return `<tr style="background:${
            i%2===0?"#fff":"#fafcff"}">
            <td style="font-weight:700;color:#0f172a">
                ${q.title}
            </td>
            <td>
                <span class="badge ${CLASS_BADGE[q.cls]}">
                    ${CLASS_EMOJI[q.cls]}
                    ${CLASS_LABELS[q.cls]}
                </span>
            </td>
            <td style="font-weight:600">${q.questions}</td>
            <td style="color:#94a3b8;font-size:13px">
                ${q.date}
            </td>
            <td>
                <span class="badge ${q.status==="Pending"?
                    "badge-pending":"badge-completed"}">
                    ${q.status==="Pending"?
                        "⏳ Pending":"✅ Completed"}
                </span>
            </td>
            <td style="font-weight:700;color:${
                att>0?"#6366f1":"#94a3b8"}">
                ${att>0?att+" student"+(att>1?"s":""):"—"}
            </td>
        </tr>`;
    }).join("");
}

function renderQuizListBody(quizzes) {
    const tbody = document.getElementById("quiz-list-body");
    if(!tbody) return;
    tbody.innerHTML = quizzes.map((q,i) => {
        const atts = Object.values(quizResults)
            .flatMap(a=>a.filter(r=>r.quizId===q.id));
        const ap = atts.length > 0
            ? Math.round(atts.reduce((s,r) =>
                s+(r.score/r.total)*100,0)/atts.length)
            : null;
        return `<tr style="background:${
            i%2===0?"#fff":"#fafcff"}">
            <td style="font-weight:700;color:#0f172a">
                ${q.title}
            </td>
            <td>
                <span class="badge ${CLASS_BADGE[q.cls]}">
                    ${CLASS_EMOJI[q.cls]}
                    ${CLASS_LABELS[q.cls]}
                </span>
            </td>
            <td style="font-weight:600">${q.questions}</td>
            <td style="color:#94a3b8;font-size:13px">
                ${q.date}
            </td>
            <td>
                <span class="badge ${q.status==="Pending"?
                    "badge-pending":"badge-completed"}">
                    ${q.status==="Pending"?
                        "⏳ Pending":"✅ Completed"}
                </span>
            </td>
            <td style="font-weight:700;color:${
                atts.length>0?"#6366f1":"#94a3b8"}">
                ${atts.length>0?atts.length:"—"}
            </td>
            <td style="font-weight:800;color:${
                ap>=80?"#15803d":ap>=60?"#b45309":"#dc2626"}">
                ${ap!==null?ap+"%":"—"}
            </td>
        </tr>`;
    }).join("");
}

function filterQuizzes(val) {
    const filtered = val==="all" ? allQuizzes
        : allQuizzes.filter(q=>q.cls===val);
    renderQuizListBody(filtered);
}

// ── Helpers ────────────────────────────────────────────────────────
function setDefaultDate(id) {
    const today = new Date().toISOString().slice(0,10);
    const el    = document.getElementById(id);
    if(el) {
        el.value = today;
        el.min   = today;
        el.max   = today;
    }
}

function showToast(msg, type) {
    const toast = document.getElementById("toast");
    toast.innerText     = msg;
    toast.className     = "toast toast-"+(type||"success");
    toast.style.display = "block";
    setTimeout(() => {
        toast.style.display = "none";
    }, 3200);
}

window.onclick = function(e) {
    if(e.target.id==="add-modal")    closeAddModal();
    if(e.target.id==="remove-modal") closeRemoveModal();
    if(e.target.id==="report-modal") closeReportModal();
};
