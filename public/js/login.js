document.getElementById("loginForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const role     = document.getElementById("role").value;
    const email    = document.querySelector("input[type='email']").value;
    const password = document.querySelector("input[type='password']").value;

    if (!role) {
        alert("Please select a role!");
        return;
    }

    const response = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email, password })
    });

    const data = await response.json();

    if (data.success) {
        // Redirect based on role
        if (role === "staff" || role === "hod" || role === "admin") {
            window.location.href = "/dashboards/staff.html";
        }
    } else {
        alert("❌ Invalid email or password. Please try again.");
    }
});