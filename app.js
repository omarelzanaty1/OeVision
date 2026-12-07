(() => {
const S = window.SITE, $ = s => document.querySelector(s), app = $("#app");
let PROJ = [], PSTATE = "idle";
async function loadProjects() {
  PSTATE = "loading";
  if (!window.sb) { PSTATE = "error"; return; }
  const { data, error } = await window.sb.from("projects").select("*").eq("is_published", true).order("display_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) { PSTATE = "error"; return; }
  PROJ = data.map(r => ({ id: r.id, title: { ar: r.title_ar, en: r.title_en }, description: { ar: r.description_ar, en: r.description_en }, category: r.category, cover: r.cover_image || (r.gallery_images || [])[0] || "", images: r.gallery_images || [], year: r.year || "", tools: r.tools || [], url: r.project_url,
    blocks: Array.isArray(r.content_blocks) ? r.content_blocks : [], tags: r.tags || [], client: r.client_name || "", date: r.project_date || "", field: r.creative_field || "", focus: r.cover_focus || null, slug: r.slug || "" }));
  PSTATE = "ready";
}
let lang = "ar";
try { lang = localStorage.getItem("lang") || "ar"; } catch (e) {}
const L = (a, e) => (lang === "ar" ? a : e);
const P = o => (o && (o[lang] || o.en || o.ar)) || "";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const { ICN, ICON } = SEC;   /* icons + page renderer live in sections.js */

/* ---------- Project Brief config ---------- */
const q = (id, type, req, ar, en, opts) => ({ id, type, req, ar, en, opts });
const o = (...p) => p.map(x => ({ ar: x[0], en: x[1] }));
const SERVICES = {
  logo: { ar: "تصميم شعار", en: "Logo Design", qs: [
    q("brand", "text", 1, "اسم العلامة التجارية", "Brand name"),
    q("field", "text", 1, "مجال النشاط", "Business field"),
    q("about", "textarea", 1, "نبذة عن المشروع وجمهوره", "About the project and its audience"),
    q("style", "select", 0, "الأسلوب المفضل", "Preferred style", o(["بسيط", "Minimal"], ["عصري", "Modern"], ["كلاسيكي", "Classic"], ["جريء", "Bold"])),
    q("colors", "text", 0, "ألوان مفضلة أو مرفوضة", "Preferred or avoided colors"),
    q("refs", "file", 0, "ملفات مرجعية", "Reference files"),
    q("deadline", "text", 0, "الموعد المطلوب", "Deadline")] },
  identity: { ar: "الهوية البصرية", en: "Visual Identity", qs: [
    q("brand", "text", 1, "اسم العلامة التجارية", "Brand name"),
    q("field", "text", 1, "مجال النشاط", "Business field"),
    q("about", "textarea", 1, "نبذة عن المشروع وجمهوره", "About the project and its audience"),
    q("deliver", "multi", 1, "المطلوب تنفيذه", "Deliverables", o(["شعار", "Logo"], ["ألوان وخطوط", "Colors & fonts"], ["كروت وأوراق مكتبية", "Stationery"], ["دليل الهوية", "Brand guidelines"], ["السوشيال ميديا", "Social media kit"])),
    q("style", "select", 0, "الأسلوب المفضل", "Preferred style", o(["بسيط", "Minimal"], ["عصري", "Modern"], ["كلاسيكي", "Classic"], ["جريء", "Bold"])),
    q("refs", "file", 0, "ملفات مرجعية", "Reference files"),
    q("deadline", "text", 0, "الموعد المطلوب", "Deadline")] },
  web: { ar: "تطوير المواقع", en: "Website Development", qs: [
    q("name", "text", 1, "اسم المشروع", "Project name"),
    q("type", "select", 1, "نوع الموقع", "Website type", o(["موقع تعريفي", "Company site"], ["معرض أعمال", "Portfolio"], ["متجر إلكتروني", "Online store"], ["صفحة هبوط", "Landing page"], ["أخرى", "Other"])),
    q("goal", "textarea", 1, "هدف الموقع", "Website goal"),
    q("feat", "multi", 0, "المزايا المطلوبة", "Features", o(["لوحة تحكم", "Admin panel"], ["نموذج طلبات", "Request forms"], ["لغتان", "Bilingual"], ["دفع إلكتروني", "Online payments"], ["مدونة", "Blog"])),
    q("domain", "select", 0, "هل لديك دومين واستضافة؟", "Domain & hosting?", o(["نعم", "Yes"], ["لا", "No"], ["غير متأكد", "Not sure"])),
    q("refs", "file", 0, "مواقع أو ملفات مرجعية", "References"),
    q("deadline", "text", 0, "الموعد المطلوب", "Deadline")] },
  graphic: { ar: "التصميم الجرافيكي", en: "Graphic Design", qs: [
    q("what", "select", 1, "نوع التصميم", "Design type", o(["سوشيال ميديا", "Social media"], ["بوستر / فلاير", "Poster / flyer"], ["عبوات", "Packaging"], ["بنرات", "Banners"], ["أخرى", "Other"])),
    q("details", "textarea", 1, "تفاصيل الطلب", "Request details"),
    q("qty", "text", 0, "عدد التصميمات", "Number of designs"),
    q("fmt", "multi", 0, "صيغ التسليم", "Delivery formats", o(["PNG/JPG", "PNG/JPG"], ["PDF", "PDF"], ["ملفات مفتوحة", "Source files"])),
    q("refs", "file", 0, "ملفات مرجعية", "References"),
    q("deadline", "text", 0, "الموعد المطلوب", "Deadline")] }
};
const STAT = { new: ["طلب جديد", "New Request"], reviewing: ["قيد المراجعة", "Reviewing"], in_progress: ["قيد التنفيذ", "In Progress"], completed: ["مكتمل", "Completed"], rejected: ["مرفوض", "Rejected"] };
let USER = null, ACC = null, ISADMIN = false, RECOVERY = false; const sb = window.sb; const BUCKET = "client-attachments";
let B = { svc: null, step: 0, ans: {}, files: {}, err: "" };

/* ---------- Views ---------- */
const cnName = c => (c === "web" ? "Website Development" : "Graphic Design");
const EAGER = () => ((location.hash || "#/home").slice(2).split("/")[0] === "work");
function projBody(list, max, uni) {
  const cn = cnName; let body;
    if (PSTATE === "loading" || PSTATE === "idle") body = `<div class="grid wk" aria-busy="true" aria-label="${L("جارٍ التحميل", "Loading")}">${[0, 1, 2].map(() => `<div class="card sk-card"><div class="cv sk"></div><div class="p"><div class="sk" style="height:12px;width:40%"></div><div class="sk" style="height:16px;width:70%;margin-top:12px"></div></div></div>`).join("")}</div>`;
    else if (PSTATE === "error") body = `<div class="empty err" role="alert">${ICN.alert}<b>${L("تعذّر تحميل الأعمال حاليًا.", "Could not load projects right now.")}</b><button class="btn gh" data-act="retry">${L("إعادة المحاولة", "Try again")}</button></div>`;
    else if (!list.length) body = `<div class="empty">${ICN.folder}<b>${L("لا توجد أعمال منشورة حاليًا.", "No published projects yet.")}</b><span>${L("ستظهر المشاريع هنا فور نشرها.", "Projects will appear here as soon as they are published.")}</span></div>`;
    else body = `<div class="grid wk${uni ? " uni" : ""}">${(max ? list.slice(0, max) : list).map((p, i) => `<article class="card pc"><a class="pc-a" href="#/work/${esc(p.slug || p.id)}"><span class="no">${String(i + 1).padStart(2, "0")}</span><div class="cv">${p.cover ? `<img ${i < 2 && EAGER() ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async" src="${esc(p.cover)}" style="${PV.coverStyle(p.focus)}" alt="${esc(P(p.title))}">` : ""}</div></a><div class="p"><small class="lbl">${cn(p.category)}</small><b>${esc(P(p.title))}</b><p class="mu pc-d">${esc(P(p.description))}</p><a class="btn gh sm" href="#/work/${esc(p.slug || p.id)}">${L("عرض التفاصيل", "View details")} ${ICN.up}</a></div></article>`).join("")}</div>`;
  return body;
}

/* Selected work on the home page: one distinct composition per project. Only documented fields are shown (nothing is inferred). */
function spreadImgs(p) {
  const out = [], add = u => { u = PV.httpsUrl(u) || (/^assets\//.test(u || "") ? u : ""); if (u && !out.includes(u)) out.push(u); };
  add(p.cover); (p.images || []).forEach(add);
  (p.blocks || []).forEach(b => { if (b && b.type === "image") add(b.url); if (b && b.type === "grid") (b.images || []).forEach(x => add(x && x.url)); });
  return out.slice(0, 4);
}
function spreadBody(list, max) {
  if (PSTATE !== "ready" || !list.length) return projBody(list, max, false);
  return `<div class="spreads">${(max ? list.slice(0, max) : list).map((p, i) => {
    const im = spreadImgs(p), href = `#/work/${esc(p.slug || p.id)}`, when = p.date ? String(p.date).slice(0, 4) : p.year ? String(p.year) : "";
    const facts = [[L("النوع", "Type"), [cnName(p.category), p.field].filter(Boolean).join(" · ")], [L("العميل", "Client"), p.client], [L("السنة", "Year"), when], [L("الأدوات", "Built with"), (p.tools || []).join(" · ")]].filter(f => f[1]);
    return `<article class="sp v${i % 3}"><a class="sp-a" href="${href}"><div class="sp-m"><div class="cv">${im[0] ? `<img loading="lazy" decoding="async" src="${esc(im[0])}" style="${PV.coverStyle(p.focus)}" alt="${esc(P(p.title))}">` : ""}</div>${im.slice(1).map((u, k) => `<div class="sp-x x${k + 1}"><img loading="lazy" decoding="async" src="${esc(u)}" alt=""></div>`).join("")}</div><div class="sp-t"><span class="no">${String(i + 1).padStart(2, "0")}</span><small class="lbl">${cnName(p.category)}</small><h3>${esc(P(p.title))}</h3>${P(p.description) ? `<p class="sp-d">${esc(P(p.description))}</p>` : ""}${facts.length ? `<dl class="sp-f">${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join("")}</dl>` : ""}<span class="sp-go">${L("افتح المشروع", "Open project")} ${ICN.up}</span></div></a></article>`;
  }).join("")}</div>`;
}

/* ---------- Editable pages (published content from site_content_published, else built-in defaults) ---------- */
let SC = {};
const G = () => SEC.normalize("global", SC.global, S);
function loadSite() {
  if (!sb) return Promise.resolve();
  return Promise.resolve(sb.from("site_content_published").select("key,content")).then(r => { if (r && !r.error && Array.isArray(r.data)) r.data.forEach(x => { SC[x.key] = x.content; }); }).catch(() => {});
}
const pctx = cat => ({ L, P, projectsReady: () => PSTATE === "ready", projectList: c => PROJ.filter(p => !c || c === "all" || p.category === c), projects: (list, max, uni) => projBody(list, max, uni), spreads: (list, max) => spreadBody(list, max),
  core: (name, d) => name === "work" ? workCore(cat || "all", d) : name === "brief" ? briefFlow(d) : contactCore(d) });
function page(key, cat) { return SEC.render(key, SEC.normalize(key, SC[key], S), G(), pctx(cat)); }
function workCore(cat, d) {
    const list = PROJ.filter(p => cat === "all" || p.category === cat);
    const tab = (k, a, e) => `<button class="${cat === k ? "on" : ""}" data-cat="${k}">${L(a, e)}</button>`;
    const body = projBody(list);
    return `<div class="wrap"><h1 class="pt">${esc(P(d.title) || L("الأعمال", "Work"))}</h1>${P(d.desc) ? `<p class="mu" style="margin:-8px 0 20px">${esc(P(d.desc))}</p>` : ""}<div class="tabs">${tab("all", "الكل", "All")}${tab("graphic", "Graphic Design", "Graphic Design")}${tab("web", "Website Development", "Website Development")}</div>${body}</div>`;
  }
function briefFlow(d) {
    const steps = `<div class="steps">${[0, 1, 2].map(i => `<i class="${i <= B.step ? "on" : ""}"></i>`).join("")}</div>`;
    if (B.step === 0) return `<div class="wrap"><h1 class="pt">${esc(P(d.title) || "Project Brief")}</h1>${P(d.desc) ? `<p class="mu" style="margin:-8px 0 16px">${esc(P(d.desc))}</p>` : ""}${steps}<p class="mu" style="margin-bottom:20px">${L("اختر نوع الخدمة لنبدأ. سيُطلب منك تسجيل الدخول لإرسال الطلب.", "Choose a service to begin. You'll be asked to sign in to submit your request.")}</p><div class="grid svc-g">${Object.entries(SERVICES).map(([k, s], i) => `<button class="card svc-b" data-svc="${k}"><span class="lbl">${String(i + 1).padStart(2, "0")}</span><b>${P(s)}</b>${ICN.up}</button>`).join("")}</div></div>`;
    if (B.step === 3) return `<div class="wrap"><div class="panel" style="text-align:center;max-width:560px;margin:auto;padding:40px 24px"><div class="ok" aria-hidden="true">✓</div><h1 class="pt">${L("تم استلام طلبك بنجاح", "Your request was received")}</h1><p class="mu">${L("شكرًا لك! سأراجع تفاصيل مشروعك وأتواصل معك قريبًا. يمكنك متابعة حالة الطلب من حسابك.", "Thank you! I'll review your project details and get back to you soon. You can follow the request status in your account.")}</p>${B.warn ? `<p class="err">${esc(B.warn)}</p>` : ""}<div class="row" style="justify-content:center"><a class="btn" href="#/account">${L("طلباتي", "My requests")}</a><a class="btn gh" href="#/home">${L("الرئيسية", "Home")}</a></div></div></div>`;
    const svc = SERVICES[B.svc];
    if (B.step === 1) return `<div class="wrap"><h1 class="pt">${P(svc)}</h1>${steps}<form id="bf" novalidate>${svc.qs.map(f => field(f)).join("")}${B.err ? `<div class="err">${B.err}</div>` : ""}<div class="row"><button type="button" class="btn gh" data-act="back">${L("رجوع", "Back")}</button><button class="btn">${L("مراجعة الطلب", "Review")}</button></div></form></div>`;
    const sum = svc.qs.map(f => `<dt>${P(f)}</dt><dd>${esc(B.ans[f.id] || "—")}</dd>`).join("");
    return `<div class="wrap"><h1 class="pt">${L("مراجعة الطلب", "Review your request")}</h1>${steps}<div class="panel"><dl><dt>${L("الخدمة", "Service")}</dt><dd>${P(svc)}</dd>${sum}</dl>
    ${B.err ? `<div class="err">${esc(B.err)}</div>` : ""}<div class="row"><button class="btn gh" data-act="edit">${L("تعديل", "Edit")}</button><button class="btn" data-act="submit">${L("إرسال الطلب", "Submit request")}</button><a class="btn or" target="_blank" rel="noopener" href="${S.links.whatsapp}?text=${encodeURIComponent(waText(svc))}">${L("إرسال الملخص عبر WhatsApp", "Send summary via WhatsApp")}</a></div></div></div>`;
  }
function contactCore(d) {
    const items = SEC.socialLinks(G());
    return `<div class="wrap"><h1 class="pt">${esc(P(d.title) || L("تواصل معي", "Contact"))}</h1>${P(d.desc) ? `<p class="mu" style="margin:-8px 0 20px">${esc(P(d.desc))}</p>` : ""}${SEC.socHtml(items)}
    <form id="cf"><label>${L("الاسم", "Name")} <span class="req">*</span><input name="n" required></label><label>${L("البريد الإلكتروني", "Email")} <span class="req">*</span><input name="e" type="email" required></label><label>${L("موضوع الرسالة", "Subject")}<input name="s"></label><label>${L("تفاصيل الطلب", "Details")} <span class="req">*</span><textarea name="d" required></textarea></label><div id="cm" class="mu" role="status"></div><div><button class="btn">${L("إرسال", "Send")}</button></div></form></div>`;
  }

const views = {
  home() { return page("home"); },
  work(cat = "all") { return page("work", cat); },
  project(id) {
    if (PSTATE === "loading" || PSTATE === "idle") return `<div class="wrap"><h1 class="pt">${L("جارٍ التحميل", "Loading")}</h1><div class="empty" aria-busy="true">…</div></div>`;
    const p = PROJ.find(x => x.slug === id || x.id === id);
    if (!p) return `<div class="wrap"><h1 class="pt">${L("المشروع غير موجود", "Project not found")}</h1><div class="empty">${L("تأكد من الرابط أو عد لمعرض الأعمال.", "Check the link or go back to the work gallery.")}</div><div class="row" style="justify-content:center"><a class="btn gh" href="#/work">← ${L("العودة لمعرض الأعمال", "Back to Work")}</a></div></div>`;
    const i = PROJ.indexOf(p), nx = PROJ.length > 1 ? PROJ[(i + 1) % PROJ.length] : null;
    return PV.render(p, { L, P, backHref: "#/work" }) + (nx ? `<nav class="pv-next" aria-label="${L("المشروع التالي", "Next project")}"><a href="#/work/${esc(nx.slug || nx.id)}"><span class="lbl">${L("المشروع التالي", "Next project")}</span><b>${esc(P(nx.title))}</b>${ICN.up}</a></nav>` : "");
  },
  brief() { return B.step === 0 ? page("brief") : briefFlow({}); },
  account() {
    if (!ACC) return `<div class="wrap"><h1 class="pt">${L("حسابي", "My Account")}</h1><div class="empty" aria-busy="true">…</div></div>`;
    const pr = ACC.profile || {}, d = x => new Date(x).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB");
    const reqs = ACC.reqs.length ? ACC.reqs.map(r => `<details class="panel" style="margin-bottom:12px"><summary style="cursor:pointer;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><b>${esc(SERVICES[r.service_type] ? P(SERVICES[r.service_type]) : r.service_type)}</b><span class="mu">${d(r.created_at)}</span><span class="stb ${r.status}">${P(STAT[r.status])}</span></summary><dl style="margin-top:14px">${(r.brief_answers || []).map(a => `<dt>${esc(P(a.q))}</dt><dd>${esc(a.a)}</dd>`).join("")}${(r.request_attachments || []).length ? `<dt>${L("الملفات المرفقة", "Attachments")}</dt><dd>${r.request_attachments.map(f => esc(f.file_name)).join("، ")}</dd>` : ""}</dl></details>`).join("") : `<div class="empty">${L("لا توجد طلبات بعد.", "No requests yet.")}</div>`;
    return `<div class="wrap"><h1 class="pt">${L("حسابي", "My Account")}</h1><form id="af" style="margin-bottom:32px"><div class="row" style="margin:0;align-items:center">${pr.avatar_url ? `<img src="${esc(pr.avatar_url)}" alt="" width="64" height="64" style="border-radius:50%" referrerpolicy="no-referrer">` : ""}<div><b>${esc(pr.email || USER.email)}</b><div class="mu" style="font-size:13px">${L("تاريخ التسجيل", "Member since")}: ${d(pr.created_at || USER.created_at)}</div></div></div><label>${L("الاسم", "Name")}<input name="n" value="${esc(pr.full_name)}"></label><div class="row" style="margin:0"><button class="btn">${L("حفظ", "Save")}</button><button type="button" class="btn gh" data-act="logout">${L("تسجيل الخروج", "Log out")}</button></div><div id="am" class="mu"></div></form><h2 id="reqs">${L("طلباتي", "My requests")}</h2>${reqs}</div>`;
  },
  contact() { return page("contact"); }
};
function field(f) {
  const v = B.ans[f.id] || "", lab = `${P(f)} ${f.req ? '<span class="req">*</span>' : `<small>(${L("اختياري", "optional")})</small>`}`;
  if (f.type === "text") return `<label>${lab}<input name="${f.id}" value="${esc(v)}"></label>`;
  if (f.type === "textarea") return `<label>${lab}<textarea name="${f.id}">${esc(v)}</textarea></label>`;
  if (f.type === "file") return `<label>${lab}<input type="file" name="${f.id}" multiple>${B.files[f.id] ? `<small>${esc(B.files[f.id].map(x => x.name).join(", "))}</small>` : ""}</label>`;
  if (f.type === "select") return `<label>${lab}<select name="${f.id}"><option value="">—</option>${f.opts.map(x => `<option ${v === P(x) ? "selected" : ""}>${P(x)}</option>`).join("")}</select></label>`;
  return `<div><b>${lab}</b><div class="opts" style="margin-top:8px">${f.opts.map(x => `<label><input type="checkbox" name="${f.id}" value="${P(x)}" ${v.split("، ").includes(P(x)) || v.split(", ").includes(P(x)) ? "checked" : ""}>${P(x)}</label>`).join("")}</div></div>`;
}
const waText = svc => `${L("طلب جديد من الموقع", "New request from the website")}\n${L("الخدمة", "Service")}: ${P(svc)}\n` + svc.qs.filter(f => B.ans[f.id]).map(f => `${P(f)}: ${B.ans[f.id]}`).join("\n");


/* ---------- Motion & image effects (all optional: the page is fully usable without them) ---------- */
const RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: true };
const FINE = window.matchMedia ? matchMedia("(hover:hover) and (pointer:fine)") : { matches: false };
let IO = null, tiltOff = null, glOff = null, LASTR = "";
document.addEventListener("load", e => { const t = e.target; if (t && t.tagName === "IMG" && t.closest(".cv, .sp-x")) t.classList.add("ld"); }, true);
document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG" && t.closest(".cv, .sp-x")) t.classList.add("ld", "bad"); }, true);

