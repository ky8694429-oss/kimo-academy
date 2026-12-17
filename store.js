
/* =========================================================
   VIBEZ STORE
   File: store.js
   Works with: index.html + firebase.js
========================================================= */

import {
  db,
  auth,
  collection,
  doc,
  getDocs,
  addDoc,
  serverTimestamp,
  onAuthStateChanged
} from "./firebase.js";


/* =========================================================
   SETTINGS
========================================================= */

const WHATSAPP_NUMBER = "201557259858";

const CART_KEY = "vibez_cart_v1";

const PRODUCTS_COLLECTION = "products";
const ORDERS_COLLECTION = "orders";

const $ = (selector, parent = document) =>
  parent.querySelector(selector);

const $$ = (selector, parent = document) =>
  [...parent.querySelectorAll(selector)];


/* =========================================================
   DEFAULT DEMO PRODUCTS
   Temporary display data when Firestore is empty.
   Admin dashboard will later import these as real documents.
========================================================= */

const DEFAULT_PRODUCTS = [
  {
    id: "vibez-hoodie-001",
    name: "VIBEZ Essential Hoodie",
    nameAr: "هودي VIBEZ الأساسي",
    category: "hoodies",
    price: 1000,
    oldPrice: 1250,
    image: "assets/hoodie-front.webp",
    images: [
      "assets/hoodie-front.webp",
      "assets/hoodie-back.webp"
    ],
    description: "Premium streetwear hoodie. Made for everyday style.",
    descriptionAr: "هودي ستريت وير بتصميم مميز للاستخدام اليومي.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black", "White"],
    stock: 20,
    featured: true,
    active: true,
    isDemo: true
  },
  {
    id: "vibez-tee-001",
    name: "VIBEZ Oversized Tee",
    nameAr: "تيشيرت VIBEZ أوفر سايز",
    category: "tshirts",
    price: 450,
    oldPrice: 550,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900",
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900"
    ],
    description: "Clean oversized fit for a relaxed streetwear look.",
    descriptionAr: "تيشيرت أوفر سايز بإطلالة بسيطة وعصرية.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "White"],
    stock: 30,
    featured: true,
    active: true,
    isDemo: true
  },
  {
    id: "vibez-cap-001",
    name: "VIBEZ Essential Cap",
    nameAr: "كاب VIBEZ",
    category: "accessories",
    price: 300,
    oldPrice: 350,
    image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900",
    images: [
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900"
    ],
    description: "A minimal everyday accessory.",
    descriptionAr: "إضافة بسيطة تكمل إطلالتك اليومية.",
    sizes: ["One Size"],
    colors: ["Black"],
    stock: 15,
    featured: false,
    active: true,
    isDemo: true
  },
  {
    id: "vibez-tee-002",
    name: "VIBEZ Graphic Tee",
    nameAr: "تيشيرت VIBEZ جرافيك",
    category: "tshirts",
    price: 500,
    oldPrice: 600,
    image: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900",
    images: [
      "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900"
    ],
    description: "A graphic-inspired streetwear essential.",
    descriptionAr: "تيشيرت بطابع جرافيك ستريت وير.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "White"],
    stock: 12,
    featured: false,
    active: true,
    isDemo: true
  }
];


/* =========================================================
   STATE
========================================================= */

let products = [];
let filteredProducts = [];
let selectedProduct = null;
let selectedSize = "";
let selectedColor = "";
let selectedQuantity = 1;
let currentCategory = "all";
let searchTerm = "";
let sortMode = "default";
let currentUser = null;
let isDemoMode = false;

let cart = loadCart();


/* =========================================================
   HELPERS
========================================================= */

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

function getLanguage() {
  return document.documentElement.lang === "en" ||
    document.body.classList.contains("lang-en")
    ? "en"
    : "ar";
}

function productName(product) {
  return getLanguage() === "ar"
    ? product.nameAr || product.name
    : product.name || product.nameAr;
}

function productDescription(product) {
  return getLanguage() === "ar"
    ? product.descriptionAr || product.description || ""
    : product.description || product.descriptionAr || "";
}

