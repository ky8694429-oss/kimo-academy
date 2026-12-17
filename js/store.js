
import {
  db,
  collection,
  getDocs
} from "./firebase.js";

/* =========================================
   VIBEZ STORE
   Products / Search / Filters / Cart / Wishlist
========================================= */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const STORAGE_KEYS = {
  cart: "vibez_cart_v1",
  favorites: "vibez_favorites_v1"
};

const DEMO_PRODUCTS = [
  {
    id: "vb001",
    name: "VIBEZ Essential Hoodie",
    description: "هودي أساسي — أسود",
    category: "hoodies",
    price: 899,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
    badge: "BEST SELLER"
  },
  {
    id: "vb002",
    name: "Core Logo Tee",
    description: "تيشيرت — أبيض",
    category: "tshirts",
    price: 449,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
    badge: "NEW ARRIVAL"
  },
  {
    id: "vb003",
    name: "Urban Cargo Pants",
    description: "كارغو — أسود",
    category: "pants",
    price: 749,
    image: "https://images.unsplash.com/photo-1511196044526-5cb3bcb7071b?auto=format&fit=crop&w=900&q=85",
    badge: "LIMITED"
  },
  {
    id: "vb004",
    name: "After Hours Sweatshirt",
    description: "سويتشيرت — رمادي",
    category: "sweatshirts",
    price: 799,
    image: "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=900&q=85",
    badge: ""
  },
  {
    id: "vb005",
    name: "VIBEZ Classic Cap",
    description: "كاب — أسود",
    category: "accessories",
    price: 299,
    image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85",
    badge: "NEW"
  },
  {
    id: "vb006",
    name: "Oversized Shadow Hoodie",
    description: "أوفر سايز — أسود",
    category: "hoodies",
    price: 999,
    image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85",
    badge: "VIBEZ PICK"
  }
];

let products = [];
let cart = readStorage(STORAGE_KEYS.cart, []);
let favorites = readStorage(STORAGE_KEYS.favorites, []);
let activeFilter = "all";
let searchTerm = "";
let toastTimer = null;