/* project-plate cursor label (fine pointers only) + route progress rule */
let curBound = false;
function cursorLabel() {
  if (curBound || RM.matches || !FINE.matches) return; curBound = true;
  const c = document.createElement("div"); c.className = "cur"; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c);
  let raf = 0, x = 0, y = 0; const set = () => { raf = 0; c.style.transform = `translate3d(${x}px,${y}px,0)`; };
  document.addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(set); const a = e.target.closest && e.target.closest(".pc-a, .sp-a"); if (a) { c.textContent = L("افتح", "View"); c.classList.add("on"); } else c.classList.remove("on"); });
  document.addEventListener("pointerleave", () => c.classList.remove("on"));
}
function routeProg() {
  if (RM.matches) return; let p = document.getElementById("prog");
  if (!p) { p = document.createElement("div"); p.id = "prog"; p.className = "prog"; p.setAttribute("aria-hidden", "true"); document.body.appendChild(p); }
  p.classList.remove("run"); void p.offsetWidth; p.classList.add("run");
}
function fx() {
  app.querySelectorAll(".cv img, .sp-x img").forEach(i => { if (i.complete) i.classList.add("ld"); });
  if (IO) { IO.disconnect(); IO = null; } if (tiltOff) { tiltOff(); tiltOff = null; } if (glOff) { glOff(); glOff = null; }
  const hero = app.querySelector(".hero");
  if (hero && !RM.matches && FINE.matches) {
    let raf = 0, x = 0, y = 0;
    const mv = e => { const b = hero.getBoundingClientRect(); x = ((e.clientX - b.left) / b.width - .5) * 2; y = ((e.clientY - b.top) / b.height - .5) * 2; if (!raf) raf = requestAnimationFrame(() => { raf = 0; hero.style.setProperty("--mx", x.toFixed(3)); hero.style.setProperty("--my", y.toFixed(3)); }); };
    hero.addEventListener("pointermove", mv); tiltOff = () => hero.removeEventListener("pointermove", mv);
  }
  const offs = [];
  if (hero && window.Hero3D) { try { const d = Hero3D.mount(hero); if (d) offs.push(d); } catch (e) {} }
  /* Chapter 02: the monogram assembles as the visitor scrolls (sticky stage); static list under reduced motion */
  const vs = app.querySelector(".vs");
  if (vs) {
    const n = +vs.dataset.n || 1, lis = [...vs.querySelectorAll(".vs-steps li")]; let raf = 0, cur = -1;
    const upd = () => { raf = 0; const r = vs.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight), p = Math.min(1, Math.max(0, -r.top / span)), k = Math.min(n - 1, Math.floor(p * n * .999)); vs.dataset.p = p.toFixed(3); if (k !== cur) { cur = k; lis.forEach((li, i) => li.classList.toggle("on", i === k)); } };
    if (RM.matches) vs.classList.add("static"); else { const on = () => { if (!raf) raf = requestAnimationFrame(upd); }; addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); offs.push(() => { removeEventListener("scroll", on); removeEventListener("resize", on); }); upd(); }
    if (window.Hero3D) { try { const d = Hero3D.mount(vs, { story: true }); if (d) offs.push(d); } catch (e) {} }
  }
  /* Chapter 07: the finished monogram closes the story */
  const cta = app.querySelector(".cta");
  if (cta && window.Hero3D) { cta.dataset.p = "1"; try { const d = Hero3D.mount(cta, { story: true }); if (d) offs.push(d); } catch (e) {} }
  /* depth: secondary project images drift against the page */
  const sps = [...app.querySelectorAll(".sp")];
  if (sps.length && !RM.matches) {
    let raf = 0; const par = () => { raf = 0; sps.forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; el.style.setProperty("--p", Math.max(-1, Math.min(1, ((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2 + r.height / 2))).toFixed(3)); }); };
    const on = () => { if (!raf) raf = requestAnimationFrame(par); }; addEventListener("scroll", on, { passive: true }); offs.push(() => removeEventListener("scroll", on)); par();
  }
  glOff = () => offs.forEach(f => { try { f(); } catch (e) {} });
  cursorLabel();
  if (RM.matches || !("IntersectionObserver" in window)) return;
  const els = app.querySelectorAll(".hero-t > :not(.hero-n), .hero-p, .hs-h, .intro, .about-r > *, .pc, .sp-t, .vals li, .cap, .pr, .cta-t > *, .tl li, .soc, .hs .row, .hs .cat, .hs .chips");
  IO = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); IO.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: .05 });
  els.forEach((el, i) => { el.classList.add("rv"); el.style.setProperty("--d", (i % 4) * 70 + "ms"); IO.observe(el); });
}