function showToast(message, type = "success") {
  const container = $("#toastContainer");

  if (!container) {
    console.log(message);
    return;
  }

  const toast = document.createElement("div");
  toast.className = `vibez-toast ${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function formatError(error) {
  const code = error?.code || "";

  const messages = {
    "permission-denied": "ليس لديك صلاحية لتنفيذ هذه العملية.",
    "unavailable": "الخدمة غير متاحة حاليًا. حاول مرة أخرى.",
    "network-request-failed": "تحقق من اتصال الإنترنت.",
    "unauthenticated": "يرجى تسجيل الدخول أولًا."
  };

  return messages[code] || error?.message || "حدث خطأ غير متوقع.";
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function getCartQuantity() {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

function getCartSubtotal() {
  return cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
}

function getProduct(id) {
  return products.find(product => product.id === id);
}

function normalizeProduct(id, data) {
  return {
    id,
    name: data.name || "VIBEZ Product",
    nameAr: data.nameAr || data.name || "منتج VIBEZ",
    category: data.category || "accessories",
    price: Number(data.price || 0),
    oldPrice: Number(data.oldPrice || data.price || 0),
    image: data.image || "",
    images: Array.isArray(data.images) && data.images.length
      ? data.images
      : [data.image || ""],
    description: data.description || "",
    descriptionAr: data.descriptionAr || data.description || "",
    sizes: Array.isArray(data.sizes) && data.sizes.length
      ? data.sizes
      : ["One Size"],
    colors: Array.isArray(data.colors) && data.colors.length
      ? data.colors
      : ["Black"],
    stock: Math.max(0, Number(data.stock ?? 0)),
    featured: Boolean(data.featured),
    active: data.active !== false,
    isDemo: false
  };
}


/* =========================================================
   PRODUCT LOADING
========================================================= */

async function loadProducts() {
  const grid = $("#productsGrid");

  if (grid) {
    grid.innerHTML = `
      <div class="products-loading">
        Loading VIBEZ products...
      </div>
    `;
  }

  try {
    const snapshot = await getDocs(
      collection(db, PRODUCTS_COLLECTION)
    );

    const databaseProducts = snapshot.docs
      .map(item => normalizeProduct(item.id, item.data()))
      .filter(product => product.active);

    if (databaseProducts.length > 0) {
      products = databaseProducts;
      isDemoMode = false;
    } else {
      products = [...DEFAULT_PRODUCTS];
      isDemoMode = true;
    }

  } catch (error) {
    console.error("VIBEZ products loading error:", error);

    products = [...DEFAULT_PRODUCTS];
    isDemoMode = true;

    showToast(
      "تعذر تحميل المنتجات من قاعدة البيانات. نعرض منتجات تجريبية.",
      "error"
    );
  }

  renderProducts();
  renderCart();
}


/* =========================================================
   PRODUCT FILTERING AND SORTING
========================================================= */

function getFilteredProducts() {
  let result = [...products];

  if (currentCategory !== "all") {
    result = result.filter(
      product => product.category === currentCategory
    );
  }

  if (searchTerm) {
    const term = searchTerm.toLowerCase();

    result = result.filter(product =>
      [
        product.name,
        product.nameAr,
        product.category,
        product.description,
        product.descriptionAr
      ].join(" ").toLowerCase().includes(term)
    );
  }

  if (sortMode === "price-low") {
    result.sort((a, b) => a.price - b.price);
  }

  if (sortMode === "price-high") {
    result.sort((a, b) => b.price - a.price);
  }

  if (sortMode === "newest") {
    result.reverse();
  }

  return result;
}


/* =========================================================
   PRODUCT CARDS
========================================================= */

function renderProducts() {
  const grid = $("#productsGrid");
  const empty = $("#emptyProducts");

  if (!grid) return;

  filteredProducts = getFilteredProducts();

  if (!filteredProducts.length) {
    grid.innerHTML = "";
    if (empty) empty.hidden = false;
    return;
  }

  if (empty) empty.hidden = true;

  grid.innerHTML = filteredProducts.map(product => {
    const name = escapeHTML(productName(product));
    const image = escapeHTML(product.image);
    const category = escapeHTML(product.category);

    const discount = product.oldPrice > product.price
      ? `<span class="product-badge">SALE</span>`
      : "";

    const soldOut = product.stock <= 0
      ? `<span class="product-badge sold-out">SOLD OUT</span>`
      : "";

    return `
      <article class="product-card"
        data-product-id="${escapeHTML(product.id)}"
        data-category="${category}">

        <div class="product-card-image"
          data-action="open-product"
          data-product-id="${escapeHTML(product.id)}">

          ${discount}
          ${soldOut}

          <img
            src="${image}"
            alt="${name}"
            loading="lazy"
            onerror="this.onerror=null;this.src='https://placehold.co/600x750/171717/ffffff?text=VIBEZ';"
          >

          <button
            class="quick-add"
            type="button"
            data-action="quick-add"
            data-product-id="${escapeHTML(product.id)}"
            ${product.stock <= 0 ? "disabled" : ""}>
            QUICK VIEW
          </button>
        </div>

        <div class="product-card-info">
          <span class="product-category">${category}</span>
          <h3>${name}</h3>

          <div class="product-prices">
            <strong>${money(product.price)}</strong>
            ${
              product.oldPrice > product.price
                ? `<del>${money(product.oldPrice)}</del>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }).join("");
}


/* =========================================================
   PRODUCT MODAL
========================================================= */

function openProduct(id) {
  const product = getProduct(id);

  if (!product) return;

  selectedProduct = product;
  selectedSize = product.sizes[0] || "";
  selectedColor = product.colors[0] || "";
  selectedQuantity = 1;

  const backdrop = $("#productBackdrop");
  const modal = $("#productModal");
  const content = $("#productModalContent");

  if (!backdrop || !modal || !content) {
    showToast("تعذر فتح تفاصيل المنتج.", "error");
    return;
  }

  const images = product.images
    .filter(Boolean)
    .map((image, index) => `
      <img
        src="${escapeHTML(image)}"
        alt="${escapeHTML(productName(product))} ${index + 1}"
        class="${index === 0 ? "active" : ""}"
        data-action="select-product-image"
        data-image-index="${index}"
        onerror="this.style.display='none'"
      >
    `).join("");

  const sizes = product.sizes.map((size, index) => `
    <button
      type="button"
      class="option-btn ${index === 0 ? "active" : ""}"
      data-action="select-size"
      data-value="${escapeHTML(size)}">
      ${escapeHTML(size)}
    </button>
  `).join("");

  const colors = product.colors.map((color, index) => `
    <button
      type="button"
      class="option-btn ${index === 0 ? "active" : ""}"
      data-action="select-color"
      data-value="${escapeHTML(color)}">
      ${escapeHTML(color)}
    </button>
  `).join("");

  content.innerHTML = `
    <div class="product-modal-image">
      <div class="product-modal-gallery">
        ${images}
      </div>
    </div>

    <div class="product-modal-details">
      <span class="product-category">
        ${escapeHTML(product.category)}
      </span>

      <h2>${escapeHTML(productName(product))}</h2>

      <div class="product-prices">
        <strong>${money(product.price)}</strong>
        ${
          product.oldPrice > product.price
            ? `<del>${money(product.oldPrice)}</del>`
            : ""
        }
      </div>

      <p>${escapeHTML(productDescription(product))}</p>

      <div class="product-option-group">
        <strong>SIZE / المقاس</strong>
        <div class="product-options">${sizes}</div>
      </div>

      <div class="product-option-group">
        <strong>COLOR / اللون</strong>
        <div class="product-options">${colors}</div>
      </div>

      <div class="product-option-group">
        <strong>QUANTITY / الكمية</strong>

        <div class="quantity-control">
          <button type="button" data-action="quantity-minus">−</button>
          <span id="modalQuantity">1</span>
          <button type="button" data-action="quantity-plus">+</button>
        </div>
      </div>

      <p class="product-stock">
        ${product.stock > 0
          ? `Available: ${product.stock}`
          : "Out of stock"}
      </p>

      <button
        type="button"
        class="add-to-cart-btn"
        data-action="modal-add-cart"
        ${product.stock <= 0 ? "disabled" : ""}>
        ADD TO CART
      </button>
    </div>
  `;

  backdrop.hidden = false;
  modal.hidden = false;

  document.body.classList.add("modal-open");
}

function closeProduct() {
  const backdrop = $("#productBackdrop");
  const modal = $("#productModal");

  if (backdrop) backdrop.hidden = true;
  if (modal) modal.hidden = true;

  document.body.classList.remove("modal-open");
  selectedProduct = null;
}


/* =========================================================
   CART
========================================================= */

function addToCart(product, size, color, quantity = 1) {
  if (!product || product.stock <= 0) {
    showToast("المنتج غير متوفر حاليًا.", "error");
    return;
  }

  const existing = cart.find(item =>
    item.id === product.id &&
    item.size === size &&
    item.color === color
  );

  const currentQuantity = existing?.quantity || 0;

  if (currentQuantity + quantity > product.stock) {
    showToast("الكمية المطلوبة أكبر من المخزون المتاح.", "error");
    return;
  }

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      nameAr: product.nameAr,
      price: product.price,
      image: product.image,
      size,
      color,
      quantity
    });
  }

  saveCart();
  renderCart();
  closeProduct();

  showToast("تمت إضافة المنتج إلى السلة.");
}

function removeCartItem(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

function changeCartQuantity(index, amount) {
  const item = cart[index];

  if (!item) return;

  const next = item.quantity + amount;

  if (next <= 0) {
    removeCartItem(index);
    return;
  }

  const product = getProduct(item.id);

  if (product && next > product.stock) {
    showToast("لا توجد كمية إضافية متاحة.", "error");
    return;
  }

  item.quantity = next;

  saveCart();
  renderCart();
}

function renderCart() {
  const count = $("#cartCount");
  const itemsContainer = $("#cartItems");
  const subtotal = $("#cartSubtotal");

  if (count) {
    count.textContent = getCartQuantity();
  }

  if (subtotal) {
    subtotal.textContent = money(getCartSubtotal());
  }

  if (itemsContainer) {
    if (!cart.length) {
      itemsContainer.innerHTML = `
        <div class="cart-empty">
          <p>Your bag is empty.</p>
          <p>سلتك فارغة حاليًا.</p>
        </div>
      `;
    } else {
      itemsContainer.innerHTML = cart.map((item, index) => `
        <div class="cart-item">

          <img
            src="${escapeHTML(item.image)}"
            alt="${escapeHTML(item.name)}"
            onerror="this.style.display='none'"
          >

          <div class="cart-item-details">
            <h4>${escapeHTML(
              getLanguage() === "ar"
                ? item.nameAr || item.name
                : item.name
            )}</h4>

            <p>${escapeHTML(item.size)} / ${escapeHTML(item.color)}</p>

            <strong>${money(item.price * item.quantity)}</strong>

            <div class="quantity-control">
              <button
                type="button"
                data-action="cart-minus"
                data-index="${index}">−</button>

              <span>${item.quantity}</span>

              <button
                type="button"
                data-action="cart-plus"
                data-index="${index}">+</button>
            </div>

            <button
              type="button"
              class="remove-cart-item"
              data-action="cart-remove"
              data-index="${index}">
              Remove / حذف
            </button>
          </div>
        </div>
      `).join("");
    }
  }

  updateCheckoutTotals();
}

function openCart() {
  $("#cartBackdrop")?.removeAttribute("hidden");
  $("#cartDrawer")?.removeAttribute("hidden");
  document.body.classList.add("cart-open");
}

function closeCart() {
  const backdrop = $("#cartBackdrop");
  const drawer = $("#cartDrawer");

  if (backdrop) backdrop.hidden = true;
  if (drawer) drawer.hidden = true;

  document.body.classList.remove("cart-open");
}


/* =========================================================
   CHECKOUT
========================================================= */

function updateCheckoutTotals() {
  const itemsTotal = $("#checkoutItemsTotal");
  const shipping = $("#checkoutShipping");
  const grandTotal = $("#checkoutGrandTotal");

  const total = getCartSubtotal();

  if (itemsTotal) {
    itemsTotal.textContent = money(total);
  }

  if (shipping) {
    shipping.textContent = getLanguage() === "ar"
      ? "يتم التأكيد"
      : "To be confirmed";
  }

  if (grandTotal) {
    grandTotal.textContent = money(total);
  }
}

function openCheckout() {
  if (!cart.length) {
    showToast("أضف منتجات إلى السلة أولًا.", "error");
    return;
  }

  closeCart();

  $("#checkoutBackdrop")?.removeAttribute("hidden");
  $("#checkoutModal")?.removeAttribute("hidden");

  updateCheckoutTotals();
}

function closeCheckout() {
  const backdrop = $("#checkoutBackdrop");
  const modal = $("#checkoutModal");

  if (backdrop) backdrop.hidden = true;
  if (modal) modal.hidden = true;
}

function getCheckoutFormData() {
  const name = $("#customerName")?.value.trim() || "";
  const phone = $("#customerPhone")?.value.trim() || "";
  const governorate = $("#governorate")?.value.trim() || "";
  const city = $("#customerCity")?.value.trim() || "";
  const address = $("#customerAddress")?.value.trim() || "";
  const notes = $("#orderNotes")?.value.trim() || "";

  const payment = $('input[name="payment"]:checked')?.value ||
    $('input[name="paymentMethod"]:checked')?.value ||
    "cash";

  if (name.length < 3) {
    throw new Error("اكتب الاسم بشكل صحيح.");
  }

  if (!/^01[0125][0-9]{8}$/.test(phone)) {
    throw new Error("اكتب رقم موبايل مصري صحيح.");
  }

  if (!governorate || !city || address.length < 5) {
    throw new Error("أكمل المحافظة والمدينة والعنوان.");
  }

  return {
    name,
    phone,
    governorate,
    city,
    address,
    notes,
    payment
  };
}

function createWhatsAppMessage(orderId, customer) {
  const lines = cart.map(item =>
    `${item.name} | ${item.size} | ${item.color} | Qty: ${item.quantity} | ${money(item.price * item.quantity)}`
  );

  return [
    "VIBEZ STORE — NEW ORDER",
    `Order: ${orderId}`,
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`,
    `Address: ${customer.governorate}, ${customer.city}, ${customer.address}`,
    `Payment: ${customer.payment}`,
    "",
    ...lines,
    "",
    `Total: ${money(getCartSubtotal())}`,
    `Notes: ${customer.notes || "-"}`
  ].join("\n");
}

