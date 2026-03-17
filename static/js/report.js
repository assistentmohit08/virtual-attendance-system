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
    }
    document.getElementById("teacher-name").textContent = data.data.name;
}

async function loadClasses() {
    const res = await fetch("/api/classes/my-classes");
    const data = await res.json();
    const sel = document.getElementById("class-select");
    sel.innerHTML = `<option value="">Select a class</option>`;
    if (data.data) {
        data.data.forEach(cls => {
            sel.innerHTML += `
                <option value="${cls.id}">${cls.class_name}</option>`;
        });
    }
}

// ─────────────────────────────────────────
// LOAD REPORT
// ─────────────────────────────────────────
async function loadReport() {
    const classId = document.getElementById("class-select").value;
    if (!classId) return showToast("Select a class first", "error");

    const container = document.getElementById("report-container");
    container.innerHTML = `
        <div class="text-center py-16">
            <div class="spinner mx-auto"></div>
        </div>`;

    const res = await fetch(`/api/teacher/attendance-report?class_id=${classId}`);
    const data = await res.json();

    if (!data.data || data.data.length === 0) {
        container.innerHTML = `
            <div class="text-center py-16 text-gray-400">
                <p class="text-5xl mb-4">📋</p>
                <p class="text-sm">No sessions found for this class</p>
            </div>`;
        return;
    }

    container.innerHTML = data.data.map(session => `
        <div class="bg-white rounded-2xl border border-gray-200 shadow-sm mb-8"
             id="session-${session.session_id}">

            <!-- Session Header -->
            <div class="flex items-center justify-between p-6 border-b border-gray-100">
                <div>
                    <p class="font-bold text-gray-900">
                        Session #${session.session_id}
                    </p>
                    <p class="text-sm text-gray-400 mt-1">📅 ${session.date}</p>
                </div>
                <div class="flex items-center gap-6">
                    <div class="flex gap-4">
                        <div class="text-center">
                            <p class="text-2xl font-bold text-green-600">
                                ${session.present_count}
                            </p>
                            <p class="text-xs text-gray-400">Present</p>
                        </div>
                        <div class="text-center">
                            <p class="text-2xl font-bold text-red-500">
                                ${session.absent_count}
                            </p>
                            <p class="text-xs text-gray-400">Absent</p>
                        </div>
                        <div class="text-center">
                            <p class="text-2xl font-bold text-gray-700">
                                ${session.total}
                            </p>
                            <p class="text-xs text-gray-400">Total</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Present / Absent Filter Tabs -->
            <div class="flex border-b border-gray-100">
                <button id="tab-present-${session.session_id}"
                        onclick="showFilter(${session.session_id}, 'present')"
                        class="flex-1 py-3 text-sm font-semibold text-green-700
                               bg-green-50 border-b-2 border-green-500">
                    ✅ Present (${session.present_count})
                </button>
                <button id="tab-absent-${session.session_id}"
                        onclick="showFilter(${session.session_id}, 'absent')"
                        class="flex-1 py-3 text-sm font-semibold text-gray-500
                               hover:bg-gray-50 border-b-2 border-transparent">
                    ❌ Absent (${session.absent_count})
                </button>
            </div>

            <!-- Loading state -->
            <div id="filter-loading-${session.session_id}"
                 class="hidden text-center py-8">
                <div class="spinner mx-auto"></div>
            </div>

            <!-- Present View -->
            <div id="view-present-${session.session_id}" class="p-6">
                <div id="cards-present-${session.session_id}"
                     class="grid grid-cols-4 gap-4">
                    ${session.records
            .filter(r => r.status === "present")
            .map(r => studentCard(r, session.session_id))
            .join("") || emptyState("present")}
                </div>
            </div>

            <!-- Absent View -->
            <div id="view-absent-${session.session_id}" class="hidden p-6">
                <div id="cards-absent-${session.session_id}"
                     class="grid grid-cols-4 gap-4">
                    ${session.records
            .filter(r => r.status === "absent")
            .map(r => studentCard(r, session.session_id))
            .join("") || emptyState("absent")}
                </div>
            </div>

            <!-- Manual Override Save -->
            <div class="px-6 pb-6">
                <div id="override-changes-${session.session_id}"
                     class="hidden mb-4 bg-yellow-50 border border-yellow-200
                            rounded-lg px-4 py-3">
                    <p class="text-xs text-yellow-700 font-medium">
                        ⚠️ You have unsaved changes. Click Save to update attendance.
                    </p>
                </div>
                <button onclick="saveOverrides(${session.session_id})"
                        class="w-full py-3 bg-gray-900 text-white rounded-xl
                               font-semibold text-sm hover:bg-gray-800">
                    💾 Save Manual Changes
                </button>
            </div>

        </div>`
    ).join("");

    // Load detailed data for each session (for photos + record IDs)
    for (const session of data.data) {
        await loadSessionDetails(session.session_id);
    }
}