/* capability + process tabs, chapter jump (delegated; bound once) */
const PSTEPS = ["dots", "lines", "guides", "mark", "frame", "polish"];
function pickTab(list, i) {
  const tabs = [...list.querySelectorAll('[role="tab"]')]; if (!tabs[i]) return; tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
  const root = list.closest(".cap, .pr"); if (!root) return;
  root.querySelectorAll(".cap-i, .pr-c").forEach((el, k) => el.classList.toggle("on", k === i));
  if (root.classList.contains("pr")) { root.dataset.step = i; root.querySelectorAll(".pg").forEach(g => { const sidx = +g.dataset.s, st = i % 6; g.classList.toggle("on", sidx <= st); g.classList.toggle("dim", (sidx <= 1 && st >= 2) || (sidx === 2 && st >= 3)); }); }
}
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { const t = document.getElementById(g.dataset.go); if (t) t.scrollIntoView({ behavior: RM.matches ? "auto" : "smooth", block: "start" }); return; }
  const b = e.target.closest(".cap-b, .pr-t"); if (b) pickTab(b.parentElement, +b.dataset.i);
});
document.addEventListener("pointerover", e => { if (!FINE.matches) return; const b = e.target.closest && e.target.closest(".cap-b"); if (b && !b.classList.contains("on")) pickTab(b.parentElement, +b.dataset.i); });
document.addEventListener("keydown", e => {
  const t = e.target.closest && e.target.closest('[role="tab"]'); if (!t || !/Arrow|Home|End/.test(e.key)) return;
  const tabs = [...t.parentElement.querySelectorAll('[role="tab"]')], i = tabs.indexOf(t), rtl = document.documentElement.dir === "rtl";
  let n = i; if (e.key === "ArrowDown" || e.key === (rtl ? "ArrowLeft" : "ArrowRight")) n = (i + 1) % tabs.length; else if (e.key === "ArrowUp" || e.key === (rtl ? "ArrowRight" : "ArrowLeft")) n = (i - 1 + tabs.length) % tabs.length; else if (e.key === "Home") n = 0; else if (e.key === "End") n = tabs.length - 1;
  e.preventDefault(); pickTab(t.parentElement, n); tabs[n].focus();
});