async function submitOrder(event) {
  event.preventDefault();

  const button = $("#placeOrderBtn");

  if (!cart.length) {
    showToast("السلة فارغة.", "error");
    return;
  }

  let customer;

  try {
    customer = getCheckoutFormData();
  } catch (error) {
    showToast(error.message, "error");
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "PROCESSING...";
  }

  try {
    const orderItems = cart.map(item => ({
      productId: item.id,
      name: item.name,
      nameAr: item.nameAr || item.name,
      price: item.price,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      image: item.image
    }));

    const order = {
      customer,
      items: orderItems,
      subtotal: getCartSubtotal(),
      shipping: null,
      total: getCartSubtotal(),
      currency: "EGP",
      status: "pending",
      paymentStatus: "unpaid",
      userId: currentUser?.uid || null,
      createdAt: serverTimestamp()
    };

    const orderRef = await addDoc(
      collection(db, ORDERS_COLLECTION),
      order
    );

    const orderId = orderRef.id;

    const message = createWhatsAppMessage(orderId, customer);

    cart = [];
    saveCart();
    renderCart();

    closeCheckout();

    const form = $("#checkoutForm");
    form?.reset();

    showOrderSuccess(orderId, message);

  } catch (error) {
    console.error("VIBEZ order error:", error);

    showToast(
      `تعذر حفظ الطلب: ${formatError(error)}`,
      "error"
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "PLACE ORDER";
    }
  }
}

