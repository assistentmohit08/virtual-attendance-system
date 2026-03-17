// ─────────────────────────────────────────
// GLOBAL STATE
// ─────────────────────────────────────────
let selectedClassId = null;
let selectedClassName = null;
let cameraStream = null;
let capturedBlob = null;
let photoSource = "gallery"; // "gallery" or "camera"

// ─────────────────────────────────────────
// PAGE LOAD
// ─────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    await checkAuth();
    await loadClasses();
});

async function checkAuth() {
    const res = await fetch("/api/auth/me");
    const data = await res.json();
    if (data.status !== "success" || data.data.role !== "teacher") {
        window.location.href = "/login";
        return;
    }
    document.getElementById("teacher-name").textContent = data.data.name;
}

// ─────────────────────────────────────────
// CLASSES
// ─────────────────────────────────────────
async function loadClasses() {
    const res = await fetch("/api/classes/my-classes");
    const data = await res.json();

    const list = document.getElementById("class-list");
    const sel = document.getElementById("attendance-class-select");

    if (!data.data || data.data.length === 0) {
        list.innerHTML = `
            <div class="text-center py-10 text-gray-400">
                <p class="text-4xl mb-3">📚</p>
                <p class="text-sm">No classes yet. Create your first class.</p>
            </div>`;
        return;
    }

    list.innerHTML = "";
    sel.innerHTML = `<option value="">Select a class</option>`;

    data.data.forEach(cls => {
        list.innerHTML += `
            <div class="flex items-center justify-between p-4 bg-gray-50
                        rounded-xl border border-gray-200 card-hover cursor-pointer"
                 onclick="selectClass(${cls.id}, '${cls.class_name}')">
                <div>
                    <p class="font-semibold text-gray-800">${cls.class_name}</p>
                    <p class="text-xs text-gray-400 mt-1">Class ID: ${cls.id}</p>
                </div>
                <div class="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span class="text-blue-800 text-xs font-bold">#${cls.id}</span>
                </div>
            </div>`;

        sel.innerHTML += `
            <option value="${cls.id}">${cls.class_name}</option>`;
    });
}

async function createClass() {
    const nameInput = document.getElementById("new-class-name");
    const name = nameInput.value.trim();
    if (!name) return showToast("Enter a class name", "error");

    const res = await fetch("/api/classes/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ class_name: name })
    });
    const data = await res.json();

    if (data.status === "success") {
        showToast(`Class "${name}" created!`, "success");
        nameInput.value = "";
        await loadClasses();
    } else {
        showToast(data.message, "error");
    }
}

async function selectClass(id, name) {
    selectedClassId = id;
    selectedClassName = name;
    document.getElementById("selected-class-title").textContent = name;
    document.getElementById("students-panel").classList.remove("hidden");
    await loadStudents(id);
}

async function loadStudents(classId) {
    const res = await fetch(`/api/classes/${classId}/students`);
    const data = await res.json();
    const tbody = document.getElementById("students-tbody");

    if (!data.data || data.data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" class="text-center py-8 text-gray-400 text-sm">
                    No students enrolled yet
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = data.data.map(s => `
        <tr class="border-b border-gray-100 hover:bg-gray-50">
            <td class="py-3 px-4 text-sm font-medium text-gray-800">
                ${s.roll_number}
            </td>
            <td class="py-3 px-4 text-sm text-gray-600">${s.name}</td>
            <td class="py-3 px-4 text-sm text-gray-400">ID: ${s.user_id}</td>
        </tr>`
    ).join("");
}

async function enrollStudent() {
    const userId = document.getElementById("enroll-user-id").value.trim();
    const rollNumber = document.getElementById("enroll-roll").value.trim();

    if (!userId || !rollNumber) return showToast("All fields required", "error");
    if (!selectedClassId) return showToast("Select a class first", "error");

    const res = await fetch("/api/classes/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            user_id: parseInt(userId),
            class_id: selectedClassId,
            roll_number: rollNumber
        })
    });
    const data = await res.json();

    if (data.status === "success") {
        showToast("Student enrolled!", "success");
        document.getElementById("enroll-user-id").value = "";
        document.getElementById("enroll-roll").value = "";
        await loadStudents(selectedClassId);
    } else {
        showToast(data.message, "error");
    }
}

// ─────────────────────────────────────────
// PHOTO SOURCE TOGGLE
// ─────────────────────────────────────────
function setPhotoSource(source) {
    photoSource = source;

    // Reset button styles
    document.getElementById("btn-gallery").className =
        "py-2 px-4 rounded-lg border-2 border-gray-200 text-gray-500 text-sm font-medium hover:border-blue-400";
    document.getElementById("btn-camera").className =
        "py-2 px-4 rounded-lg border-2 border-gray-200 text-gray-500 text-sm font-medium hover:border-blue-400";

    // Highlight selected
    document.getElementById(`btn-${source}`).className =
        "py-2 px-4 rounded-lg border-2 border-blue-600 bg-blue-50 text-blue-700 text-sm font-medium";

    if (source === "gallery") {
        document.getElementById("gallery-mode").classList.remove("hidden");
        document.getElementById("camera-mode").classList.add("hidden");
        stopCamera();
    } else {
        document.getElementById("gallery-mode").classList.add("hidden");
        document.getElementById("camera-mode").classList.remove("hidden");
        startCamera();
    }
}