/* ---------- Router ---------- */
const NAV = [["home", "الرئيسية", "Home"], ["work", "الأعمال", "Work"], ["brief", "Project Brief", "Project Brief"], ["contact", "تواصل", "Contact"]];
/* The Dashboard link is a convenience only: ISADMIN comes from the database function is_admin(); real protection is RLS + the checks in admin.js. */
function drawMenu(r = (location.hash || "#/home").slice(2).split("/")[0] || "home", nav = NAV) {
  const sub = (location.hash || "").split("/")[2] || "", n = nav.map(([k, a, e], i) => `<a href="#/${k}" class="${r === k ? "on" : ""}">${L(a, e)}</a>`).join("");
  const out = `<button type="button" class="mi out" data-act="logout">${L("تسجيل الخروج", "Logout")}</button>`;
  const acct = !USER ? `<a href="#" data-login="1">${L("تسجيل الدخول", "Login")}</a>`
    : ISADMIN ? `<a href="admin.html" class="dash">Dashboard</a>${out}`
    : `<a href="#/account" class="${r === "account" && sub !== "requests" ? "on" : ""}">${L("حسابي", "My Account")}</a><a href="#/account/requests" class="${r === "account" && sub === "requests" ? "on" : ""}">${L("طلباتي", "My Requests")}</a>${out}`;
  $("#menu").innerHTML = `<div class="mn">${n}</div><div class="ac">${acct}</div>`;
  const tn = $("#topnav"); if (tn) tn.innerHTML = nav.map(([k, a, e]) => `<a href="#/${k}" class="${r === k ? "on" : ""}${k === "brief" ? " cta" : ""}"${r === k ? ' aria-current="page"' : ""}>${L(a, e)}</a>`).join("");
}
async function checkAdmin() {
  ISADMIN = false;
  if (USER && sb) { const { data, error } = await sb.rpc("is_admin"); ISADMIN = !error && data === true; }
  drawMenu();
}
let SITE_READY = false;
const SITE_T = "Omar Elzanaty", HOME_T = "Omar Elzanaty — Personal Portfolio", HOME_D = "Omar Elzanaty — Visual Identity Designer & Web Developer from Egypt";
/* Per-route title/description for browsers, tabs, history and JS-rendering crawlers. Hash routes are still one HTML document for non-JS crawlers (documented limitation). */
function setMeta(r, sub) {
  const T = { work: L("الأعمال", "Work"), brief: L("ابدأ مشروعك", "Start a Project"), contact: L("تواصل", "Contact"), account: L("حسابي", "My Account") };
  let t = HOME_T, d = HOME_D;
  if (r === "work" && sub) { const p = PROJ.find(x => x.slug === sub || x.id === sub); if (p) { t = `${P(p.title)} — ${SITE_T}`; d = String(P(p.description) || HOME_D).replace(/\s+/g, " ").slice(0, 160); } else t = `${T.work} — ${SITE_T}`; }
  else if (T[r]) t = `${T[r]} — ${SITE_T}`;
  document.title = t; const m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute("content", d);
}
function render() {
  if (!SITE_READY) return;
  const h = (location.hash || "#/home").slice(2).split("/"), r = h[0] || "home";
  document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  $("#lang").textContent = lang === "ar" ? "EN" : "AR";
  const nav = [["home", "الرئيسية", "Home"], ["work", "الأعمال", "Work"], ["brief", "Project Brief", "Project Brief"], ["contact", "تواصل", "Contact"]];
  drawMenu(r, nav);
  if ((r === "work" || r === "home") && PSTATE === "idle") loadProjects().then(render);
  if (r === "account") { if (!USER) { app.innerHTML = `<div class="wrap"><h1 class="pt">${L("حسابي", "My Account")}</h1><div class="empty">${L("سجّل الدخول لعرض حسابك.", "Sign in to view your account.")}<div class="row" style="justify-content:center"><button class="btn" data-login="1">${L("تسجيل الدخول", "Login")}</button></div></div></div>`; return; } ACC = null; loadAccount(); }
  app.innerHTML = r === "account" ? views.account() : r === "work" && h[1] ? views.project(h[1]) : (views[r] || views.home)();
  setMeta(r, h[1]); fx(); if (!RM.matches && LASTR !== r + "/" + (h[1] || "")) { routeProg(); app.classList.remove("pgin"); void app.offsetWidth; app.classList.add("pgin"); } LASTR = r + "/" + (h[1] || "");
  if (r === "account" && h[1] === "requests") { const q = document.getElementById("reqs"); if (q) q.scrollIntoView(); else window.scrollTo(0, 0); } else window.scrollTo(0, 0);
}
function collect(form) {
  const svc = SERVICES[B.svc], d = new FormData(form); B.ans = {};
  for (const f of svc.qs) {
    if (f.type === "file") { const fl = [...form.elements[f.id].files]; if (fl.length) B.files[f.id] = fl; if (B.files[f.id]) B.ans[f.id] = B.files[f.id].map(x => x.name).join(", "); continue; }
    const val = d.getAll(f.id).filter(Boolean).join(", "); if (val.trim()) B.ans[f.id] = val.trim();
  }
  return svc.qs.filter(f => f.req && !B.ans[f.id]).length === 0;
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-cat],[data-svc],[data-act],[data-login]"); if (!t) return;
  if (t.dataset.login) { e.preventDefault(); return openAuth(); }
  if (t.dataset.cat) { app.innerHTML = views.work(t.dataset.cat); }
  if (t.dataset.svc) { if (!USER) return openAuth(t.dataset.svc); B = { svc: t.dataset.svc, step: 1, ans: {}, files: {}, err: "" }; render(); }
  if (t.dataset.act === "retry") { PSTATE = "idle"; render(); }
  if (t.dataset.act === "back") { B = { svc: null, step: 0, ans: {}, files: {}, err: "" }; render(); }
  if (t.dataset.act === "edit") { B.step = 1; B.err = ""; render(); }
  if (t.dataset.act === "submit") submitBrief(t);
});
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "bf") { if (collect(e.target)) { B.step = 2; B.err = ""; } else B.err = L("يرجى ملء الحقول الإلزامية.", "Please fill the required fields."); render(); }
  if (e.target.id === "cf") sendContact(e.target);
});