function showOrderSuccess(orderId, message) {
  const container = $("#toastContainer");

  if (!container) {
    showToast(`تم حفظ طلبك. رقم الطلب: ${orderId}`);
    return;
  }

  const box = document.createElement("div");
  box.className = "vibez-order-success";

  const title = document.createElement("h3");
  title.textContent = "Order saved successfully!";

  const description = document.createElement("p");
  description.textContent = `رقم طلبك: ${orderId}`;

  const whatsapp = document.createElement("a");
  whatsapp.href =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  whatsapp.target = "_blank";
  whatsapp.rel = "noopener noreferrer";
  whatsapp.textContent = "Continue to WhatsApp";
  whatsapp.className = "whatsapp-order-link";

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.addEventListener("click", () => box.remove());

  box.append(title, description, whatsapp, close);
  container.appendChild(box);
}


/* =========================================================
   SEARCH
========================================================= */

function runSearch() {
  searchTerm = $("#searchInput")?.value.trim() || "";
  renderProducts();

  $("#searchPanel")?.classList.remove("active");

  $("#productsGrid")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}


/* =========================================================
   CATEGORY FILTERS
========================================================= */

function setCategory(category) {
  currentCategory = category || "all";

  $$("[data-filter]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.filter === currentCategory
    );
  });

  renderProducts();
}


