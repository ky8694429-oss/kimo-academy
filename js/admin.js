import {
  db,
  collection,
  getDocs,
  doc,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  storage,
  ref,
  uploadBytes,
  getDownloadURL
} from "./firebase.js";

/* =========================================
   VIBEZ ADMIN CONTROL CENTER
   Direct dashboard — no login
========================================= */

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

let products = [];
let categories = [];
let banners = [];
let toastTimer = null;
let isLoading = false;

const PAGE_INFO = {
  overview: ["نظرة عامة", "مرحبًا بك في مركز تحكم VIBEZ."],
  products: ["المنتجات", "إدارة منتجات المتجر."],
  categories: ["التصنيفات", "إدارة أقسام المتجر."],
  banners: ["البنرات والعروض", "إدارة الحملات والعروض."],
  orders: ["الطلبات", "متابعة طلبات المتجر."],
  payments: ["الدفع والتحويل", "إعداد وسائل الدفع."],
  shipping: ["الشحن والتوصيل", "إعداد رسوم الشحن."],
  social: ["التواصل والمنصات", "إدارة روابط التواصل."],
  settings: ["إعدادات المتجر", "البيانات العامة للمتجر."]
};

/* =========================================
   HELPERS
========================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function money(value) {
  const amount = Number(value) || 0;
  return `${amount.toLocaleString("en-US")} ج.م`;
}

function showToast(message) {
  const toast = $("#adminToast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function setButtonLoading(button, loading, loadingText = "جاري الحفظ...") {
  if (!button) return;

  if (loading) {
    if (!button.dataset.originalText) {
      button.dataset.originalText = button.textContent;
    }

    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent =
      button.dataset.originalText || button.textContent;

    button.disabled = false;
    delete button.dataset.originalText;
  }
}

function getValue(id) {
  const element = $(`#${id}`);
  return String(element?.value ?? "").trim();
}

function getChecked(id) {
  return Boolean($(`#${id}`)?.checked);
}

function setValue(id, value) {
  const element = $(`#${id}`);
  if (element) element.value = value ?? "";
}

function setChecked(id, value) {
  const element = $(`#${id}`);
  if (element) element.checked = value === true;
}

function getFile(id) {
  const element = $(`#${id}`);
  return element?.files?.[0] || null;
}

function validHttpUrl(value, optional = true) {
  const input = String(value || "").trim();

  if (!input && optional) return true;

  try {
    const url = new URL(input);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function errorMessage(error) {
  const code = error?.code || "";

  const messages = {
    "permission-denied":
      "Firebase رفض العملية. راجع قواعد Firestore.",

    "storage/unauthorized":
      "لا توجد صلاحية لرفع الصور. راجع قواعد Storage.",

    "storage/canceled":
      "تم إلغاء رفع الصورة.",

    "storage/unknown":
      "حدث خطأ أثناء رفع الصورة.",

    "storage/bucket-not-found":
      "Storage غير مفعّل أو اسم مساحة التخزين غير صحيح.",

    "unavailable":
      "خدمة Firebase غير متاحة حاليًا.",

    "failed-precondition":
      "Firebase يحتاج إلى إعداد إضافي قبل تنفيذ العملية.",

    "invalid-argument":
      "البيانات المرسلة غير صحيحة."
  };

  return messages[code] || error?.message || "حدث خطأ غير متوقع.";
}

function setText(id, value) {
  const element = $(`#${id}`);
  if (element) element.textContent = value;
}

function showDashboard() {
  $("#loginScreen")?.classList.add("hidden");
  $("#adminDashboard")?.classList.remove("hidden");

  // لا نحتاج تسجيل الخروج في نظام الإدارة المباشر.
  $("#logoutBtn")?.classList.add("hidden");
}

/* =========================================
   IMAGE UPLOAD
========================================= */

