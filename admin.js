
// ======================================================
// VIBEZ — ADMIN CONTROL CENTER
// File: admin.js
// Works with admin.html + firebase.js
// ======================================================

import {
  auth,
  db,
  storage,
  authPersistenceReady,
  checkAdminAccess,
  onAuthStateChanged,
  signOut,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  ref,
  uploadBytes,
  getDownloadURL
} from "./firebase.js";

const $ = id => document.getElementById(id);
const collectionRef = name => collection(db, name);

let adminUser = null;
let products = [];
let categories = [];
let orders = [];
let customers = [];
let coupons = [];
let selectedFiles = [];
let currentSection = "dashboard";

const DEFAULT_PRODUCT = {
  id: "vibez-hoodie-001",
  name: "VIBEZ Essential Hoodie",
  nameAr: "هودي VIBEZ الأساسي",
  category: "hoodies",
  price: 1000,
  oldPrice: 1250,
  stock: 20,
  sizes: ["S", "M", "L", "XL", "XXL"],
  colors: ["Black"],
  description: "Essential VIBEZ streetwear hoodie.",
  descriptionAr: "هودي أساسي من VIBEZ.",
  image: "assets/hoodie-front.webp",
  images: ["assets/hoodie-front.webp"],
  active: true,
  featured: true,
  isDemo: true
};

const DEFAULT_CATEGORIES = [
  { id: "hoodies", nameAr: "هوديز", nameEn: "Hoodies", slug: "hoodies", active: true },
  { id: "tshirts", nameAr: "تيشيرتات", nameEn: "T-shirts", slug: "tshirts", active: true },
  { id: "accessories", nameAr: "إكسسوارات", nameEn: "Accessories", slug: "accessories", active: true }
];

const SECTION_TITLES = {
  dashboard: "نظرة عامة",
  products: "المنتجات",
  categories: "الأقسام",
  orders: "الطلبات",
  customers: "العملاء",
  homepage: "الصفحة الرئيسية",
  offers: "العروض والكوبونات",
  shipping: "الشحن والدفع",
  settings: "إعدادات المتجر",
  policies: "السياسات والمحتوى"
};


// -------------------- GENERAL HELPERS --------------------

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

function notify(message, type = "success") {
  const area = $("toastArea");
  if (!area) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  area.appendChild(toast);

  setTimeout(() => toast.remove(), 4000);
}

function showEmpty(tbody, columns, message = "لا توجد بيانات حاليًا.") {
  if (!tbody) return;
  tbody.innerHTML =
    `<tr><td colspan="${columns}" class="empty-state">${escapeHTML(message)}</td></tr>`;
}