async function sendContact(form) {
  if (form.dataset.busy) return;   /* in-flight guard: blocks repeated submits synchronously, before any await */
  form.dataset.busy = "1";
  try { await sendContactNow(form); } finally { delete form.dataset.busy; const b = form.querySelector("button"); if (b) b.disabled = false; }
}
async function sendContactNow(form) {
  const d = new FormData(form), m = form.querySelector("#cm"), btn = form.querySelector("button");
  const name = String(d.get("n") || "").trim(), email = String(d.get("e") || "").trim(), subj = String(d.get("s") || "").trim(), body = String(d.get("d") || "").trim();
  const message = subj ? `${subj}\n\n${body}` : body;
  const show = (t, bad) => { m.className = bad ? "err" : "mu"; m.textContent = t; };
  if (!sb) return show(L("خدمة الرسائل غير مهيأة بعد.", "Messaging is not configured yet."), 1);
  if (!name || !email || !body) return show(L("يرجى ملء الحقول الإلزامية.", "Please fill the required fields."), 1);
  if (name.length > 120 || message.length > 5000) return show(L("النص أطول من المسموح.", "The text is too long."), 1);
  btn.disabled = true; show(L("جارٍ الإرسال…", "Sending…"));
  let error; try { ({ error } = await sb.from("contact_messages").insert({ user_id: USER ? USER.id : null, name, email, message })); } catch (e) { error = e || true; }
  btn.disabled = false;
  if (error) return show(L("تعذّر إرسال الرسالة. حاول مرة أخرى.", "Could not send your message. Please try again."), 1);
  form.reset(); show(L("تم إرسال رسالتك. شكرًا لك!", "Your message was sent. Thank you!"));
}
/* One canonical, allow-listed return URL for every auth redirect (Google, signup confirmation, password recovery). Never derived from the page's own URL. */
const AUTH_URL = (() => { try { const u = new URL(String(window.SITE_URL || "").trim()); return u.protocol === "https:" && !u.username && !u.password ? u.href : ""; } catch (e) { return ""; } })();
const MINPW = 10, noSite = () => `<div class="err">${L("خدمة الحسابات غير مهيأة بعد.", "Accounts are not configured yet.")}</div>`;
function applyPending() { let p = null; try { p = sessionStorage.getItem("pend"); sessionStorage.removeItem("pend"); } catch (e) {} if (location.search.includes("code=")) history.replaceState(null, "", location.pathname + location.hash); if (p && SERVICES[p]) { B = { svc: p, step: 1, ans: {}, files: {}, err: "" }; location.hash = "#/brief"; } }
async function loadAccount() {
  const [pr, rq] = await Promise.all([sb.from("profiles").select("*").eq("id", USER.id).maybeSingle(), sb.from("project_requests").select("*, request_attachments(file_name)").eq("user_id", USER.id).order("created_at", { ascending: false })]);
  ACC = { profile: pr.data, reqs: rq.data || [] };
  if (location.hash.startsWith("#/account")) app.innerHTML = views.account();
}
/* ---------- Accessible modal helper: aria-modal, labelled, focus in/trap/return, Escape, inert background ---------- */
let MODAL_OPENER = null;
function mountModal(ov) {
  MODAL_OPENER = document.activeElement && document.activeElement !== document.body ? document.activeElement : $("#burger");
  [...document.body.children].forEach(x => { if (x !== ov && x.tagName !== "SCRIPT") { x.inert = true; x.dataset.wasInert = "1"; } });
  ov._key = e => {
    if (!ov.isConnected) return;
    if (e.key === "Escape") { e.preventDefault(); const x = ov.querySelector("[data-x]"); x ? x.click() : shut(ov); return; }
    if (e.key !== "Tab") return;
    const f = [...ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null || x === document.activeElement);
    if (!f.length) return; const a = f[0], z = f[f.length - 1];
    if (!ov.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  document.addEventListener("keydown", ov._key);
}
function decorateModal(ov) {
  const md = ov.querySelector(".md"), h = md && md.querySelector("h2"); if (!md) return;
  md.setAttribute("role", "dialog"); md.setAttribute("aria-modal", "true"); if (h) { h.id = "md-title"; md.setAttribute("aria-labelledby", "md-title"); }
  md.querySelector(".x")?.setAttribute("aria-label", L("إغلاق", "Close"));
  ov.querySelectorAll(".err").forEach(x => x.setAttribute("role", "alert"));
  const t = md.querySelector("input,[data-g],button.btn:not([data-m]):not([data-f])") || md.querySelector("button"); if (t) t.focus();
}
function shut(ov) {
  if (!ov) return; if (ov._key) document.removeEventListener("keydown", ov._key); ov.remove();
  document.querySelectorAll("[data-was-inert]").forEach(x => { x.inert = false; delete x.dataset.wasInert; });
  const o = MODAL_OPENER; MODAL_OPENER = null; if (o && o.isConnected) o.focus(); if (document.activeElement !== o && $("#burger")) $("#burger").focus();
}
function openAuth(svc) {
  try { if (svc) sessionStorage.setItem("pend", svc); } catch (e) {}
  shut(document.querySelector("#ov")); let mode = "in";
  const ov = document.createElement("div"); ov.className = "ov"; ov.id = "ov"; document.body.appendChild(ov); mountModal(ov);
  const draw = (msg = "") => {
    const rs = mode === "reset", up = mode === "up";
    ov.innerHTML = `<div class="md"><button type="button" class="x" data-x aria-label="close">✕</button><h2>${rs ? L("استعادة كلمة المرور", "Reset password") : up ? L("إنشاء حساب", "Create account") : L("تسجيل الدخول", "Sign in")}</h2><p class="mu" style="font-size:14px">${rs ? L("أدخل بريدك وسنرسل لك رابطًا لتعيين كلمة مرور جديدة.", "Enter your email and we will send you a link to set a new password.") : L("سجّل الدخول لإرسال طلبك ومتابعته.", "Sign in to submit and track your request.")}</p>
    ${rs ? "" : `<button class="btn gh gbtn" data-g><b style="color:#1a56c8">G</b> ${L("المتابعة باستخدام Google", "Continue with Google")}</button><div class="sep">${L("أو بالبريد الإلكتروني", "or with email")}</div>`}
    <form id="ef" style="padding:0;border:0;background:none">${up ? `<label>${L("الاسم", "Name")}<input name="n" autocomplete="name"></label>` : ""}<label>${L("البريد الإلكتروني", "Email")}<input name="e" type="email" required autocomplete="email"></label>${rs ? "" : `<label>${L("كلمة المرور", "Password")}<input name="p" type="password" required ${up ? `minlength="${MINPW}"` : ""} autocomplete="${up ? "new-password" : "current-password"}">${up ? `<span class="mu" style="font-size:12px">${L("10 أحرف على الأقل.", "At least 10 characters.")}</span>` : ""}</label>`}${msg}<button class="btn">${rs ? L("إرسال رابط الاستعادة", "Send reset link") : L("المتابعة", "Continue")}</button></form>
    ${mode === "in" ? `<button class="btn gh" data-f style="border:0">${L("نسيت كلمة المرور؟", "Forgot password?")}</button>` : ""}
    <button class="btn gh" data-m style="border:0">${rs ? L("العودة لتسجيل الدخول", "Back to sign in") : mode === "in" ? L("ليس لديك حساب؟ أنشئ حسابًا", "No account? Create one") : L("لديك حساب؟ سجّل الدخول", "Have an account? Sign in")}</button></div>`;
    decorateModal(ov);
  };
  draw(sb && AUTH_URL ? "" : noSite());
  ov.onclick = async e => {
    if (e.target === ov || e.target.closest("[data-x]")) shut(ov);
    if (e.target.closest("[data-m]")) { mode = mode === "in" ? "up" : "in"; draw(); }
    if (e.target.closest("[data-f]")) { mode = "reset"; draw(); }
    if (e.target.closest("[data-g]") && sb) { if (!AUTH_URL) return draw(noSite()); const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: AUTH_URL } }); if (error) draw(`<div class="err">${esc(error.message)}</div>`); }
  };
  ov.onsubmit = async e => {
    e.preventDefault(); if (!sb) return; if (!AUTH_URL) return draw(noSite()); const f = new FormData(e.target), em = String(f.get("e") || "").trim(), pw = f.get("p");
    if (mode === "reset") {
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: AUTH_URL });
      return error ? draw(`<div class="err">${L("تعذّر إرسال الرابط الآن. حاول لاحقًا.", "Could not send the link right now. Please try again later.")}</div>`)
        : draw(`<div class="mu">${L("إن كان هذا البريد مسجّلًا لدينا فسيصلك رابط لتعيين كلمة مرور جديدة. افتح الرابط من نفس المتصفح.", "If this email is registered, you will receive a link to set a new password. Open it in the same browser.")}</div>`);
    }
    if (mode === "in") { const { error } = await sb.auth.signInWithPassword({ email: em, password: pw }); return error ? draw(`<div class="err">${L("بيانات الدخول غير صحيحة.", "Incorrect email or password.")}</div>`) : shut(ov); }
    if (String(pw || "").length < MINPW) return draw(`<div class="err">${L("كلمة المرور يجب ألا تقل عن 10 أحرف.", "Password must be at least 10 characters.")}</div>`);
    const { data, error } = await sb.auth.signUp({ email: em, password: pw, options: { data: { full_name: f.get("n") || "" }, emailRedirectTo: AUTH_URL } });
    if (error) return draw(`<div class="err">${esc(error.message)}</div>`);
    data.session ? shut(ov) : draw(`<div class="mu">${L("أرسلنا رابط تأكيد إلى بريدك. افتحه لإكمال التسجيل.", "We sent a confirmation link to your email. Open it to finish signing up.")}</div>`);
  };
}
/* ---------- Password recovery (public clients only). The recovery link signs the user in; this screen sets the new password. ---------- */
async function openRecovery() {
  shut(document.querySelector("#ov"));
  const ov = document.createElement("div"); ov.className = "ov"; ov.id = "ov"; document.body.appendChild(ov); mountModal(ov);
  const draw = (body, msg = "") => { ov.innerHTML = `<div class="md"><button type="button" class="x" data-x aria-label="close">✕</button><h2>${L("كلمة مرور جديدة", "New password")}</h2>${body}${msg}</div>`; decorateModal(ov); };
  const blocked = txt => { draw(`<p class="mu" style="font-size:14px">${txt}</p><button class="btn" data-x>${L("حسنًا", "OK")}</button>`); sb.auth.signOut(); };
  draw(`<p class="mu">${L("جارٍ التحقق…", "Verifying…")}</p>`);
  ov.onclick = e => { if (e.target.closest("[data-x]")) shut(ov); };
  /* Admin accounts sign in with Google only: never let this screen set a password on one (client-side guard; the real control is Supabase/MFA). */
  const { data, error } = await sb.rpc("is_admin");
  if (error) return blocked(L("تعذّر التحقق من الحساب. حاول مرة أخرى.", "Could not verify the account. Please try again."));
  if (data === true) return blocked(L("هذا الحساب يسجّل الدخول عبر Google فقط، ولا يمكن تعيين كلمة مرور له من هنا.", "This account signs in with Google only; a password cannot be set here."));
  const form = (msg = "") => draw(`<form id="rf" style="padding:0;border:0;background:none"><label>${L("كلمة المرور الجديدة", "New password")}<input name="p" type="password" required minlength="${MINPW}" autocomplete="new-password"><span class="mu" style="font-size:12px">${L("10 أحرف على الأقل.", "At least 10 characters.")}</span></label><label>${L("تأكيد كلمة المرور", "Confirm password")}<input name="c" type="password" required minlength="${MINPW}" autocomplete="new-password"></label>${msg}<button class="btn">${L("تحديث كلمة المرور", "Update password")}</button></form>`);
  form();
  ov.onclick = async e => { if (e.target.closest("[data-x]")) { shut(ov); if (RECOVERY) { RECOVERY = false; await sb.auth.signOut(); } } };
  ov.onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), pw = String(f.get("p") || ""), c = String(f.get("c") || "");
    if (pw.length < MINPW) return form(`<div class="err">${L("كلمة المرور يجب ألا تقل عن 10 أحرف.", "Password must be at least 10 characters.")}</div>`);
    if (pw !== c) return form(`<div class="err">${L("كلمتا المرور غير متطابقتين.", "The passwords do not match.")}</div>`);
    const { error: ue } = await sb.auth.updateUser({ password: pw });
    if (ue) return form(`<div class="err">${esc(ue.message)}</div>`);
    RECOVERY = false; await sb.auth.signOut();   /* end the recovery session (and others): sign in again with the new password */
    draw(`<p class="mu">${L("تم تحديث كلمة المرور. سجّل الدخول بها الآن.", "Password updated. Sign in with it now.")}</p><button class="btn" data-si>${L("تسجيل الدخول", "Sign in")}</button>`);
    ov.onclick = e2 => { if (e2.target.closest("[data-si]")) openAuth(); else if (e2.target.closest("[data-x]")) shut(ov); };
  };
}
let BRIEFING = false;
async function submitBrief(btn) {
  if (BRIEFING) return;   /* in-flight guard: set synchronously, before the first await */
  BRIEFING = true;
  try { await submitBriefNow(btn); } finally { BRIEFING = false; if (btn && btn.isConnected) btn.disabled = false; }
}
async function submitBriefNow(btn) {
  const svc = SERVICES[B.svc]; btn.disabled = true;
  try {
    if (!sb || !USER) throw new Error(L("سجّل الدخول أولًا.", "Please sign in first."));
    const list = Object.values(B.files).flat();
    if (list.length > 10) throw new Error(L("الحد الأقصى 10 ملفات لكل طلب.", "Maximum 10 files per request."));
    for (const f of list) if (f.size > 10485760) throw new Error(L("حجم الملف يتجاوز 10MB: ", "File exceeds 10MB: ") + f.name);
    const id = crypto.randomUUID();
    const answers = svc.qs.filter(f => f.type !== "file" && B.ans[f.id]).map(f => ({ id: f.id, q: { ar: f.ar, en: f.en }, a: B.ans[f.id] }));
    const projectName = String(B.ans.brand || B.ans.name || "").slice(0, 200) || null;
    /* 1) create the request first */
    const { error } = await sb.from("project_requests").insert({ id, user_id: USER.id, service_type: B.svc, project_name: projectName, brief_answers: answers }); if (error) throw error;
    /* 2) then upload attachments to <user_id>/<request_id>/... and link them */
    const failed = [];
    for (const f of list) {
      const path = `${USER.id}/${id}/${crypto.randomUUID()}.${(f.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin"}`;
      const up = await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type || "application/octet-stream" });
      if (up.error) { failed.push(f.name); continue; }
      const ins = await sb.from("request_attachments").insert({ request_id: id, user_id: USER.id, file_name: f.name.slice(0, 255), file_path: path, file_type: f.type ? f.type.slice(0, 150) : null, file_size: f.size });
      if (ins.error) { failed.push(f.name); await sb.storage.from(BUCKET).remove([path]); }
    }
    B.warn = failed.length ? L("تم استلام الطلب لكن تعذّر رفع بعض الملفات: ", "Your request was received, but some files could not be uploaded: ") + failed.join(", ") : "";
    B.step = 3; render();
  } catch (e) { B.err = L("تعذّر إرسال الطلب: ", "Could not send the request: ") + (e.message || e); render(); }
}
document.addEventListener("click", async e => { const b = e.target.closest('[data-act="logout"]'); if (b) { await sb.auth.signOut(); location.hash = "#/home"; } });
document.addEventListener("submit", async e => { if (e.target.id !== "af") return; e.preventDefault(); const { error } = await sb.from("profiles").update({ full_name: new FormData(e.target).get("n").trim() }).eq("id", USER.id); $("#am").textContent = error ? error.message : L("تم الحفظ.", "Saved."); });
$(".skip").onclick = e => { e.preventDefault(); app.focus({ preventScroll: true }); app.scrollIntoView(); };
$("#lang").onclick = () => { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("lang", lang); } catch (e) {} render(); };
const sideEl = $("#side"), scrim = $("#scrim"), burger = $("#burger");
function setSide(o) {
  sideEl.classList.toggle("open", o); scrim.hidden = !o; sideEl.setAttribute("aria-hidden", String(!o)); burger.setAttribute("aria-expanded", String(o));
  document.body.classList.toggle("noscroll", o);
  if (o) $("#sclose").focus(); else if (document.activeElement && sideEl.contains(document.activeElement)) burger.focus();
}
burger.onclick = () => setSide(!sideEl.classList.contains("open"));
$("#sclose").onclick = () => setSide(false);
scrim.onclick = () => setSide(false);
sideEl.addEventListener("click", e => { if (e.target.closest("a,[data-act=logout]")) setSide(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && sideEl.classList.contains("open")) setSide(false); });
window.addEventListener("hashchange", () => { setSide(false); render(); });
$("#yr").textContent = new Date().getFullYear();
/* Start the project query immediately instead of waiting for the first render (removes one network round-trip from the critical path). */
if ((location.hash || "#/home").slice(2).split("/")[0] in { "": 1, home: 1, work: 1 } && PSTATE === "idle") loadProjects().then(render);
Promise.race([loadSite(), new Promise(r => setTimeout(r, 2500))]).then(() => { SITE_READY = true; render(); });
if (sb) { let first = true, prev = null; sb.auth.onAuthStateChange((ev, session) => { if (ev === "PASSWORD_RECOVERY") { RECOVERY = true; USER = session?.user || null; setTimeout(openRecovery, 0); return; } const id = session?.user?.id || null; if (!first && id === prev) return; first = false; prev = id; USER = session?.user || null; if (USER) applyPending(); render(); checkAdmin(); }); } else render();
})();