/* =========================================================
   AUTH STATE
========================================================= */

function updateAccountLink(user) {
  const link = $("#accountLink");

  if (!link) return;

  if (user) {
    link.href = "account.html";
    link.textContent = getLanguage() === "ar"
      ? "حسابي"
      : "My Account";
  } else {
    link.href = "login.html";
    link.textContent = getLanguage() === "ar"
      ? "تسجيل الدخول"
      : "Login";
  }
}

onAuthStateChanged(auth, user => {
  currentUser = user || null;
  updateAccountLink(currentUser);
});


/* =========================================================
   EVENT HANDLING
========================================================= */

document.addEventListener("click", event => {
  const actionElement = event.target.closest("[data-action]");

  if (!actionElement) return;

  const action = actionElement.dataset.action;
  const id = actionElement.dataset.productId;

  switch (action) {

    case "open-product":
      openProduct(id);
      break;

    case "quick-add":
      event.stopPropagation();
      openProduct(id);
      break;

    case "select-size":
      selectedSize = actionElement.dataset.value;

      $$(".product-modal-details [data-action='select-size']")
        .forEach(button => {
          button.classList.toggle(
            "active",
            button === actionElement
          );
        });
      break;

    case "select-color":
      selectedColor = actionElement.dataset.value;

      $$(".product-modal-details [data-action='select-color']")
        .forEach(button => {
          button.classList.toggle(
            "active",
            button === actionElement
          );
        });
      break;

    case "quantity-minus":
      selectedQuantity = Math.max(1, selectedQuantity - 1);
      if ($("#modalQuantity")) {
        $("#modalQuantity").textContent = selectedQuantity;
      }
      break;

    case "quantity-plus":
      if (
        selectedProduct &&
        selectedQuantity < selectedProduct.stock
      ) {
        selectedQuantity++;
      }

      if ($("#modalQuantity")) {
        $("#modalQuantity").textContent = selectedQuantity;
      }
      break;

    case "modal-add-cart":
      if (selectedProduct) {
        addToCart(
          selectedProduct,
          selectedSize,
          selectedColor,
          selectedQuantity
        );
      }
      break;

    case "cart-minus":
      changeCartQuantity(Number(actionElement.dataset.index), -1);
      break;

    case "cart-plus":
      changeCartQuantity(Number(actionElement.dataset.index), 1);
      break;

    case "cart-remove":
      removeCartItem(Number(actionElement.dataset.index));
      break;

    case "select-product-image": {
      const index = Number(actionElement.dataset.imageIndex);
      const images = $$(".product-modal-gallery img");

      images.forEach((image, imageIndex) => {
        image.classList.toggle("active", imageIndex === index);
      });
      break;
    }
  }
});