async function uploadImage(file, folder) {
  if (!file) return "";

  if (!file.type.startsWith("image/")) {
    throw new Error("الملف المختار ليس صورة.");
  }

  const maxSize = 8 * 1024 * 1024;

  if (file.size > maxSize) {
    throw new Error("حجم الصورة أكبر من 8MB.");
  }

  const safeName = file.name
    .replace(/[^\w.-]/g, "_")
    .slice(-100);

  const fileName =
    `${Date.now()}_${Math.random().toString(36).slice(2, 9)}_${safeName}`;

  const imageRef = ref(storage, `${folder}/${fileName}`);

  await uploadBytes(imageRef, file, {
    contentType: file.type
  });

  return await getDownloadURL(imageRef);
}

async function getImageValue(urlId, fileId, folder, required = false) {
  const file = getFile(fileId);

  if (file) {
    return await uploadImage(file, folder);
  }

  const url = getValue(urlId);

  if (url && !validHttpUrl(url, false)) {
    throw new Error("رابط الصورة غير صحيح.");
  }

  if (!url && required) {
    throw new Error("اختر صورة أو أدخل رابط الصورة.");
  }

  return url;
}

/* =========================================
   PAGE NAVIGATION
========================================= */

function closeMobileMenu() {
  $("#adminSidebar")?.classList.remove("open");
  $("#mobileOverlay")?.classList.remove("show");
}

function openPage(page) {
  if (!PAGE_INFO[page]) return;

  $$(".page-section").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === `page-${page}`
    );
  });

  $$(".nav-item[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const [title, subtitle] = PAGE_INFO[page];

  setText("pageTitle", title);
  setText("pageSubtitle", subtitle);

  closeMobileMenu();
}

$("#adminNavigation")?.addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (!button) return;

  openPage(button.dataset.page);
});

$$(".nav-item[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

$("#mobileMenuBtn")?.addEventListener("click", () => {
  $("#adminSidebar")?.classList.toggle("open");
  $("#mobileOverlay")?.classList.toggle("show");
});

$("#mobileOverlay")?.addEventListener("click", closeMobileMenu);

/* =========================================
   FIRESTORE LOADING
========================================= */

async function getCollectionData(name) {
  const snapshot = await getDocs(collection(db, name));

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

async function loadDashboardData() {
  if (isLoading) return;

  isLoading = true;

  try {
    const results = await Promise.all([
      getCollectionData("products"),
      getCollectionData("categories"),
      getCollectionData("banners")
    ]);

    products = results[0];
    categories = results[1];
    banners = results[2];

    renderProducts();
    renderCategories();
    renderBanners();
    renderOverview();

    await loadSettings();

  } catch (error) {
    console.error("VIBEZ dashboard loading error:", error);
    showToast(errorMessage(error));
  } finally {
    isLoading = false;
  }
}

/* =========================================
   OVERVIEW
========================================= */

function renderOverview() {
  setText("statProducts", products.length);
  setText("statCategories", categories.length);
  setText("statBanners", banners.length);

  const recent = [...products]
    .sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    })
    .slice(0, 5);

  const table = $("#overviewProducts");
  if (!table) return;

  table.innerHTML = recent.length
    ? recent.map(product => `
      <tr>
        <td>${escapeHTML(product.name || product.title || "بدون اسم")}</td>
        <td>${escapeHTML(product.category || product.categoryId || "—")}</td>
        <td>${money(product.price)}</td>
        <td>
          <span class="status ${product.active === false ? "off" : ""}">
            ${product.active === false ? "مخفي" : "ظاهر"}
          </span>
        </td>
      </tr>
    `).join("")
    : '<tr><td colspan="4" class="empty-admin">لا توجد منتجات حاليًا.</td></tr>';
}

/* =========================================
   PRODUCTS
========================================= */

function resetProductForm() {
  $("#productForm")?.reset();

  setValue("productId", "");
  setValue("productSort", "0");
  setValue("productPayment", "both");

  setChecked("productActive", true);
  setChecked("productFeatured", false);

  setText("productEditorTitle", "إضافة منتج جديد");
}

