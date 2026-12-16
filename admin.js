
import {
  subscribeToAuthState, loginAdmin, logoutAdmin, checkIsAdmin,
  getProducts, getCategories, getOrders, getStoreSettings,
  addProduct, updateProduct, deleteProduct,
  addCategory, deleteCategory, updateStoreSettings,
  updateOrderStatus, deleteOrder
} from "./firebase.js";

const $ = s => document.querySelector(s);
let tab = "products";
let products = [], categories = [], orders = [], settings = {};

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));

const money = n => `${Number(n || 0).toLocaleString("en-US")} EGP`;

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast success";
  el.textContent = message;
  $("#toastContainer").append(el);
  setTimeout(() => el.remove(), 3000);
}

async function refresh() {
  [products, categories, orders, settings] = await Promise.all([
    getProducts(), getCategories(), getOrders(), getStoreSettings()
  ]);
  render();
}

function showTab(name) {
  tab = name;

  document.querySelectorAll("[data-tab]").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === name)
  );

  $("#adminTitle").textContent = {
    products: "المنتجات",
    categories: "الأقسام",
    orders: "الطلبات",
    settings: "إعدادات المتجر"
  }[name];

  $("#addNewBtn").hidden = !["products", "categories"].includes(name);
  render();
}

function render() {
  const root = $("#adminContent");

  if (tab === "products") {
    root.innerHTML = `
      <div style="overflow:auto">
        <table style="width:100%;border-collapse:collapse;text-align:right">
          <thead>
            <tr><th>المنتج</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th>إدارة</th></tr>
          </thead>
          <tbody>
            ${products.map(p => `
              <tr>
                <td style="padding:13px;border-bottom:1px solid #333">${esc(p.name)}</td>
                <td>${money(p.salePrice || p.price)}</td>
                <td>${esc(p.stock ?? "—")}</td>
                <td>${p.active === false ? "مخفي" : "نشط"}</td>
                <td>
                  <button data-edit-product="${p.id}">تعديل</button>
                  <button data-delete-product="${p.id}">حذف</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;

    root.querySelectorAll("[data-edit-product]").forEach(b =>
      b.onclick = () => productForm(products.find(p => p.id === b.dataset.editProduct))
    );

    root.querySelectorAll("[data-delete-product]").forEach(b =>
      b.onclick = async () => {
        if (confirm("حذف المنتج؟")) {
          await deleteProduct(b.dataset.deleteProduct);
          await refresh();
          toast("تم حذف المنتج");
        }
      }
    );

  } else if (tab === "categories") {
    root.innerHTML = categories.map(c => `
      <div class="admin-panel" style="display:flex;justify-content:space-between;margin-bottom:10px">
        <b>${esc(c.name)}</b>
        <button data-delete-category="${c.id}">حذف</button>
      </div>
    `).join("") || "لا توجد أقسام بعد.";

    root.querySelectorAll("[data-delete-category]").forEach(b =>
      b.onclick = async () => {
        if (confirm("حذف القسم؟")) {
          await deleteCategory(b.dataset.deleteCategory);
          await refresh();
        }
      }
    );

  } else if (tab === "orders") {
    root.innerHTML = `
      <div style="overflow:auto">
        <table style="width:100%;border-collapse:collapse;text-align:right">
          <thead>
            <tr><th>رقم الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th><th>تحديث</th></tr>
          </thead>
          <tbody>
            ${orders.map(o => `
              <tr>
                <td style="padding:12px;border-bottom:1px solid #333">${esc(o.id.slice(0,8))}</td>
                <td>${esc(o.customer?.name)}<br>${esc(o.customer?.phone)}</td>
                <td>${money(o.total)}</td>
                <td>${esc(o.status)}</td>
                <td>
                  <select data-order-status="${o.id}">
                    <option value="new">جديد</option>
                    <option value="reviewing">مراجعة</option>
                    <option value="confirmed">مؤكد</option>
                    <option value="preparing">تجهيز</option>
                    <option value="shipped">تم الشحن</option>
                    <option value="delivered">تم التسليم</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                  <button data-delete-order="${o.id}">حذف</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;

    root.querySelectorAll("[data-order-status]").forEach(s => {
      s.value = orders.find(o => o.id === s.dataset.orderStatus)?.status || "new";
      s.onchange = async () => {
        await updateOrderStatus(s.dataset.orderStatus, s.value);
        toast("تم تحديث الحالة");
      };
    });

    root.querySelectorAll("[data-delete-order]").forEach(b =>
      b.onclick = async () => {
        if (confirm("حذف الطلب نهائيًا؟")) {
          await deleteOrder(b.dataset.deleteOrder);
          await refresh();
        }
      }
    );

  } else {
    root.innerHTML = `
      <form id="settingsForm">
        <div class="admin-field">
          <label>رقم واتساب الدولي بدون +</label>
          <input name="whatsapp" value="${esc(settings.whatsapp || "201557259858")}">
        </div>

        <div class="admin-field">
          <label>رقم التحويل</label>
          <input name="transferNumber" value="${esc(settings.transferNumber || "01023175098")}">
        </div>

        <div class="admin-field">
          <label>الشحن الافتراضي بالجنيه</label>
          <input name="defaultShipping" type="number" min="0"
                 value="${Number(settings.defaultShipping || 0)}">
        </div>

        <div class="admin-field">
          <label>طرق الدفع المتاحة</label>
          ${["cod","cash","transfer"].map(m => `
            <label style="display:flex;gap:8px;align-items:center;margin:8px 0">
              <input type="checkbox" name="paymentMethods" value="${m}"
                ${(settings.paymentMethods || ["cod"]).includes(m) ? "checked" : ""}>
              ${{cod:"الدفع عند الاستلام",cash:"نقدًا",transfer:"تحويل"}[m]}
            </label>
          `).join("")}
        </div>

        <button class="primary-btn">حفظ الإعدادات</button>
      </form>`;

    $("#settingsForm").onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);

      await updateStoreSettings({
        whatsapp: f.get("whatsapp"),
        transferNumber: f.get("transferNumber"),
        defaultShipping: Number(f.get("defaultShipping")),
        paymentMethods: f.getAll("paymentMethods")
      });

      await refresh();
      toast("تم حفظ الإعدادات");
    };
  }
}

