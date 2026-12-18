// الجزء (ج) - إدارة الحجوزات
// صفحة إدارة الحجوزات: كل الحجوزات + فلترة + تغيير الحالة
// الحالات: pending / confirmed / cancelled / completed

const LABELS = { pending: ["في الانتظار", "warning"], confirmed: ["مؤكد", "success"], cancelled: ["ملغي", "secondary"], completed: ["مكتمل", "primary"] };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// الحالات اللي بتحجز الموعد فعلًا
const ACTIVE = ["pending", "confirmed"];

// التغييرات المسموحة من كل حالة، وزر كل تغيير
const NEXT_STATUS = {
    pending: ["confirmed", "completed", "cancelled"],
    confirmed: ["completed", "cancelled", "pending"],
    cancelled: ["confirmed", "pending"],
    completed: []
};

const ACTIONS = {
    confirmed: ["تأكيد", "btn-outline-success"],
    completed: ["إكمال", "btn-outline-primary"],
    cancelled: ["إلغاء", "btn-outline-danger"],
    pending: ["إرجاع للانتظار", "btn-outline-warning"]
};

const filters = { status: "", doctorId: "", date: "", search: "" };
const confirmModal = new bootstrap.Modal(document.getElementById("confirmModal"));
let pendingChange = null; // التغيير اللي مستني تأكيد

function doctorName(id) {
    const d = DB.find("doctors", id);
    return d ? d.name : "-";
}

function badge(status) {
    const [label, color] = LABELS[status] || [status, "light"];
    return `<span class="badge text-bg-${color}">${label}</span>`;
}

function actionButtons(a) {
    const list = NEXT_STATUS[a.status] || [];
    if (!list.length) return `<span class="text-muted small">—</span>`;
    return list.map(s => {
        const [label, cls] = ACTIONS[s];
        return `<button class="btn btn-sm ${cls}" data-action="status" data-id="${a.id}" data-status="${s}">${label}</button>`;
    }).join(" ");
}

function matches(a) {
    if (filters.status && a.status !== filters.status) return false;
    if (filters.doctorId && String(a.doctorId) !== String(filters.doctorId)) return false;
    if (filters.date && a.date !== filters.date) return false;

    const q = filters.search.trim().toLowerCase();
    if (q) {
        const byName = String(a.patientName || "").toLowerCase().includes(q);
        const qDigits = q.replace(/\D+/g, "");
        const byPhone = qDigits.length > 0 && String(a.phone || "").replace(/\D+/g, "").includes(qDigits);
        if (!byName && !byPhone) return false;
    }
    return true;
}

function visibleRows() {
    return DB.all("appointments")
        .filter(matches)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}

function renderDoctors() {
    const select = document.getElementById("filterDoctor");
    select.innerHTML = `<option value="">كل الدكاترة</option>` +
        DB.all("doctors").map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join("");
    select.value = filters.doctorId;
}

function renderTable(rows) {
    document.getElementById("bookingsTableBody").innerHTML = rows.map(a => `
        <tr>
            <td class="fw-semibold">${esc(a.patientName)}</td>
            <td class="text-nowrap">${a.phone ? `<a class="link-secondary text-decoration-none" href="tel:${esc(a.phone)}">${esc(a.phone)}</a>` : "-"}</td>
            <td>${esc(doctorName(a.doctorId))}</td>
            <td>${esc(a.service || "-")}</td>
            <td class="text-nowrap">${esc(a.date)}</td>
            <td class="text-nowrap">${esc(a.time)}</td>
            <td>${badge(a.status)}</td>
            <td><div class="d-flex flex-wrap gap-1 justify-content-end">${actionButtons(a)}</div></td>
        </tr>`).join("");
}

function renderCards(rows) {
    document.getElementById("bookingsCards").innerHTML = rows.map(a => `
        <div class="col-12 col-sm-6">
            <div class="card h-100 booking-card" data-status="${esc(a.status)}">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h2 class="h6 mb-0">${esc(a.patientName)}</h2>
                        ${badge(a.status)}
                    </div>
                    ${a.phone ? `<p class="small mb-2"><a class="link-secondary text-decoration-none" href="tel:${esc(a.phone)}">${esc(a.phone)}</a></p>` : ""}
                    <dl class="row row-cols-1 g-1 small mb-3">
                        <dt class="col-4 text-muted fw-normal">الدكتور</dt><dd class="col-8 mb-0">${esc(doctorName(a.doctorId))}</dd>
                        <dt class="col-4 text-muted fw-normal">الخدمة</dt><dd class="col-8 mb-0">${esc(a.service || "-")}</dd>
                        <dt class="col-4 text-muted fw-normal">التاريخ</dt><dd class="col-8 mb-0">${esc(a.date)}</dd>
                        <dt class="col-4 text-muted fw-normal">الوقت</dt><dd class="col-8 mb-0">${esc(a.time)}</dd>
                    </dl>
                    ${(NEXT_STATUS[a.status] || []).length ? `<div class="d-flex flex-wrap gap-2">${actionButtons(a)}</div>` : ""}
                </div>
            </div>
        </div>`).join("");
}

