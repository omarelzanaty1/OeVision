(() => {
const sb = window.sb, app = document.querySelector("#app"), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BUCKET = "project-images", ATT = "client-attachments"; let rows = [];
if (!sb) { app.innerHTML = '<div class="empty">اضبط SUPABASE_URL و SUPABASE_ANON_KEY في config.js</div>'; return; }
const bctx = { sb, app, guard: o => guard(o), exit: note => listView(note) };
const msg = (t, bad) => `<div class="${bad ? "err" : "mu"}">${esc(t)}</div>`;

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  const { data, error } = await sb.rpc("is_admin");
  if (error) return deniedView("تعذّر التحقق من الصلاحيات.");
  if (data !== true) return deniedView("هذا الحساب ليس حساب مدير.");
  document.querySelector("#tabs").hidden = false;
  if (await Builder.restoreCurrent(bctx)) setActive("p"); else go(SECS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "o");
}
/* Non-admin (or unverifiable) session: show nothing of the dashboard and DO NOT sign the user out of the public site. */
function deniedView(t) {
  document.querySelector("#tabs").hidden = true;
  app.innerHTML = `<div class="panel" style="max-width:420px;margin:40px auto;text-align:center"><h1 class="pt">${esc(t)}</h1><div class="row" style="justify-content:center"><a class="btn or" href="index.html#/home">العودة للموقع</a><button class="btn gh" id="so">تسجيل الخروج</button></div></div>`;
  document.querySelector("#so").onclick = async () => { await sb.auth.signOut(); loginView(); };
}
/* Re-verify the session and admin role (server side, via is_admin()) before every sensitive operation. RLS remains the real enforcement. */
let okAt = 0;
async function guard(o = {}) {
  if (o.cache && Date.now() - okAt < 60000) return true;   /* autosave / uploads: re-verify at most once a minute; manual actions always re-verify */
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { loginView("انتهت الجلسة، سجّل الدخول مرة أخرى."); return false; }
  const { data, error } = await sb.rpc("is_admin");
  if (error || data !== true) { okAt = 0; deniedView(error ? "تعذّر التحقق من الصلاحيات." : "هذا الحساب ليس حساب مدير."); return false; }
  okAt = Date.now(); return true;
}
function loginView(e = "") {
  document.querySelector("#tabs").hidden = true;
  app.innerHTML = `<form id="lf" style="max-width:420px;margin:40px auto"><h1 class="pt">تسجيل دخول المدير</h1><label>Email<input name="e" type="email" required autocomplete="username"></label><label>Password<input name="p" type="password" required autocomplete="current-password"></label>${e ? msg(e, 1) : ""}<button class="btn">دخول</button><a class="mu" href="index.html" style="font-size:13px">للدخول بحساب Google: سجّل الدخول من الموقع الرئيسي ثم افتح Dashboard من شريط التنقل.</a></form>`;
  document.querySelector("#lf").onsubmit = async ev => {
    ev.preventDefault(); const f = new FormData(ev.target);
    const { error } = await sb.auth.signInWithPassword({ email: f.get("e"), password: f.get("p") });
    error ? loginView("بيانات الدخول غير صحيحة.") : start();
  };
}

async function listView(note = "") {
  setActive("p");
  const { data, error } = await sb.from("projects").select("*").order("created_at", { ascending: false });
  if (error) { app.innerHTML = msg("تعذّر تحميل المشاريع: " + error.message, 1); return; }
  rows = data;
  app.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center;margin:0 0 20px"><h1 style="margin:0;font-size:clamp(26px,3.4vw,38px)">إدارة الأعمال</h1><button class="btn or" id="add">+ إضافة عمل جديد</button></div>${note ? msg(note) : ""}
  ${rows.length ? rows.map(r => `<div class="arow"><img src="${esc(r.cover_image || "")}" alt=""><div class="grow"><b>${esc(r.title_ar || r.title_en || "(بدون عنوان)")}</b><div class="mu" style="font-size:13px">${r.category === "web" ? "Website Development" : "Graphic Design"} · ${esc(r.year || "")}</div></div><span class="st ${r.is_published ? "pub" : ""}">${r.is_published ? "منشور" : "مسودة"}</span>
  <button class="btn gh sm" data-a="tog" data-id="${r.id}">${r.is_published ? "إخفاء" : "نشر"}</button><button class="btn sm" data-a="edit" data-id="${r.id}">تعديل</button><button class="btn sm dng" data-a="del" data-id="${r.id}">حذف</button></div>`).join("") : `<div class="empty">لا توجد أعمال بعد. اضغط «إضافة عمل جديد».</div>`}`;
  document.querySelector("#add").onclick = () => Builder.open(bctx, null);
}
app.addEventListener("click", async e => {
  const b = e.target.closest("[data-a]"); if (!b) return; const r = rows.find(x => x.id === b.dataset.id);
  if (b.dataset.a === "edit") Builder.open(bctx, r);
  if (b.dataset.a === "tog") { if (!await guard()) return; const { error } = await sb.from("projects").update({ is_published: !r.is_published }).eq("id", r.id); listView(error ? error.message : "تم التحديث."); }
  if (b.dataset.a === "del" && confirm("حذف المشروع نهائيًا مع صوره؟")) {
    if (!await guard()) return;
    const paths = [...new Set(Builder.urlsOf(r).map(Builder.pathOf).filter(Boolean))];
    const { error } = await sb.from("projects").delete().eq("id", r.id);
    if (!error && paths.length) await sb.storage.from(BUCKET).remove(paths);
    listView(error ? error.message : "تم الحذف.");
  }
});
const ST = { new: "طلب جديد", reviewing: "قيد المراجعة", in_progress: "قيد التنفيذ", completed: "مكتمل", rejected: "مرفوض" };
const SV = { logo: "Logo Design", identity: "Visual Identity", graphic: "Graphic Design", web: "Website Development" };
const dt = x => new Date(x).toLocaleString("ar-EG");
document.querySelector("#tabs").onclick = async e => {
  const t = e.target.closest("[data-t]")?.dataset.t; if (!t || !await Builder.canLeave() || !await SiteEditor.canLeave()) return; SiteEditor.close(); setActive(t);
  await go(t);
  const h = app.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
};
const SECS = ["o", "p", "r", "m", "w", "a"];
/* Section router. The hash (#o #p #r #m #w #a) makes a section deep-linkable and survives reload; it is only a view selector, never an authorization signal. */
async function go(t) {
  try { history.replaceState(null, "", "#" + t); } catch (e) {}
  if (t === "o") await overview(); if (t === "p") await listView(); if (t === "r") await reqList(); if (t === "m") await msgList(); if (t === "w") SiteEditor.open(bctx); if (t === "a") await accountView();
}
/* Active section: aria-current on the current tab (and a visible style in style.css). */
function setActive(t) { document.querySelectorAll("#tabs [data-t]").forEach(b => { if (b.dataset.t === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
document.querySelector(".skip").onclick = e => { e.preventDefault(); app.focus({ preventScroll: true }); app.scrollIntoView(); };
let reqs = [];
async function reqList(note = "") {
  setActive("r");
  const { data, error } = await sb.from("project_requests").select("*, profiles(full_name,email), request_attachments(file_name,file_path)").order("created_at", { ascending: false });
  if (error) { app.innerHTML = msg("تعذّر تحميل الطلبات: " + error.message, 1); return; }
  reqs = data;
  app.innerHTML = `<div class="ph"><h1>طلبات العملاء</h1></div>${note ? msg(note) : ""}${reqs.length ? reqs.map(r => `<div class="arow"><div class="grow"><b>${esc(r.profiles?.full_name || "—")}</b><div class="mu" style="font-size:13px">${esc(r.profiles?.email || "")}</div></div><div>${SV[r.service_type] || esc(r.service_type)}</div><div class="mu" style="font-size:13px">${dt(r.created_at)}</div><span class="st ${r.status === "completed" ? "pub" : ""}">${ST[r.status]}</span><button class="btn sm" data-r="${r.id}">فتح</button></div>`).join("") : `<div class="empty">لا توجد طلبات بعد.</div>`}`;
  app.querySelectorAll("[data-r]").forEach(b => b.onclick = () => reqDetail(reqs.find(x => x.id === b.dataset.r)));
}
async function reqDetail(r) {
  setActive("r");
  const urls = await Promise.all((r.request_attachments || []).map(async f => { const { data } = await sb.storage.from(ATT).createSignedUrl(f.file_path, 3600); return { name: f.file_name, url: data?.signedUrl }; }));
  app.innerHTML = `<button class="btn gh sm" id="bk">← الطلبات</button><div class="panel" style="margin-top:16px"><h1 style="margin:0;font-size:clamp(24px,3vw,34px)">${SV[r.service_type] || esc(r.service_type)}</h1>
  <dl><dt>العميل</dt><dd>${esc(r.profiles?.full_name || "—")} · ${esc(r.profiles?.email || "")}</dd><dt>تاريخ الطلب</dt><dd>${dt(r.created_at)}</dd>${(r.brief_answers || []).map(a => `<dt>${esc(a.q?.ar || a.q?.en)}</dt><dd>${esc(a.a)}</dd>`).join("")}
  <dt>الملفات المرفقة</dt><dd>${urls.length ? urls.map(u => `<a class="chip" target="_blank" rel="noopener" href="${esc(u.url || "#")}">${esc(u.name)}</a>`).join(" ") : "—"}</dd></dl>
  <label>حالة الطلب<select id="stt">${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${r.status === k ? "selected" : ""}>${v}</option>`).join("")}</select></label><div id="sm"></div><div><button class="btn" id="ss">حفظ الحالة</button></div></div>`;
  document.querySelector("#bk").onclick = () => reqList();
  document.querySelector("#ss").onclick = async () => { if (!await guard()) return; const { error } = await sb.from("project_requests").update({ status: document.querySelector("#stt").value }).eq("id", r.id); document.querySelector("#sm").innerHTML = msg(error ? error.message : "تم تحديث الحالة.", !!error); if (!error) r.status = document.querySelector("#stt").value; };
}

/* ---------- Overview: real counts only (no fabricated numbers). Every card has its own loading/error state. ---------- */
const nf = n => Number(n).toLocaleString("ar-EG");
const kpi = (label, val, cls = "") => `<div class="kpi ${cls}${val === null ? " na" : ""}"><b>${val === null ? "—" : nf(val)}</b><span>${esc(label)}</span></div>`;
async function overview() {
  setActive("o");
  app.innerHTML = `<div class="ph"><div><h1>نظرة عامة</h1><p class="mu">أرقام حقيقية من قاعدة البيانات.</p></div></div><div class="kpis" aria-busy="true" role="status"><div class="kpi na"><b>…</b><span>جارٍ التحميل</span></div></div>`;
  const q = (t, c) => Promise.resolve(sb.from(t).select(c).order("created_at", { ascending: false })).then(r => r, e => ({ error: e }));
  const [pr, rq, ms] = await Promise.all([q("projects", "id,is_published"), q("project_requests", "id,status,created_at,service_type"), q("contact_messages", "id,name,created_at")]);
  const P = pr.error ? null : pr.data || [], R = rq.error ? null : rq.data || [], M = ms.error ? null : ms.data || [];
  const pub = P ? P.filter(x => x.is_published).length : null, dr = P ? P.length - pub : null;
  const errs = [pr.error && "المشاريع", rq.error && "طلبات العملاء", ms.error && "رسائل التواصل"].filter(Boolean);
  const stRow = R ? Object.entries(ST).map(([k, v]) => `<li class="srow"><span class="stb ${k}">${v}</span> <b>${nf(R.filter(x => x.status === k).length)}</b></li>`).join("") : "";
  const act = [...(R || []).slice(0, 5).map(x => ({ t: x.created_at, k: "r", x: `طلب جديد — ${SV[x.service_type] || esc(x.service_type)}` })), ...(M || []).slice(0, 5).map(x => ({ t: x.created_at, k: "m", x: `رسالة من ${esc(x.name)}` }))].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 6);
  app.innerHTML = `<div class="ph"><div><h1>نظرة عامة</h1><p class="mu">أرقام حقيقية من قاعدة البيانات.</p></div></div>
  ${errs.length ? `<div class="err" role="alert">تعذّر تحميل: ${errs.join("، ")}. <button class="btn gh sm" id="ovr">إعادة المحاولة</button></div>` : ""}
  <div class="kpis">${kpi("إجمالي الأعمال", P && P.length, "hi")}${kpi("أعمال منشورة", pub)}${kpi("مسودات", dr)}${kpi("طلبات العملاء", R && R.length)}${kpi("رسائل التواصل", M && M.length)}</div>
  <p class="mu" style="font-size:13px;margin:-14px 0 24px">حالة «غير مقروءة» للرسائل غير متاحة حاليًا: جدول الرسائل لا يحتوي عمود قراءة ولا صلاحية تحديث.</p>
  ${P && P.length ? `<div class="panel"><b>المنشور مقابل المسودات</b><div class="bar" role="img" aria-label="${pub} منشور، ${dr} مسودة"><i style="width:${(pub / P.length) * 100}%"></i><i style="width:${(dr / P.length) * 100}%"></i></div><div class="mu" style="font-size:13px">${nf(pub)} منشور · ${nf(dr)} مسودة</div></div>` : ""}
  ${R ? `<h2 class="sec-h">الطلبات حسب الحالة</h2><ul class="panel" style="list-style:none;padding:18px;margin:0;gap:10px">${stRow}</ul>` : ""}
  <h2 class="sec-h">آخر النشاط</h2>${act.length ? `<ul class="panel" style="list-style:none;margin:0;gap:10px">${act.map(a => `<li><b>${a.x}</b> <span class="mu" style="font-size:13px">· ${dt(a.t)}</span></li>`).join("")}</ul>` : `<div class="empty">لا يوجد نشاط بعد.</div>`}`;
  const rb = app.querySelector("#ovr"); if (rb) rb.onclick = overview;
}

/* ---------- Contact messages (read-only: the table has no read/unread column and no UPDATE policy) ---------- */
let msgs = [];
async function msgList(note = "") {
  setActive("m");
  app.innerHTML = `<div class="ph"><h1>رسائل التواصل</h1></div><div class="empty" role="status" aria-busy="true">جارٍ التحميل…</div>`;
  if (!await guard()) return;
  const r = await Promise.resolve(sb.from("contact_messages").select("id,user_id,name,email,message,created_at").order("created_at", { ascending: false }).limit(500)).then(x => x, e => ({ error: e }));
  if (r.error) { app.innerHTML = `<div class="ph"><h1>رسائل التواصل</h1></div><div class="empty err" role="alert"><b>تعذّر تحميل الرسائل.</b><button class="btn gh" id="mr">إعادة المحاولة</button></div>`; app.querySelector("#mr").onclick = () => msgList(); return; }
  msgs = r.data || [];
  const draw = () => {
    const qv = (app.querySelector("#mq")?.value || "").trim().toLowerCase(), per = app.querySelector("#mp")?.value || "all", src = app.querySelector("#ms")?.value || "all";
    const now = Date.now(), lim = per === "all" ? 0 : +per * 864e5;
    const list = msgs.filter(m => (!qv || [m.name, m.email, m.message].some(x => String(x || "").toLowerCase().includes(qv))) && (!lim || now - new Date(m.created_at) <= lim) && (src === "all" || (src === "user" ? m.user_id : !m.user_id)));
    app.querySelector("#ml").innerHTML = list.length ? list.map(m => `<button type="button" class="mrow" data-m="${esc(m.id)}"><span><b>${esc(m.name)}</b><br><span class="mu" style="font-size:13px" dir="ltr">${esc(m.email)}</span></span><span class="pv">${esc(String(m.message).replace(/\s+/g, " ").slice(0, 140))}</span><span class="mu" style="font-size:13px">${dt(m.created_at)}</span></button>`).join("") : `<div class="empty">${msgs.length ? "لا توجد نتائج مطابقة." : "لا توجد رسائل بعد."}</div>`;
    app.querySelector("#mc").textContent = `${nf(list.length)} من ${nf(msgs.length)}`;
  };
  app.innerHTML = `<div class="ph"><div><h1>رسائل التواصل</h1><p class="mu" id="mc" role="status"></p></div></div>${note ? msg(note) : ""}
  <div class="tools" role="search"><input id="mq" type="search" placeholder="بحث بالاسم أو البريد أو نص الرسالة" aria-label="بحث في الرسائل"><select id="mp" aria-label="الفترة"><option value="all">كل الفترات</option><option value="7">آخر 7 أيام</option><option value="30">آخر 30 يومًا</option></select><select id="ms" aria-label="المصدر"><option value="all">كل المرسلين</option><option value="user">مستخدمون مسجّلون</option><option value="guest">زوار</option></select></div>
  <div id="ml"></div>${msgs.length >= 500 ? `<p class="mu" style="font-size:13px">يعرض أحدث 500 رسالة فقط.</p>` : ""}`;
  app.querySelectorAll("#mq,#mp,#ms").forEach(x => { x.oninput = draw; x.onchange = draw; }); draw();
  app.querySelector("#ml").onclick = e => { const b = e.target.closest("[data-m]"); if (b) msgDetail(msgs.find(x => x.id === b.dataset.m)); };
}
function msgDetail(m) {
  if (!m) return msgList();
  app.innerHTML = `<button class="btn gh sm" id="bk">← الرسائل</button><div class="panel" style="margin-top:16px"><h1 style="margin:0;font-size:clamp(24px,3vw,34px)">رسالة من ${esc(m.name)}</h1>
  <dl class="kv"><dt>الاسم</dt><dd>${esc(m.name)}</dd><dt>البريد</dt><dd dir="ltr" style="text-align:start"><a href="mailto:${encodeURIComponent(m.email)}" rel="noopener" style="color:var(--bl-t)">${esc(m.email)}</a></dd><dt>التاريخ</dt><dd>${dt(m.created_at)}</dd><dt>المرسل</dt><dd>${m.user_id ? "مستخدم مسجّل" : "زائر"}</dd></dl>
  <div><div class="lbl" style="margin-bottom:8px">الرسالة</div><div class="msgbody">${esc(m.message)}</div></div></div>`;
  app.querySelector("#bk").onclick = () => msgList();
  const h = app.querySelector("h1"); h.tabIndex = -1; h.focus({ preventScroll: true });
}

/* ---------- Admin account (identity from the verified session; Google-only admin, no password UI) ---------- */
async function accountView() {
  setActive("a");
  if (!await guard()) return;
  const { data: { session } } = await sb.auth.getSession(); const u = session && session.user;
  if (!u) return loginView("انتهت الجلسة، سجّل الدخول مرة أخرى.");
  const prov = (u.app_metadata && (u.app_metadata.provider || (u.app_metadata.providers || [])[0])) || "—", fd = x => x ? new Date(x).toLocaleString("ar-EG") : "—";
  app.innerHTML = `<div class="ph"><h1>حساب المدير</h1></div><div class="panel"><dl class="kv"><dt>البريد</dt><dd dir="ltr" style="text-align:start">${esc(u.email || "—")}</dd><dt>طريقة الدخول</dt><dd>${esc(prov === "google" ? "Google" : prov)}</dd><dt>صلاحية المدير</dt><dd>مؤكَّدة الآن من الخادم (is_admin)</dd><dt>آخر تسجيل دخول</dt><dd>${fd(u.last_sign_in_at)}</dd><dt>تاريخ إنشاء الحساب</dt><dd>${fd(u.created_at)}</dd><dt>انتهاء الجلسة الحالية</dt><dd>${session.expires_at ? fd(session.expires_at * 1000) : "—"} <span class="mu" style="font-size:13px">(تُجدَّد تلقائيًا ما دمت متصلًا)</span></dd></dl>
  <p class="mu" style="font-size:13px">يسجّل هذا الحساب الدخول عبر Google فقط. لا يمكن تعيين كلمة مرور من هنا.</p><div><button class="btn gh" id="so2">تسجيل الخروج</button></div></div>`;
  app.querySelector("#so2").onclick = async () => { await sb.auth.signOut(); loginView(); };
}
start();
})();