function dateText(value) {
  if (!value) return "—";

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function statusText(status) {
  const labels = {
    pending: "جديد",
    confirmed: "تم التأكيد",
    processing: "قيد التجهيز",
    shipped: "تم الشحن",
    completed: "مكتمل",
    cancelled: "ملغي"
  };

  return labels[status] || "قيد المراجعة";
}

function statusBadge(status) {
  return `<span class="status ${escapeHTML(status || "pending")}">${statusText(status)}</span>`;
}

function setButtonLoading(button, loading, normalText) {
  if (!button) return;
  button.disabled = loading;
  button.textContent = loading ? "جارٍ التنفيذ..." : normalText;
}

function readValue(id) {
  return $(id)?.value?.trim() || "";
}

function checked(id) {
  return Boolean($(id)?.checked);
}

function openModal(id) {
  const modal = $(id);
  if (modal) modal.hidden = false;
}

function closeModal(id) {
  const modal = $(id);
  if (modal) modal.hidden = true;
}

function resetForm(formId) {
  $(formId)?.reset();
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function splitList(value) {
  return String(value || "")
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);
}

function productImage(product) {
  return product.image ||
    (Array.isArray(product.images) ? product.images[0] : "") ||
    "";
}

function categoryName(id) {
  const category = categories.find(item =>
    item.id === id || item.slug === id
  );

  return category?.nameAr || category?.nameEn || id || "—";
}


// -------------------- AUTH & ADMIN GATE --------------------

async function initializeAdmin(user) {
  $("adminLoading").hidden = true;

  if (!user) {
    $("adminDenied").hidden = false;
    $("deniedMessage").textContent =
      "سجّل الدخول بحساب الإدارة أولًا.";
    return;
  }

  const allowed = await checkAdminAccess(user);

  if (!allowed) {
    $("adminDenied").hidden = false;
    $("deniedMessage").textContent =
      "هذا الحساب ليس لديه صلاحية Admin مفعّلة.";
    return;
  }

  adminUser = user;
  $("adminApp").hidden = false;

  await loadAllData();
}

await authPersistenceReady;

onAuthStateChanged(auth, user => {
  initializeAdmin(user).catch(error => {
    console.error("VIBEZ admin initialization:", error);
    $("adminLoading").hidden = true;
    $("adminDenied").hidden = false;
    $("deniedMessage").textContent =
      "تعذر التحقق من الحساب. راجع اتصال الإنترنت وقواعد Firebase.";
  });
});

$("deniedLogout")?.addEventListener("click", async () => {
  await signOut(auth);
  location.replace("login.html");
});

$("logoutButton")?.addEventListener("click", async () => {
  if (!confirm("هل تريد تسجيل الخروج؟")) return;

  try {
    await signOut(auth);
    location.replace("login.html");
  } catch (error) {
    console.error(error);
    notify("تعذر تسجيل الخروج.", "error");
  }
});


// -------------------- NAVIGATION --------------------

document.querySelectorAll("[data-section]").forEach(button => {
  button.addEventListener("click", () => {
    const section = button.dataset.section;
    if (!section) return;

    currentSection = section;

    document.querySelectorAll("[data-section]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    document.querySelectorAll(".page-section").forEach(item => {
      item.classList.toggle("active", item.id === `section-${section}`);
    });

    $("currentPageTitle").textContent =
      SECTION_TITLES[section] || "VIBEZ Admin";

    document.body.classList.remove("sidebar-open");

    if (section === "orders") renderOrders();
    if (section === "products") renderProducts();
    if (section === "categories") renderCategories();
    if (section === "customers") renderCustomers();
    if (section === "offers") renderCoupons();
  });
});

$("menuToggle")?.addEventListener("click", () => {
  document.body.classList.toggle("sidebar-open");
});

$("refreshButton")?.addEventListener("click", async () => {
  const button = $("refreshButton");
  button.disabled = true;

  try {
    await loadAllData();
    notify("تم تحديث بيانات لوحة التحكم.");
  } catch (error) {
    console.error(error);
    notify("تعذر تحديث البيانات.", "error");
  } finally {
    button.disabled = false;
  }
});

document.querySelectorAll("[data-close-modal]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.closeModal);
  });
});

document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) backdrop.hidden = true;
  });
});


// -------------------- LOAD DATA --------------------