function hasFilters() {
    return Boolean(filters.status || filters.doctorId || filters.date || filters.search);
}

function render() {
    const total = DB.all("appointments").length;
    const rows = visibleRows();
    const empty = document.getElementById("bookingsEmpty");
    const title = document.getElementById("bookingsEmptyTitle");
    const text = document.getElementById("bookingsEmptyText");
    const emptyClear = document.getElementById("bookingsEmptyClear");

    renderTable(rows);
    renderCards(rows);

    empty.classList.toggle("d-none", rows.length > 0);
    document.getElementById("bookingsResults").classList.toggle("d-none", rows.length === 0);

    if (!rows.length) {
        if (!total) {
            title.textContent = "مفيش حجوزات لسه";
            text.textContent = "أول ما يحجز المرضى هيظهر الحجز هنا.";
            emptyClear.classList.add("d-none");
        } else {
            title.textContent = "مفيش حجوزات مطابقة";
            text.textContent = "جرّب تغيّر الحالة أو الدكتور أو التاريخ، أو ابحث باسم أو رقم تليفون.";
            emptyClear.classList.toggle("d-none", !hasFilters());
        }
    }

    document.getElementById("bookingsCount").textContent = rows.length
        ? `عرض ${rows.length} من ${total} حجز`
        : (total ? `مفيش نتائج مطابقة — الإجمالي ${total} حجز` : "مفيش حجوزات");

    document.getElementById("clearFilters").disabled = !hasFilters();
}

function feedback(type, html) {
    document.getElementById("bookingsFeedback").innerHTML =
        `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${html}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="إغلاق"></button></div>`;
}

function setStatus(id, status, confirmed) {
    const a = DB.all("appointments").find(x => String(x.id) === String(id));
    if (!a) return;

    // منع الحجز المزدوج: رجوع حجز ملغي/مكتمل لحالة نشطة والموعد اتحجز لمريض تاني
    if (ACTIVE.includes(status) && !ACTIVE.includes(a.status)) {
        const clash = DB.all("appointments").find(x =>
            x.id !== a.id && x.doctorId === a.doctorId &&
            x.date === a.date && x.time === a.time && ACTIVE.includes(x.status));
        if (clash) {
            feedback("danger", `الموعد ده اتحجز لمريض تاني (${esc(clash.patientName)}). لازم تلغي الحجز التاني الأول.`);
            return;
        }
    }

    // الإلغاء يمر على نافذة تأكيد بدل confirm()
    if (status === "cancelled" && !confirmed) {
        pendingChange = { id: a.id, status };
        document.getElementById("confirmBody").textContent =
            `هل تريد إلغاء حجز ${a.patientName}؟ (${doctorName(a.doctorId)} — ${a.date} الساعة ${a.time})`;
        confirmModal.show();
        return;
    }

    DB.update("appointments", a.id, { status });

    // نتأكد من الحفظ بقراءة البيانات تاني، مش بالثقة في الاستدعاء
    const saved = DB.all("appointments").find(x => String(x.id) === String(a.id));
    render();

    if (!saved || saved.status !== status) {
        feedback("warning", "الحالة مااتحفظتش. راجع <code>DB.update</code> في <code>js/storage.js</code>.");
        return;
    }
    feedback("success", `تم تحديث حالة حجز ${esc(a.patientName)} إلى «${LABELS[status][0]}».`);
}

document.getElementById("confirmYes").addEventListener("click", () => {
    if (!pendingChange) return;
    const { id, status } = pendingChange;
    pendingChange = null;
    confirmModal.hide();
    setStatus(id, status, true);
});

function readFilters() {
    filters.status = document.getElementById("filterStatus").value;
    filters.doctorId = document.getElementById("filterDoctor").value;
    filters.date = document.getElementById("filterDate").value;
    filters.search = document.getElementById("filterSearch").value;
    render();
}

function clearFilters() {
    filters.status = "";
    filters.doctorId = "";
    filters.date = "";
    filters.search = "";
    document.getElementById("filterStatus").value = "";
    document.getElementById("filterDoctor").value = "";
    document.getElementById("filterDate").value = "";
    document.getElementById("filterSearch").value = "";
    render();
}

document.getElementById("filterSearch").addEventListener("input", readFilters);
document.getElementById("filterStatus").addEventListener("change", readFilters);
document.getElementById("filterDoctor").addEventListener("change", readFilters);
document.getElementById("filterDate").addEventListener("change", readFilters);
document.getElementById("clearFilters").addEventListener("click", clearFilters);
document.getElementById("bookingsEmptyClear").addEventListener("click", clearFilters);

document.addEventListener("click", e => {
    const btn = e.target.closest("[data-action='status']");
    if (btn) setStatus(btn.dataset.id, btn.dataset.status);
});

renderDoctors();
render();