// ─────────────────────────────────────────
// LOAD SESSION DETAILS (photos + record IDs)
// ─────────────────────────────────────────
async function loadSessionDetails(sessionId) {
    const res = await fetch(`/api/teacher/session/${sessionId}/details`);
    const data = await res.json();
    if (data.status !== "success") return;

    const details = data.data;

    // Update present cards with photos
    const presentCards = document.getElementById(`cards-present-${sessionId}`);
    if (presentCards && details.present.length > 0) {
        presentCards.innerHTML = details.present
            .map(s => studentCardDetailed(s, sessionId))
            .join("") || emptyState("present");
    }

    // Update absent cards with photos
    const absentCards = document.getElementById(`cards-absent-${sessionId}`);
    if (absentCards && details.absent.length > 0) {
        absentCards.innerHTML = details.absent
            .map(s => studentCardDetailed(s, sessionId))
            .join("") || emptyState("absent");
    }
}

// ─────────────────────────────────────────
// STUDENT CARD (basic — before details load)
// ─────────────────────────────────────────
function studentCard(student, sessionId) {
    return `
        <div class="bg-gray-50 rounded-xl p-4 text-center border border-gray-100">
            <div class="w-12 h-12 bg-gray-200 rounded-full mx-auto mb-2
                        flex items-center justify-center">
                <span class="text-gray-400 text-xl">👤</span>
            </div>
            <p class="text-sm font-semibold text-gray-800">${student.name}</p>
            <p class="text-xs text-gray-400">${student.roll_number}</p>
        </div>`;
}

// ─────────────────────────────────────────
// STUDENT CARD DETAILED (with photo + toggle)
// ─────────────────────────────────────────
function studentCardDetailed(student, sessionId) {
    const photoHtml = student.profile_photo
        ? `<img src="/${student.profile_photo}"
                class="w-full h-full object-cover rounded-full">`
        : `<span class="text-gray-400 text-2xl">👤</span>`;

    const isPresent = student.status === "present";
    const toggleLabel = isPresent ? "Mark Absent" : "Mark Present";
    const toggleColor = isPresent
        ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
        : "bg-green-50 text-green-600 hover:bg-green-100 border border-green-200";

    return `
        <div class="bg-white rounded-xl p-4 text-center border border-gray-200
                    shadow-sm card-hover"
             id="card-${sessionId}-${student.student_id}">

            <!-- Photo -->
            <div class="w-16 h-16 rounded-full mx-auto mb-3 overflow-hidden
                        bg-gray-100 flex items-center justify-center border-2
                        ${isPresent ? "border-green-400" : "border-red-300"}">
                ${photoHtml}
            </div>

            <!-- Info -->
            <p class="text-sm font-bold text-gray-800">${student.name}</p>
            <p class="text-xs text-gray-400 mb-1">${student.roll_number}</p>
            <p class="text-xs text-gray-300 mb-3">ID: ${student.student_id}</p>

            <!-- Current Status Badge -->
            <span id="status-badge-${sessionId}-${student.student_id}"
                  class="badge-${student.status} block mb-3">
                ${student.status.toUpperCase()}
            </span>

            <!-- Toggle Button -->
            <button onclick="toggleStatus(${sessionId}, ${student.student_id}, '${student.status}')"
                    id="toggle-btn-${sessionId}-${student.student_id}"
                    class="w-full text-xs py-2 px-3 rounded-lg font-medium
                           ${toggleColor}">
                ${toggleLabel}
            </button>

        </div>`;
}

