// ─────────────────────────────────────────
// PAGE LOAD
// ─────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    await checkAuth();
    await loadStudentInfo();
    await loadAttendance();
});

async function checkAuth() {
    const res = await fetch("/api/auth/me");
    const data = await res.json();
    if (data.status !== "success" || data.data.role !== "student") {
        window.location.href = "/login";
        return;
    }
    document.getElementById("student-name").textContent = data.data.name;
}

// ─────────────────────────────────────────
// LOAD STUDENT INFO
// ─────────────────────────────────────────
async function loadStudentInfo() {
    const res = await fetch("/api/student/my-info");
    const data = await res.json();

    if (data.status !== "success") {
        showToast("Could not load profile", "error");
        return;
    }

    const student = data.data.student;
    const enrolled = data.data.face_enrolled;
    const profile = data.data.profile;

    // Fill profile view
    document.getElementById("info-name").textContent = student.name || "—";
    document.getElementById("info-roll").textContent = student.roll_number || "—";
    document.getElementById("info-class").textContent = student.class_id || "—";
    document.getElementById("info-phone").textContent = profile?.phone || "Not set";
    document.getElementById("info-dob").textContent = profile?.dob || "Not set";
    document.getElementById("info-address").textContent = profile?.address || "Not set";

    // Face enrolled status
    const faceStatus = document.getElementById("info-face-status");
    faceStatus.textContent = enrolled ? "✅ Enrolled" : "❌ Not Enrolled";
    faceStatus.className = enrolled
        ? "text-sm font-medium text-green-600"
        : "text-sm font-medium text-red-500";

    // Profile photo in view
    if (profile?.profile_photo) {
        const img = document.getElementById("profile-photo-preview");
        const ph = document.getElementById("profile-photo-placeholder");
        img.src = "/" + profile.profile_photo;
        img.classList.remove("hidden");
        ph.classList.add("hidden");
    }

    // Pre-fill edit form with existing values
    if (profile) {
        document.getElementById("edit-phone").value = profile.phone || "";
        document.getElementById("edit-dob").value = profile.dob || "";
        document.getElementById("edit-address").value = profile.address || "";

        if (profile.profile_photo) {
            const prev = document.getElementById("edit-photo-preview");
            prev.src = "/" + profile.profile_photo;
            prev.classList.remove("hidden");
        }
    }

    // Face enrollment tab status
    const statusBox = document.getElementById("face-status");
    if (enrolled) {
        statusBox.innerHTML = `
            <div class="flex items-center gap-3 bg-green-50 border border-green-200
                        rounded-xl p-4">
                <span class="text-2xl">✅</span>
                <div>
                    <p class="font-semibold text-green-800">Face Enrolled</p>
                    <p class="text-xs text-green-600 mt-0.5">
                        Enrolled on ${data.data.enrolled_at?.split(" ")[0] || "—"}
                    </p>
                </div>
            </div>`;
        document.getElementById("enroll-form").classList.add("hidden");
        document.getElementById("already-enrolled").classList.remove("hidden");
    } else {
        statusBox.innerHTML = `
            <div class="flex items-center gap-3 bg-yellow-50 border border-yellow-200
                        rounded-xl p-4">
                <span class="text-2xl">⚠️</span>
                <div>
                    <p class="font-semibold text-yellow-800">Not Enrolled</p>
                    <p class="text-xs text-yellow-600 mt-0.5">
                        Go to Face Enrollment tab to upload 3 photos
                    </p>
                </div>
            </div>`;
    }
}

// ─────────────────────────────────────────
// SAVE PROFILE
// ─────────────────────────────────────────
async function saveProfile() {
    const btn = document.getElementById("save-profile-btn");
    btn.disabled = true;
    btn.textContent = "Saving...";

    const alertBox = document.getElementById("profile-alert");
    alertBox.classList.add("hidden");

    const formData = new FormData();

    const phone = document.getElementById("edit-phone").value.trim();
    const dob = document.getElementById("edit-dob").value;
    const address = document.getElementById("edit-address").value.trim();
    const photo = document.getElementById("edit-photo").files[0];

    if (phone) formData.append("phone", phone);
    if (dob) formData.append("dob", dob);
    if (address) formData.append("address", address);
    if (photo) formData.append("profile_photo", photo);

    try {
        const res = await fetch("/api/student/update-profile", {
            method: "PUT",
            body: formData
        });
        const data = await res.json();

        if (data.status === "success") {
            alertBox.className = "alert-success";
            alertBox.textContent = "✅ Profile updated successfully!";
            alertBox.classList.remove("hidden");
            await loadStudentInfo();
        } else {
            alertBox.className = "alert-error";
            alertBox.textContent = data.message || "Update failed";
            alertBox.classList.remove("hidden");
        }
    } catch (err) {
        alertBox.className = "alert-error";
        alertBox.textContent = "Server error. Try again.";
        alertBox.classList.remove("hidden");
    } finally {
        btn.disabled = false;
        btn.textContent = "Save Profile";
    }
}