/* =========================================================
   FILTER / SORT EVENTS
========================================================= */

$$("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    setCategory(button.dataset.filter);
  });
});

$("#sortProducts")?.addEventListener("change", event => {
  sortMode = event.target.value;
  renderProducts();
});


/* =========================================================
   HEADER / CART / MODAL EVENTS
========================================================= */

$("#cartToggle")?.addEventListener("click", openCart);

$("#cartClose")?.addEventListener("click", closeCart);

$("#cartBackdrop")?.addEventListener("click", closeCart);

$("#productModalClose")?.addEventListener("click", closeProduct);

$("#productBackdrop")?.addEventListener("click", closeProduct);

$("#checkoutTrigger")?.addEventListener("click", openCheckout);

$("#continueShopping")?.addEventListener("click", closeCart);

$("#checkoutClose")?.addEventListener("click", closeCheckout);

$("#checkoutBackdrop")?.addEventListener("click", closeCheckout);

$("#checkoutForm")?.addEventListener("submit", submitOrder);


/* =========================================================
   SEARCH EVENTS
========================================================= */

$("#searchSubmit")?.addEventListener("click", runSearch);

$("#searchInput")?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    runSearch();
  }
});

$("#searchClose")?.addEventListener("click", () => {
  $("#searchPanel")?.classList.remove("active");
});


/* =========================================================
   NEWSLETTER
   No subscription backend has been configured yet.
========================================================= */

$("#newsletterForm")?.addEventListener("submit", event => {
  event.preventDefault();

  showToast(
    "قائمة البريد لم يتم ربطها بخدمة اشتراكات بعد.",
    "error"
  );
});


/* =========================================================
   LANGUAGE REFRESH
========================================================= */

window.addEventListener("vibez:languagechange", () => {
  renderProducts();
  renderCart();
  updateAccountLink(currentUser);
});


/* =========================================================
   INITIALIZE
========================================================= */

const year = $("#currentYear");

if (year) {
  year.textContent = new Date().getFullYear();
}

renderCart();
loadProducts();

console.info("VIBEZ Store initialized.");
