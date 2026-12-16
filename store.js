
import {
  getProducts,
  getCategories,
  getStoreSettings,
  createOrder
} from "./firebase.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

let products = [];
let categories = [];
let settings = {};
let cart = [];
let activeCategory = "all";
let selectedProduct = null;
let selectedSize = "";
let selectedColor = "";
let selectedQty = 1;
let language = "ar";

const money = n => `${Number(n || 0).toLocaleString("en-US")} EGP`;

const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const priceOf = p => Number(p.salePrice || p.price || 0);

const imageOf = p =>
  p.image || p.images?.[0] ||
  "https://placehold.co/600x800/171717/ffffff?text=VIBEZ";

function toast(message, type = "success") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  $("#toastContainer")?.append(el);
  setTimeout(() => el.remove(), 3500);
}

function showModal(id) {
  $("#" + id)?.classList.add("open");
  document.body.classList.add("locked");
}

function hideModal(id) {
  $("#" + id)?.classList.remove("open");
  if (!$(".modal-backdrop.open") &&
      !$("#cartDrawer")?.classList.contains("open")) {
    document.body.classList.remove("locked");
  }
}

function openCart() {
  $("#cartDrawer")?.classList.add("open");
  $("#cartBackdrop")?.classList.add("open");
  document.body.classList.add("locked");
}

function closeCart() {
  $("#cartDrawer")?.classList.remove("open");
  $("#cartBackdrop")?.classList.remove("open");
  if (!$(".modal-backdrop.open")) {
    document.body.classList.remove("locked");
  }
}

/* CATEGORIES */

