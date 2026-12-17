
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#090909">
  <title>VIBEZ — Admin Dashboard</title>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">

  <style>
    :root {
      --bg: #090909;
      --panel: #111;
      --panel2: #171717;
      --line: rgba(255,255,255,.09);
      --white: #f5f5f5;
      --muted: #858585;
      --red: #e63939;
      --red2: #a91f25;
      --green: #55c98a;
      --radius: 17px;
      --font: "Cairo", sans-serif;
    }

    * { box-sizing: border-box; }

    html { scroll-behavior: smooth; }

    body {
      margin: 0;
      background: var(--bg);
      color: var(--white);
      font-family: var(--font);
      min-height: 100vh;
    }

    button, input, textarea, select {
      font: inherit;
    }

    button { cursor: pointer; }

    .hidden { display: none !important; }

    /* LOGIN */

    .login-screen {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background:
        radial-gradient(ellipse at 50% 0%, rgba(230,57,57,.13), transparent 45%),
        #090909;
    }

    .login-card {
      width: min(100%, 430px);
      padding: 38px;
      border: 1px solid var(--line);
      border-radius: 25px;
      background: rgba(18,18,18,.96);
      box-shadow: 0 25px 100px #000;
      animation: enter .65s ease both;
    }

    .login-brand {
      text-align: center;
      margin-bottom: 30px;
    }

    .brand-mark {
      width: 65px;
      height: 65px;
      display: grid;
      place-items: center;
      margin: 0 auto 15px;
      background: var(--red);
      color: white;
      font: 900 35px "Space Grotesk", sans-serif;
      transform: skew(-8deg);
      border-radius: 13px;
      box-shadow: 0 10px 35px rgba(230,57,57,.25);
    }

    .brand-name {
      font: 900 30px "Space Grotesk", sans-serif;
      letter-spacing: 5px;
    }

    .brand-sub {
      color: var(--muted);
      font-size: 11px;
      letter-spacing: 3px;
      margin-top: 4px;
    }

    .login-title {
      font-size: 21px;
      font-weight: 800;
      margin: 0 0 5px;
    }

    .login-desc {
      color: var(--muted);
      font-size: 13px;
      margin: 0 0 25px;
    }

    .field {
      margin-bottom: 17px;
    }

    .field label {
      display: block;
      font-size: 12px;
      color: #c7c7c7;
      margin-bottom: 8px;
    }

    .field input,
    .field textarea,
    .field select {
      width: 100%;
      min-height: 48px;
      padding: 12px 14px;
      color: white;
      background: #090909;
      border: 1px solid var(--line);
      border-radius: 11px;
      outline: none;
      transition: .2s;
    }

    .field textarea {
      min-height: 100px;
      resize: vertical;
    }

    .field input:focus,
    .field textarea:focus,
    .field select:focus {
      border-color: var(--red);
      box-shadow: 0 0 0 3px rgba(230,57,57,.1);
    }

    .field input::placeholder,
    .field textarea::placeholder {
      color: #666;
    }

    .primary-btn {
      min-height: 48px;
      border: 0;
      border-radius: 11px;
      color: white;
      background: var(--red);
      font-weight: 800;
      transition: .2s;
      padding: 0 20px;
    }

    .primary-btn:hover {
      background: #ff4545;
      transform: translateY(-2px);
    }

    .login-submit { width: 100%; margin-top: 5px; }

    .login-error {
      margin-top: 14px;
      padding: 10px 12px;
      color: #ff8585;
      background: rgba(230,57,57,.09);
      border: 1px solid rgba(230,57,57,.2);
      border-radius: 10px;
      font-size: 12px;
    }

    .login-foot {
      text-align: center;
      margin-top: 24px;
      color: #666;
      font-size: 11px;
    }

    /* DASHBOARD */

    .dashboard {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 255px minmax(0,1fr);
    }

    .sidebar {
      position: sticky;
      top: 0;
      height: 100vh;
      padding: 23px 16px;
      background: #101010;
      border-left: 1px solid var(--line);
      overflow-y: auto;
      z-index: 20;
    }

    .side-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 5px 9px 25px;
      border-bottom: 1px solid var(--line);
    }

    .side-brand .brand-mark {
      width: 42px;
      height: 42px;
      margin: 0;
      font-size: 23px;
      border-radius: 9px;
    }

    .side-brand strong {
      display: block;
      font: 900 20px "Space Grotesk", sans-serif;
      letter-spacing: 3px;
    }

    .side-brand small {
      color: var(--muted);
      font-size: 9px;
      letter-spacing: 2px;
    }

    .side-label {
      color: #666;
      font-size: 10px;
      font-weight: 800;
      padding: 22px 12px 9px;
      letter-spacing: 1px;
    }

    .side-nav {
      display: grid;
      gap: 5px;
    }

    .nav-item {
      width: 100%;
      min-height: 44px;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0 13px;
      border: 1px solid transparent;
      border-radius: 10px;
      color: #aaa;
      background: transparent;
      text-align: right;
      font-size: 13px;
      transition: .2s;
    }

    .nav-item:hover {
      color: white;
      background: #1b1b1b;
    }

    .nav-item.active {
      color: white;
      background: rgba(230,57,57,.12);
      border-color: rgba(230,57,57,.2);
    }

    .nav-icon {
      width: 21px;
      text-align: center;
      font-size: 17px;
    }

    .sidebar-bottom {
      margin-top: 30px;
      padding-top: 17px;
      border-top: 1px solid var(--line);
    }

    .sidebar-bottom button {
      width: 100%;
      color: #ff7777;
      background: transparent;
      border: 1px solid rgba(230,57,57,.2);
      border-radius: 10px;
      min-height: 43px;
      font-size: 12px;
    }

    .main {
      min-width: 0;
      padding: 25px clamp(15px,3vw,38px) 50px;
    }

    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
      margin-bottom: 30px;
    }

    .topbar h1 {
      font-size: clamp(20px,3vw,27px);
      margin: 0;
      font-weight: 900;
    }

    .topbar p {
      color: var(--muted);
      font-size: 12px;
      margin: 3px 0 0;
    }

    .admin-profile {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 13px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
    }

    .admin-avatar {
      width: 34px;
      height: 34px;
      display: grid;
      place-items: center;
      background: #292929;
      border-radius: 50%;
    }

    .admin-profile strong {
      display: block;
      font-size: 11px;
    }

    .admin-profile small {
      display: block;
      color: var(--green);
      font-size: 9px;
    }

    .page-section { display: none; }
    .page-section.active { display: block; animation: enter .35s ease both; }

    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
    }

    .section-heading h2 {
      margin: 0;
      font-size: 19px;
      font-weight: 900;
    }

    .section-heading p {
      margin: 3px 0 0;
      color: var(--muted);
      font-size: 11px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4,minmax(0,1fr));
      gap: 14px;
      margin-bottom: 25px;
    }

    .stat-card {
      min-width: 0;
      padding: 19px;
      background: linear-gradient(145deg,#171717,#101010);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      position: relative;
      overflow: hidden;
    }

    .stat-card::after {
      content: "";
      position: absolute;
      width: 75px;
      height: 75px;
      border-radius: 50%;
      background: rgba(230,57,57,.07);
      left: -25px;
      top: -25px;
    }

    .stat-label {
      color: var(--muted);
      font-size: 11px;
    }

    .stat-value {
      font: 700 27px "Space Grotesk",sans-serif;
      margin-top: 9px;
    }

    .stat-icon {
      font-size: 19px;
      margin-bottom: 9px;
    }

    .content-card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 20px;
      margin-bottom: 18px;
      min-width: 0;
    }

    .content-card h3 {
      font-size: 14px;
      margin: 0 0 16px;
    }

    .table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 580px;
      text-align: right;
    }

    th, td {
      padding: 13px 11px;
      border-bottom: 1px solid var(--line);
      font-size: 11px;
      white-space: nowrap;
    }

    th {
      color: #888;
      font-weight: 700;
    }

    td { color: #ddd; }

    .status {
      display: inline-flex;
      padding: 4px 9px;
      border-radius: 30px;
      font-size: 10px;
      background: rgba(85,201,138,.1);
      color: var(--green);
    }

    .status.off {
      color: #ff8585;
      background: rgba(230,57,57,.1);
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 16px;
    }

    .toolbar input,
    .toolbar select {
      min-height: 43px;
      padding: 0 13px;
      color: white;
      background: #090909;
      border: 1px solid var(--line);
      border-radius: 10px;
      outline: none;
      min-width: 170px;
    }

    .secondary-btn {
      min-height: 43px;
      padding: 0 16px;
      border: 1px solid var(--line);
      border-radius: 10px;
      color: white;
      background: #202020;
      font-size: 12px;
      font-weight: 700;
    }

    .secondary-btn:hover { border-color: var(--red); }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 0 15px;
    }

    .form-grid .full { grid-column: 1/-1; }

    .check-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 10px 0 17px;
      color: #ccc;
      font-size: 12px;
    }

    .check-row input {
      accent-color: var(--red);
      width: 17px;
      height: 17px;
    }

    .empty-admin {
      padding: 35px 15px;
      text-align: center;
      color: var(--muted);
      font-size: 12px;
    }

    .admin-note {
      padding: 13px 15px;
      border: 1px solid rgba(230,57,57,.2);
      background: rgba(230,57,57,.06);
      color: #d7a1a1;
      border-radius: 12px;
      font-size: 11px;
      line-height: 1.8;
      margin-bottom: 18px;
    }

    .toast {
      position: fixed;
      bottom: 22px;
      left: 22px;
      z-index: 100;
      padding: 12px 18px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: #202020;
      color: white;
      font-size: 12px;
      opacity: 0;
      transform: translateY(15px);
      pointer-events: none;
      transition: .25s;
    }

    .toast.show {
      opacity: 1;
      transform: translateY(0);
    }

    .mobile-menu {
      display: none;
      width: 42px;
      height: 42px;
      color: white;
      background: var(--panel2);
      border: 1px solid var(--line);
      border-radius: 10px;
    }

    .mobile-overlay {
      display: none;
    }

    @keyframes enter {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @media(max-width:1050px) {
      .stats-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
    }

    @media(max-width:760px) {
      .dashboard { display: block; }

      .sidebar {
        position: fixed;
        right: 0;
        top: 0;
        width: 270px;
        transform: translateX(110%);
        transition: .3s;
        box-shadow: -20px 0 60px #0008;
      }

      .sidebar.open { transform: translateX(0); }

      .mobile-overlay {
        position: fixed;
        inset: 0;
        background: #0009;
        z-index: 19;
      }

      .mobile-overlay.show { display: block; }

      .mobile-menu { display: grid; place-items: center; }

      .topbar { justify-content: flex-start; }
      .topbar-title { flex: 1; }
      .admin-profile { padding: 6px; }
      .admin-profile > div:last-child { display: none; }

      .main { padding: 17px 13px 40px; }
      .content-card { padding: 14px; }
      .form-grid { grid-template-columns: 1fr; }
      .form-grid .full { grid-column: auto; }
    }

    @media(max-width:420px) {
      .login-card { padding: 25px 19px; }
      .stats-grid { gap: 9px; }
      .stat-card { padding: 13px; }
      .stat-value { font-size: 22px; }
    }
  </style>
</head>

<body>

  <!-- LOGIN SCREEN -->
  <section class="login-screen" id="loginScreen">
    <div class="login-card">
      <div class="login-brand">
        <div class="brand-mark">V</div>
        <div class="brand-name">VIBEZ</div>
        <div class="brand-sub">CONTROL CENTER</div>
      </div>

      <h1 class="login-title">تسجيل دخول الإدارة</h1>
      <p class="login-desc">سجّل الدخول للوصول إلى لوحة تحكم المتجر.</p>

      <form id="adminLoginForm">
        <div class="field">
          <label for="adminEmail">البريد الإلكتروني</label>
          <input
            id="adminEmail"
            type="email"
            autocomplete="username"
            placeholder="admin@example.com"
            required
          >
        </div>

        <div class="field">
          <label for="adminPassword">كلمة المرور</label>
          <input
            id="adminPassword"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••••"
            required
          >
        </div>

        <button class="primary-btn login-submit" id="loginSubmit" type="submit">
          تسجيل الدخول
        </button>

        <div class="login-error hidden" id="loginError" role="alert"></div>
      </form>

      <div class="login-foot">
        VIBEZ STORE · PRIVATE ADMIN ACCESS
      </div>
    </div>
  </section>

  <!-- DASHBOARD -->
  <div class="dashboard hidden" id="adminDashboard">

    <aside class="sidebar" id="adminSidebar">
      <div class="side-brand">
        <div class="brand-mark">V</div>
        <div>
          <strong>VIBEZ</strong>
          <small>ADMIN CONTROL</small>
        </div>
      </div>

      <div class="side-label">MAIN MENU</div>

      <nav class="side-nav" id="adminNavigation">
        <button class="nav-item active" data-page="overview">
          <span class="nav-icon">▦</span> نظرة عامة
        </button>

        <button class="nav-item" data-page="products">
          <span class="nav-icon">◈</span> المنتجات
        </button>

        <button class="nav-item" data-page="categories">
          <span class="nav-icon">▤</span> التصنيفات
        </button>

        <button class="nav-item" data-page="banners">
          <span class="nav-icon">▣</span> البنرات والعروض
        </button>

        <button class="nav-item" data-page="orders">
          <span class="nav-icon">▧</span> الطلبات
        </button>
      </nav>

      <div class="side-label">STORE MANAGEMENT</div>

      <nav class="side-nav">
        <button class="nav-item" data-page="payments">
          <span class="nav-icon">◉</span> الدفع والتحويل
        </button>

        <button class="nav-item" data-page="shipping">
          <span class="nav-icon">⇄</span> الشحن والتوصيل
        </button>

        <button class="nav-item" data-page="social">
          <span class="nav-icon">◎</span> التواصل والمنصات
        </button>

        <button class="nav-item" data-page="settings">
          <span class="nav-icon">⚙</span> إعدادات المتجر
        </button>
      </nav>

      <div class="sidebar-bottom">
        <button id="logoutBtn" type="button">↪ تسجيل الخروج</button>
      </div>
    </aside>

    <div class="mobile-overlay" id="mobileOverlay"></div>

    <main class="main">
      <header class="topbar">
        <button class="mobile-menu" id="mobileMenuBtn" type="button" aria-label="فتح القائمة">☰</button>

        <div class="topbar-title">
          <h1 id="pageTitle">نظرة عامة</h1>
          <p id="pageSubtitle">مرحبًا بك في مركز تحكم VIBEZ.</p>
        </div>

        <div class="admin-profile">
          <div class="admin-avatar">V</div>
          <div>
            <strong>VIBEZ ADMIN</strong>
            <small>● حساب الإدارة</small>
          </div>
        </div>
      </header>

      <!-- OVERVIEW -->
      <section class="page-section active" id="page-overview">
        <div class="section-heading">
          <div>
            <h2>نظرة عامة</h2>
            <p>ملخص بيانات المتجر.</p>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">◈</div>
            <div class="stat-label">إجمالي المنتجات</div>
            <div class="stat-value" id="statProducts">—</div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">▤</div>
            <div class="stat-label">التصنيفات</div>
            <div class="stat-value" id="statCategories">—</div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">▣</div>
            <div class="stat-label">البنرات</div>
            <div class="stat-value" id="statBanners">—</div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">↗</div>
            <div class="stat-label">حالة الاتصال</div>
            <div class="stat-value" style="font-size:17px">Firebase</div>
          </div>
        </div>

        <div class="content-card">
          <h3>آخر المنتجات المضافة</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>التصنيف</th>
                  <th>السعر</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody id="overviewProducts">
                <tr><td colspan="4" class="empty-admin">سيتم تحميل البيانات بعد ربط لوحة الإدارة.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- PRODUCTS -->
      <section class="page-section" id="page-products">
        <div class="section-heading">
          <div>
            <h2>إدارة المنتجات</h2>
            <p>إضافة المنتجات وتعديل بياناتها والتحكم في ظهورها.</p>
          </div>
          <button class="primary-btn" id="newProductBtn" type="button">+ منتج جديد</button>
        </div>

        <div class="content-card hidden" id="productEditor">
          <h3 id="productEditorTitle">إضافة منتج جديد</h3>

          <form id="productForm">
            <input type="hidden" id="productId">

            <div class="form-grid">
              <div class="field">
                <label for="productName">اسم المنتج</label>
                <input id="productName" required placeholder="VIBEZ Essential Hoodie">
              </div>

              <div class="field">
                <label for="productCategory">التصنيف</label>
                <select id="productCategory" required>
                  <option value="hoodies">Hoodies</option>
                  <option value="tshirts">T-Shirts</option>
                  <option value="sweatshirts">Sweatshirts</option>
                  <option value="pants">Pants</option>
                  <option value="accessories">Accessories</option>
                </select>
              </div>

              <div class="field">
                <label for="productPrice">السعر بالجنيه</label>
                <input id="productPrice" type="number" min="0" step="0.01" required>
              </div>

              <div class="field">
                <label for="productOriginalPrice">السعر قبل الخصم</label>
                <input id="productOriginalPrice" type="number" min="0" step="0.01">
              </div>

              <div class="field full">
                <label for="productDescription">وصف المنتج</label>
                <textarea id="productDescription" placeholder="اكتب وصف المنتج..."></textarea>
              </div>

              <div class="field full">
                <label for="productImage">رابط صورة المنتج</label>
                <input id="productImage" type="url" placeholder="https://example.com/image.jpg">
              </div>

              <div class="field">
                <label for="productBadge">شارة المنتج</label>
                <input id="productBadge" placeholder="BEST SELLER / NEW">
              </div>

              <div class="field">
                <label for="productSort">ترتيب الظهور</label>
                <input id="productSort" type="number" value="0">
              </div>

              <div class="field">
                <label for="productPayment">طريقة الدفع لهذا المنتج</label>
                <select id="productPayment">
                  <option value="both">الدفع عند الاستلام أو التحويل</option>
                  <option value="cod">الدفع عند الاستلام فقط</option>
                  <option value="transfer">التحويل المسبق فقط</option>
                </select>
              </div>
            </div>

            <label class="check-row">
              <input id="productActive" type="checkbox" checked>
              المنتج ظاهر في المتجر
            </label>

            <label class="check-row">
              <input id="productFeatured" type="checkbox">
              منتج مميز
            </label>

            <button class="primary-btn" type="submit" id="saveProductBtn">حفظ المنتج</button>
            <button class="secondary-btn" type="button" id="cancelProductBtn">إلغاء</button>
          </form>
        </div>

        <div class="content-card">
          <div class="toolbar">
            <input id="productSearch" type="search" placeholder="ابحث عن منتج...">
            <select id="productStatusFilter">
              <option value="all">كل المنتجات</option>
              <option value="active">المنتجات الظاهرة</option>
              <option value="inactive">المنتجات المخفية</option>
            </select>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>التصنيف</th>
                  <th>السعر</th>
                  <th>الدفع</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody id="productsTable">
                <tr><td colspan="6" class="empty-admin">في انتظار تحميل المنتجات.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- CATEGORIES -->
      <section class="page-section" id="page-categories">
        <div class="section-heading">
          <div>
            <h2>التصنيفات</h2>
            <p>إدارة أقسام المتجر.</p>
          </div>
          <button class="primary-btn" id="newCategoryBtn" type="button">+ تصنيف جديد</button>
        </div>

        <div class="content-card hidden" id="categoryEditor">
          <h3>بيانات التصنيف</h3>
          <form id="categoryForm">
            <input type="hidden" id="categoryId">

            <div class="form-grid">
              <div class="field">
                <label for="categoryName">اسم التصنيف</label>
                <input id="categoryName" required>
              </div>

              <div class="field">
                <label for="categorySlug">معرّف التصنيف بالإنجليزية</label>
                <input id="categorySlug" required placeholder="hoodies">
              </div>

              <div class="field full">
                <label for="categoryImage">رابط صورة التصنيف</label>
                <input id="categoryImage" type="url">
              </div>
            </div>

            <button class="primary-btn" type="submit">حفظ التصنيف</button>
            <button class="secondary-btn" type="button" id="cancelCategoryBtn">إلغاء</button>
          </form>
        </div>

        <div class="content-card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>اسم التصنيف</th>
                  <th>المعرّف</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody id="categoriesTable">
                <tr><td colspan="3" class="empty-admin">في انتظار تحميل التصنيفات.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- BANNERS -->
      <section class="page-section" id="page-banners">
        <div class="section-heading">
          <div>
            <h2>البنرات والعروض</h2>
            <p>التحكم في صور الحملات والعروض الظاهرة بالمتجر.</p>
          </div>
          <button class="primary-btn" id="newBannerBtn" type="button">+ بانر جديد</button>
        </div>

        <div class="content-card hidden" id="bannerEditor">
          <h3>بيانات البانر</h3>

          <form id="bannerForm">
            <input type="hidden" id="bannerId">

            <div class="form-grid">
              <div class="field">
                <label for="bannerTitle">عنوان البانر</label>
                <input id="bannerTitle" required>
              </div>

              <div class="field">
                <label for="bannerSubtitle">النص الفرعي</label>
                <input id="bannerSubtitle">
              </div>

              <div class="field full">
                <label for="bannerImage">رابط صورة البانر</label>
                <input id="bannerImage" type="url" required>
              </div>

              <div class="field">
                <label for="bannerLink">رابط الوجهة</label>
                <input id="bannerLink" type="text" placeholder="shop.html">
              </div>

              <div class="field">
                <label for="bannerOrder">ترتيب البانر</label>
                <input id="bannerOrder" type="number" value="0">
              </div>
            </div>

            <label class="check-row">
              <input id="bannerActive" type="checkbox" checked>
              البانر نشط
            </label>

            <button class="primary-btn" type="submit">حفظ البانر</button>
            <button class="secondary-btn" type="button" id="cancelBannerBtn">إلغاء</button>
          </form>
        </div>

        <div class="content-card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العنوان</th>
                  <th>الصورة</th>
                  <th>الترتيب</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody id="bannersTable">
                <tr><td colspan="5" class="empty-admin">في انتظار تحميل البنرات.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- ORDERS -->
      <section class="page-section" id="page-orders">
        <div class="section-heading">
          <div>
            <h2>الطلبات</h2>
            <p>قسم جاهز للربط بنظام تسجيل الطلبات عند تفعيله.</p>
          </div>
        </div>

        <div class="admin-note">
          في السيناريو الحالي للمتجر، إتمام الطلب يتم عبر رسالة WhatsApp ولا يتم حفظ الطلبات تلقائيًا في Firestore. لذلك لن تظهر طلبات هنا حتى نبني نظام تسجيل الطلبات ونربطه بقاعدة البيانات.
        </div>

        <div class="content-card">
          <div class="empty-admin">لا يوجد مصدر طلبات متصل حاليًا.</div>
        </div>
      </section>

      <!-- PAYMENTS -->
      <section class="page-section" id="page-payments">
        <div class="section-heading">
          <div>
            <h2>الدفع والتحويل</h2>
            <p>إعداد وسائل الدفع وتفاصيل التحويل التي تظهر للعميل.</p>
          </div>
        </div>

        <div class="content-card">
          <form id="paymentForm">
            <div class="field">
              <label for="paymentMethods">وسائل الدفع المتاحة</label>
              <textarea id="paymentMethods" placeholder="اكتب وسائل الدفع المتاحة..."></textarea>
            </div>

            <div class="field">
              <label for="transferDetails">تفاصيل التحويل البنكي أو المحفظة</label>
              <textarea id="transferDetails" placeholder="اسم المستلم، وسيلة التحويل، التفاصيل التي تريد عرضها للعميل..."></textarea>
            </div>

            <div class="field">
              <label for="paymentInstructions">تعليمات الدفع للعميل</label>
              <textarea id="paymentInstructions" placeholder="اكتب تعليمات إتمام الدفع..."></textarea>
            </div>

            <button class="primary-btn" type="submit">حفظ إعدادات الدفع</button>
          </form>
        </div>
      </section>

      <!-- SHIPPING -->
      <section class="page-section" id="page-shipping">
        <div class="section-heading">
          <div>
            <h2>الشحن والتوصيل</h2>
            <p>إعداد رسوم الشحن والتعليمات.</p>
          </div>
        </div>

        <div class="content-card">
          <form id="shippingForm">
            <div class="form-grid">
              <div class="field">
                <label for="shippingFee">رسوم الشحن بالجنيه</label>
                <input id="shippingFee" type="number" min="0" step="0.01" required>
              </div>

              <div class="field">
                <label for="freeShippingLimit">حد الشحن المجاني (اختياري)</label>
                <input id="freeShippingLimit" type="number" min="0" step="0.01">
              </div>

              <div class="field full">
                <label for="shippingNote">ملاحظات التوصيل</label>
                <textarea id="shippingNote" placeholder="مدة التوصيل أو تعليمات إضافية..."></textarea>
              </div>
            </div>

            <button class="primary-btn" type="submit">حفظ إعدادات الشحن</button>
          </form>
        </div>
      </section>

      <!-- SOCIAL -->
      <section class="page-section" id="page-social">
        <div class="section-heading">
          <div>
            <h2>التواصل والمنصات</h2>
            <p>روابط حسابات VIBEZ الرسمية.</p>
          </div>
        </div>

        <div class="content-card">
          <form id="socialForm">
            <div class="form-grid">
              <div class="field">
                <label for="socialWhatsapp">WhatsApp</label>
                <input id="socialWhatsapp" type="url" placeholder="https://wa.me/...">
              </div>

              <div class="field">
                <label for="socialInstagram">Instagram</label>
                <input id="socialInstagram" type="url">
              </div>

              <div class="field">
                <label for="socialTiktok">TikTok</label>
                <input id="socialTiktok" type="url">
              </div>

              <div class="field">
                <label for="socialFacebook">Facebook</label>
                <input id="socialFacebook" type="url">
              </div>

              <div class="field">
                <label for="socialYoutube">YouTube</label>
                <input id="socialYoutube" type="url">
              </div>
            </div>

            <button class="primary-btn" type="submit">حفظ روابط التواصل</button>
          </form>
        </div>
      </section>

      <!-- SETTINGS -->
      <section class="page-section" id="page-settings">
        <div class="section-heading">
          <div>
            <h2>إعدادات المتجر</h2>
            <p>البيانات العامة وهوية المتجر.</p>
          </div>
        </div>

        <div class="content-card">
          <form id="settingsForm">
            <div class="form-grid">
              <div class="field">
                <label for="storeName">اسم المتجر</label>
                <input id="storeName" value="VIBEZ">
              </div>

              <div class="field">
                <label for="storeEmail">البريد الإلكتروني للتواصل</label>
                <input id="storeEmail" type="email">
              </div>

              <div class="field">
                <label for="storePhone">رقم الهاتف</label>
                <input id="storePhone" type="tel">
              </div>

              <div class="field">
                <label for="storeCurrency">العملة</label>
                <select id="storeCurrency">
                  <option value="EGP">EGP — جنيه مصري</option>
                </select>
              </div>

              <div class="field full">
                <label for="storeAnnouncement">شريط الإعلان أعلى الموقع</label>
                <input id="storeAnnouncement" placeholder="FREE SHIPPING ON ORDERS OVER ...">
              </div>

              <div class="field full">
                <label for="storeLogo">رابط شعار المتجر</label>
                <input id="storeLogo" type="url">
              </div>
            </div>

            <button class="primary-btn" type="submit">حفظ إعدادات المتجر</button>
          </form>
        </div>
      </section>

    </main>
  </div>

  <div class="toast" id="adminToast" role="status"></div>

  <script type="module" src="js/admin.js"></script>
</body>
</html>