function productForm(p = {}) {
  const editing = Boolean(p.id);

  $("#adminContent").innerHTML = `
    <form id="productForm">
      <div class="admin-field"><label>اسم المنتج</label>
        <input name="name" required value="${esc(p.name || "")}">
      </div>

      <div class="admin-field"><label>وصف المنتج</label>
        <textarea name="description">${esc(p.description || "")}</textarea>
      </div>

      <div class="admin-field"><label>رابط الصورة الرئيسية</label>
        <input name="image" type="url" value="${esc(p.image || p.images?.[0] || "")}">
      </div>

      <div class="admin-field"><label>روابط صور إضافية — كل رابط في سطر</label>
        <textarea name="images">${esc((p.images || []).join("\n"))}</textarea>
      </div>

      <div class="admin-field"><label>القسم</label>
        <select name="categoryId">
          <option value="">بدون قسم</option>
          ${categories.map(c => `
            <option value="${c.id}" ${p.categoryId === c.id ? "selected" : ""}>
              ${esc(c.name)}
            </option>
          `).join("")}
        </select>
      </div>

      <div class="admin-field"><label>السعر</label>
        <input name="price" type="number" min="0" step=".01" required value="${Number(p.price || 0)}">
      </div>

      <div class="admin-field"><label>سعر الخصم</label>
        <input name="salePrice" type="number" min="0" step=".01" value="${p.salePrice ?? ""}">
      </div>

      <div class="admin-field"><label>المخزون</label>
        <input name="stock" type="number" min="0" value="${Number(p.stock || 0)}">
      </div>

      <div class="admin-field"><label>المقاسات — افصل بينها بفاصلة</label>
        <input name="sizes" value="${esc((p.sizes || []).join(","))}" placeholder="S,M,L,XL">
      </div>

      <div class="admin-field"><label>الألوان — افصل بينها بفاصلة</label>
        <input name="colors" value="${esc((p.colors || []).join(","))}" placeholder="Black,White">
      </div>

      <label style="display:flex;gap:8px;margin:15px 0">
        <input name="active" type="checkbox" ${p.active === false ? "" : "checked"}>
        المنتج نشط ومتاح
      </label>

      <button class="primary-btn">حفظ المنتج</button>
      <button type="button" id="cancelEdit" class="filter-btn">إلغاء</button>
    </form>`;

  $("#cancelEdit").onclick = () => showTab("products");

  $("#productForm").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);

    const images = f.get("images").split(/\n|,/).map(x => x.trim()).filter(Boolean);
    const image = f.get("image").trim();
    if (image && !images.includes(image)) images.unshift(image);

    const category = categories.find(c => c.id === f.get("categoryId"));

    const data = {
      name: f.get("name").trim(),
      description: f.get("description").trim(),
      image,
      images,
      categoryId: f.get("categoryId"),
      categoryName: category?.name || "",
      price: Number(f.get("price")),
      salePrice: f.get("salePrice") === "" ? null : Number(f.get("salePrice")),
      stock: Number(f.get("stock")),
      sizes: f.get("sizes").split(",").map(x => x.trim()).filter(Boolean),
      colors: f.get("colors").split(",").map(x => x.trim()).filter(Boolean),
      active: f.has("active")
    };

    if (editing) await updateProduct(p.id, data);
    else await addProduct(data);

    await refresh();
    showTab("products");
    toast("تم حفظ المنتج");
  };
}

async function addNew() {
  if (tab === "products") {
    productForm({});
  }

  if (tab === "categories") {
    const name = prompt("اسم القسم:");
    if (!name?.trim()) return;

    const image = prompt("رابط صورة القسم (اختياري):") || "";
    await addCategory({ name: name.trim(), image });
    await refresh();
    toast("تم إضافة القسم");
  }
}

$("#loginForm").onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  $("#loginError").textContent = "";

  try {
    await loginAdmin(f.get("email"), f.get("password"));
  } catch (err) {
    $("#loginError").textContent = err.message || "تعذر تسجيل الدخول.";
  }
};

subscribeToAuthState(async user => {
  if (user && await checkIsAdmin(user.uid)) {
    $("#loginView").hidden = true;
    $("#dashboardView").hidden = false;
    await refresh();
    showTab("products");
  } else {
    $("#loginView").hidden = false;
    $("#dashboardView").hidden = true;
  }
});

$("#logoutBtn").onclick = logoutAdmin;

document.querySelectorAll("[data-tab]").forEach(b =>
  b.onclick = () => showTab(b.dataset.tab)
);

$("#addNewBtn").onclick = addNew;