function renderCategories() {
  const grid = $("#categoryGrid");
  if (!grid) return;

  grid.innerHTML = categories.map(c => `
    <article class="category-card" data-category="${safe(c.id)}">
      <img src="${safe(c.image || "https://placehold.co/700x900/171717/ffffff?text=VIBEZ")}"
           alt="${safe(c.name)}" loading="lazy">
      <div class="category-card-content">
        <div>
          <h3>${safe(c.name)}</h3>
          <p>VIBEZ COLLECTION</p>
        </div>
        <span class="category-arrow">↗</span>
      </div>
    </article>
  `).join("") || `<div class="category-loading">VIBEZ COLLECTION</div>`;

  grid.querySelectorAll("[data-category]").forEach(el => {
    el.addEventListener("click", () => {
      setCategory(el.dataset.category);
      $("#shop")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  const filters = $("#categoryFilters");
  if (!filters) return;

  filters.innerHTML = `
    <button class="filter-btn ${activeCategory === "all" ? "active" : ""}"
            data-category="all">
      ${language === "ar" ? "الكل" : "ALL"}
    </button>
    ${categories.map(c => `
      <button class="filter-btn ${activeCategory === c.id ? "active" : ""}"
              data-category="${safe(c.id)}">
        ${safe(c.name)}
      </button>
    `).join("")}
  `;

  filters.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => setCategory(b.dataset.category));
  });
}

function setCategory(id) {
  activeCategory = id;
  renderCategories();
  renderProducts();
}

/* PRODUCTS */

function renderProducts() {
  const grid = $("#productsGrid");
  if (!grid) return;

  const term = ($("#searchInput")?.value || "").trim().toLowerCase();

  let list = products.filter(p =>
    p.active !== false &&
    (activeCategory === "all" || p.categoryId === activeCategory) &&
    (!term || `${p.name} ${p.description || ""}`.toLowerCase().includes(term))
  );

  const sort = $("#sortProducts")?.value;

  if (sort === "price-low") {
    list.sort((a, b) => priceOf(a) - priceOf(b));
  }

  if (sort === "price-high") {
    list.sort((a, b) => priceOf(b) - priceOf(a));
  }

  if (!list.length) {
    grid.innerHTML = "";
    $("#emptyProducts").hidden = false;
    return;
  }

  $("#emptyProducts").hidden = true;

  grid.innerHTML = list.map(p => {
    const sale = Number(p.salePrice) > 0 &&
                 Number(p.salePrice) < Number(p.price);

    return `
      <article class="product-card">
        <div class="product-image-wrap" data-open-product="${safe(p.id)}">
          <img src="${safe(imageOf(p))}" alt="${safe(p.name)}" loading="lazy">
          ${sale ? `<span class="product-badge">SALE</span>` : ""}
          <button class="product-quick-add" data-quick-add="${safe(p.id)}">
            ${language === "ar" ? "عرض التفاصيل" : "VIEW DETAILS"}
          </button>
        </div>

        <div class="product-info">
          <p class="product-category">${safe(p.categoryName || "VIBEZ")}</p>
          <h3 class="product-name" data-open-product="${safe(p.id)}">
            ${safe(p.name)}
          </h3>
          <div class="product-price">
            ${sale ? `<span class="old-price">${money(p.price)}</span>` : ""}
            <span class="${sale ? "sale-price" : ""}">
              ${money(priceOf(p))}
            </span>
          </div>
        </div>
      </article>
    `;
  }).join("");

  grid.querySelectorAll("[data-open-product]").forEach(el => {
    el.addEventListener("click", () => openProduct(el.dataset.openProduct));
  });

  grid.querySelectorAll("[data-quick-add]").forEach(el => {
    el.addEventListener("click", e => {
      e.stopPropagation();
      openProduct(el.dataset.quickAdd);
    });
  });
}

/* PRODUCT DETAILS */

function openProduct(id) {
  selectedProduct = products.find(p => p.id === id);
  if (!selectedProduct) return;

  selectedSize = "";
  selectedColor = "";
  selectedQty = 1;

  const p = selectedProduct;
  const images = (p.images?.length ? p.images : [imageOf(p)]).filter(Boolean);

  $("#productModalContent").innerHTML = `
    <div class="product-modal-gallery">
      <img id="modalMainImage" src="${safe(images[0])}" alt="${safe(p.name)}">
      <div class="product-modal-thumbnails">
        ${images.map((src, i) => `
          <img src="${safe(src)}" class="${i === 0 ? "active" : ""}"
               data-image-index="${i}" alt="">
        `).join("")}
      </div>
    </div>

    <div class="product-modal-info">
      <p class="product-category">${safe(p.categoryName || "VIBEZ COLLECTION")}</p>
      <h2>${safe(p.name)}</h2>

      <div class="product-price">
        ${Number(p.salePrice) > 0 && Number(p.salePrice) < Number(p.price)
          ? `<span class="old-price">${money(p.price)}</span>` : ""}
        <span class="sale-price">${money(priceOf(p))}</span>
      </div>

      <p>${safe(p.description || "")}</p>

      ${(p.sizes || []).length ? `
        <div class="option-group">
          <h4>${language === "ar" ? "المقاس" : "SIZE"}</h4>
          <div class="option-buttons" id="sizeOptions">
            ${p.sizes.map(s => `<button type="button" data-size="${safe(s)}">${safe(s)}</button>`).join("")}
          </div>
        </div>` : ""}

      ${(p.colors || []).length ? `
        <div class="option-group">
          <h4>${language === "ar" ? "اللون" : "COLOR"}</h4>
          <div class="option-buttons" id="colorOptions">
            ${p.colors.map(c => `<button type="button" data-color="${safe(c)}">${safe(c)}</button>`).join("")}
          </div>
        </div>` : ""}

      <div class="option-group">
        <h4>${language === "ar" ? "الكمية" : "QUANTITY"}</h4>
        <div class="quantity-control">
          <button type="button" id="qtyMinus">−</button>
          <span id="qtyValue">1</span>
          <button type="button" id="qtyPlus">+</button>
        </div>
      </div>

      <button type="button" class="primary-btn add-to-cart-btn" id="addToCart">
        ${language === "ar" ? "أضف إلى السلة" : "ADD TO CART"} ↗
      </button>
    </div>
  `;

  $("#productModalContent").querySelectorAll("[data-image-index]").forEach(el => {
    el.addEventListener("click", () => {
      $("#modalMainImage").src = images[Number(el.dataset.imageIndex)];
      $$("[data-image-index]").forEach(x =>
        x.classList.toggle("active", x === el)
      );
    });
  });

  $("#sizeOptions")?.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      selectedSize = b.dataset.size;
      selectOption("#sizeOptions", b);
    });
  });

  $("#colorOptions")?.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      selectedColor = b.dataset.color;
      selectOption("#colorOptions", b);
    });
  });

  $("#qtyMinus").onclick = () => {
    selectedQty = Math.max(1, selectedQty - 1);
    $("#qtyValue").textContent = selectedQty;
  };

  $("#qtyPlus").onclick = () => {
    selectedQty = Math.min(10, selectedQty + 1);
    $("#qtyValue").textContent = selectedQty;
  };

  $("#addToCart").onclick = () => addToCart(p);

  showModal("productModal");
}

