// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────

function showAlert(message, type = "error") {
    const box = document.getElementById("alert-box");
    box.className = type === "success" ? "alert-success" : "alert-error";
    box.textContent = message;
    box.classList.remove("hidden");
    setTimeout(() => box.classList.add("hidden"), 5000);
}

function setLoading(btn, loading) {
    if (loading) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Please wait...';
    } else {
        btn.disabled = false;
        btn.innerHTML = btn.dataset.label;
    }
}

// ─────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────
async function handleRegister(e) {
    e.preventDefault();

    const btn = document.getElementById("submit-btn");
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm").value;
    const role = document.getElementById("role").value;

    // Validate
    if (!name || !email || !password || !role) {
        return showAlert("All fields are required");
    }
    if (password !== confirm) {
        return showAlert("Passwords do not match");
    }
    if (password.length < 6) {
        return showAlert("Password must be at least 6 characters");
    }

    setLoading(btn, true);

    try {
        const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();

        if (data.status === "success") {
            showAlert("Registered successfully! Redirecting to login...", "success");
            setTimeout(() => window.location.href = "/login", 1500);
        } else {
            showAlert(data.message || "Registration failed");
        }
    } catch (err) {
        showAlert("Server error. Please try again.");
    } finally {
        setLoading(btn, false);
    }
}

// ─────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────
async function handleLogin(e) {
    e.preventDefault();

    const btn = document.getElementById("submit-btn");
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        return showAlert("Email and password are required");
    }

    setLoading(btn, true);

    try {
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.status === "success") {
            showAlert("Login successful! Redirecting...", "success");
            // Redirect based on role
            setTimeout(() => {
                if (data.data.role === "teacher") {
                    window.location.href = "/teacher/dashboard";
                } else {
                    window.location.href = "/student/dashboard";
                }
            }, 1000);
        } else {
            showAlert(data.message || "Login failed");
        }
    } catch (err) {
        showAlert("Server error. Please try again.");
    } finally {
        setLoading(btn, false);
    }
}

// ─────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────
async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
}