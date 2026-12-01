/* ==================================================
   KANZAK — Application Engine | Version 2.0 (Supabase)
   ================================================== */

"use strict";

(() => {

  /* 1. Config */

  const SUPABASE_URL = "https://iybjxntkkchevbxvjarh.supabase.co";
  const SUPABASE_KEY = "sb_publishable__yKF9F2UFDZ_NpmbKb6Wsg_bpTGlz3t"; // مفتاح عام (publishable) وآمن مع RLS
  const WHATSAPP_NUMBER = "249998607716";
  const PHONE = "0998607716";
  const EMAIL_DOMAIN = "kanzak.app"; // الهاتف يتحول إلى بريد داخلي

  const sb = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true }
      })
    : null;

  /* 2. Helpers */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  function normalize(value) {
    return String(value ?? "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d))
      .replace(/\s+/g, " ")
      .trim();
  }

  function toArray(value) {
    if (value === undefined || value === null || value === "") return [];
    return Array.isArray(value) ? value : [value];
  }

  function isEmpty(value) {
    if (value === undefined || value === null) return true;
    if (typeof value === "string") return value.trim() === "";
    if (Array.isArray(value)) return value.every(isEmpty);
    if (typeof value === "object") return Object.values(value).every(isEmpty);
    return false;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 0998607716 -> 249998607716 ؛ يقبل الأرقام العربية
  function normalizePhone(raw) {
    let d = String(raw || "")
      .replace(/[٠-٩]/g, x => AR_DIGITS.indexOf(x))
      .replace(/\D/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    else if (d.startsWith("0")) d = "249" + d.slice(1);
    return d;
  }
  const phoneToEmail = phone => phone + "@" + EMAIL_DOMAIN;

  const BANK = { account: "3465405", name: "هاشم شرف الدين عبدالله" };
  const GENDER_AR = { male: "ذكر", female: "أنثى" };

  const COUNTRIES = [
    { n: "السودان", d: "249", c: ["الخرطوم","أم درمان","بحري","مدني","سنار","الدمازين","كوستي","ربك","الأبيض","نيالا","الفاشر","الجنينة","الضعين","كادقلي","الدلنج","القضارف","كسلا","بورتسودان","عطبرة","شندي","دنقلا"] },
    { n: "مصر", d: "20", c: ["القاهرة","الجيزة","الإسكندرية","أسوان","الأقصر","أسيوط","المنصورة","طنطا","بورسعيد","السويس"] },
    { n: "السعودية", d: "966", c: ["الرياض","جدة","مكة المكرمة","المدينة المنورة","الدمام","الخبر","الطائف","تبوك","أبها","بريدة"] },
    { n: "الإمارات", d: "971", c: ["أبوظبي","دبي","الشارقة","عجمان","العين","رأس الخيمة"] },
    { n: "قطر", d: "974", c: ["الدوحة","الريان","الوكرة"] },
    { n: "الكويت", d: "965", c: ["مدينة الكويت","حولي","الفروانية"] },
    { n: "البحرين", d: "973", c: ["المنامة","المحرق"] },
    { n: "عُمان", d: "968", c: ["مسقط","صلالة","صحار"] },
    { n: "اليمن", d: "967", c: ["صنعاء","عدن","تعز"] },
    { n: "ليبيا", d: "218", c: ["طرابلس","بنغازي","مصراتة","الكفرة"] },
    { n: "تشاد", d: "235", c: ["إنجمينا","أبشي"] },
    { n: "جنوب السودان", d: "211", c: ["جوبا","واو","ملكال"] },
    { n: "إريتريا", d: "291", c: ["أسمرا","مصوع"] },
    { n: "إثيوبيا", d: "251", c: ["أديس أبابا"] },
    { n: "الأردن", d: "962", c: ["عمّان","إربد","الزرقاء"] },
    { n: "العراق", d: "964", c: ["بغداد","البصرة","أربيل"] }
  ];

  // الرقم الدولي = مفتاح الدولة + الرقم بدون الصفر الأول
  function buildPhone(dial, raw) {
    const d = String(raw || "")
      .replace(/[٠-٩]/g, x => AR_DIGITS.indexOf(x))
      .replace(/\D/g, "")
      .replace(/^0+/, "");
    if (!d) return "";
    return d.startsWith(dial) && d.length >= dial.length + 9 ? d : dial + d;
  }

  const daysLeft = iso => Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 864e5));

  /* 3. State */

  const state = {
    currentUser: null,
    profile: null,
    sub: null,
    isAdmin: false,
    pendingCount: 0,
    sections: [],
    branches: [],
    materials: [],
    currentView: "home",
    ready: false,
    currentSection: null,
    branchFilter: "",
    searchQuery: ""
  };

  const views = {
    home: "view-home",
    sections: "view-sections",
    section: "view-materials",
    material: "view-material",
    search: "view-search",
    register: "view-register",
    login: "view-login",
    "verify-phone": "view-verify-phone",
    subscription: "view-subscription",
    contact: "view-contact",
    admin: "view-admin",
    "admin-sections": "view-admin-sections",
    "admin-branches": "view-admin-branches",
    "admin-materials": "view-admin-materials",
    "admin-material-edit": "view-admin-material-edit",
    "admin-users": "view-admin-users",
    "admin-trials": "view-admin-trials",
    "admin-requests": "view-admin-requests",
    "admin-logs": "view-admin-logs"
  };

  const menu = $("#app-menu");
  const menuButton = $("#btn-menu");
  const backButton = $("#btn-back");

  /* 4. Notifications and states */

  let toastTimer;

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }

  function hideStates() {
    $("#state-loading").hidden = true;
    $("#state-error").hidden = true;
    $("#state-empty").hidden = true;
  }

  function hideAllViews() {
    Object.values(views).forEach(id => {
      const node = document.getElementById(id);
      if (node) node.hidden = true;
    });
  }

  function showLoading() {
    hideStates();
    hideAllViews();
    $("#state-loading").hidden = false;
  }

  function showError(message) {
    hideStates();
    hideAllViews();
    $("#state-error-text").textContent = message;
    $("#state-error").hidden = false;
  }

  function showEmpty(message) {
    hideStates();
    hideAllViews();
    $("#state-empty-text").textContent = message;
    $("#state-empty").hidden = false;
  }

  /* 5. Data loading (Supabase) */

  async function fetchAll(table, order) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(table).select("*")
        .order(order).range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    return rows;
  }

  function buildSearchIndex() {
    state.materials.forEach(m => {
      m._names = [m.name_ar, m.name_en, m.chemical_name, ...toArray(m.aliases)]
        .map(normalize).filter(Boolean);
      m._codes = [m.cas, m.inci].map(normalize).filter(Boolean);
    });
  }

  async function loadData() {
    if (!sb) throw new Error("supabase library missing");
    const [sections, branches, materials] = await Promise.all([
      fetchAll("sections", "sort_order"),
      fetchAll("branches", "sort_order"),
      fetchAll("materials_public", "name_ar")   // أسماء فقط، مفتوحة للزوار
    ]);
    state.sections = sections;
    state.branches = branches;
    state.materials = materials;
    buildSearchIndex();
  }

  /* 5b. Session, profile, access */

  async function countPending() {
    const { count } = await sb.from("subscriptions")
      .select("user_id", { count: "exact", head: true }).eq("status", "pending");
    return count || 0;
  }

  async function loadSession() {
    const { data: { session } } = await sb.auth.getSession();
    state.currentUser = session ? session.user : null;
    state.profile = null;
    state.sub = null;
    state.isAdmin = false;
    if (!session) {
      state.sections = []; state.branches = []; state.materials = [];
      return;
    }

    const uid = session.user.id;
    const [p, s] = await Promise.all([
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("subscriptions").select("*").eq("user_id", uid).maybeSingle()
    ]);
    state.profile = p.data;
    state.sub = s.data;
    state.isAdmin = !!p.data && p.data.role === "admin";
    state.pendingCount = state.isAdmin ? await countPending() : 0;
    if (!state.sections.length) await loadData();
  }

  const trialActive = () =>
    !!(state.profile && state.profile.trial_ends_at && new Date(state.profile.trial_ends_at) > Date.now());
  const subActive = () =>
    !!(state.sub && state.sub.status === "active" && state.sub.ends_at && new Date(state.sub.ends_at) > Date.now());
  const hasAccess = () => state.isAdmin || trialActive() || subActive();

  /* 6. Routing */

  function parseRoute() {
    const parts = location.hash
      .replace(/^#\/?/, "")
      .split("/")
      .filter(Boolean)
      .map(part => {
        try { return decodeURIComponent(part); } catch { return part; }
      });

    let page = parts[0] || "home";
    let id = parts[1] || null;

    if (page === "admin" && id) {
      page = "admin-" + id;
      id = parts[2] || null;
    }
    return { page, id };
  }

  function navigate(route) {
    location.hash = "#/" + route;
  }

  const findBranch = id => state.branches.find(b => String(b.id) === String(id));
  const findSection = id => state.sections.find(s => String(s.id) === String(id));
  const findMaterial = id => state.materials.find(m => String(m.id) === String(id));

  function parentRoute() {
    const { page, id } = parseRoute();
    if (page === "material") {
      const m = findMaterial(id);
      const b = m && findBranch(m.branch_id);
      return b ? "section/" + encodeURIComponent(b.section_id) : "home";
    }
    if (page.startsWith("admin-")) return "admin";
    return "home";
  }

  const renderers = {
    home: renderSections,
    sections: renderSections,
    section: renderSection,
    contact: renderContact,
    material: renderMaterial,
    search: renderSearch,
    subscription: renderSubscription,
    admin: renderAdmin,
    "admin-requests": renderAdminRequests,
    "admin-users": renderAdminUsers
  };

  const GUEST_PAGES = ["login", "register", "contact"];
  const LIMITED_PAGES = ["subscription", "contact"];
  let routeToken = 0;

  function renderRoute() {
    if (!state.ready) return;
    let { page, id } = parseRoute();

    if (!views[page]) page = "home";

    if (!state.currentUser && !GUEST_PAGES.includes(page)) {
      page = "login";
      history.replaceState(null, "", "#/login");
    }

    if (state.currentUser && !hasAccess() && !LIMITED_PAGES.includes(page)) {
      page = "subscription";
      history.replaceState(null, "", "#/subscription");
    }

    if (page.startsWith("admin") && !state.isAdmin) {
      page = "login";
      history.replaceState(null, "", "#/login");
    }

    hideStates();
    hideAllViews();

    const token = ++routeToken;
    let out = null;
    try {
      out = renderers[page] ? renderers[page](id) : null;
    } catch (error) {
      console.error(error);
      out = "حدث خطأ أثناء عرض الصفحة.";
    }

    if (out && typeof out.then === "function") {
      showLoading();
      out.then(r => { if (token === routeToken) finishRoute(page, r); })
         .catch(error => {
           console.error(error);
           if (token === routeToken) finishRoute(page, "حدث خطأ أثناء التحميل.");
         });
    } else {
      finishRoute(page, out);
    }
  }

  function finishRoute(page, problem) {
    hideStates();
    hideAllViews();

    if (typeof problem === "string") {
      showEmpty(problem);
    } else {
      document.getElementById(views[page]).hidden = false;
    }

    state.currentView = page;
    const tabOf = { home: "home", sections: "home", section: "home", material: "home",
      search: "search", subscription: "subscription", contact: "contact" };
    $$("#tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tabOf[page]));
    backButton.hidden = page === "home";
    closeMenu();
    updateMenu();
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", renderRoute);

  /* 7. Menu */

  function closeMenu() {
    menu.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
  }

  menuButton.addEventListener("click", event => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    menuButton.setAttribute("aria-expanded", String(!menu.hidden));
  });

  document.addEventListener("click", event => {
    if (!menu.hidden && !menu.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  backButton.addEventListener("click", () => navigate(parentRoute()));

  function updateMenu() {
    const user = !!state.currentUser;
    const full = hasAccess();
    $$("#app-menu a, #app-menu button").forEach(n => {
      const href = n.getAttribute("href");
      if (n.hasAttribute("data-admin-only")) n.hidden = !state.isAdmin;
      else if (n.hasAttribute("data-guest-only")) n.hidden = user;
      else if (n.hasAttribute("data-user-only")) n.hidden = !user;
      else if (!user) n.hidden = href !== "#/contact";
      else n.hidden = !full && !["#/subscription", "#/contact"].includes(href);
    });

    const adm = $("#app-menu a[data-admin-only]");
    if (adm) adm.textContent = "لوحة الإدارة" + (state.pendingCount ? " 🔔 " + state.pendingCount : "");
    const rq = $('.admin-nav a[href="#/admin/requests"]');
    if (rq) rq.textContent = "طلبات الاشتراك" + (state.pendingCount ? " 🔔 " + state.pendingCount : "");

    let shown = 0;
    $$("#tabbar a").forEach(a => {
      const ok = user && (full || ["subscription", "contact"].includes(a.dataset.tab));
      a.hidden = !ok;
      if (ok) shown++;
    });
    $("#tabbar").hidden = !user;
    $("#tabbar").style.gridTemplateColumns = "repeat(" + Math.max(shown, 1) + ", 1fr)";
  }

  /* 8. Cards */

  const SECTION_ICONS = {
    "oils-fats": "🫒", "waxes-emulsifiers": "🕯️", "surfactants": "🧼",
    "emollients-humectants": "💧", "thickeners-stabilizers": "🧪", "actives": "✨",
    "botanical-extracts": "🌿", "preservatives": "🛡️", "solvents-ph": "⚗️",
    "colorants": "🎨", "clays-exfoliants": "🏺", "sunscreens": "☀️",
    "fragrance-flavor": "🌸"
  };

  const sectionIcon = id => {
    const s = findSection(id);
    return (s && s.icon) || SECTION_ICONS[id] || "";
  };

  function createCard(title, description, href, opts = {}) {
    const card = el("a", "card");
    card.href = href;

    const text = el("span", "card-text");
    text.append(el("h3", "", title || ""));
    if (description) text.append(el("p", "", description));
    if (opts.meta) text.append(el("small", "card-meta", opts.meta));

    card.append(
      el("span", "card-icon", opts.icon || "🔹"),
      text,
      el("span", "card-arrow", "‹")
    );
    return card;
  }

  const countMaterialsInBranch = id =>
    state.materials.filter(m => String(m.branch_id) === String(id)).length;

  const countMaterialsInSection = id => {
    const ids = new Set(
      state.branches.filter(b => String(b.section_id) === String(id)).map(b => String(b.id))
    );
    return state.materials.filter(m => ids.has(String(m.branch_id))).length;
  };

  /* 9. Sections */

  function createTile(section) {
    const tile = el("a", "tile");
    tile.href = "#/section/" + encodeURIComponent(section.id);
    const sub = el("p", "tile-sub",
      [section.name_en, countMaterialsInSection(section.id)]
        .filter(v => v !== undefined && v !== null && v !== "").join(" · "));
    sub.dir = "ltr";
    tile.append(el("span", "tile-icon", sectionIcon(section.id) || "🔹"),
                el("h3", "", section.name), sub);
    return tile;
  }

  function renderSections() {
    ["#home-sections-grid", "#sections-grid"].forEach(selector => {
      const container = $(selector);
      container.replaceChildren();
      state.sections.forEach(section => container.appendChild(createTile(section)));
      if (!state.sections.length) {
        container.appendChild(el("p", "muted", "سيتم عرض الأقسام بعد إضافة البيانات."));
      }
    });
  }

  /* 10. Section materials */

  function updateMaterialsList() {
    const sectionId = state.currentSection;
    const container = $("#materials-list");
    container.replaceChildren();

    let items = state.materials.filter(m => {
      const b = findBranch(m.branch_id);
      return b && String(b.section_id) === String(sectionId);
    });

    if (state.branchFilter) {
      items = items.filter(m => String(m.branch_id) === String(state.branchFilter));
    }

    const filter = normalize($("#materials-filter").value);
    if (filter) {
      items = items.filter(m =>
        normalize([m.name_ar, m.name_en, ...toArray(m.aliases)].join(" ")).includes(filter)
      );
    }

    const field = $("#materials-sort").value === "en" ? "name_en" : "name_ar";
    const locale = field === "name_en" ? "en" : "ar";
    items.sort((a, b) => String(a[field] || "").localeCompare(String(b[field] || ""), locale));

    $("#materials-count").textContent = items.length + " مادة";
    const showId = $("#materials-show-ids").checked;

    items.forEach(material => {
      const branch = findBranch(material.branch_id);
      const meta = [branch && branch.name, showId ? "ID: " + material.id : ""]
        .filter(Boolean).join(" · ");
      container.appendChild(createCard(
        material.name_ar,
        material.name_en,
        "#/material/" + encodeURIComponent(material.id),
        { icon: sectionIcon(sectionId) || "🧴", meta }
      ));
    });

    if (!items.length) {
      container.appendChild(el("p", "muted",
        filter ? "لا توجد مواد مطابقة." : "لم تُضف مواد في هذا القسم بعد."));
    }
  }

  function renderBranchChips(sectionId) {
    const box = $("#branch-filter");
    box.replaceChildren();

    const groups = state.branches
      .filter(b => String(b.section_id) === String(sectionId))
      .map(b => ({ branch: b, n: countMaterialsInBranch(b.id) }))
      .filter(g => g.n > 0);

    if (groups.length < 2) {
      state.branchFilter = "";
      box.hidden = true;
      return;
    }

    const add = (id, label) => {
      const active = String(state.branchFilter) === String(id);
      const btn = el("button", "chip-btn" + (active ? " active" : ""), label);
      btn.type = "button";
      btn.addEventListener("click", () => {
        state.branchFilter = id;
        renderBranchChips(sectionId);
        updateMaterialsList();
      });
      box.appendChild(btn);
    };

    add("", "الكل (" + groups.reduce((sum, g) => sum + g.n, 0) + ")");
    groups.forEach(g => add(g.branch.id, g.branch.name + " (" + g.n + ")"));
    box.hidden = false;
  }

  function renderSection(sectionId) {
    const section = findSection(sectionId);
    if (!section) return "القسم غير موجود.";

    if (String(state.currentSection) !== String(sectionId)) {
      $("#materials-filter").value = "";
      state.branchFilter = "";
    }
    state.currentSection = sectionId;
    renderBranchChips(sectionId);

    const icon = sectionIcon(sectionId);
    $("#materials-title").textContent = (icon ? icon + " " : "") + section.name;
    updateMaterialsList();
  }

  $("#materials-filter").addEventListener("input", updateMaterialsList);
  $("#materials-sort").addEventListener("change", updateMaterialsList);
  $("#materials-show-ids").addEventListener("change", updateMaterialsList);

  /* 12. Scientific material file */

  const materialFields = [
    "chemical_name", "aliases", "definition", "botanical_source", "part_used", "extraction", "composition",
    "properties", "functions", "usage_levels", "solubility", "ph",
    "compatibility", "incompatibility", "processing", "storage",
    "safety", "references"
  ];

  function appendText(parent, text, linkify) {
    const value = String(text);
    if (!linkify) {
      parent.append(document.createTextNode(value));
      return;
    }
    value.split(/(https?:\/\/[^\s]+)/g).forEach(part => {
      if (/^https?:\/\//.test(part)) {
        const a = el("a", "", part);
        a.href = part;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        parent.append(a);
      } else if (part) {
        parent.append(document.createTextNode(part));
      }
    });
  }

  function renderValue(body, value, linkify) {
    body.replaceChildren();

    if (Array.isArray(value)) {
      const list = el("ul");
      value.filter(v => !isEmpty(v)).forEach(item => {
        const li = el("li");
        if (item && typeof item === "object") renderValue(li, item, linkify);
        else appendText(li, item, linkify);
        list.appendChild(li);
      });
      body.appendChild(list);
      return;
    }

    if (value && typeof value === "object") {
      const dl = el("dl", "kv");
      Object.entries(value).filter(([, v]) => !isEmpty(v)).forEach(([key, val]) => {
        dl.appendChild(el("dt", "", key));
        const dd = el("dd");
        if (typeof val === "object") renderValue(dd, val, linkify);
        else appendText(dd, val, linkify);
        dl.appendChild(dd);
      });
      body.appendChild(dl);
      return;
    }

    String(value).split(/\n+/).forEach(line => {
      if (!line.trim()) return;
      const p = el("p");
      appendText(p, line, linkify);
      body.appendChild(p);
    });
  }

  const LOCKED_MSG = "الملف العلمي الكامل للمشتركين. سجّل الدخول وابدأ تجربتك المجانية أو اطلب الاشتراك.";

  // الملف الكامل يُجلب من الخادم؛ بدون تجربة/اشتراك يرفض الخادم الطلب (RLS)
  async function renderMaterial(materialId) {
    const base = findMaterial(materialId);
    if (!base) return "المادة غير موجودة.";
    if (!state.currentUser || !hasAccess()) return LOCKED_MSG;

    if (!base._full) {
      const { data, error } = await sb.from("materials").select("*").eq("id", materialId).maybeSingle();
      if (error) throw error;
      if (!data) return LOCKED_MSG;
      base._full = data;
    }
    const material = Object.assign({}, base._full, { references: base._full.sources });

    $("#m-name-ar").textContent = material.name_ar || "";
    $("#m-name-en").textContent = material.name_en || "";

    const links = $("#m-sections-links");
    links.replaceChildren();
    const branch = findBranch(material.branch_id);
    const section = branch && findSection(branch.section_id);
    if (section) {
      const a = el("a", "", section.name);
      a.href = "#/section/" + encodeURIComponent(section.id);
      links.appendChild(a);
    }
    if (branch) links.appendChild(el("span", "", branch.name));

    materialFields.forEach(field => {
      const block = $(`[data-field="${field}"]`);
      const body = $(".m-body", block);
      const value = material[field];

      block.hidden = isEmpty(value);
      if (block.hidden) {
        body.replaceChildren();
        return;
      }
      renderValue(body, value, field === "references");
    });

    const facts = $("#m-facts");
    facts.replaceChildren();
    [["CAS", material.cas, true], ["INCI", material.inci, true]]
      .filter(([, v]) => !isEmpty(v))
      .forEach(([label, value, ltr]) => {
        const box = el("div", "fact");
        const val = el("strong", "fact-v", String(value));
        if (ltr) val.dir = "ltr";
        box.append(el("span", "fact-k", label), val);
        facts.appendChild(box);
      });
    facts.hidden = !facts.children.length;
    $("#m-cas-note").hidden = isEmpty(material.cas);
  }

  /* 13. Search */

  function searchMaterials(query) {
    const q = normalize(query);
    if (!q) return [];

    const results = [];
    state.materials.forEach(m => {
      let score = 0;
      if (m._names.some(n => n === q) || m._codes.some(c => c === q)) score = 3;
      else if (m._names.some(n => n.startsWith(q))) score = 2;
      else if (m._names.some(n => n.includes(q)) || m._codes.some(c => c.includes(q))) score = 1;
      if (score) results.push({ material: m, score });
    });

    return results
      .sort((a, b) => b.score - a.score ||
        String(a.material.name_ar).localeCompare(String(b.material.name_ar), "ar"))
      .map(r => r.material);
  }

  function renderSearch(query) {
    state.searchQuery = (query || "").trim();
    $("#search-page-input").value = state.searchQuery;

    const list = $("#search-results");
    const summary = $("#search-summary");
    list.replaceChildren();

    if (!state.searchQuery) {
      summary.textContent = "اكتب اسم المادة أو رقم CAS أو INCI.";
      return;
    }

    const results = searchMaterials(state.searchQuery);

    summary.textContent = results.length
      ? results.length + " نتيجة بحث"
      : "لا توجد نتائج مطابقة.";

    results.forEach(material => {
      const li = el("li");
      const a = el("a", "", [material.name_ar, material.name_en].filter(Boolean).join(" — "));
      a.href = "#/material/" + encodeURIComponent(material.id);
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function submitSearch(value) {
    const q = value.trim();
    navigate(q ? "search/" + encodeURIComponent(q) : "search");
  }

  $("#global-search-form").addEventListener("submit", event => {
    event.preventDefault();
    submitSearch($("#global-search").value);
  });

  $("#search-page-form").addEventListener("submit", event => {
    event.preventDefault();
    submitSearch($("#search-page-input").value);
  });

  /* 14. Accounts (Supabase Auth) */

  function formError(form, message) {
    const box = $(".form-error", form);
    box.textContent = message || "";
    box.hidden = !message;
  }

  function setBusy(form, busy) {
    $$("button[type=submit]", form).forEach(b => { b.disabled = busy; });
  }

  function authMessage(error) {
    const m = String((error && error.message) || "");
    if (/already registered|already been registered/i.test(m)) return "هذا الرقم مسجّل من قبل، سجّل الدخول.";
    if (/invalid login/i.test(m)) return "رقم الهاتف أو كلمة المرور غير صحيحة.";
    if (/database error/i.test(m)) return "تعذر إنشاء الحساب، ربما الرقم مستخدم من قبل.";
    if (/rate limit|too many/i.test(m)) return "محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة.";
    if (/network|fetch/i.test(m)) return "تعذر الاتصال بالخادم، تحقق من الإنترنت.";
    return "حدث خطأ، حاول مرة أخرى.";
  }

  const mkOption = (v, t) => { const o = el("option", "", t); o.value = v; return o; };

  function mkSelect(name, options) {
    const s = el("select");
    s.name = name;
    options.forEach(([v, t]) => s.append(mkOption(v, t)));
    return s;
  }

  function mkInput(name, type, attrs = {}) {
    const i = el("input");
    i.name = name;
    i.type = type;
    Object.entries(attrs).forEach(([k, v]) => i.setAttribute(k, v));
    return i;
  }

  function field(text, ...controls) {
    const l = el("label");
    l.append(document.createTextNode(text), ...controls);
    return l;
  }

  function passField(text, name, autocomplete) {
    const wrap = el("div", "pass-wrap");
    const input = mkInput(name, "password", { autocomplete });
    const eye = el("button", "eye", "👁");
    eye.type = "button";
    eye.setAttribute("aria-label", "إظهار أو إخفاء كلمة المرور");
    eye.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      eye.textContent = show ? "🙈" : "👁";
    });
    wrap.append(input, eye);
    return field(text, wrap);
  }

  function phoneRow() {
    const sel = mkSelect("country", COUNTRIES.map((c, i) => [String(i), c.n + " (+" + c.d + ")"]));
    const num = mkInput("phone", "tel", {
      dir: "ltr", inputmode: "numeric", autocomplete: "tel-national", placeholder: "الرقم بدون الصفر الأول"
    });
    const row = el("div", "phone-row");
    row.append(sel, num);
    return { sel, row };
  }

  function errorBox() {
    const p = el("p", "form-error");
    p.setAttribute("role", "alert");
    p.hidden = true;
    return p;
  }

  function submitButton(text) {
    const b = el("button", "btn", text);
    b.type = "submit";
    return b;
  }

  function buildRegisterForm() {
    const form = $("#form-register");
    const { sel, row } = phoneRow();
    const city = el("select");
    city.name = "city";
    const fillCities = () => {
      city.replaceChildren(mkOption("", "اختر المدينة / السكن"),
        ...COUNTRIES[sel.value].c.concat("أخرى").map(c => mkOption(c, c)));
    };
    sel.addEventListener("change", fillCities);
    fillCities();

    const gender = mkSelect("gender", [["", "اختر الجنس"], ["male", "ذكر"], ["female", "أنثى"]]);
    const login = el("a", "", "لدي حساب بالفعل");
    login.href = "#/login";

    form.replaceChildren(
      field("الاسم الكامل", mkInput("full_name", "text", { autocomplete: "name" })),
      field("الدولة ورقم الهاتف", row),
      field("المدينة / السكن", city),
      field("الجنس", gender),
      passField("كلمة المرور", "password", "new-password"),
      passField("تأكيد كلمة المرور", "password2", "new-password"),
      errorBox(), submitButton("إنشاء الحساب"), login
    );
  }

  function buildLoginForm() {
    const form = $("#form-login");
    const { row } = phoneRow();
    const forgot = el("button", "form-link", "هل نسيت كلمة المرور؟");
    forgot.type = "button";
    forgot.addEventListener("click", () => {
      const msg = "السلام عليكم، نسيت كلمة المرور لحسابي في كنزك.\nرقم الهاتف: " + form.elements.phone.value;
      window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
    const reg = el("a", "", "إنشاء حساب جديد");
    reg.href = "#/register";

    form.replaceChildren(
      field("الدولة ورقم الهاتف", row),
      passField("كلمة المرور", "password", "current-password"),
      errorBox(), submitButton("دخول"), forgot, reg
    );
  }

  const notifyAdmin = () => {
    if (state.isAdmin && state.pendingCount)
      showToast("🔔 لديك " + state.pendingCount + " طلب اشتراك بانتظار التفعيل");
  };

  $("#form-register").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const f = form.elements;
    const country = COUNTRIES[f.country.value];
    const fullName = f.full_name.value.trim();
    const phone = buildPhone(country.d, f.phone.value);
    const password = f.password.value;

    if (fullName.length < 3) return formError(form, "اكتب اسمك الكامل.");
    if (phone.length < country.d.length + 7) return formError(form, "رقم الهاتف غير صحيح.");
    if (!f.city.value) return formError(form, "اختر المدينة أو السكن.");
    if (!f.gender.value) return formError(form, "اختر الجنس.");
    if (password.length < 8) return formError(form, "كلمة المرور 8 أحرف على الأقل.");
    if (password !== f.password2.value) return formError(form, "كلمتا المرور غير متطابقتين.");

    formError(form, "");
    setBusy(form, true);
    const { data, error } = await sb.auth.signUp({
      email: phoneToEmail(phone),
      password,
      options: { data: { full_name: fullName, phone, country: country.n, city: f.city.value, gender: f.gender.value } }
    });

    if (error) { setBusy(form, false); return formError(form, authMessage(error)); }
    if (!data.session) { setBusy(form, false); return formError(form, "تم إنشاء الحساب لكن تأكيد البريد ما زال مفعّلاً في Supabase."); }

    await sb.rpc("request_subscription");   // التسجيل = طلب اشتراك تحت المراجعة
    setBusy(form, false);
    form.reset();
    await loadSession();
    showToast("تم التسجيل بنجاح ✅");
    navigate("subscription");
    renderRoute();
  });

  $("#form-login").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const f = form.elements;
    const phone = buildPhone(COUNTRIES[f.country.value].d, f.phone.value);
    const password = f.password.value;

    if (!phone || !password) return formError(form, "اكتب رقم الهاتف وكلمة المرور.");

    formError(form, "");
    setBusy(form, true);
    const { error } = await sb.auth.signInWithPassword({ email: phoneToEmail(phone), password });
    setBusy(form, false);

    if (error) return formError(form, authMessage(error));

    form.reset();
    await loadSession();
    navigate("home");
    renderRoute();
    notifyAdmin();
  });

  $("#form-verify").addEventListener("submit", event => {
    event.preventDefault();
    showToast("التحقق برمز الهاتف غير مستخدم.");
  });
  $("#btn-resend-code").addEventListener("click", () => {
    showToast("التحقق برمز الهاتف غير مستخدم.");
  });

  $("#btn-logout").addEventListener("click", async () => {
    await sb.auth.signOut();
    await loadSession();
    navigate("home");
    renderRoute();
    showToast("تم تسجيل الخروج.");
  });

  /* 15. Subscription */

  function infoRow(label, value, ltr) {
    const row = el("div", "kvrow");
    const v = el("strong", "", value || "—");
    if (ltr) v.dir = "ltr";
    row.append(el("span", "muted", label), v);
    return row;
  }

  function subExtra() {
    let box = $("#sub-extra");
    if (!box) {
      box = el("div");
      box.id = "sub-extra";
      $("#view-subscription").append(box);
    }
    return box;
  }

  function renderSubscription() {
    ["#sub-trial", "#sub-trial-ended", "#sub-request", "#sub-request-status", "#sub-expired"]
      .forEach(i => { $(i).hidden = true; });
    const extra = subExtra();
    extra.replaceChildren();
    $("#sub-remaining").textContent = "";

    if (!state.currentUser) {
      $("#sub-status-title").textContent = "زائر";
      $("#sub-status-text").textContent = "سجّل الدخول أولاً لمعرفة حالة اشتراكك.";
      return;
    }

    const p = state.profile || {};
    const sub = state.sub || { status: "none" };
    const active = subActive();
    let title, text;

    if (state.isAdmin) { title = "حساب الإدارة"; text = "وصول كامل."; }
    else if (active) {
      title = "اشتراكك فعّال ✅"; text = "يمكنك تصفح الموسوعة كاملة.";
      $("#sub-remaining").textContent = "المتبقي: " + daysLeft(sub.ends_at) + " يوم";
    }
    else if (sub.status === "pending") {
      title = "تم التسجيل بنجاح ✅";
      text = "حسابك الآن تحت المراجعة. يُفعَّل الاشتراك بعد الدفع وتأكيد الإدارة.";
    }
    else if (sub.status === "rejected") {
      title = "لم يتم تفعيل الاشتراك";
      text = "يمكنك إرسال طلب جديد بعد الدفع أو التواصل مع الإدارة.";
    }
    else {
      title = sub.status === "none" ? "الاشتراك غير فعّال" : "انتهى اشتراكك";
      text = "للمتابعة قم بالدفع ثم أرسل الإشعار للإدارة.";
    }
    $("#sub-status-title").textContent = title;
    $("#sub-status-text").textContent = text;

    const acc = el("div", "info-card");
    acc.append(el("h2", "", "بيانات حسابك"),
      infoRow("الاسم", p.full_name), infoRow("الهاتف", p.phone, true),
      infoRow("الدولة", p.country), infoRow("المدينة", p.city),
      infoRow("الجنس", GENDER_AR[p.gender]));
    extra.append(acc);

    if (state.isAdmin || active) return;

    const pay = el("div", "info-card pay-box");
    const actions = el("div", "contact-actions");
    const copy = el("button", "btn btn-outline", "نسخ رقم الحساب");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(BANK.account); showToast("تم نسخ رقم الحساب"); }
      catch { showToast("رقم الحساب: " + BANK.account); }
    });
    const msg = "السلام عليكم، قمت بتحويل رسوم الاشتراك في كنزك.\nالاسم: " + (p.full_name || "") + "\nالهاتف: " + (p.phone || "");
    const wa = el("a", "btn btn-whatsapp", "💬 إرسال إشعار التحويل");
    wa.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg);
    wa.target = "_blank";
    wa.rel = "noopener";
    actions.append(wa, copy);

    if (sub.status !== "pending") {
      const req = el("button", "btn", "إرسال طلب الاشتراك");
      req.type = "button";
      req.addEventListener("click", requestSubscription);
      actions.append(req);
    }

    pay.append(el("h2", "", "طريقة الدفع (بنكك)"),
      infoRow("رقم الحساب", BANK.account, true), infoRow("اسم الحساب", BANK.name),
      el("p", "muted", "بعد التحويل أرسل صورة الإشعار عبر واتساب ليتأكد المسؤول من وصول المبلغ ويفعّل اشتراكك."),
      actions);
    extra.append(pay);
  }

  async function requestSubscription() {
    if (!state.currentUser) { navigate("login"); return; }
    const { error } = await sb.rpc("request_subscription");
    if (error) { showToast("تعذر إرسال الطلب، حاول لاحقاً."); return; }
    showToast("تم إرسال طلب الاشتراك ✅");
    await loadSession();
    renderRoute();
  }

  $("#btn-request-sub").addEventListener("click", requestSubscription);
  $("#btn-renew-sub").addEventListener("click", requestSubscription);

  /* 16. Admin (الحماية الفعلية في RLS والدوال) */

  function renderAdmin() {
    const container = $("#admin-stats");
    container.replaceChildren();

    [
      ["الأقسام", state.sections.length],
      ["الفروع", state.branches.length],
      ["المواد", state.materials.length]
    ].forEach(([name, count]) => {
      const card = el("div", "info-card");
      card.append(el("h3", "", name), el("p", "", String(count)));
      container.appendChild(card);
    });
  }

  async function decide(userId, approve) {
    const msg = approve ? "تفعيل الاشتراك لمدة 30 يوماً؟" : "رفض الطلب؟";
    if (!confirm(msg)) return;
    const { error } = await sb.rpc("admin_decide", { p_user: userId, p_approve: approve, p_days: 30 });
    if (error) { showToast("فشلت العملية."); return; }
    showToast(approve ? "تم التفعيل ✅" : "تم الرفض");
    renderRoute();
  }

  async function renderAdminRequests() {
    const list = $("#admin-requests-list");
    list.replaceChildren();
    const { data, error } = await sb.from("subscriptions")
      .select("user_id, requested_at, profiles(full_name, phone, country, city, gender)")
      .eq("status", "pending").order("requested_at");
    if (error) throw error;

    if (!data.length) list.append(el("p", "muted", "لا توجد طلبات معلّقة."));

    data.forEach(r => {
      const p = r.profiles || {};
      const box = el("div");
      const date = r.requested_at ? new Date(r.requested_at).toLocaleDateString("ar") : "";
      const info = el("p", "muted", [p.country, p.city, GENDER_AR[p.gender], date].filter(Boolean).join(" · "));
      const tel = el("p", "muted", p.phone || "");
      tel.dir = "ltr";
      const actions = el("div", "contact-actions");
      const ok = el("button", "btn", "تفعيل 30 يوم");
      ok.type = "button";
      ok.addEventListener("click", () => decide(r.user_id, true));
      const no = el("button", "btn btn-outline", "رفض");
      no.type = "button";
      no.addEventListener("click", () => decide(r.user_id, false));
      actions.append(ok, no);
      box.append(el("h3", "", p.full_name || "بدون اسم"), tel, info, actions);
      list.append(box);
    });
  }

  async function renderAdminUsers() {
    const list = $("#admin-users-list");
    list.replaceChildren();
    const { data, error } = await sb.from("profiles")
      .select("id, full_name, phone, country, city, role, trial_ends_at, created_at, subscriptions(status, ends_at)")
      .order("created_at", { ascending: false });
    if (error) throw error;

    if (!data.length) list.append(el("p", "muted", "لا يوجد مستخدمون بعد."));

    data.forEach(u => {
      const s = Array.isArray(u.subscriptions) ? u.subscriptions[0] : u.subscriptions;
      const active = s && s.status === "active" && new Date(s.ends_at) > Date.now();
      const trial = new Date(u.trial_ends_at) > Date.now();
      const status = u.role === "admin" ? "أدمن"
        : active ? "مشترك (" + daysLeft(s.ends_at) + " يوم)"
        : trial ? "تجربة (" + daysLeft(u.trial_ends_at) + " يوم)"
        : s && s.status === "pending" ? "طلب معلّق" : "منتهي";
      const box = el("div");
      const phone = el("p", "muted", u.phone || "");
      phone.dir = "ltr";
      box.append(el("h3", "", u.full_name || "بدون اسم"), phone,
        el("p", "muted", [u.country, u.city].filter(Boolean).join(" · ")), el("p", "", status));
      list.append(box);
    });
  }

  $("#btn-admin-add-material").addEventListener("click", () => {
    showToast("إضافة المواد من اللوحة قيد التجهيز.");
  });

  /* 17. Contacts */

  function setupContacts() {
    $$("[data-whatsapp]").forEach(link => {
      if (/^\d{8,15}$/.test(WHATSAPP_NUMBER)) {
        link.href = "https://wa.me/" + WHATSAPP_NUMBER;
      } else {
        link.addEventListener("click", event => {
          event.preventDefault();
          showToast("أضف رقم واتساب الإدارة لتفعيل الرابط.");
        });
      }
    });
    $$("[data-phone]").forEach(a => { a.href = "tel:" + PHONE; });
    $$("[data-phone-text]").forEach(n => { n.textContent = PHONE; });
  }

  function renderContact() {
    $("#contact-text").textContent =
      "للاستفسار أو طلب الاشتراك تواصل مع الإدارة عبر واتساب أو الاتصال.";
  }

  /* 18. Owner photo fallback */

  $("#owner-photo").addEventListener("error", event => {
    event.target.hidden = true;
  });

  function injectStyles() {
    const st = document.createElement("style");
    st.textContent = `
      .pass-wrap{position:relative}
      .pass-wrap input{padding-inline-end:50px}
      .eye{position:absolute;top:0;bottom:0;inset-inline-end:4px;width:44px;border:0;background:transparent;font-size:19px}
      .phone-row{display:flex;gap:8px}
      .phone-row select{flex:0 0 48%;width:auto}
      .phone-row input{flex:1;min-width:0}
      .form-link{background:none;border:0;color:var(--accent-text);font-weight:700;text-align:start;padding:4px 0}
      .kvrow{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px dashed var(--border)}
      .kvrow:last-of-type{border-bottom:0}
      .pay-box{border-right:4px solid var(--gold)}
      #sub-extra .info-card{margin:12px 0}`;
    document.head.append(st);
  }

  /* 19. Init */

  async function start() {
    showLoading();
    try {
      if (!sb) throw new Error("supabase library missing");
      await loadSession();
    } catch (error) {
      console.error(error);
      showError("تعذر تحميل البيانات. تحقق من الاتصال وحاول مجدداً.");
      return;
    }
    state.ready = true;
    renderRoute();
    notifyAdmin();
  }

  $("#btn-retry").addEventListener("click", start);

  function init() {
    injectStyles();
    buildRegisterForm();
    buildLoginForm();
    setupContacts();
    updateMenu();
    if (sb) {
      sb.auth.onAuthStateChange(event => {
        if (!state.ready) return;
        if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
          setTimeout(async () => { await loadSession(); renderRoute(); }, 0);
        }
      });
    }
    start();

    // تنبيه الأدمن بطلبات الاشتراك الجديدة (كل دقيقة)
    setInterval(async () => {
      if (!state.isAdmin) return;
      const n = await countPending();
      if (n > state.pendingCount) showToast("🔔 وصل طلب اشتراك جديد");
      state.pendingCount = n;
      updateMenu();
      if (state.currentView === "admin-requests") renderRoute();
    }, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

})();