// ─────────────────────────────────────────
// CAMERA FUNCTIONS
// ─────────────────────────────────────────
async function startCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment", width: 1280, height: 720 }
        });
        const video = document.getElementById("camera-feed");
        video.srcObject = cameraStream;
        document.getElementById("camera-status").textContent =
            "📷 Camera ready — point at classroom and capture";
        capturedBlob = null;
        document.getElementById("captured-preview").classList.add("hidden");
        document.getElementById("retake-btn").classList.add("hidden");
        document.getElementById("camera-feed").classList.remove("hidden");
        document.getElementById("image-confirmed").classList.add("hidden");
    } catch (err) {
        document.getElementById("camera-status").textContent =
            "❌ Camera access denied. Please allow camera permission.";
        showToast("Camera access denied", "error");
    }
}

function capturePhoto() {
    const video = document.getElementById("camera-feed");
    const canvas = document.getElementById("camera-canvas");
    const preview = document.getElementById("captured-preview");

    // Set canvas size to video size
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    // Draw current video frame to canvas
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob
    canvas.toBlob(blob => {
        capturedBlob = blob;

        // Show captured preview
        const url = URL.createObjectURL(blob);
        preview.src = url;
        preview.classList.remove("hidden");
        video.classList.add("hidden");
        document.getElementById("retake-btn").classList.remove("hidden");

        // Show confirmation
        document.getElementById("image-confirmed").classList.remove("hidden");
        document.getElementById("image-confirmed-text").textContent =
            "✅ Photo captured — ready to take attendance";

        document.getElementById("camera-status").textContent =
            "Photo captured! Click Take Attendance or Retake.";

    }, "image/jpeg", 0.95);
}

function retakePhoto() {
    capturedBlob = null;
    const video = document.getElementById("camera-feed");
    const preview = document.getElementById("captured-preview");
    video.classList.remove("hidden");
    preview.classList.add("hidden");
    document.getElementById("retake-btn").classList.add("hidden");
    document.getElementById("image-confirmed").classList.add("hidden");
    document.getElementById("camera-status").textContent =
        "📷 Camera ready — point at classroom and capture";
}

function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
        cameraStream = null;
    }
}

function onGalleryImageSelected(input) {
    const file = input.files[0];
    if (!file) return;
    document.getElementById("image-name").textContent = `✅ ${file.name}`;
    document.getElementById("image-confirmed").classList.remove("hidden");
    document.getElementById("image-confirmed-text").textContent =
        `Photo selected: ${file.name}`;
}

// ─────────────────────────────────────────
// TAKE ATTENDANCE
// ─────────────────────────────────────────
async function takeAttendance() {
    const classId = document.getElementById("attendance-class-select").value;
    if (!classId) return showToast("Select a class", "error");

    // Get image based on source
    let imageFile = null;

    if (photoSource === "gallery") {
        imageFile = document.getElementById("classroom-image").files[0];
        if (!imageFile) return showToast("Upload a classroom photo", "error");
    } else {
        if (!capturedBlob) return showToast("Capture a photo first", "error");
        imageFile = new File([capturedBlob], "classroom_capture.jpg",
            { type: "image/jpeg" });
    }

    const btn = document.getElementById("attendance-btn");
    btn.disabled = true;
    btn.textContent = "Processing...";

    document.getElementById("attendance-result").classList.add("hidden");
    document.getElementById("processing-box").classList.remove("hidden");

    const formData = new FormData();
    formData.append("class_id", classId);
    formData.append("image", imageFile);

    try {
        const res = await fetch("/api/teacher/take-attendance", {
            method: "POST",
            body: formData
        });
        const data = await res.json();

        document.getElementById("processing-box").classList.add("hidden");

        if (data.status === "success") {
            showAttendanceResult(data.data);
            stopCamera();
        } else {
            showToast(data.message, "error");
        }
    } catch (err) {
        showToast("Server error. Try again.", "error");
    } finally {
        btn.disabled = false;
        btn.textContent = "🚀 Take Attendance";
        document.getElementById("processing-box").classList.add("hidden");
    }
}

function showAttendanceResult(result) {
    const box = document.getElementById("attendance-result");
    box.classList.remove("hidden");

    document.getElementById("res-present").textContent = result.present_count;
    document.getElementById("res-absent").textContent = result.absent_count;
    document.getElementById("res-total").textContent = result.total_students;
    document.getElementById("res-faces").textContent = result.faces_detected;

    const tbody = document.getElementById("result-tbody");
    tbody.innerHTML = result.records.map(r => `
        <tr class="border-b border-gray-100">
            <td class="py-3 px-3 text-sm font-medium">${r.roll_number}</td>
            <td class="py-3 px-3 text-sm">${r.name}</td>
            <td class="py-3 px-3">
                <span class="badge-${r.status}">${r.status.toUpperCase()}</span>
            </td>
        </tr>`
    ).join("");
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

    // Stop camera when switching away from attendance tab
    if (tab !== "attendance") stopCamera();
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