function openProductEditor(product = null) {
  resetProductForm();

  if (product) {
    setValue("productId", product.id);
    setValue("productName", product.name || product.title);
    setValue(
      "productCategory",
      product.category || product.categoryId || "hoodies"
    );
    setValue("productPrice", product.price ?? product.salePrice ?? "");
    setValue("productOriginalPrice", product.originalPrice ?? "");
    setValue(
      "productDescription",
      product.description || product.subtitle || ""
    );
    setValue("productImage", product.image || product.imageUrl || "");
    setValue("productBadge", product.badge || product.label || "");
    setValue("productSort", product.sortOrder ?? 0);
    setValue("productPayment", product.paymentMethod || "both");

    setChecked("productActive", product.active !== false);
    setChecked("productFeatured", product.featured === true);

    setText("productEditorTitle", "تعديل المنتج");
  }

  $("#productEditor")?.classList.remove("hidden");

  $("#productEditor")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

$("#newProductBtn")?.addEventListener("click", () => {
  openProductEditor();
});

$("#cancelProductBtn")?.addEventListener("click", () => {
  $("#productEditor")?.classList.add("hidden");
  resetProductForm();
});

$("#productForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const saveButton = $("#saveProductBtn");
  setButtonLoading(saveButton, true);

  try {
    const name = getValue("productName");
    const category = getValue("productCategory");
    const price = Number(getValue("productPrice"));

    const originalInput = getValue("productOriginalPrice");
    const originalPrice = originalInput
      ? Number(originalInput)
      : price;

    if (!name || !category || !Number.isFinite(price) || price < 0) {
      throw new Error("راجع اسم المنتج والتصنيف والسعر.");
    }

    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
      throw new Error("السعر قبل الخصم غير صحيح.");
    }

    const image = await getImageValue(
      "productImage",
      "productImageFile",
      "products",
      false
    );

    const data = {
      name,
      title: name,
      category,
      price,
      originalPrice,
      description: getValue("productDescription"),
      image,
      imageUrl: image,
      badge: getValue("productBadge"),
      sortOrder: Number(getValue("productSort")) || 0,
      paymentMethod: getValue("productPayment") || "both",
      active: getChecked("productActive"),
      featured: getChecked("productFeatured"),
      updatedAt: serverTimestamp()
    };

    const id = getValue("productId");

    if (id) {
      await updateDoc(doc(db, "products", id), data);
    } else {
      data.createdAt = serverTimestamp();

      await addDoc(collection(db, "products"), data);
    }

    $("#productEditor")?.classList.add("hidden");
    resetProductForm();

    await loadDashboardData();

    showToast(id ? "تم تحديث المنتج." : "تمت إضافة المنتج.");

  } catch (error) {
    console.error("Product save error:", error);
    showToast(errorMessage(error));
  } finally {
    setButtonLoading(saveButton, false);
  }
});

function renderProducts() {
  const table = $("#productsTable");
  if (!table) return;

  const search = getValue("productSearch").toLowerCase();
  const status = getValue("productStatusFilter") || "all";

  const filtered = products.filter(product => {
    const name = String(
      product.name || product.title || ""
    ).toLowerCase();

    const matchesSearch = name.includes(search);

    const matchesStatus =
      status === "all" ||
      (status === "active" && product.active !== false) ||
      (status === "inactive" && product.active === false);

    return matchesSearch && matchesStatus;
  });

  table.innerHTML = filtered.length
    ? filtered.map(product => `
      <tr>
        <td>${escapeHTML(product.name || product.title || "بدون اسم")}</td>
        <td>${escapeHTML(product.category || product.categoryId || "—")}</td>
        <td>${money(product.price ?? product.salePrice)}</td>
        <td>${escapeHTML(product.paymentMethod || "both")}</td>
        <td>
          <span class="status ${product.active === false ? "off" : ""}">
            ${product.active === false ? "مخفي" : "ظاهر"}
          </span>
        </td>
        <td>
          <button
            class="secondary-btn"
            type="button"
            data-edit-product="${escapeHTML(product.id)}"
          >تعديل</button>

          <button
            class="secondary-btn"
            type="button"
            data-delete-product="${escapeHTML(product.id)}"
          >حذف</button>
        </td>
      </tr>
    `).join("")
    : '<tr><td colspan="6" class="empty-admin">لا توجد منتجات مطابقة.</td></tr>';
}

$("#productSearch")?.addEventListener("input", renderProducts);
$("#productStatusFilter")?.addEventListener("change", renderProducts);

