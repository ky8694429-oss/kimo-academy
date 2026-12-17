
/* =========================================================
   VIBEZ STORE — CUSTOMER ACCOUNT
   File: account.js
========================================================= */

import {
  auth,
  db,
  onAuthStateChanged,
  signOut,
  updateProfile,
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp
} from "./firebase.js";


/* ================= ELEMENTS ================= */

const $ = id => document.getElementById(id);

const accountMessage = $("accountMessage");
const profileForm = $("profileForm");
const ordersList = $("ordersList");

let currentUser = null;


/* ================= HELPERS ================= */

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function money(value) {
  return `${Number(value || 0).toLocaleString("en-US")} EGP`;
}

function showMessage(text, type = "success") {
  if (!accountMessage) return;

  accountMessage.textContent = text;
  accountMessage.className = `message show ${type}`;

  accountMessage.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

function clearMessage() {
  if (!accountMessage) return;

  accountMessage.textContent = "";
  accountMessage.className = "message";
}

function friendlyError(error) {
  const messages = {
    "permission-denied": "ليس لديك صلاحية لقراءة هذه البيانات.",
    "unavailable": "الخدمة غير متاحة حاليًا.",
    "network-request-failed": "تحقق من اتصال الإنترنت."
  };

  return messages[error?.code] ||
    error?.message ||
    "حدث خطأ. حاول مرة أخرى.";
}

function formatDate(timestamp) {
  if (!timestamp) return "غير متاح";

  const date = typeof timestamp.toDate === "function"
    ? timestamp.toDate()
    : new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "غير متاح";

  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function statusLabel(status) {
  const labels = {
    pending: "طلب جديد",
    confirmed: "تم التأكيد",
    processing: "قيد التجهيز",
    shipped: "تم الشحن",
    completed: "مكتمل",
    cancelled: "ملغي"
  };

  return labels[status] || "قيد المراجعة";
}

function statusClass(status) {
  if (status === "completed") return "completed";
  if (status === "cancelled") return "cancelled";
  if (status === "shipped") return "shipped";

  return "";
}


/* ================= LOAD PROFILE ================= */

async function loadProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(userRef);

  const profile = snapshot.exists()
    ? snapshot.data()
    : {};

  const name = profile.name || user.displayName || "";
  const email = user.email || "";
  const phone = profile.phone || "";
  const governorate = profile.governorate || "";
  const address = profile.address || "";

  $("profileName").value = name;
  $("profilePhone").value = phone;
  $("profileEmail").value = email;
  $("profileGovernorate").value = governorate;
  $("profileAddress").value = address;

  $("sidebarName").textContent = name || "VIBEZ Member";
  $("sidebarEmail").textContent = email;

  $("profileInitial").textContent =
    (name || email || "V").trim().charAt(0).toUpperCase();
}


/* ================= SAVE PROFILE ================= */

async function saveProfile(event) {
  event.preventDefault();

  if (!currentUser) return;

  clearMessage();

  const name = $("profileName").value.trim();
  const phone = $("profilePhone").value.trim();
  const governorate = $("profileGovernorate").value.trim();
  const address = $("profileAddress").value.trim();

  if (name.length < 3) {
    showMessage("اكتب اسمًا صحيحًا.", "error");
    return;
  }

  if (phone && !/^01[0125][0-9]{8}$/.test(phone)) {
    showMessage("رقم الهاتف المصري غير صحيح.", "error");
    return;
  }

  const button = $("saveProfile");

  button.disabled = true;
  button.textContent = "جارٍ الحفظ...";

  try {
    await updateProfile(currentUser, {
      displayName: name
    });

    await setDoc(
      doc(db, "users", currentUser.uid),
      {
        uid: currentUser.uid,
        name,
        email: currentUser.email,
        phone,
        governorate,
        address,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );

    $("sidebarName").textContent = name;
    $("profileInitial").textContent =
      name.charAt(0).toUpperCase();

    showMessage("تم حفظ بيانات حسابك بنجاح.", "success");

  } catch (error) {
    console.error("VIBEZ profile update error:", error);
    showMessage(friendlyError(error), "error");

  } finally {
    button.disabled = false;
    button.textContent = "حفظ التعديلات";
  }
}


/* ================= LOAD CUSTOMER ORDERS ================= */

async function loadOrders(user) {
  if (!ordersList) return;

  ordersList.innerHTML =
    '<div class="loading">جارٍ تحميل الطلبات...</div>';

  try {
    const ordersQuery = query(
      collection(db, "orders"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(ordersQuery);

    if (snapshot.empty) {
      ordersList.innerHTML = `
        <div class="empty-state">
          <h3>لسه مفيش طلبات</h3>
          <p>لما تعمل أول طلب من VIBEZ هتلاقيه ظاهر هنا.</p>
          <a href="index.html" class="primary-button">
            ابدأ التسوق
          </a>
        </div>
      `;
      return;
    }

    ordersList.innerHTML = snapshot.docs.map(orderDoc => {
      const order = orderDoc.data();

      const items = Array.isArray(order.items)
        ? order.items
        : [];

      const productsHTML = items.map(item => `
        <div>
          ${escapeHTML(item.nameAr || item.name || "Product")}
          — ${escapeHTML(item.size || "-")}
          — ${escapeHTML(item.color || "-")}
          × ${Number(item.quantity || 0)}
        </div>
      `).join("");

      return `
        <article class="order-card">

          <div class="order-top">
            <div>
              <div class="order-number">
                الطلب #${escapeHTML(orderDoc.id)}
              </div>

              <div class="order-date">
                ${formatDate(order.createdAt)}
              </div>
            </div>

            <span class="status ${statusClass(order.status)}">
              ${statusLabel(order.status)}
            </span>
          </div>

          <div class="order-products">
            ${productsHTML}
          </div>

          <div class="order-total">
            <span>إجمالي الطلب</span>
            <span>${money(order.total ?? order.subtotal)}</span>
          </div>

        </article>
      `;
    }).join("");

  } catch (error) {
    console.error("VIBEZ orders loading error:", error);

    ordersList.innerHTML = `
      <div class="empty-state">
        <h3>تعذر تحميل الطلبات</h3>
        <p>${escapeHTML(friendlyError(error))}</p>
        <button class="primary-button" id="retryOrders">
          إعادة المحاولة
        </button>
      </div>
    `;

    $("retryOrders")?.addEventListener("click", () => {
      loadOrders(user);
    });
  }
}


/* ================= TABS ================= */

document.querySelectorAll("[data-tab]").forEach(button => {
  button.addEventListener("click", () => {
    const tab = button.dataset.tab;

    document.querySelectorAll("[data-tab]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("profileTab").hidden = tab !== "profile";
    $("ordersTab").hidden = tab !== "orders";

    clearMessage();

    if (tab === "orders" && currentUser) {
      loadOrders(currentUser);
    }
  });
});


/* ================= LOGOUT ================= */

$("logoutButton")?.addEventListener("click", async () => {
  const confirmed = confirm("هل تريد تسجيل الخروج من حسابك؟");

  if (!confirmed) return;

  try {
    await signOut(auth);
    location.replace("index.html");
  } catch (error) {
    showMessage(friendlyError(error), "error");
  }
});


/* ================= PROFILE FORM ================= */

profileForm?.addEventListener("submit", saveProfile);


/* ================= AUTHENTICATION GUARD ================= */

onAuthStateChanged(auth, async user => {
  if (!user) {
    location.replace("login.html?next=account");
    return;
  }

  currentUser = user;

  try {
    await loadProfile(user);
    await loadOrders(user);
  } catch (error) {
    console.error("VIBEZ account initialization error:", error);
    showMessage(friendlyError(error), "error");
  }
});
