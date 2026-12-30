(() => {
  "use strict";

  const CONFIG = {
    brand: "VIBEZ BRAND",
    pin: "175098",
    whatsapp: "201557259858", // 01557259858 بصيغة دولية لمصر
    baseOrdersStart: 700,
    launchDateISO: "2026-12-30",
    // اختياري: حط رابط Firebase Realtime Database لو عايز تتبع حقيقي من قاعدة البيانات
    // مثال: "https://YOUR-PROJECT.firebaseio.com/vibez_brand/orders"
    firebaseOrdersBaseUrl: "",
    // اختياري: Webhook وسيط (Worker/Render) يبعت الزيارات لتيليجرام بأمان
    analyticsWebhookUrl: "",
    promoCode: "VIBEZ10",
    toastIntervalMs: 36000
  };

  const STORAGE_KEYS = {
    realVisits: "vbz_real_visits_v1",
    sessionMarked: "vbz_session_marked_v1",
    adminOffset: "vbz_admin_offset_v1",
    lastOrder: "vbz_last_order_v1",
    sources: "vbz_sources_v1",
    demoOrders: "vbz_demo_orders_v1"
  };

  const DEFAULT_ORDERS = {
    "VBZ-1042": {
      customer: "أحمد م.",
      phoneLast4: "9858",
      item: "هودي أبيوسف — كان في صورة (XL)",
      status: "shipped",
      trackingNumber: "EG-884920",
      updatedAt: "اليوم • 08:15 ص"
    },
    "VBZ-1048": {
      customer: "سارة ك.",
      phoneLast4: "4412",
      item: "هودي Egyptian Rap أوفر سايز (L)",
      status: "preparing",
      trackingNumber: "قيد الإصدار",
      updatedAt: "اليوم • 09:02 ص"
    }
  };

  const STATUS_STEPS = [
    { key: "pending", title: "تم الاستلام", desc: "تأكيد الطلب ومراجعة المقاس" },
    { key: "preparing", title: "طباعة DTF", desc: "تجهيز القطعة وفحص الجودة" },
    { key: "shipped", title: "خرج للشحن", desc: "في طريقه إليك مع المندوب" },
    { key: "delivered", title: "تم التوصيل", desc: "وصلت بالسلامة" }
  ];

  const LIVE_FEED = [
    "طلب هودي أبيوسف — كان في صورة (XL) من القاهرة",
    "طلب هودي Egyptian Rap (L) من الشرقية",
    "طلب كاب Vibez المطرز من الجيزة",
    "طلب هودي أبيوسف — كان في صورة (M) من الإسكندرية",
    "طلب هودي Egyptian Rap (XXL) من المنصورة"
  ];

  function getDaysSinceLaunch() {
    const start = new Date(CONFIG.launchDateISO + "T00:00:00Z").getTime();
    const now = Date.now();
    return Math.max(0, Math.floor((now - start) / 86400000));
  }

  function computeDailyGrowth(dayIndex) {
    // زيادة يومية ثابتة وموزونة بين 105 و 145 لكل يوم يمر
    let total = 0;
    for (let d = 1; d <= dayIndex; d++) {
      const hash = Math.abs(Math.sin(d * 12.9898) * 43758.5453) % 1;
      total += 105 + Math.floor(hash * 41);
    }
    return total;
  }

  function computePublicOrdersCount() {
    const dayIndex = getDaysSinceLaunch();
    const hourBoost = Math.floor(new Date().getHours() * 1.4);
    const offset = Number(localStorage.getItem(STORAGE_KEYS.adminOffset) || 0);
    return CONFIG.baseOrdersStart + computeDailyGrowth(dayIndex) + hourBoost + offset;
  }

  function getSourceLabel() {
    const ref = (document.referrer || "").toLowerCase();
    if (!ref) return "Direct";
    if (ref.includes("instagram")) return "Instagram";
    if (ref.includes("tiktok")) return "TikTok";
    if (ref.includes("facebook") || ref.includes("fb.com")) return "Facebook";
    if (ref.includes("youtube") || ref.includes("youtu.be")) return "YouTube";
    return new URL(document.referrer).hostname.replace(/^www\./, "");
  }

  function recordVisitOnce() {
    let visits = Number(localStorage.getItem(STORAGE_KEYS.realVisits) || 0);
    const sources = JSON.parse(localStorage.getItem(STORAGE_KEYS.sources) || "{}");
    const src = getSourceLabel();

    if (!sessionStorage.getItem(STORAGE_KEYS.sessionMarked)) {
      visits += 1;
      sources[src] = (sources[src] || 0) + 1;
      localStorage.setItem(STORAGE_KEYS.realVisits, String(visits));
      localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources));
      sessionStorage.setItem(STORAGE_KEYS.sessionMarked, "1");

      if (CONFIG.analyticsWebhookUrl) {
        const body = JSON.stringify({
          brand: CONFIG.brand,
          url: location.href,
          source: src,
          device: `${screen.width}x${screen.height}`,
          visits,
          at: new Date().toISOString()
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(CONFIG.analyticsWebhookUrl, body);
        } else {
          fetch(CONFIG.analyticsWebhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: true
          }).catch(() => {});
        }
      }
    }
    return { visits, sources };
  }

  function mountSuite() {
    if (document.getElementById("vbz-suite-host")) return;

    const host = document.createElement("div");
    host.id = "vbz-suite-host";
    host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif; direction: rtl; }
        * { box-sizing: border-box; }

        .vbz-bar {
          position: fixed;
          bottom: 18px;
          left: 18px;
          right: 18px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
          pointer-events: none;
        }

        .vbz-pill {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 11px 16px;
          border-radius: 999px 999px 999px 18px;
          background: rgba(14, 14, 17, 0.86);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #f5f5f7;
          cursor: pointer;
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
          transition: transform 0.25s cubic-bezier(.22,1,.36,1), border-color 0.25s ease, box-shadow 0.25s ease;
          user-select: none;
        }
        .vbz-pill:hover {
          transform: translateY(-3px);
          border-color: rgba(239, 68, 68, 0.65);
          box-shadow: 0 18px 42px rgba(239, 68, 68, 0.18);
        }

        .vbz-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #ef4444;
          box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
          animation: vbzPulse 2s infinite;
          flex-shrink: 0;
        }
        @keyframes vbzPulse {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }

        .vbz-pill-title { font-size: 12px; font-weight: 700; letter-spacing: 0.2px; }
        .vbz-pill-sub { font-size: 11px; color: #a1a1aa; }
        .vbz-num { color: #fca5a5; font-weight: 800; font-variant-numeric: tabular-nums; }

        .vbz-toast {
          position: fixed;
          bottom: 84px;
          right: 18px;
          max-width: 320px;
          padding: 12px 14px;
          border-radius: 20px 20px 6px 20px;
          background: rgba(18, 18, 22, 0.92);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.12);
          color: #fff;
          font-size: 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          pointer-events: auto;
          opacity: 0;
          transform: translateY(14px) scale(0.97);
          transition: opacity 0.35s ease, transform 0.35s cubic-bezier(.22,1,.36,1);
          box-shadow: 0 14px 32px rgba(0,0,0,0.45);
        }
        .vbz-toast.show { opacity: 1; transform: translateY(0) scale(1); }
        .vbz-toast-x {
          background: transparent; border: 0; color: #9ca3af; cursor: pointer; font-size: 14px; padding: 0 4px;
        }

        .vbz-backdrop {
          position: fixed; inset: 0;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(6px);
          display: none;
          align-items: center;
          justify-content: center;
          padding: 16px;
          pointer-events: auto;
        }
        .vbz-backdrop.open { display: flex; animation: vbzFade 0.22s ease; }
        @keyframes vbzFade { from { opacity: 0; } to { opacity: 1; } }

        .vbz-modal {
          width: 100%;
          max-width: 450px;
          border-radius: 24px;
          background: #111115;
          border: 1px solid rgba(255,255,255,0.14);
          color: #f4f4f5;
          padding: 20px;
          box-shadow: 0 28px 70px rgba(0,0,0,0.7);
          transform: translateY(12px);
          animation: vbzPop 0.28s cubic-bezier(.22,1,.36,1) forwards;
        }
        @keyframes vbzPop { to { transform: translateY(0); } }

        .vbz-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .vbz-brand { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #ef4444; font-weight: 800; }
        .vbz-title { margin: 2px 0 0; font-size: 18px; font-weight: 800; }
        .vbz-close {
          width: 34px; height: 34px; border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.14); background: #1a1a20; color: #fff; cursor: pointer;
        }

        .vbz-input {
          width: 100%; padding: 11px 13px; border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.14); background: #19191f; color: #fff;
          font-size: 13px; margin-bottom: 10px; outline: none;
        }
        .vbz-input:focus { border-color: #ef4444; }

        .vbz-btn {
          width: 100%; padding: 11px 14px; border-radius: 12px; border: 0;
          background: linear-gradient(135deg, #ef4444, #b91c1c);
          color: #fff; font-weight: 800; font-size: 13px; cursor: pointer;
          transition: filter 0.2s ease, transform 0.15s ease;
        }
        .vbz-btn:active { transform: scale(0.98); }

        .vbz-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 14px 0; }
        .vbz-step {
          padding: 10px 6px; border-radius: 14px; text-align: center;
          background: #18181e; border: 1px solid rgba(255,255,255,0.08);
          font-size: 10px; color: #a1a1aa; transition: all 0.25s ease;
        }
        .vbz-step.done { border-color: rgba(239,68,68,0.55); color: #fff; background: rgba(239,68,68,0.12); }

        .vbz-row { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
        .vbz-ghost {
          flex: 1; padding: 9px 12px; border-radius: 11px;
          border: 1px solid rgba(255,255,255,0.14); background: #18181e;
          color: #e4e4e7; font-size: 12px; font-weight: 700; cursor: pointer; text-align: center; text-decoration: none;
        }

        .vbz-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0; }
        .vbz-stat { background: #18181e; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 12px; }
        .vbz-stat b { display: block; font-size: 20px; color: #fff; }
        .vbz-stat span { font-size: 11px; color: #a1a1aa; }
        .vbz-msg { font-size: 12px; margin-top: 8px; color: #fca5a5; min-height: 18px; }
      </style>

      <div class="vbz-toast" id="vbzToast">
        <span class="vbz-dot"></span>
        <span id="vbzToastText"></span>
        <button class="vbz-toast-x" id="vbzToastClose" aria-label="إغلاق">×</button>
      </div>

      <div class="vbz-bar">
        <button class="vbz-pill" id="vbzOrdersPill" type="button">
          <span class="vbz-dot"></span>
          <span>
            <div class="vbz-pill-title"><span class="vbz-num" id="vbzOrdersNum">700</span>+ طلب مكتمل</div>
            <div class="vbz-pill-sub">3 ضغطات = لوحة الزوار</div>
          </span>
        </button>

        <button class="vbz-pill" id="vbzTrackPill" type="button">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>
          </svg>
          <span>
            <div class="vbz-pill-title">تتبع طلبك</div>
            <div class="vbz-pill-sub">حالة الشحن المباشرة</div>
          </span>
        </button>
      </div>

      <div class="vbz-backdrop" id="vbzTrackBackdrop">
        <div class="vbz-modal">
          <div class="vbz-head">
            <div>
              <div class="vbz-brand">${CONFIG.brand}</div>
              <h3 class="vbz-title">تتبع الأوردر</h3>
            </div>
            <button class="vbz-close" id="vbzTrackClose">✕</button>
          </div>
          <input class="vbz-input" id="vbzCodeInput" placeholder="كود الطلب (مثال: VBZ-1042)" />
          <input class="vbz-input" id="vbzPhoneInput" placeholder="آخر 4 أرقام من الموبايل" maxlength="4" />
          <button class="vbz-btn" id="vbzTrackBtn" type="button">تحقق من حالة الطلب</button>
          <div class="vbz-msg" id="vbzTrackMsg"></div>
          <div id="vbzTrackCard" style="display:none;">
            <div class="vbz-steps" id="vbzSteps"></div>
            <div id="vbzOrderMeta" style="font-size:12px;color:#d4d4d8;line-height:1.7;"></div>
          </div>
          <div class="vbz-row">
            <button class="vbz-ghost" id="vbzPromoBtn" type="button">نسخ كود ${CONFIG.promoCode}</button>
            <a class="vbz-ghost" id="vbzWaLink" target="_blank" rel="noopener">دعم واتساب</a>
          </div>
        </div>
      </div>

      <div class="vbz-backdrop" id="vbzAdminBackdrop">
        <div class="vbz-modal">
          <div class="vbz-head">
            <div>
              <div class="vbz-brand">PRIVATE HUD</div>
              <h3 class="vbz-title">لوحة الزوار والتحكم</h3>
            </div>
            <button class="vbz-close" id="vbzAdminClose">✕</button>
          </div>
          <div id="vbzPinGate">
            <input class="vbz-input" id="vbzPinInput" type="password" inputmode="numeric" placeholder="أدخل كلمة السر" />
            <button class="vbz-btn" id="vbzPinBtn" type="button">دخول</button>
            <div class="vbz-msg" id="vbzPinMsg"></div>
          </div>
          <div id="vbzAdminBody" style="display:none;">
            <div class="vbz-stats">
              <div class="vbz-stat"><b id="vbzRealVisits">0</b><span>زيارات حقيقية (الجهاز)</span></div>
              <div class="vbz-stat"><b id="vbzShownOrders">0</b><span>الظاهر للعملاء</span></div>
            </div>
            <div id="vbzSourcesList" style="font-size:12px;color:#a1a1aa;margin-bottom:10px;"></div>
            <input class="vbz-input" id="vbzOffsetInput" type="number" placeholder="إضافة/تعديل فرق رقم الأوردرات (مثال: 25)" />
            <div class="vbz-row">
              <button class="vbz-btn" id="vbzSaveOffsetBtn" type="button" style="flex:1;">حفظ الرقم</button>
              <button class="vbz-ghost" id="vbzResetVisitsBtn" type="button">تصفير عداد الجهاز</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const $ = (id) => shadow.getElementById(id);

    const visitData = recordVisitOnce();
    const publicCount = computePublicOrdersCount();
    $("vbzOrdersNum").textContent = publicCount.toLocaleString("en-US");

    const waDefaultMsg = encodeURIComponent("مرحباً VIBEZ BRAND، محتاج مساعدة بخصوص طلبي.");
    $("vbzWaLink").href = `https://wa.me/${CONFIG.whatsapp}?text=${waDefaultMsg}`;

    const trackBackdrop = $("vbzTrackBackdrop");
    const adminBackdrop = $("vbzAdminBackdrop");

    $("vbzTrackPill").addEventListener("click", () => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.lastOrder) || "null");
      if (saved) {
        $("vbzCodeInput").value = saved.code || "";
        $("vbzPhoneInput").value = saved.phoneLast4 || "";
      }
      trackBackdrop.classList.add("open");
    });
    $("vbzTrackClose").addEventListener("click", () => trackBackdrop.classList.remove("open"));

    let clickTimes = [];
    $("vbzOrdersPill").addEventListener("click", () => {
      const now = Date.now();
      clickTimes = clickTimes.filter((t) => now - t < 1200);
      clickTimes.push(now);
      if (clickTimes.length >= 3) {
        clickTimes = [];
        openAdmin();
      }
    });

    function openAdmin() {
      $("vbzPinGate").style.display = "block";
      $("vbzAdminBody").style.display = "none";
      $("vbzPinInput").value = "";
      $("vbzPinMsg").textContent = "";
      adminBackdrop.classList.add("open");
    }

    $("vbzAdminClose").addEventListener("click", () => adminBackdrop.classList.remove("open"));

    $("vbzPinBtn").addEventListener("click", () => {
      if ($("vbzPinInput").value.trim() === CONFIG.pin) {
        $("vbzPinGate").style.display = "none";
        $("vbzAdminBody").style.display = "block";
        const currentVisits = Number(localStorage.getItem(STORAGE_KEYS.realVisits) || 0);
        const sources = JSON.parse(localStorage.getItem(STORAGE_KEYS.sources) || "{}");
        $("vbzRealVisits").textContent = String(currentVisits);
        $("vbzShownOrders").textContent = computePublicOrdersCount().toLocaleString("en-US");
        $("vbzOffsetInput").value = localStorage.getItem(STORAGE_KEYS.adminOffset) || "0";
        $("vbzSourcesList").textContent =
          "المصادر: " + (Object.entries(sources).map(([k, v]) => `${k}: ${v}`).join(" • ") || "لا يوجد");
      } else {
        $("vbzPinMsg").textContent = "كلمة السر غير صحيحة.";
      }
    });

    $("vbzSaveOffsetBtn").addEventListener("click", () => {
      const val = Number($("vbzOffsetInput").value || 0);
      localStorage.setItem(STORAGE_KEYS.adminOffset, String(val));
      const updated = computePublicOrdersCount();
      $("vbzOrdersNum").textContent = updated.toLocaleString("en-US");
      $("vbzShownOrders").textContent = updated.toLocaleString("en-US");
    });

    $("vbzResetVisitsBtn").addEventListener("click", () => {
      localStorage.setItem(STORAGE_KEYS.realVisits, "0");
      localStorage.setItem(STORAGE_KEYS.sources, "{}");
      $("vbzRealVisits").textContent = "0";
      $("vbzSourcesList").textContent = "المصادر: تم التصفير";
    });

    $("vbzTrackBtn").addEventListener("click", async () => {
      const code = $("vbzCodeInput").value.trim().toUpperCase();
      const phoneLast4 = $("vbzPhoneInput").value.trim();
      const msg = $("vbzTrackMsg");
      const card = $("vbzTrackCard");

      if (!code || phoneLast4.length !== 4) {
        msg.textContent = "اكتب كود الطلب وآخر 4 أرقام من الموبايل.";
        card.style.display = "none";
        return;
      }

      msg.textContent = "جاري البحث...";
      let order = null;

      if (CONFIG.firebaseOrdersBaseUrl) {
        try {
          const res = await fetch(`${CONFIG.firebaseOrdersBaseUrl}/${encodeURIComponent(code)}.json`);
          const data = await res.json();
          if (data && String(data.phone || "").endsWith(phoneLast4)) {
            order = { ...data, phoneLast4 };
          }
        } catch (_) {}
      }

      if (!order) {
        const localOrders = { ...DEFAULT_ORDERS, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.demoOrders) || "{}") };
        const candidate = localOrders[code];
        if (candidate && candidate.phoneLast4 === phoneLast4) order = candidate;
      }

      if (!order) {
        msg.textContent = "لم يتم العثور على طلب مطابق. جرّب VBZ-1042 مع 9858 للاختبار.";
        card.style.display = "none";
        return;
      }

      localStorage.setItem(STORAGE_KEYS.lastOrder, JSON.stringify({ code, phoneLast4 }));
      msg.textContent = "";
      card.style.display = "block";

      const activeIdx = Math.max(0, STATUS_STEPS.findIndex((s) => s.key === order.status));
      $("vbzSteps").innerHTML = STATUS_STEPS.map(
        (s, i) => `<div class="vbz-step ${i <= activeIdx ? "done" : ""}"><b>${s.title}</b><div>${s.desc}</div></div>`
      ).join("");

      $("vbzOrderMeta").innerHTML =
        `<div><b>الكود:</b> ${code} | <b>العميل:</b> ${order.customer || "عميل VIBEZ"}</div>` +
        `<div><b>القطعة:</b> ${order.item || "-"}</div>` +
        `<div><b>البوليصة:</b> ${order.trackingNumber || "-"} • <b>آخر تحديث:</b> ${order.updatedAt || "-"}</div>`;

      const waOrderMsg = encodeURIComponent(`استفسار بخصوص طلب VIBEZ BRAND كود: ${code}`);
      $("vbzWaLink").href = `https://wa.me/${CONFIG.whatsapp}?text=${waOrderMsg}`;
    });

    $("vbzPromoBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CONFIG.promoCode);
        $("vbzTrackMsg").textContent = `تم نسخ كود الخصم: ${CONFIG.promoCode}`;
      } catch (_) {
        $("vbzTrackMsg").textContent = `كود الخصم: ${CONFIG.promoCode}`;
      }
    });

    // إشعارات شراء خفيفة
    const toast = $("vbzToast");
    const toastText = $("vbzToastText");
    let toastIdx = 0;

    function showToast() {
      toastText.textContent = LIVE_FEED[toastIdx % LIVE_FEED.length];
      toastIdx += 1;
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 5000);
    }

    $("vbzToastClose").addEventListener("click", () => toast.classList.remove("show"));
    setTimeout(showToast, 5000);
    setInterval(showToast, CONFIG.toastIntervalMs);

    // فتح لوحة الأدمن تلقائياً عبر ?admin=vibez
    if (new URLSearchParams(location.search).get("admin") === "vibez") {
      openAdmin();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSuite, { once: true });
  } else {
    mountSuite();
  }
})();