$("#productsTable")?.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit-product]");
  const deleteButton = event.target.closest("[data-delete-product]");

  if (editButton) {
    const product = products.find(
      item => item.id === editButton.dataset.editProduct
    );

    if (product) openProductEditor(product);
  }

  if (deleteButton) {
    const id = deleteButton.dataset.deleteProduct;

    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;

    try {
      await deleteDoc(doc(db, "products", id));

      await loadDashboardData();

      showToast("تم حذف المنتج.");
    } catch (error) {
      console.error(error);
      showToast(errorMessage(error));
    }
  }
});

/* =========================================
   CATEGORIES
========================================= */

function resetCategoryForm() {
  $("#categoryForm")?.reset();
  setValue("categoryId", "");
}

$("#newCategoryBtn")?.addEventListener("click", () => {
  resetCategoryForm();

  $("#categoryEditor")?.classList.remove("hidden");

  $("#categoryEditor")?.scrollIntoView({
    behavior: "smooth"
  });
});

$("#cancelCategoryBtn")?.addEventListener("click", () => {
  $("#categoryEditor")?.classList.add("hidden");
  resetCategoryForm();
});

$("#categoryForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const name = getValue("categoryName");

    const slug = getValue("categorySlug")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "");

    const oldId = getValue("categoryId");

    if (!name || !slug) {
      throw new Error("اكتب اسم التصنيف والمعرّف الإنجليزي.");
    }

    const image = await getImageValue(
      "categoryImage",
      "categoryImageFile",
      "categories",
      false
    );

    const data = {
      name,
      slug,
      image,
      updatedAt: serverTimestamp()
    };

    if (oldId && oldId !== slug) {
      await setDoc(doc(db, "categories", slug), {
        ...data,
        createdAt: serverTimestamp()
      });

      await deleteDoc(doc(db, "categories", oldId));
    } else {
      await setDoc(
        doc(db, "categories", slug),
        data,
        { merge: true }
      );
    }

    $("#categoryEditor")?.classList.add("hidden");
    resetCategoryForm();

    await loadDashboardData();

    showToast("تم حفظ التصنيف.");

  } catch (error) {
    console.error("Category save error:", error);
    showToast(errorMessage(error));
  }
});

function renderCategories() {
  const table = $("#categoriesTable");
  if (!table) return;

  table.innerHTML = categories.length
    ? categories.map(category => `
      <tr>
        <td>${escapeHTML(category.name || "بدون اسم")}</td>
        <td>${escapeHTML(category.slug || category.id)}</td>
        <td>
          <button
            class="secondary-btn"
            type="button"
            data-edit-category="${escapeHTML(category.id)}"
          >تعديل</button>

          <button
            class="secondary-btn"
            type="button"
            data-delete-category="${escapeHTML(category.id)}"
          >حذف</button>
        </td>
      </tr>
    `).join("")
    : '<tr><td colspan="3" class="empty-admin">لا توجد تصنيفات مسجلة.</td></tr>';
}

$("#categoriesTable")?.addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit-category]");
  const remove = event.target.closest("[data-delete-category]");

  if (edit) {
    const category = categories.find(
      item => item.id === edit.dataset.editCategory
    );

    if (!category) return;

    setValue("categoryId", category.id);
    setValue("categoryName", category.name);
    setValue("categorySlug", category.slug || category.id);
    setValue("categoryImage", category.image || "");

    $("#categoryEditor")?.classList.remove("hidden");

    $("#categoryEditor")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  if (remove) {
    const id = remove.dataset.deleteCategory;

    if (!confirm("هل تريد حذف هذا التصنيف؟")) return;

    try {
      await deleteDoc(doc(db, "categories", id));

      await loadDashboardData();

      showToast("تم حذف التصنيف.");
    } catch (error) {
      console.error(error);
      showToast(errorMessage(error));
    }
  }
});

/* =========================================
   BANNERS
========================================= */

function resetBannerForm() {
  $("#bannerForm")?.reset();

  setValue("bannerId", "");
  setValue("bannerOrder", "0");

  setChecked("bannerActive", true);
}