// ─────────────────────────────────────────
// FILTER TABS
// ─────────────────────────────────────────
function showFilter(sessionId, filter) {
    const presentView = document.getElementById(`view-present-${sessionId}`);
    const absentView = document.getElementById(`view-absent-${sessionId}`);
    const presentTab = document.getElementById(`tab-present-${sessionId}`);
    const absentTab = document.getElementById(`tab-absent-${sessionId}`);

    if (filter === "present") {
        presentView.classList.remove("hidden");
        absentView.classList.add("hidden");
        presentTab.className = "flex-1 py-3 text-sm font-semibold text-green-700 bg-green-50 border-b-2 border-green-500";
        absentTab.className = "flex-1 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 border-b-2 border-transparent";
    } else {
        absentView.classList.remove("hidden");
        presentView.classList.add("hidden");
        absentTab.className = "flex-1 py-3 text-sm font-semibold text-red-600 bg-red-50 border-b-2 border-red-500";
        presentTab.className = "flex-1 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 border-b-2 border-transparent";
    }
}

// ─────────────────────────────────────────
// MANUAL OVERRIDE — Toggle single student
// ─────────────────────────────────────────
// Track pending changes per session
const pendingChanges = {};

function toggleStatus(sessionId, studentId, currentStatus) {
    const newStatus = currentStatus === "present" ? "absent" : "present";
    const cardId = `card-${sessionId}-${studentId}`;
    const badgeId = `status-badge-${sessionId}-${studentId}`;
    const btnId = `toggle-btn-${sessionId}-${studentId}`;

    // Update badge
    const badge = document.getElementById(badgeId);
    badge.className = `badge-${newStatus} block mb-3`;
    badge.textContent = newStatus.toUpperCase();

    // Update toggle button
    const btn = document.getElementById(btnId);
    const isNowPresent = newStatus === "present";
    btn.textContent = isNowPresent ? "Mark Absent" : "Mark Present";
    btn.className = `w-full text-xs py-2 px-3 rounded-lg font-medium ${isNowPresent
        ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
        : "bg-green-50 text-green-600 hover:bg-green-100 border border-green-200"
        }`;

    // Update card border
    const card = document.getElementById(cardId);
    card.querySelector(".rounded-full").className = card.querySelector(".rounded-full")
        .className
        .replace("border-green-400", "TEMP")
        .replace("border-red-300", "TEMP")
        .replace("TEMP", isNowPresent ? "border-green-400" : "border-red-300");

    // Update onclick for next toggle
    btn.setAttribute(
        "onclick",
        `toggleStatus(${sessionId}, ${studentId}, '${newStatus}')`
    );

    // Track change
    if (!pendingChanges[sessionId]) pendingChanges[sessionId] = {};
    pendingChanges[sessionId][studentId] = newStatus;

    // Show unsaved warning
    document.getElementById(`override-changes-${sessionId}`)
        .classList.remove("hidden");
}

// ─────────────────────────────────────────
// SAVE ALL OVERRIDES FOR A SESSION
// ─────────────────────────────────────────
async function saveOverrides(sessionId) {
    const changes = pendingChanges[sessionId];
    if (!changes || Object.keys(changes).length === 0) {
        return showToast("No changes to save", "error");
    }

    // Build updates array
    const updates = Object.entries(changes).map(([studentId, status]) => ({
        student_id: parseInt(studentId),
        status
    }));

    try {
        const res = await fetch(
            `/api/teacher/session/${sessionId}/update-status`,
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ updates })
            }
        );
        const data = await res.json();

        if (data.status === "success") {
            showToast(
                `✅ ${data.data.updated_count} record(s) updated!`,
                "success"
            );
            // Clear pending changes
            delete pendingChanges[sessionId];
            document.getElementById(`override-changes-${sessionId}`)
                .classList.add("hidden");
        } else {
            showToast(data.message || "Save failed", "error");
        }
    } catch (err) {
        showToast("Server error. Try again.", "error");
    }
}

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
function emptyState(type) {
    return `
        <div class="col-span-4 text-center py-8 text-gray-400">
            <p class="text-3xl mb-2">${type === "present" ? "😔" : "🎉"}</p>
            <p class="text-sm">No ${type} students</p>
        </div>`;
}

function showToast(message, type = "error") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `fixed bottom-6 right-6 px-5 py-3 rounded-xl text-white
                         text-sm font-medium shadow-lg z-50
                         ${type === "success" ? "bg-green-600" : "bg-red-500"}`;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3500);
}