async function loadCollection(name) {
  const snapshot = await getDocs(collectionRef(name));

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

async function loadAllData() {
  if (!adminUser) return;

  const results = await Promise.allSettled([
    loadCollection("products"),
    loadCollection("categories"),
    loadCollection("orders"),
    loadCollection("users"),
    loadCollection("coupons")
  ]);

  products = results[0].status === "fulfilled" ? results[0].value : [];
  categories = results[1].status === "fulfilled" ? results[1].value : [];
  orders = results[2].status === "fulfilled" ? results[2].value : [];
  customers = results[3].status === "fulfilled" ? results[3].value : [];
  coupons = results[4].status === "fulfilled" ? results[4].value : [];

  if (categories.length === 0) {
    categories = DEFAULT_CATEGORIES.map(item => ({ ...item }));
  }

  renderDashboard();
  renderProducts();
  renderCategories();
  renderOrders();
  renderCustomers();
  renderCoupons();

  await loadStoreSettings();
}


// -------------------- DASHBOARD --------------------

function renderDashboard() {
  $("statProducts").textContent =
    products.filter(item => item.active !== false).length;

  $("statOrders").textContent = orders.length;
  $("statCustomers").textContent = customers.length;

  const revenue = orders
    .filter(order => order.status !== "cancelled")
    .reduce((sum, order) => sum + safeNumber(order.total ?? order.subtotal), 0);

  $("statRevenue").textContent =
    revenue.toLocaleString("en-US") + " EGP";

  const latest = [...orders].sort((a, b) => {
    const dateA = a.createdAt?.toMillis?.() || 0;
    const dateB = b.createdAt?.toMillis?.() || 0;
    return dateB - dateA;
  }).slice(0, 6);

  if (latest.length === 0) {
    showEmpty($("recentOrdersBody"), 4, "لا توجد طلبات حتى الآن.");
  } else {
    $("recentOrdersBody").innerHTML = latest.map(order => `
      <tr>
        <td>#${escapeHTML(order.id)}</td>
        <td>${escapeHTML(order.customerName || order.name || "عميل")}</td>
        <td>${money(order.total ?? order.subtotal)}</td>
        <td>${statusBadge(order.status)}</td>
      </tr>
    `).join("");
  }

  const lowStock = products.filter(product =>
    product.active !== false &&
    safeNumber(product.stock, 0) <= 5
  );

  const outOfStock = products.filter(product =>
    product.active !== false &&
    safeNumber(product.stock, 0) <= 0
  );

  $("inventorySummary").innerHTML = `
    <p>عدد المنتجات النشطة: <strong>${products.filter(p => p.active !== false).length}</strong></p>
    <p>منتجات مخزونها 5 أو أقل: <strong>${lowStock.length}</strong></p>
    <p>منتجات نفد مخزونها: <strong>${outOfStock.length}</strong></p>
    <hr class="divider">
    <p>${outOfStock.length ? "تحتاج المنتجات المنتهية إلى مراجعة." : "لا توجد منتجات نفد مخزونها."}</p>
  `;
}


// -------------------- PRODUCTS --------------------

function renderProducts() {
  const body = $("productsTableBody");
  if (!body) return;

  const search = readValue("productSearch").toLowerCase();
  const category = $("productCategoryFilter")?.value || "all";

  const filtered = products.filter(product => {
    const text = `${product.name || ""} ${product.nameAr || ""} ${product.id}`.toLowerCase();
    const matchesSearch = text.includes(search);
    const matchesCategory =
      category === "all" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  $("productCount").textContent = `${filtered.length} منتج`;

  if (!filtered.length) {
    showEmpty(body, 6, "لا توجد منتجات مطابقة.");
    return;
  }

  body.innerHTML = filtered.map(product => {
    const image = productImage(product);

    return `
      <tr>
        <td>
          <div class="table-product">
            <img src="${escapeHTML(image)}" alt=""
              onerror="this.style.opacity='.2'">
            <div>
              <strong>${escapeHTML(product.nameAr || product.name || "منتج")}</strong>
              <small>${escapeHTML(product.name || product.id)}</small>
            </div>
          </div>
        </td>
        <td>${escapeHTML(categoryName(product.category))}</td>
        <td>${money(product.price)}</td>
        <td>${safeNumber(product.stock)}</td>
        <td>${product.active === false ? "مخفي" : "نشط"}</td>
        <td>
          <div class="toolbar-group">
            <button class="btn btn-small" data-edit-product="${escapeHTML(product.id)}">تعديل</button>
            <button class="btn btn-small btn-danger" data-delete-product="${escapeHTML(product.id)}">حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

$("productSearch")?.addEventListener("input", renderProducts);
$("productCategoryFilter")?.addEventListener("change", renderProducts);

$("addProductButton")?.addEventListener("click", () => {
  resetForm("productForm");
  $("editProductId").value = "";
  $("productModalTitle").textContent = "إضافة منتج جديد";
  $("productActive").checked = true;
  selectedFiles = [];
  $("productImagePreview").innerHTML = "";
  $("uploadProgress").textContent = "";
  openModal("productModal");
});

$("productImages")?.addEventListener("change", event => {
  selectedFiles = Array.from(event.target.files || []);

  const preview = $("productImagePreview");
  preview.innerHTML = "";

  selectedFiles.forEach(file => {
    if (!file.type.startsWith("image/")) return;

    const url = URL.createObjectURL(file);
    const item = document.createElement("div");
    item.className = "preview-item";

    const image = document.createElement("img");
    image.src = url;
    image.alt = file.name;

    item.appendChild(image);
    preview.appendChild(item);
  });
});

async function uploadProductImages(files, productId) {
  const urls = [];

  for (let index = 0; index < files.length; index++) {
    const file = files[index];

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("نوع صورة غير مدعوم.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("حجم الصورة أكبر من 5 ميجابايت.");
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `products/${productId}/${Date.now()}_${index}_${safeName}`;
    const storageRef = ref(storage, path);

    $("uploadProgress").textContent =
      `جارٍ رفع الصورة ${index + 1} من ${files.length}...`;

    await uploadBytes(storageRef, file, {
      contentType: file.type
    });

    urls.push(await getDownloadURL(storageRef));
  }

  return urls;
}

$("productForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("saveProductButton");
  setButtonLoading(button, true, "حفظ المنتج");

  try {
    const existingId = readValue("editProductId");
    const productId = existingId || `product-${Date.now()}`;

    const name = readValue("productNameEn");
    const nameAr = readValue("productNameAr");
    const price = safeNumber(readValue("productPrice"), -1);
    const oldPriceValue = readValue("productOldPrice");
    const stock = safeNumber(readValue("productStock"), -1);

    if (!name || !nameAr || price < 0 || stock < 0) {
      throw new Error("راجع الاسم والسعر والمخزون.");
    }

    const oldProduct = products.find(item => item.id === existingId);
    let images = Array.isArray(oldProduct?.images)
      ? [...oldProduct.images]
      : [];

    const typedImage = readValue("productImageUrl");
    if (typedImage) {
      images = [typedImage, ...images.filter(url => url !== typedImage)];
    }

    if (selectedFiles.length) {
      const uploaded = await uploadProductImages(selectedFiles, productId);
      images = [...uploaded, ...images];
    }

    const image = images[0] || oldProduct?.image || "";

    const data = {
      name,
      nameAr,
      category: readValue("productCategory"),
      price,
      oldPrice: oldPriceValue ? safeNumber(oldPriceValue) : null,
      stock,
      sizes: splitList(readValue("productSizes")),
      colors: splitList(readValue("productColors")),
      description: readValue("productDescriptionEn"),
      descriptionAr: readValue("productDescriptionAr"),
      image,
      images,
      featured: checked("productFeatured"),
      active: checked("productActive"),
      updatedAt: serverTimestamp()
    };

    if (!existingId) {
      data.createdAt = serverTimestamp();
      data.isDemo = false;

      await setDoc(doc(db, "products", productId), data);
    } else {
      await updateDoc(doc(db, "products", productId), data);
    }

    closeModal("productModal");
    selectedFiles = [];
    await loadAllData();
    notify(existingId ? "تم تحديث المنتج." : "تمت إضافة المنتج.");

  } catch (error) {
    console.error("VIBEZ save product:", error);
    notify(error.message || "تعذر حفظ المنتج.", "error");
  } finally {
    setButtonLoading(button, false, "حفظ المنتج");
  }
});

$("productsTableBody")?.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit-product]");
  const deleteButton = event.target.closest("[data-delete-product]");

  if (editButton) {
    const product = products.find(item =>
      item.id === editButton.dataset.editProduct
    );

    if (!product) return;

    $("editProductId").value = product.id;
    $("productModalTitle").textContent = "تعديل المنتج";
    $("productNameEn").value = product.name || "";
    $("productNameAr").value = product.nameAr || "";
    $("productCategory").value = product.category || "hoodies";
    $("productPrice").value = product.price ?? "";
    $("productOldPrice").value = product.oldPrice ?? "";
    $("productStock").value = product.stock ?? 0;
    $("productDescriptionEn").value = product.description || "";
    $("productDescriptionAr").value = product.descriptionAr || "";
    $("productSizes").value = (product.sizes || []).join(", ");
    $("productColors").value = (product.colors || []).join(", ");
    $("productImageUrl").value = productImage(product);
    $("productFeatured").checked = Boolean(product.featured);
    $("productActive").checked = product.active !== false;

    selectedFiles = [];
    $("productImages").value = "";
    $("productImagePreview").innerHTML = "";

    openModal("productModal");
  }

  if (deleteButton) {
    const id = deleteButton.dataset.deleteProduct;
    const product = products.find(item => item.id === id);
    if (!product) return;

    if (!confirm(`حذف المنتج "${product.nameAr || product.name}" نهائيًا؟`)) return;

    try {
      await deleteDoc(doc(db, "products", id));
      await loadAllData();
      notify("تم حذف المنتج.");
    } catch (error) {
      console.error(error);
      notify("تعذر حذف المنتج. راجع صلاحيات Firebase.", "error");
    }
  }
});


// -------------------- DEMO PRODUCT IMPORT --------------------

$("seedDemoButton")?.addEventListener("click", async () => {
  if (!confirm("إضافة المنتج الافتراضي VIBEZ Hoodie إلى قاعدة البيانات؟ لن يتم تكراره إذا كان موجودًا.")) {
    return;
  }

  try {
    const productRef = doc(db, "products", DEFAULT_PRODUCT.id);
    const snapshot = await getDoc(productRef);

    if (snapshot.exists()) {
      notify("المنتج الافتراضي موجود بالفعل.");
      return;
    }

    const { id, ...data } = DEFAULT_PRODUCT;

    await setDoc(productRef, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    await loadAllData();
    notify("تم استيراد المنتج الافتراضي. يمكنك تعديله أو حذفه الآن.");

  } catch (error) {
    console.error(error);
    notify("تعذر استيراد المنتج الافتراضي.", "error");
  }
});


// -------------------- CATEGORIES --------------------

function renderCategories() {
  const body = $("categoriesTableBody");
  if (!body) return;

  if (!categories.length) {
    showEmpty(body, 5);
    return;
  }

  body.innerHTML = categories.map(category => `
    <tr>
      <td>${escapeHTML(category.nameAr || "")}</td>
      <td>${escapeHTML(category.nameEn || "")}</td>
      <td>${escapeHTML(category.slug || category.id)}</td>
      <td>${category.active === false ? "مخفي" : "نشط"}</td>
      <td>
        <div class="toolbar-group">
          <button class="btn btn-small" data-edit-category="${escapeHTML(category.id)}">تعديل</button>
          <button class="btn btn-small btn-danger" data-delete-category="${escapeHTML(category.id)}">حذف</button>
        </div>
      </td>
    </tr>
  `).join("");
}

$("addCategoryButton")?.addEventListener("click", () => {
  resetForm("categoryForm");
  $("editCategoryId").value = "";
  $("categoryModalTitle").textContent = "إضافة قسم";
  $("categoryActive").checked = true;
  openModal("categoryModal");
});

$("categoryForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const id = readValue("editCategoryId");
  const slug = readValue("categorySlug").toLowerCase();

  if (!/^[a-z0-9-]+$/.test(slug)) {
    notify("معرف القسم يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وشرطة فقط.", "error");
    return;
  }

  const categoryId = id || slug;

  const data = {
    nameAr: readValue("categoryNameAr"),
    nameEn: readValue("categoryNameEn"),
    slug,
    active: checked("categoryActive"),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "categories", categoryId), {
      ...data,
      ...(id ? {} : { createdAt: serverTimestamp() })
    }, { merge: true });

    closeModal("categoryModal");
    await loadAllData();
    notify("تم حفظ القسم.");

  } catch (error) {
    console.error(error);
    notify("تعذر حفظ القسم.", "error");
  }
});

$("categoriesTableBody")?.addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit-category]");
  const remove = event.target.closest("[data-delete-category]");

  if (edit) {
    const category = categories.find(item => item.id === edit.dataset.editCategory);
    if (!category) return;

    $("editCategoryId").value = category.id;
    $("categoryNameAr").value = category.nameAr || "";
    $("categoryNameEn").value = category.nameEn || "";
    $("categorySlug").value = category.slug || category.id;
    $("categoryActive").checked = category.active !== false;
    $("categoryModalTitle").textContent = "تعديل القسم";
    openModal("categoryModal");
  }

  if (remove) {
    const id = remove.dataset.deleteCategory;

    const used = products.some(product => product.category === id);

    if (used) {
      notify("لا يمكن حذف قسم مرتبط بمنتجات. انقل المنتجات لقسم آخر أولًا.", "error");
      return;
    }

    if (!confirm("هل تريد حذف هذا القسم؟")) return;

    try {
      await deleteDoc(doc(db, "categories", id));
      await loadAllData();
      notify("تم حذف القسم.");
    } catch (error) {
      console.error(error);
      notify("تعذر حذف القسم.", "error");
    }
  }
});


// -------------------- ORDERS --------------------

function renderOrders() {
  const body = $("ordersTableBody");
  if (!body) return;

  const search = readValue("orderSearch").toLowerCase();
  const status = $("orderStatusFilter")?.value || "all";

  const filtered = orders.filter(order => {
    const searchable = [
      order.id,
      order.customerName,
      order.name,
      order.phone,
      order.customerPhone
    ].join(" ").toLowerCase();

    return searchable.includes(search) &&
      (status === "all" || order.status === status);
  });

  if (!filtered.length) {
    showEmpty(body, 7, "لا توجد طلبات مطابقة.");
    return;
  }

  body.innerHTML = filtered.map(order => `
    <tr>
      <td>#${escapeHTML(order.id)}</td>
      <td>${escapeHTML(order.customerName || order.name || "عميل")}</td>
      <td>${escapeHTML(order.phone || order.customerPhone || "—")}</td>
      <td>${money(order.total ?? order.subtotal)}</td>
      <td>${statusBadge(order.status)}</td>
      <td>${dateText(order.createdAt)}</td>
      <td>
        <div class="toolbar-group">
          <button class="btn btn-small" data-view-order="${escapeHTML(order.id)}">التفاصيل</button>
          <select class="control" data-order-status="${escapeHTML(order.id)}">
            ${["pending","confirmed","processing","shipped","completed","cancelled"].map(value =>
              `<option value="${value}" ${order.status === value ? "selected" : ""}>${statusText(value)}</option>`
            ).join("")}
          </select>
        </div>
      </td>
    </tr>
  `).join("");
}

$("orderSearch")?.addEventListener("input", renderOrders);
$("orderStatusFilter")?.addEventListener("change", renderOrders);

$("ordersTableBody")?.addEventListener("change", async event => {
  const select = event.target.closest("[data-order-status]");
  if (!select) return;

  const id = select.dataset.orderStatus;
  const status = select.value;

  try {
    await updateDoc(doc(db, "orders", id), {
      status,
      updatedAt: serverTimestamp()
    });

    await loadAllData();
    notify("تم تحديث حالة الطلب.");
  } catch (error) {
    console.error(error);
    notify("تعذر تحديث الطلب.", "error");
  }
});

$("ordersTableBody")?.addEventListener("click", event => {
  const button = event.target.closest("[data-view-order]");
  if (!button) return;

  const order = orders.find(item => item.id === button.dataset.viewOrder);
  if (!order) return;

  const items = Array.isArray(order.items) ? order.items : [];

  $("orderDetails").innerHTML = `
    <div class="form-grid">
      <div><span class="muted">رقم الطلب</span><p>#${escapeHTML(order.id)}</p></div>
      <div><span class="muted">الحالة</span><p>${statusBadge(order.status)}</p></div>
      <div><span class="muted">اسم العميل</span><p>${escapeHTML(order.customerName || order.name || "—")}</p></div>
      <div><span class="muted">الهاتف</span><p>${escapeHTML(order.phone || order.customerPhone || "—")}</p></div>
      <div><span class="muted">المحافظة</span><p>${escapeHTML(order.governorate || "—")}</p></div>
      <div><span class="muted">المدينة</span><p>${escapeHTML(order.city || "—")}</p></div>
      <div class="field full"><span class="muted">العنوان</span><p>${escapeHTML(order.address || "—")}</p></div>
      <div><span class="muted">طريقة الدفع</span><p>${escapeHTML(order.paymentMethod || order.payment || "—")}</p></div>
      <div><span class="muted">التاريخ</span><p>${dateText(order.createdAt)}</p></div>
    </div>

    <hr class="divider">
    <h3>المنتجات</h3>
    ${items.map(item => `
      <div class="card" style="margin:8px 0;padding:12px">
        <strong>${escapeHTML(item.nameAr || item.name || "منتج")}</strong>
        <p class="muted">
          المقاس: ${escapeHTML(item.size || "—")} |
          اللون: ${escapeHTML(item.color || "—")} |
          الكمية: ${safeNumber(item.quantity)}
        </p>
        <span>${money(item.price)}</span>
      </div>
    `).join("") || '<p class="muted">لا توجد تفاصيل منتجات في هذا الطلب.</p>'}

    <hr class="divider">
    <h3>الإجمالي: ${money(order.total ?? order.subtotal)}</h3>
    <p class="muted">ملاحظات العميل: ${escapeHTML(order.notes || "لا توجد")}</p>
  `;

  openModal("orderModal");
});


// -------------------- CUSTOMERS --------------------

function renderCustomers() {
  const body = $("customersTableBody");
  if (!body) return;

  const search = readValue("customerSearch").toLowerCase();

  const filtered = customers.filter(customer => {
    const text = `${customer.name || ""} ${customer.email || ""} ${customer.phone || ""}`.toLowerCase();
    return text.includes(search);
  });

  if (!filtered.length) {
    showEmpty(body, 5, "لا توجد حسابات عملاء مطابقة.");
    return;
  }

  body.innerHTML = filtered.map(customer => `
    <tr>
      <td>${escapeHTML(customer.name || "—")}</td>
      <td>${escapeHTML(customer.email || "—")}</td>
      <td>${escapeHTML(customer.phone || "—")}</td>
      <td>${escapeHTML(customer.governorate || "—")}</td>
      <td>${dateText(customer.createdAt)}</td>
    </tr>
  `).join("");
}

$("customerSearch")?.addEventListener("input", renderCustomers);


// -------------------- COUPONS --------------------

function renderCoupons() {
  const body = $("couponsTableBody");
  if (!body) return;

  if (!coupons.length) {
    showEmpty(body, 5, "لا توجد كوبونات.");
    return;
  }

  body.innerHTML = coupons.map(coupon => `
    <tr>
      <td><strong>${escapeHTML(coupon.code || coupon.id)}</strong></td>
      <td>${coupon.type === "percentage" ? "نسبة مئوية" : "مبلغ ثابت"}</td>
      <td>${safeNumber(coupon.value)}${coupon.type === "percentage" ? "%" : " EGP"}</td>
      <td>${coupon.active ? "نشط" : "متوقف"}</td>
      <td>
        <button class="btn btn-small btn-danger" data-delete-coupon="${escapeHTML(coupon.id)}">حذف</button>
      </td>
    </tr>
  `).join("");
}

$("addCouponButton")?.addEventListener("click", () => {
  resetForm("couponForm");
  $("couponActive").checked = true;
  $("couponMinimum").value = 0;
  openModal("couponModal");
});

$("couponForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const code = readValue("couponCode").toUpperCase().replace(/\s+/g, "");
  const type = readValue("couponType");
  const value = safeNumber(readValue("couponValue"), 0);
  const minimum = safeNumber(readValue("couponMinimum"), 0);

  if (!/^[A-Z0-9_-]{3,30}$/.test(code) || value <= 0) {
    notify("راجع الكود وقيمة الخصم.", "error");
    return;
  }

  if (type === "percentage" && value > 100) {
    notify("النسبة لا يمكن أن تتجاوز 100%.", "error");
    return;
  }

  try {
    await setDoc(doc(db, "coupons", code), {
      code,
      type,
      value,
      minimum,
      active: checked("couponActive"),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    closeModal("couponModal");
    await loadAllData();
    notify("تم حفظ الكوبون. تفعيل استخدامه في الدفع يحتاج ربط التحقق به.");

  } catch (error) {
    console.error(error);
    notify("تعذر حفظ الكوبون.", "error");
  }
});

$("couponsTableBody")?.addEventListener("click", async event => {
  const button = event.target.closest("[data-delete-coupon]");
  if (!button) return;

  if (!confirm("حذف هذا الكوبون؟")) return;

  try {
    await deleteDoc(doc(db, "coupons", button.dataset.deleteCoupon));
    await loadAllData();
    notify("تم حذف الكوبون.");
  } catch (error) {
    console.error(error);
    notify("تعذر حذف الكوبون.", "error");
  }
});


// -------------------- STORE SETTINGS --------------------

async function loadStoreSettings() {
  const ids = [
    "homepage",
    "shipping",
    "store",
    "policies"
  ];

  const snapshots = await Promise.all(
    ids.map(id => getDoc(doc(db, "settings", id)))
  );

  const data = Object.fromEntries(
    ids.map((id, index) => [
      id,
      snapshots[index].exists() ? snapshots[index].data() : {}
    ])
  );

  const home = data.homepage;
  $("heroTitleEn").value = home.heroTitleEn || "OWN YOUR VIBE";
  $("heroTitleAr").value = home.heroTitleAr || "امتلك أسلوبك";
  $("heroSubtitleEn").value = home.heroSubtitleEn || "";
  $("heroSubtitleAr").value = home.heroSubtitleAr || "";
  $("heroImage").value = home.heroImage || "";
  $("announcementAr").value = home.announcementAr || "";
  $("announcementEn").value = home.announcementEn || "";

  const shipping = data.shipping;
  $("shippingFee").value = shipping.shippingFee ?? 0;
  $("freeShippingThreshold").value = shipping.freeShippingThreshold ?? 0;
  $("shippingNotes").value = shipping.shippingNotes || "";
  $("cashEnabled").checked = shipping.cashEnabled !== false;
  $("walletEnabled").checked = Boolean(shipping.walletEnabled);
  $("walletNumber").value = shipping.walletNumber || "";
  $("paymentInstructions").value = shipping.paymentInstructions || "";

  const store = data.store;
  $("storeName").value = store.storeName || "VIBEZ";
  $("storeTagline").value = store.storeTagline || "VIBESBRAND.EG";
  $("storeWhatsapp").value = store.whatsapp || "201557259858";
  $("storeEmail").value = store.email || "";
  $("instagramUrl").value = store.instagramUrl || "https://www.instagram.com/vibezbrand.eg/";
  $("tiktokUrl").value = store.tiktokUrl || "https://www.tiktok.com/@vibezbrand.eg";
  $("facebookUrl").value = store.facebookUrl || "https://www.facebook.com/kimo.da.ana.2025";

  const policies = data.policies;
  $("returnPolicyAr").value = policies.returnPolicyAr || "";
  $("returnPolicyEn").value = policies.returnPolicyEn || "";
  $("privacyPolicyAr").value = policies.privacyPolicyAr || "";
  $("privacyPolicyEn").value = policies.privacyPolicyEn || "";
  $("termsAr").value = policies.termsAr || "";
  $("termsEn").value = policies.termsEn || "";
}

async function saveSettings(id, data, successMessage) {
  try {
    await setDoc(doc(db, "settings", id), {
      ...data,
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid
    }, { merge: true });

    notify(successMessage);
  } catch (error) {
    console.error(error);
    notify("تعذر حفظ الإعدادات.", "error");
  }
}

$("homepageForm")?.addEventListener("submit", event => {
  event.preventDefault();

  saveSettings("homepage", {
    heroTitleEn: readValue("heroTitleEn"),
    heroTitleAr: readValue("heroTitleAr"),
    heroSubtitleEn: readValue("heroSubtitleEn"),
    heroSubtitleAr: readValue("heroSubtitleAr"),
    heroImage: readValue("heroImage"),
    announcementAr: readValue("announcementAr"),
    announcementEn: readValue("announcementEn")
  }, "تم حفظ إعدادات الصفحة الرئيسية.");
});

$("shippingForm")?.addEventListener("submit", event => {
  event.preventDefault();

  saveSettings("shipping", {
    shippingFee: safeNumber(readValue("shippingFee")),
    freeShippingThreshold: safeNumber(readValue("freeShippingThreshold")),
    shippingNotes: readValue("shippingNotes"),
    cashEnabled: checked("cashEnabled"),
    walletEnabled: checked("walletEnabled"),
    walletNumber: readValue("walletNumber"),
    paymentInstructions: readValue("paymentInstructions")
  }, "تم حفظ إعدادات الشحن والدفع.");
});

$("settingsForm")?.addEventListener("submit", event => {
  event.preventDefault();

  saveSettings("store", {
    storeName: readValue("storeName"),
    storeTagline: readValue("storeTagline"),
    whatsapp: readValue("storeWhatsapp"),
    email: readValue("storeEmail"),
    instagramUrl: readValue("instagramUrl"),
    tiktokUrl: readValue("tiktokUrl"),
    facebookUrl: readValue("facebookUrl")
  }, "تم حفظ بيانات المتجر.");
});

$("policiesForm")?.addEventListener("submit", event => {
  event.preventDefault();

  saveSettings("policies", {
    returnPolicyAr: readValue("returnPolicyAr"),
    returnPolicyEn: readValue("returnPolicyEn"),
    privacyPolicyAr: readValue("privacyPolicyAr"),
    privacyPolicyEn: readValue("privacyPolicyEn"),
    termsAr: readValue("termsAr"),
    termsEn: readValue("termsEn")
  }, "تم حفظ السياسات والمحتوى.");
});


// -------------------- END --------------------

console.info("VIBEZ Admin module loaded.");