function selectOption(selector, chosen) {
  $(selector)?.querySelectorAll("button").forEach(b =>
    b.classList.toggle("selected", b === chosen)
  );
}

/* CART */

function addToCart(p) {
  if ((p.sizes || []).length && !selectedSize) {
    toast("اختار المقاس الأول", "error");
    return;
  }

  if ((p.colors || []).length && !selectedColor) {
    toast("اختار اللون الأول", "error");
    return;
  }

  const key = [p.id, selectedSize, selectedColor].join("|");
  const existing = cart.find(x => x.key === key);

  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + selectedQty);
  } else {
    cart.push({
      key,
      productId: p.id,
      name: p.name,
      image: imageOf(p),
      price: priceOf(p),
      size: selectedSize,
      color: selectedColor,
      quantity: selectedQty
    });
  }

  saveCart();
  hideModal("productModal");
  toast("اتضاف المنتج للسلة");
}

function saveCart() {
  try {
    sessionStorage.setItem("vibez-cart", JSON.stringify(cart));
  } catch {}
  renderCart();
}

function renderCart() {
  $("#cartCount").textContent = cart.reduce((s, x) => s + x.quantity, 0);

  const total = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  $("#cartSubtotal").textContent = money(total);
  $("#checkoutTrigger").disabled = !cart.length;

  $("#cartItems").innerHTML = cart.length ? cart.map(x => `
    <div class="cart-item">
      <img src="${safe(x.image)}" alt="">
      <div class="cart-item-info">
        <h4>${safe(x.name)}</h4>
        <p>${safe(x.size)} ${safe(x.color)} · ${x.quantity} × ${money(x.price)}</p>
        <button class="cart-item-remove" data-remove="${safe(x.key)}">حذف</button>
      </div>
      <strong>${money(x.price * x.quantity)}</strong>
    </div>
  `).join("") : `
    <div class="cart-empty">
      <span>V.</span>
      <p>سلتك لسه فاضية</p>
      <a href="#shop" id="continueShopping" class="text-link">ابدأ التسوق</a>
    </div>
  `;

  $("#cartItems").querySelectorAll("[data-remove]").forEach(b => {
    b.addEventListener("click", () => {
      cart = cart.filter(x => x.key !== b.dataset.remove);
      saveCart();
    });
  });

  $("#continueShopping")?.addEventListener("click", closeCart);
}

/* CHECKOUT */

function renderPayments() {
  const methods = settings.paymentMethods || ["cod"];
  const names = {
    cod: "الدفع عند الاستلام",
    cash: "نقدًا",
    transfer: "تحويل"
  };

  $("#paymentOptions").innerHTML = methods.map((m, i) => `
    <label class="payment-option">
      <input type="radio" name="paymentMethod" value="${safe(m)}"
             ${i === 0 ? "checked" : ""} required>
      <span>${safe(names[m] || m)}</span>
    </label>
  `).join("");
}

function updateCheckoutTotals() {
  const subtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  const gov = $("#checkoutForm")?.elements.governorate?.value;
  const shipping = Number(
    settings.shippingFees?.[gov] ?? settings.defaultShipping ?? 0
  );

  $("#checkoutItemsTotal").textContent = money(subtotal);
  $("#checkoutShipping").textContent = money(shipping);
  $("#checkoutGrandTotal").textContent = money(subtotal + shipping);
}