/* =========================================
   Safe helpers
========================================= */

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("VIBEZ: local storage unavailable.", error);
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function safeImage(value) {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function formatMoney(value) {
  const amount = Number(value);
  return `${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-US")} ج.م`;
}

function normalizeCategory(value) {
  const category = String(value || "").trim().toLowerCase();

  const aliases = {
    hoodie: "hoodies",
    hoodies: "hoodies",
    "هودي": "hoodies",
    "هوديز": "hoodies",

    tshirt: "tshirts",
    tshirts: "tshirts",
    "t-shirt": "tshirts",
    "تيشيرت": "tshirts",
    "تيشيرتات": "tshirts",

    sweatshirt: "sweatshirts",
    sweatshirts: "sweatshirts",
    "سويتشيرت": "sweatshirts",
    "سويتشيرتات": "sweatshirts",

    pants: "pants",
    trousers: "pants",
    "بناطيل": "pants",
    "بنطلون": "pants",

    accessories: "accessories",
    accessory: "accessories",
    caps: "accessories",
    cap: "accessories",
    "إكسسوارات": "accessories",
    "اكسسوارات": "accessories",
    "كابات": "accessories",
    "كاب": "accessories"
  };

  return aliases[category] || category || "other";
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

/* =========================================
   Firebase product loading
========================================= */

function normalizeProduct(id, data = {}) {
  const price = Number(data.price ?? data.salePrice ?? 0);
  const originalPrice = Number(data.originalPrice ?? price);

  const imageCandidate =
    data.image ||
    data.imageUrl ||
    (Array.isArray(data.images) ? data.images[0] : "");

  return {
    id: String(id),
    name: String(data.name || data.title || "VIBEZ Product"),
    description: String(data.description || data.subtitle || ""),
    category: normalizeCategory(data.category || data.categoryId),
    price: Number.isFinite(price) && price >= 0 ? price : 0,
    originalPrice:
      Number.isFinite(originalPrice) && originalPrice >= 0
        ? originalPrice
        : price,
    image: safeImage(imageCandidate),
    badge: String(data.badge || data.label || ""),
    active: data.active !== false,
    featured: data.featured === true,
    sortOrder: Number(data.sortOrder || 0)
  };
}

async function loadProducts() {
  const grid = $("#productGrid");

  if (grid) {
    grid.innerHTML = '<div class="empty-state">جاري تحميل منتجات VIBEZ...</div>';
  }

  try {
    const snapshot = await getDocs(collection(db, "products"));

    const firebaseProducts = snapshot.docs
      .map(item => normalizeProduct(item.id, item.data()))
      .filter(product => product.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    products = firebaseProducts.length
      ? firebaseProducts
      : DEMO_PRODUCTS.map(item => normalizeProduct(item.id, item));

    renderProducts();
    updateCart();
    updateFavorites();

    console.info(
      `VIBEZ: loaded ${firebaseProducts.length} Firebase products.`
    );

  } catch (error) {
    console.error("VIBEZ: Firebase products could not be loaded.", error);

    products = DEMO_PRODUCTS.map(item => normalizeProduct(item.id, item));

    renderProducts();
    updateCart();
    updateFavorites();

    showToast("تعذر تحميل المنتجات من قاعدة البيانات — تم عرض المنتجات التجريبية");
  }
}

/* =========================================
   Product rendering
========================================= */

function productCard(product, index) {
  const isFavorite = favorites.some(item => item.id === product.id);
  const image = product.image || DEMO_PRODUCTS[0].image;
  const badge = product.badge
    ? `<span class="product-tag">${escapeHTML(product.badge)}</span>`
    : "";

  const tallClass = index % 5 === 2 ? "product-tall" : "";
  const favoriteClass = isFavorite ? "is-favorite" : "";

  return `
    <article
      class="product-card ${tallClass}"
      data-id="${escapeHTML(product.id)}"
      data-category="${escapeHTML(product.category)}"
      data-name="${escapeHTML(product.name)}"
      data-price="${product.price}"
      data-image="${escapeHTML(image)}"
    >
      <div class="product-image">
        ${badge}

        <button
          class="favorite-btn ${favoriteClass}"
          type="button"
          aria-label="إضافة للمفضلة"
          aria-pressed="${isFavorite}"
        >
          <svg viewBox="0 0 24 24">
            <path d="M20.8 8.8c0 5.1-8.8 10.1-8.8 10.1S3.2 13.9 3.2 8.8A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.8 2.4Z"/>
          </svg>
        </button>

        <img
          src="${escapeHTML(image)}"
          alt="${escapeHTML(product.name)}"
          loading="lazy"
          onerror="this.style.opacity='.15'"
        >

        <button class="quick-add" type="button">
          + أضف للسلة
        </button>
      </div>

      <div class="product-info">
        <div>
          <h3>${escapeHTML(product.name)}</h3>
          <p>${escapeHTML(product.description)}</p>
        </div>
        <strong>${formatMoney(product.price)}</strong>
      </div>
    </article>
  `;
}

function renderProducts() {
  const grid = $("#productGrid");
  if (!grid) return;

  const visibleProducts = products.filter(product => {
    const matchesCategory =
      activeFilter === "all" || product.category === activeFilter;

    const searchableText =
      `${product.name} ${product.description} ${product.category}`.toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);

    return matchesCategory && matchesSearch;
  });

  grid.innerHTML = visibleProducts.length
    ? visibleProducts.map(productCard).join("")
    : '<div class="empty-state">مفيش منتجات مطابقة لبحثك حاليًا.</div>';

  const count = $("#resultsCount");
  if (count) {
    count.textContent =
      `${String(visibleProducts.length).padStart(2, "0")} PRODUCTS`;
  }
}

/* =========================================
   Cart
========================================= */

function saveCart() {
  saveStorage(STORAGE_KEYS.cart, cart);
}

function updateCart() {
  const count = $("#cartCount");
  const total = $("#cartTotal");
  const container = $("#cartItems");

  const quantity = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  if (count) count.textContent = quantity;
  if (total) total.textContent = formatMoney(subtotal);

  if (!container) return;

  if (!cart.length) {
    container.innerHTML =
      '<div class="empty-state">لسه مفيش منتجات في السلة.<br>ابدأ اختار القطع اللي عجبتك.</div>';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">

      <div class="cart-item-info">
        <b>${escapeHTML(item.name)}</b>
        <span>${formatMoney(item.price)}</span>

        <div class="qty-control">
          <button type="button" data-minus="${escapeHTML(item.id)}" aria-label="تقليل الكمية">−</button>
          <span>${item.qty}</span>
          <button type="button" data-plus="${escapeHTML(item.id)}" aria-label="زيادة الكمية">+</button>
        </div>
      </div>

      <button
        class="remove-item"
        type="button"
        data-remove="${escapeHTML(item.id)}"
        aria-label="حذف المنتج"
      >×</button>
    </div>
  `).join("");
}

function addToCart(product) {
  if (!product) return;

  const existing = cart.find(item => item.id === product.id);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty: 1
    });
  }

  saveCart();
  updateCart();
  showToast("اتضاف للسلة بنجاح");
}

/* =========================================
   Favorites
========================================= */

function saveFavorites() {
  saveStorage(STORAGE_KEYS.favorites, favorites);
}

function updateFavorites() {
  const count = $("#favoriteCount");
  const container = $("#favoriteItems");

  if (count) count.textContent = favorites.length;

  if (container) {
    container.innerHTML = favorites.length
      ? favorites.map(item => `
        <div class="cart-item">
          <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">

          <div class="cart-item-info">
            <b>${escapeHTML(item.name)}</b>
            <span>${formatMoney(item.price)}</span>

            <button
              class="mini-add"
              type="button"
              data-fav-add="${escapeHTML(item.id)}"
            >أضف للسلة</button>
          </div>

          <button
            class="remove-item"
            type="button"
            data-fav-remove="${escapeHTML(item.id)}"
            aria-label="إزالة من المفضلة"
          >×</button>
        </div>
      `).join("")
      : '<div class="empty-state">قائمة المفضلة فارغة حاليًا.</div>';
  }

  $$(".product-card").forEach(card => {
    const button = $(".favorite-btn", card);
    if (!button) return;

    const active = favorites.some(item => item.id === card.dataset.id);
    button.classList.toggle("is-favorite", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function toggleFavorite(product) {
  const exists = favorites.some(item => item.id === product.id);

  favorites = exists
    ? favorites.filter(item => item.id !== product.id)
    : [...favorites, {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image
      }];

  saveFavorites();
  updateFavorites();
  showToast(exists ? "اتشال من المفضلة" : "اتضاف للمفضلة");
}

/* =========================================
   Drawer controls
========================================= */

const overlay = $("#overlay");

const drawers = [
  $("#navDrawer"),
  $("#cartDrawer"),
  $("#favoritesDrawer")
].filter(Boolean);

function closeAllDrawers() {
  drawers.forEach(drawer => drawer.classList.remove("open"));
  overlay?.classList.remove("show");
  document.body.classList.remove("locked");
}

function openDrawer(drawer) {
  if (!drawer || !overlay) return;

  closeAllDrawers();
  drawer.classList.add("open");
  overlay.classList.add("show");
  document.body.classList.add("locked");
}

$("#menuOpen")?.addEventListener("click", () => {
  openDrawer($("#navDrawer"));
});

$("#cartOpen")?.addEventListener("click", () => {
  openDrawer($("#cartDrawer"));
});

$("#favoritesOpen")?.addEventListener("click", () => {
  openDrawer($("#favoritesDrawer"));
});

overlay?.addEventListener("click", closeAllDrawers);

$$(".drawer-close").forEach(button => {
  button.addEventListener("click", closeAllDrawers);
});

$$(".drawer-nav a").forEach(link => {
  link.addEventListener("click", closeAllDrawers);
});

/* =========================================
   Search
========================================= */

$("#searchOpen")?.addEventListener("click", () => {
  $("#searchPanel")?.classList.add("show");
  $("#searchInput")?.focus();
});

$("#searchClose")?.addEventListener("click", () => {
  $("#searchPanel")?.classList.remove("show");
});

$("#searchInput")?.addEventListener("input", event => {
  searchTerm = event.target.value.trim().toLowerCase();
  renderProducts();
});

/* =========================================
   Category filters
========================================= */

$("#filters")?.addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;

  activeFilter = button.dataset.filter;

  $$(".filter-btn").forEach(item => {
    item.classList.toggle("active", item === button);
  });

  renderProducts();
});

$$(".category-card").forEach(card => {
  card.addEventListener("click", () => {
    const category = normalizeCategory(card.dataset.category);
    const button = $(`.filter-btn[data-filter="${category}"]`);

    if (button) {
      button.click();
    }
  });
});

/* =========================================
   Product and cart interactions
========================================= */

document.addEventListener("click", event => {
  const card = event.target.closest(".product-card");

  if (card) {
    const product = products.find(item => item.id === card.dataset.id);

    if (event.target.closest(".quick-add")) {
      addToCart(product);
      return;
    }

    if (event.target.closest(".favorite-btn")) {
      if (product) toggleFavorite(product);
      return;
    }
  }

  const plus = event.target.closest("[data-plus]");
  const minus = event.target.closest("[data-minus]");
  const remove = event.target.closest("[data-remove]");
  const favoriteRemove = event.target.closest("[data-fav-remove]");
  const favoriteAdd = event.target.closest("[data-fav-add]");

  if (plus) {
    const item = cart.find(p => p.id === plus.dataset.plus);
    if (item) item.qty += 1;
    saveCart();
    updateCart();
  }

  if (minus) {
    const item = cart.find(p => p.id === minus.dataset.minus);
    if (item) item.qty -= 1;

    cart = cart.filter(p => p.qty > 0);
    saveCart();
    updateCart();
  }

  if (remove) {
    cart = cart.filter(p => p.id !== remove.dataset.remove);
    saveCart();
    updateCart();
  }

  if (favoriteRemove) {
    favorites = favorites.filter(
      p => p.id !== favoriteRemove.dataset.favRemove
    );

    saveFavorites();
    updateFavorites();
  }

  if (favoriteAdd) {
    const product = favorites.find(
      p => p.id === favoriteAdd.dataset.favAdd
    );

    if (product) addToCart(product);
  }
});

/* =========================================
   Checkout placeholder
========================================= */

$("#checkoutBtn")?.addEventListener("click", () => {
  if (!cart.length) {
    showToast("السلة فارغة، اختار منتجات الأول");
    return;
  }

  showToast("صفحة إتمام الطلب هتتجهز في المرحلة التالية");
});

/* =========================================
   Back to top
========================================= */

$("#backTop")?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

window.addEventListener("scroll", () => {
  $("#backTop")?.classList.toggle("visible", window.scrollY > 500);
});

/* =========================================
   Start
========================================= */

updateCart();
updateFavorites();
loadProducts();