// ─────────────────────────────────────────
// LOAD ATTENDANCE
// ─────────────────────────────────────────
async function loadAttendance() {
    const res = await fetch("/api/student/my-attendance");
    const data = await res.json();

    const container = document.getElementById("attendance-records");

    if (!data.data || data.data.records.length === 0) {
        container.innerHTML = `
            <div class="text-center py-16 text-gray-400">
                <p class="text-5xl mb-4">📋</p>
                <p class="text-sm">No attendance records yet</p>
            </div>`;
        return;
    }

    // Show summary
    const summary = data.data.summary;
    document.getElementById("attendance-summary").classList.remove("hidden");
    document.getElementById("att-total").textContent = summary.total_classes;
    document.getElementById("att-present").textContent = summary.present;
    document.getElementById("att-absent").textContent = summary.absent;
    document.getElementById("att-percent").textContent = summary.percentage + "%";

    // Records table
    container.innerHTML = `
        <table class="w-full">
            <thead>
                <tr class="bg-gray-50">
                    <th class="text-left py-3 px-6 text-xs font-semibold
                               text-gray-500 uppercase">Session</th>
                    <th class="text-left py-3 px-6 text-xs font-semibold
                               text-gray-500 uppercase">Date</th>
                    <th class="text-left py-3 px-6 text-xs font-semibold
                               text-gray-500 uppercase">Class</th>
                    <th class="text-left py-3 px-6 text-xs font-semibold
                               text-gray-500 uppercase">Status</th>
                </tr>
            </thead>
            <tbody>
                ${data.data.records.map(r => `
                    <tr class="border-b border-gray-50 hover:bg-gray-50">
                        <td class="py-3 px-6 text-sm text-gray-500">
                            #${r.session_id}
                        </td>
                        <td class="py-3 px-6 text-sm font-medium text-gray-700">
                            ${r.date}
                        </td>
                        <td class="py-3 px-6 text-sm text-gray-600">
                            ${r.class_name}
                        </td>
                        <td class="py-3 px-6">
                            <span class="badge-${r.status}">
                                ${r.status.toUpperCase()}
                            </span>
                        </td>
                    </tr>`
    ).join("")}
            </tbody>
        </table>`;
}

// ─────────────────────────────────────────
// FACE ENROLLMENT
// ─────────────────────────────────────────
async function enrollFace() {
    const photo1 = document.getElementById("photo1").files[0];
    const photo2 = document.getElementById("photo2").files[0];
    const photo3 = document.getElementById("photo3").files[0];

    if (!photo1 || !photo2 || !photo3) {
        return showToast("Upload all 3 photos", "error");
    }

    const btn = document.getElementById("enroll-btn");
    btn.disabled = true;
    btn.textContent = "Processing...";
    document.getElementById("enroll-progress").classList.remove("hidden");

    const formData = new FormData();
    formData.append("photo1", photo1);
    formData.append("photo2", photo2);
    formData.append("photo3", photo3);

    try {
        const res = await fetch("/api/student/enroll-face", {
            method: "POST",
            body: formData
        });
        const data = await res.json();

        if (data.status === "success") {
            showToast("Face enrolled successfully!", "success");
            await loadStudentInfo();
        } else {
            showToast(data.message || "Enrollment failed", "error");
        }
    } catch (err) {
        showToast("Server error. Try again.", "error");
    } finally {
        btn.disabled = false;
        btn.textContent = "Enroll My Face";
        document.getElementById("enroll-progress").classList.add("hidden");
    }
}

// ─────────────────────────────────────────
// PHOTO PREVIEWS
// ─────────────────────────────────────────
function previewPhoto(inputId, previewId) {
    const file = document.getElementById(inputId).files[0];
    const preview = document.getElementById(previewId);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        preview.src = e.target.result;
        preview.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
}

function previewEditPhoto(input) {
    const file = input.files[0];
    const preview = document.getElementById("edit-photo-preview");
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        preview.src = e.target.result;
        preview.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
}

// ─────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────
function switchTab(tab) {
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.add("hidden"));
    document.querySelectorAll(".tab-btn").forEach(b => {
        b.classList.remove("border-blue-700", "text-blue-700");
        b.classList.add("border-transparent", "text-gray-500");
    });
    document.getElementById(`tab-${tab}`).classList.remove("hidden");
    const btn = document.getElementById(`btn-${tab}`);
    btn.classList.add("border-blue-700", "text-blue-700");
    btn.classList.remove("border-transparent", "text-gray-500");
}

// ─────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────
function showToast(message, type = "error") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `fixed bottom-6 right-6 px-5 py-3 rounded-xl text-white
                         text-sm font-medium shadow-lg z-50
                         ${type === "success" ? "bg-green-600" : "bg-red-500"}`;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3500);
}