$("#newBannerBtn")?.addEventListener("click", () => {
  resetBannerForm();

  $("#bannerEditor")?.classList.remove("hidden");

  $("#bannerEditor")?.scrollIntoView({
    behavior: "smooth"
  });
});

$("#cancelBannerBtn")?.addEventListener("click", () => {
  $("#bannerEditor")?.classList.add("hidden");
  resetBannerForm();
});

$("#bannerForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const title = getValue("bannerTitle");
    const id = getValue("bannerId");

    if (!title) {
      throw new Error("اكتب عنوان البانر.");
    }

    const image = await getImageValue(
      "bannerImage",
      "bannerImageFile",
      "banners",
      true
    );

    const data = {
      title,
      subtitle: getValue("bannerSubtitle"),
      image,
      link: getValue("bannerLink"),
      sortOrder: Number(getValue("bannerOrder")) || 0,
      active: getChecked("bannerActive"),
      updatedAt: serverTimestamp()
    };

    if (id) {
      await updateDoc(doc(db, "banners", id), data);
    } else {
      data.createdAt = serverTimestamp();

      await addDoc(collection(db, "banners"), data);
    }

    $("#bannerEditor")?.classList.add("hidden");
    resetBannerForm();

    await loadDashboardData();

    showToast(id ? "تم تحديث البانر." : "تمت إضافة البانر.");

  } catch (error) {
    console.error("Banner save error:", error);
    showToast(errorMessage(error));
  }
});

function renderBanners() {
  const table = $("#bannersTable");
  if (!table) return;

  table.innerHTML = banners.length
    ? banners.map(banner => `
      <tr>
        <td>${escapeHTML(banner.title || "بدون عنوان")}</td>
        <td>${escapeHTML(banner.image ? "تم تحديد الصورة" : "لا توجد صورة")}</td>
        <td>${Number(banner.sortOrder) || 0}</td>
        <td>
          <span class="status ${banner.active === false ? "off" : ""}">
            ${banner.active === false ? "مخفي" : "نشط"}
          </span>
        </td>
        <td>
          <button
            class="secondary-btn"
            type="button"
            data-edit-banner="${escapeHTML(banner.id)}"
          >تعديل</button>

          <button
            class="secondary-btn"
            type="button"
            data-delete-banner="${escapeHTML(banner.id)}"
          >حذف</button>
        </td>
      </tr>
    `).join("")
    : '<tr><td colspan="5" class="empty-admin">لا توجد بنرات مسجلة.</td></tr>';
}

$("#bannersTable")?.addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit-banner]");
  const remove = event.target.closest("[data-delete-banner]");

  if (edit) {
    const banner = banners.find(
      item => item.id === edit.dataset.editBanner
    );

    if (!banner) return;

    setValue("bannerId", banner.id);
    setValue("bannerTitle", banner.title);
    setValue("bannerSubtitle", banner.subtitle);
    setValue("bannerImage", banner.image);
    setValue("bannerLink", banner.link);
    setValue("bannerOrder", banner.sortOrder ?? 0);

    setChecked("bannerActive", banner.active !== false);

    $("#bannerEditor")?.classList.remove("hidden");

    $("#bannerEditor")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  if (remove) {
    const id = remove.dataset.deleteBanner;

    if (!confirm("هل تريد حذف هذا البانر؟")) return;

    try {
      await deleteDoc(doc(db, "banners", id));

      await loadDashboardData();

      showToast("تم حذف البانر.");
    } catch (error) {
      console.error(error);
      showToast(errorMessage(error));
    }
  }
});

/* =========================================
   SETTINGS LOADING
========================================= */