async function submitOrder(e) {
  e.preventDefault();
  if (!cart.length) return;

  const form = e.currentTarget;
  const btn = $("#placeOrderBtn");
  const fd = new FormData(form);
  const payment = fd.get("paymentMethod");

  if (!payment) {
    toast("اختار طريقة الدفع", "error");
    return;
  }

  const customer = {
    name: fd.get("customerName"),
    phone: fd.get("phone"),
    governorate: fd.get("governorate"),
    city: fd.get("city"),
    address: fd.get("address"),
    notes: fd.get("notes")
  };

  btn.disabled = true;

  try {
    const orderRef = await createOrder({
      customer,
      paymentMethod: payment,
      items: cart.map(x => ({
        productId: x.productId,
        size: x.size,
        color: x.color,
        quantity: x.quantity
      }))
    });

    const subtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
    const shipping = Number(
      settings.shippingFees?.[customer.governorate] ??
      settings.defaultShipping ?? 0
    );

    const lines = cart.map(x =>
      `- ${x.name} | ${x.size} | ${x.color} | ${x.quantity} × ${x.price} EGP`
    ).join("\n");

    const message =
`طلب جديد من VIBEZ
رقم الطلب: ${orderRef.id}
الاسم: ${customer.name}
الهاتف: ${customer.phone}
العنوان: ${customer.governorate} - ${customer.city} - ${customer.address}
المنتجات:
${lines}
الإجمالي: ${subtotal + shipping} EGP
طريقة الدفع: ${payment}`;

    cart = [];
    saveCart();
    hideModal("checkoutModal");
    closeCart();
    form.reset();

    toast("تم تسجيل طلبك. أكمل إرساله من واتساب.");

    window.open(
      `https://wa.me/${settings.whatsapp || "201557259858"}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener"
    );

  } catch (err) {
    toast(err.message || "تعذر تسجيل الطلب", "error");
  } finally {
    btn.disabled = false;
  }
}

/* LANGUAGE */

function setupLanguage() {
  $("#languageToggle")?.addEventListener("click", () => {
    language = language === "ar" ? "en" : "ar";

    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.body.dir = language === "ar" ? "rtl" : "ltr";

    $$("[data-ar][data-en]").forEach(el => {
      el.textContent = el.dataset[language];
    });

    $("#languageToggle").textContent = language === "ar" ? "EN" : "AR";

    renderCategories();
    renderProducts();
    renderPayments();
    renderCart();
  });
}

/* INITIALIZATION */

function setupUI() {
  $("#currentYear").textContent = new Date().getFullYear();

  $("#menuToggle")?.addEventListener("click", () =>
    $("#mobileMenu").classList.add("open")
  );

  $("#mobileMenuClose")?.addEventListener("click", () =>
    $("#mobileMenu").classList.remove("open")
  );

  $$("#mobileMenu a").forEach(a =>
    a.addEventListener("click", () =>
      $("#mobileMenu").classList.remove("open")
    )
  );

  $("#searchToggle")?.addEventListener("click", () =>
    $("#searchPanel").classList.toggle("open")
  );

  $("#searchClose")?.addEventListener("click", () =>
    $("#searchPanel").classList.remove("open")
  );

  $("#searchInput")?.addEventListener("input", renderProducts);
  $("#sortProducts")?.addEventListener("change", renderProducts);

  $("#cartToggle")?.addEventListener("click", openCart);
  $("#cartClose")?.addEventListener("click", closeCart);
  $("#cartBackdrop")?.addEventListener("click", closeCart);

  $("#checkoutTrigger")?.addEventListener("click", () => {
    closeCart();
    renderPayments();
    updateCheckoutTotals();
    showModal("checkoutModal");
  });

  $("#governorate")?.addEventListener("change", updateCheckoutTotals);
  $("#checkoutForm")?.addEventListener("submit", submitOrder);

  $$("[data-close-modal]").forEach(b => {
    b.addEventListener("click", () => hideModal(b.dataset.closeModal));
  });

  $$(".modal-backdrop").forEach(m => {
    m.addEventListener("click", e => {
      if (e.target === m) hideModal(m.id);
    });
  });

  window.addEventListener("scroll", () => {
    $("#siteHeader")?.classList.toggle("scrolled", scrollY > 30);
  }, { passive: true });

  setupLanguage();

  try {
    cart = JSON.parse(sessionStorage.getItem("vibez-cart") || "[]");
  } catch {
    cart = [];
  }

  renderCart();

  const intro = $("#introScreen");
  if (intro) setTimeout(() => intro.classList.add("finished"), 2400);
}

async function init() {
  setupUI();

  try {
    [products, categories, settings] = await Promise.all([
      getProducts(),
      getCategories(),
      getStoreSettings()
    ]);

    renderCategories();
    renderProducts();
    renderPayments();
    updateCheckoutTotals();

  } catch (err) {
    $("#productsGrid").innerHTML = `
      <div class="products-loading">
        <p>تعذر تحميل المنتجات. راجع إعدادات Firebase وقواعد Firestore.</p>
      </div>`;
    toast(err.message || "تعذر الاتصال بالمتجر", "error");
  }
}

init();