async function loadSettings() {
  const settingNames = [
    "payments",
    "shipping",
    "social",
    "store"
  ];

  const snapshots = await Promise.all(
    settingNames.map(name => getDoc(doc(db, "settings", name)))
  );

  const data = {};

  settingNames.forEach((name, index) => {
    data[name] = snapshots[index].exists()
      ? snapshots[index].data()
      : {};
  });

  const payment = data.payments;

  setValue("paymentMethods", payment.methods || "");
  setValue("transferDetails", payment.transferDetails || "");
  setValue("paymentInstructions", payment.instructions || "");

  const shipping = data.shipping;

  setValue("shippingFee", shipping.fee ?? 0);
  setValue("freeShippingLimit", shipping.freeShippingLimit ?? "");
  setValue("shippingNote", shipping.note || "");

  const social = data.social;

  setValue("socialWhatsapp", social.whatsapp || "");
  setValue("socialInstagram", social.instagram || "");
  setValue("socialTiktok", social.tiktok || "");
  setValue("socialFacebook", social.facebook || "");
  setValue("socialYoutube", social.youtube || "");

  const store = data.store;

  setValue("storeName", store.name || "VIBEZ");
  setValue("storeEmail", store.email || "");
  setValue("storePhone", store.phone || "");
  setValue("storeCurrency", store.currency || "EGP");
  setValue("storeAnnouncement", store.announcement || "");
  setValue("storeLogo", store.logo || "");
}

/* =========================================
   SETTINGS SAVING
========================================= */

async function saveSettingsDocument(id, data) {
  await setDoc(
    doc(db, "settings", id),
    {
      ...data,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

$("#paymentForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("#paymentForm button[type='submit']");
  setButtonLoading(button, true);

  try {
    await saveSettingsDocument("payments", {
      methods: getValue("paymentMethods"),
      transferDetails: getValue("transferDetails"),
      instructions: getValue("paymentInstructions")
    });

    showToast("تم حفظ إعدادات الدفع.");
  } catch (error) {
    console.error(error);
    showToast(errorMessage(error));
  } finally {
    setButtonLoading(button, false);
  }
});

$("#shippingForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("#shippingForm button[type='submit']");
  setButtonLoading(button, true);

  try {
    const fee = Number(getValue("shippingFee"));
    const limitInput = getValue("freeShippingLimit");

    const freeShippingLimit = limitInput
      ? Number(limitInput)
      : null;

    if (!Number.isFinite(fee) || fee < 0) {
      throw new Error("رسوم الشحن غير صحيحة.");
    }

    if (
      freeShippingLimit !== null &&
      (!Number.isFinite(freeShippingLimit) || freeShippingLimit < 0)
    ) {
      throw new Error("حد الشحن المجاني غير صحيح.");
    }

    await saveSettingsDocument("shipping", {
      fee,
      freeShippingLimit,
      note: getValue("shippingNote")
    });

    showToast("تم حفظ إعدادات الشحن.");
  } catch (error) {
    console.error(error);
    showToast(errorMessage(error));
  } finally {
    setButtonLoading(button, false);
  }
});

$("#socialForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("#socialForm button[type='submit']");
  setButtonLoading(button, true);

  try {
    const links = {
      whatsapp: getValue("socialWhatsapp"),
      instagram: getValue("socialInstagram"),
      tiktok: getValue("socialTiktok"),
      facebook: getValue("socialFacebook"),
      youtube: getValue("socialYoutube")
    };

    if (
      Object.values(links).some(url => !validHttpUrl(url))
    ) {
      throw new Error("يوجد رابط غير صحيح. راجع روابط التواصل.");
    }

    await saveSettingsDocument("social", links);

    showToast("تم حفظ روابط التواصل.");
  } catch (error) {
    console.error(error);
    showToast(errorMessage(error));
  } finally {
    setButtonLoading(button, false);
  }
});

$("#settingsForm")?.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("#settingsForm button[type='submit']");
  setButtonLoading(button, true);

  try {
    const logo = getValue("storeLogo");

    if (!validHttpUrl(logo)) {
      throw new Error("رابط الشعار غير صحيح.");
    }

    await saveSettingsDocument("store", {
      name: getValue("storeName") || "VIBEZ",
      email: getValue("storeEmail"),
      phone: getValue("storePhone"),
      currency: getValue("storeCurrency") || "EGP",
      announcement: getValue("storeAnnouncement"),
      logo
    });

    showToast("تم حفظ إعدادات المتجر.");
  } catch (error) {
    console.error(error);
    showToast(errorMessage(error));
  } finally {
    setButtonLoading(button, false);
  }
});

/* =========================================
   INITIALIZATION
========================================= */

showDashboard();
openPage("overview");

console.info("VIBEZ Admin initialized.");

loadDashboardData();
