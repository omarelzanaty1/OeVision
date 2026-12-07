/* Shared page renderer (public site + Website Editor preview).
   Pages are JSON: {sections:[{id,type,hidden,data}]}; "global" is {assets:{banner,logo,avatar},links:{...}}.
   Nothing here talks to the database: it only turns content into HTML (all user text is escaped, all URLs validated). */
(() => {
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LI = (p, c = "") => `<svg class="li ${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICN = {
  up: LI('<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', "flip"),
  folder: LI('<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>'),
  pin: LI('<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  alert: LI('<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>')
};
/* small icon set for skills / services (Lucide-style, stroke) */
const ICONS = {
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>'
};
const ICON = {   /* social icons: same 20px box, brand colours */
  facebook: '<svg viewBox="0 0 24 24" fill="#1877f2"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="#e4405f" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#e4405f"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="#25d366" stroke-width="2"><path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5L3 21z"/><path fill="#25d366" stroke="none" d="M9 8.5c.4 2.6 2.4 4.8 5.2 5.5l1.3-1.3-2-1-.8.8c-.8-.4-1.6-1.2-2-2l.8-.8-1-2L9 8.5z"/></svg>',
  behance: '<svg viewBox="0 0 24 24" fill="#1769ff"><path d="M22 7h-7V5h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14H15.97c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988H0V5.021h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zM3 11h3.584c2.508 0 2.906-3-.312-3H3v3zm3.391 3H3v3.016h3.341c3.055 0 2.868-3.016.05-3.016z"/></svg>',
  email: '<svg viewBox="0 0 24 24" fill="none" stroke="#f79321" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>'
};
const SOCIALS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["whatsapp", "WhatsApp"], ["behance", "Behance"], ["email", "Email"]];
const LINK_HOSTS = { facebook: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/i, instagram: /(^|\.)instagram\.com$/i, behance: /(^|\.)behance\.net$/i, whatsapp: /(^|\.)(wa\.me|whatsapp\.com)$/i };
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

/* a social/contact value -> a safe href, or "" when it is empty/invalid (invalid links are never rendered) */
function socialHref(k, v) {
  v = String(v || "").trim(); if (!v) return "";
  if (k === "email") { v = v.replace(/^mailto:/i, ""); return EMAIL_RE.test(v) ? "mailto:" + v : ""; }
  if (k === "whatsapp" && /^\+?\d[\d\s-]{6,18}$/.test(v)) return "https://wa.me/" + v.replace(/\D/g, "");
  let u; try { u = new URL(v); } catch (e) { return ""; }
  if (u.protocol !== "https:" || !LINK_HOSTS[k] || !LINK_HOSTS[k].test(u.hostname)) return "";
  return u.href;
}
/* buttons/links inside sections: internal routes, https, mailto, tel only */
function safeHref(u) {
  u = String(u || "").trim(); if (!u) return "";
  if (/^#\/[\w\-/]*$/.test(u)) return u;
  if (/^(mailto:|tel:)[^\s"'<>]+$/i.test(u)) return u;
  try { const x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; }
}
const safeImg = u => { u = String(u || "").trim(); return /^(https:\/\/|assets\/|blob:|data:image\/(png|jpe?g|webp|gif);base64,)/.test(u) ? u : ""; };

/* ---------- defaults (the site as it was before the editor existed; never invented content) ---------- */
const SERVICES = [["تصميم شعار", "Logo Design"], ["الهوية البصرية", "Visual Identity"], ["تطوير المواقع", "Website Development"], ["التصميم الجرافيكي", "Graphic Design"]];
let uidN = 0;
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : "x" + Date.now().toString(36) + (uidN++));
const T = (ar, en) => ({ ar, en });
function defaultGlobal(site) {
  const l = (site && site.links) || {}, links = {};
  SOCIALS.forEach(([k]) => { links[k] = { url: k === "email" ? (l.email || "") : (l[k] || ""), visible: true }; });
  return { assets: { banner: { url: "assets/banner.png", w: 2080, h: 696, focus: { x: 50, y: 50, zoom: 1 }, ratio: "auto" }, logo: { url: "assets/logo.svg" }, avatar: { url: "", focus: { x: 50, y: 50, zoom: 1 } } }, links };
}
function newSection(type) {
  const base = { id: uid(), type, hidden: false };
  const D = {
    profile: { name: T("Omar Elzanaty", "Omar Elzanaty"), headline: T("Visual Identity Designer & Web Developer", "Visual Identity Designer & Web Developer"), location: T("Egypt", "Egypt"), pitch: T("", ""), buttons: [{ id: uid(), label: T("أعمالي", "My Work"), href: "#/work", style: "or" }, { id: uid(), label: T("Project Brief", "Project Brief"), href: "#/brief", style: "gh" }] },
    about: { title: T("نبذة عني", "About Me"), body: T("", "") },
    skills: { title: T("المهارات والأدوات", "Skills & Tools"), items: [] },
    experience: { title: T("الخبرات", "Experience"), items: [] },
    education: { title: T("التعليم", "Education"), items: [] },
    services: { title: T("الخدمات", "Services"), items: [] },
    projects: { title: T("أعمال مختارة", "Selected Work"), limit: 6, category: "all", showAll: true },
    gallery: { title: T("معرض صور", "Image Gallery"), cols: 3, images: [] },
    text: { title: T("", ""), body: T("", "") },
    vision: { title: T("كيف أرى التصميم", "How I see design"), intro: T("", ""), items: [] },
    process: { title: T("كيف تتحول الفكرة إلى واقع", "How an idea becomes real"), intro: T("", ""), items: [] },
    values: { title: T("لماذا تعمل معي", "Why work with me"), items: [] },
    contact: { title: T("تواصل معي", "Contact"), lead: T("", ""), buttons: [{ id: uid(), label: T("أرسل رسالة", "Send a message"), href: "#/contact", style: "or" }, { id: uid(), label: T("Project Brief", "Project Brief"), href: "#/brief", style: "gh" }] },
    custom: { title: T("", ""), body: T("", ""), image: { url: "", w: 0, h: 0 }, imageSide: "start", buttons: [] }
  };
  return { ...base, data: D[type] || {} };
}
function defaultPage(key, site) {
  site = site || {};
  if (key === "global") return defaultGlobal(site);
  if (key === "home") {
    const s = t => newSection(t), mk = (t, id, f) => { const x = s(t); x.id = id; if (f) f(x.data); return x; };
    const it = (a, b) => ({ id: uid(), title: T(a[0], a[1]), desc: T(b[0], b[1]) });
    return { sections: [
      mk("profile", "h-profile", d => { d.pitch = T("أحوّل فكرة مشروعك إلى هوية يتعرّف عليها الناس، وإلى موقع يعمل فعلًا.", "I turn business ideas into identities people recognise, and websites that work."); }),
      mk("about", "h-about", d => { d.body = T("أنا عمر الزناتي، مصمم هويات بصرية ومطور مواقع إلكترونية من مصر. أعمل على تحويل الأفكار إلى هويات بصرية مميزة وتجارب رقمية احترافية، من خلال الجمع بين الإبداع والتصميم والتكنولوجيا.\n\nهدفي هو مساعدة العلامات التجارية والأفراد على بناء حضور قوي ومميز، سواء من خلال تصميم هوية بصرية متكاملة أو تطوير موقع إلكتروني يعكس قيمة المشروع ويحقق أهدافه.", "I'm Omar Elzanaty, a visual identity designer and web developer from Egypt. I turn ideas into distinctive visual identities and professional digital experiences by combining creativity, design and technology.\n\nMy goal is to help brands and individuals build a strong, memorable presence, whether through a complete visual identity or a website that reflects the value of the project and achieves its goals."); }),
      mk("vision", "h-vision", d => {
        d.intro = T("التصميم ليس زينة. هو الطريقة التي تتحول بها الفكرة إلى شيء يفهمه الناس ويثقون به.", "Design isn't decoration. It's how an idea becomes something people understand and trust.");
        d.items = [it(["الفكرة", "Idea"], ["كل مشروع يبدأ بشيء غير واضح: اسم، أو إحساس، أو حاجة لا شكل لها بعد.", "Every project starts as something unclear: a name, a feeling, a need with no shape yet."]),
          it(["الاستراتيجية", "Strategy"], ["لمن هذا العمل؟ بماذا يجب أن يشعروا؟ وماذا نريدهم أن يفعلوا بعده؟", "Who is it for, what should they feel, and what should they do next?"]),
          it(["التواصل البصري", "Visual communication"], ["الشكل واللون والخط تقول المعنى قبل أن تُقرأ كلمة واحدة.", "Shape, colour and type say it before a single word is read."]),
          it(["الهوية", "Identity"], ["حين تتكرر هذه القرارات باتساق، تصبح علامة يتعرّف عليها الناس.", "Repeated consistently, those choices become a brand people recognise."]),
          it(["التجربة", "Experience"], ["على الشاشة يجب أن تكون الهوية سهلة الاستخدام: واضحة وسريعة وتدفع للخطوة التالية.", "On a screen, identity has to be usable: clear, quick, and easy to act on."]),
          it(["التقنية", "Technology"], ["الكود هو ما يجعلها حقيقية، وما يسمح لها بأن تكبر.", "Code is what makes it real, and what lets it grow."])]; }),
      mk("services", "h-services", d => {
        const V = [["إنشاء علامة بسيطة يسهل تذكّرها، وتعمل بنفس الوضوح على أيقونة صغيرة وعلى لافتة كبيرة.", "A simple, memorable mark that works as clearly on a tiny icon as on a sign."], ["ألوان وخطوط وقواعد تجعل كل ما تنشره يبدو من علامة واحدة.", "Colours, type and rules that make everything you publish look like one brand."], ["موقع واضح وسهل الاستخدام، من الشاشة الأولى حتى نموذج التواصل.", "A clear, easy-to-use website, from the first screen to the contact form."], ["منشورات ومطبوعات وعروض توصل فكرة واحدة بنظرة واحدة.", "Posts, print and presentations that deliver one idea at a glance."]];
        d.title = T("ماذا أصنع لك", "What I create for you");
        d.items = SERVICES.map((x, i) => ({ id: uid(), title: T(x[0], x[1]), desc: T(V[i][0], V[i][1]), href: "#/brief", icon: "" })); }),
      mk("process", "h-process", d => {
        d.intro = T("هذه مراحل عمل، لا منهجية جاهزة. تتغير بحسب المشروع.", "These are stages of work, not a fixed methodology. They shift with the project.");
        d.items = [it(["اكتشف", "Discover"], ["أبدأ بالاستماع: مشروعك وجمهورك وما جرّبته وما تريده.", "I start by listening: your business, your audience, what you've tried and what you want."]),
          it(["افهم", "Understand"], ["أحوّل الحديث إلى بريف قصير وواضح نتفق عليه.", "I turn the conversation into a short, clear brief we both agree on."]),
          it(["تصوّر", "Conceptualize"], ["اتجاهات ورسومات أولية قبل أي تلميع.", "Directions and rough sketches before anything is polished."]),
          it(["صمّم", "Design"], ["الاتجاه المختار يصبح العمل الحقيقي: هوية وتخطيطات وشاشات.", "The chosen direction becomes the real work: identity, layouts, screens."]),
          it(["ابنِ", "Build"], ["في المواقع أطوّر ما صمّمته بنفسي، فيخرج الناتج مطابقًا للتصميم.", "For websites I build what I designed, so the result matches the design."]),
          it(["حسّن", "Refine"], ["مراجعة وتعديل وتجهيز الملفات، وتسليم ما يمكنك استخدامه فعلًا.", "Review, adjust, prepare the files, and hand over what you can actually use."])]; }),
      mk("projects", "h-projects", d => { d.title = T("أعمال تشهد على ما أقدّمه", "Work that shows it"); }),
      mk("skills", "h-skills", d => { d.items = (site.skills || []).map(x => ({ id: uid(), name: T(x.ar || "", x.en || ""), icon: "", image: "", desc: T("", ""), category: x.group || "", hidden: false })); }),
      mk("experience", "h-exp", d => { d.items = (site.experience || []).map(x => ({ id: uid(), title: x.title || T("", ""), org: x.org || T("", ""), start: x.period || "", end: "", present: false, desc: x.desc || T("", ""), hidden: false })); }),
      mk("education", "h-edu", d => { d.items = (site.education || []).map(x => ({ id: uid(), title: x.title || T("", ""), org: x.org || T("", ""), start: x.period || "", end: "", present: false, desc: x.desc || T("", ""), hidden: false })); }),
      mk("values", "h-values", d => {
        d.items = [it(["التفكير الإبداعي", "Creative thinking"], ["أبدأ من الفكرة لا من القالب. يجب أن يجيب الشعار أو الموقع أولًا عن سؤال واحد: ما هذا النشاط؟ من نظرة واحدة.", "I start from the idea, not the template. A logo or a site should first answer one question: what is this business, at a glance?"]),
          it(["الانتباه للتفاصيل", "Attention to detail"], ["المسافات والمحاذاة وتجهيز الملفات وشعور الزر حين تضغط عليه. التفاصيل الصغيرة هي ما يجعل العمل يبدو منتهيًا.", "Spacing, alignment, file preparation, how a button feels when you press it. Small things are what make work look finished."]),
          it(["فهم العلاقة بين التصميم والعمل", "Design that understands business"], ["أسأل ماذا يجب أن يفعل التصميم لك: يبيع أو يشرح أو يُتذكَّر. ثم أصمّم نحو ذلك.", "I ask what the design has to do for you: sell, explain, be remembered. Then I design toward that."]),
          it(["الإبداع مع التقنية", "Creativity with technology"], ["أصمّم وأبرمج. ما أرسمه هو ما يُبنى، فلا يضيع شيء بين التصميم والموقع الفعلي.", "I design and I build. What I draw is what gets built, so nothing is lost between the mockup and the live site."]),
          it(["عمل له هدف", "Purposeful work"], ["لكل قرار سبب أستطيع شرحه لك. وما لا يستحق مكانه يُحذف.", "Every decision has a reason I can explain to you. What doesn't earn its place goes."])]; }),
      mk("contact", "h-contact", d => {
        d.title = T("عندك فكرة؟ لنحوّلها إلى واقع.", "Have an idea? Let's make it real.");
        d.lead = T("صِف مشروعك في الـ Project Brief، أو أرسل لي رسالة مباشرة.", "Describe your project in the brief, or just send me a message.");
        d.buttons = [{ id: uid(), label: T("ابدأ مشروعًا", "Start a Project"), href: "#/brief", style: "or" }, { id: uid(), label: T("أرسل رسالة", "Send a message"), href: "#/contact", style: "gh" }]; })
    ] };
  }
  const core = { work: ["w-core", T("الأعمال", "Work")], brief: ["b-core", T("Project Brief", "Project Brief")], contact: ["c-core", T("تواصل معي", "Contact")] }[key];
  return core ? { sections: [{ id: core[0], type: "core", core: key, hidden: false, data: { title: core[1], desc: T("", "") } }] } : { sections: [] };
}
/* a stored page is only trusted when it has the expected shape; otherwise fall back to the defaults */
function normalize(key, c, site) {
  if (key === "global") { const d = defaultGlobal(site); if (!c || typeof c !== "object") return d; return { assets: { banner: { ...d.assets.banner, ...((c.assets || {}).banner || {}) }, logo: { ...d.assets.logo, ...((c.assets || {}).logo || {}) }, avatar: { ...d.assets.avatar, ...((c.assets || {}).avatar || {}) } }, links: Object.fromEntries(SOCIALS.map(([k]) => [k, { ...d.links[k], ...((c.links || {})[k] || {}) }])) }; }
  if (!c || !Array.isArray(c.sections)) return defaultPage(key, site);
  return { sections: c.sections.filter(s => s && typeof s === "object" && typeof s.type === "string").map(s => ({ ...s, id: String(s.id || uid()), hidden: !!s.hidden, data: s.data && typeof s.data === "object" ? s.data : {} })) };
}

/* ---------- story art (inline SVG, decorative; the copy next to it carries the meaning) ---------- */
const MARK = '<circle cx="132" cy="150" r="52" fill="none" stroke="#F79321" stroke-width="28"/><g fill="#EFEAE0"><rect x="236" y="98" width="26" height="104"/><rect x="236" y="98" width="62" height="26"/><rect x="236" y="137" width="48" height="26"/><rect x="236" y="176" width="62" height="26"/></g><rect x="196" y="186" width="14" height="14" fill="#15130F"/>';
const PROC_ART = `<svg class="pr-art" viewBox="0 0 400 300" aria-hidden="true" focusable="false">
<g class="pg dots on" data-s="0"><circle cx="60" cy="70" r="5"/><circle cx="130" cy="40" r="3"/><circle cx="210" cy="90" r="6"/><circle cx="300" cy="50" r="4"/><circle cx="350" cy="120" r="5"/><circle cx="90" cy="170" r="4"/><circle cx="170" cy="210" r="6"/><circle cx="260" cy="180" r="3"/><circle cx="330" cy="240" r="5"/><circle cx="50" cy="250" r="3"/><circle cx="240" cy="260" r="4"/><circle cx="130" cy="120" r="3"/></g>
<g class="pg lines" data-s="1"><path d="M60 70 130 120 210 90 300 50M210 90 260 180 350 120M130 120 90 170 170 210 260 180M170 210 240 260 330 240"/></g>
<g class="pg guides" data-s="2"><circle cx="132" cy="150" r="52"/><circle cx="132" cy="150" r="38"/><path d="M236 98h62M236 98v104M236 137h48M236 176h62M20 150h360M200 30v240"/></g>
<g class="pg mark" data-s="3">${MARK}</g>
<g class="pg frame" data-s="4"><rect x="20" y="20" width="360" height="260"/><path d="M20 46h360M40 250h120M40 262h80"/><circle cx="36" cy="33" r="4"/><circle cx="50" cy="33" r="4"/><rect class="btn-s" x="300" y="240" width="60" height="22"/></g>
<g class="pg polish" data-s="5"><path d="M132 78v144M80 150h240M298 98v-14M262 98v-14"/><circle class="ok-s" cx="350" cy="66" r="16"/><path class="ok-t" d="m342 66 6 6 11-13"/></g></svg>`;
const CAP_ART = [
  `<svg viewBox="0 0 320 240" aria-hidden="true" focusable="false"><circle cx="110" cy="112" r="68" fill="none" stroke="#15130F" stroke-width="1.5" stroke-dasharray="4 5"/><circle cx="110" cy="112" r="46" fill="none" stroke="#F79321" stroke-width="26"/><rect x="196" y="92" width="22" height="82" fill="#0F72BA"/><rect x="196" y="92" width="52" height="22" fill="#0F72BA"/><rect x="196" y="122" width="40" height="22" fill="#0F72BA"/><rect x="196" y="152" width="52" height="22" fill="#0F72BA"/><rect x="40" y="196" width="14" height="14" fill="#15130F"/><rect x="66" y="188" width="30" height="30" fill="#15130F"/><circle cx="110" cy="203" r="0"/></svg>`,
  `<svg viewBox="0 0 320 240" aria-hidden="true" focusable="false"><circle cx="70" cy="70" r="40" fill="#F79321"/><rect x="110" y="30" width="80" height="80" fill="#0F72BA"/><rect x="200" y="30" width="80" height="80" fill="#15130F"/><text x="40" y="190" font-family="Bricolage Grotesque,sans-serif" font-weight="700" font-size="84" fill="#15130F">Aa</text><path d="M180 150h100M180 170h70M180 190h90" stroke="#15130F" stroke-width="3"/></svg>`,
  `<svg viewBox="0 0 320 240" aria-hidden="true" focusable="false"><rect x="30" y="30" width="260" height="180" fill="none" stroke="#15130F" stroke-width="2"/><path d="M30 56h260" stroke="#15130F" stroke-width="2"/><circle cx="46" cy="43" r="4" fill="#15130F"/><circle cx="60" cy="43" r="4" fill="#15130F"/><path d="M52 90h70M72 110h110M72 130h60M52 150h90" stroke="#0F72BA" stroke-width="6"/><path d="M200 90h60M210 110h50M200 130h40" stroke="#F79321" stroke-width="6"/><text x="196" y="190" font-family="Bricolage Grotesque,sans-serif" font-weight="700" font-size="34" fill="#15130F">&lt;/&gt;</text></svg>`,
  `<svg viewBox="0 0 320 240" aria-hidden="true" focusable="false"><rect x="60" y="24" width="150" height="192" fill="#0F72BA"/><circle cx="170" cy="90" r="46" fill="#F79321"/><rect x="60" y="150" width="150" height="14" fill="#EFEAE0"/><rect x="60" y="174" width="96" height="14" fill="#EFEAE0"/><rect x="190" y="130" width="86" height="86" fill="#15130F"/><path d="m190 216 43-60 43 60z" fill="#EFEAE0"/></svg>`
];

/* ---------- rendering ---------- */
const ratioCss = r => String(r).replace("/", " / ");
function bannerRatio(b) {
  const nat = b.w && b.h ? Math.min(6, Math.max(1.5, b.w / b.h)) : 3, set = String(b.ratio || "auto");
  const d = set === "auto" ? nat : (() => { const [a, c] = set.split("/").map(Number); return a / (c || 1) || nat; })();
  return { d: d.toFixed(3), m: Math.min(d, 3).toFixed(3), nat };
}
const focusCss = f => { f = f || {}; const x = Number.isFinite(+f.x) ? +f.x : 50, y = Number.isFinite(+f.y) ? +f.y : 50, z = Number.isFinite(+f.zoom) ? +f.zoom : 1; return `object-position:${x}% ${y}%;${z > 1 ? `transform:scale(${z});transform-origin:${x}% ${y}%;` : ""}`; };
function socialLinks(G) { return SOCIALS.map(([k, n]) => { const l = (G.links || {})[k] || {}; return { k, n, href: l.visible === false ? "" : socialHref(k, l.url) }; }).filter(x => x.href); }
const socHtml = list => list.length ? `<div class="soc">${list.map(x => `<a href="${esc(x.href)}" ${x.k === "email" ? "" : 'target="_blank" rel="noopener"'} aria-label="${x.n}">${ICON[x.k]}<span>${x.n}</span></a>`).join("")}</div>` : "";

function render(key, page, G, ctx) {
  const { L, P } = ctx, T2 = o => esc(P(o)), id = { profile: "top", about: "about", vision: "vision", process: "process", values: "values", skills: "skills", projects: "selected-work", experience: "experience", education: "education", services: "services", contact: "contact" };
  let n = 0;
  const btns = (arr, mt = 0) => { const b = (arr || []).map(x => ({ ...x, href: safeHref(x.href) })).filter(x => x.href && P(x.label)); return b.length ? `<div class="row"${mt ? "" : ' style="margin-top:0"'}>${b.map(x => `<a class="btn ${x.style === "gh" ? "gh" : "or"}" href="${esc(x.href)}">${T2(x.label)}</a>`).join("")}</div>` : ""; };
  const head = (num, t) => `<div class="hs-h"><span class="lbl">${num}</span>${P(t) ? `<h2>${T2(t)}</h2>` : ""}</div>`;
  const para = o => String(P(o) || "").split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  const vis = a => (a || []).filter(x => x && !x.hidden);
  const sec = (s, inner, o = {}) => { n++; const num = String(n).padStart(2, "0"); return `<section class="hs${o.cls ? " " + o.cls : ""}" id="${esc(o.id || id[s.type] || "s-" + s.id)}" data-sec="${esc(s.id)}"><div class="wrap">${o.nohead ? "" : head(num, s.data.title)}${o.intro && P(s.data.intro) ? `<p class="intro">${esc(P(s.data.intro))}</p>` : ""}${inner}</div></section>`; };
  const period = x => { const a = String(x.start || "").trim(), b = x.present ? L("حتى الآن", "Present") : String(x.end || "").trim(); return a && b ? `${esc(a)} – ${esc(b)}` : esc(a || b); };
  const tl = arr => `<ol class="tl">${arr.map(x => `<li><b>${T2(x.title)}</b><span class="mu">${[P(x.org) ? T2(x.org) : "", period(x)].filter(Boolean).join(" · ")}</span>${P(x.desc) ? `<p class="mu">${T2(x.desc)}</p>` : ""}</li>`).join("")}</ol>`;
  const out = [];
  for (const s of page.sections) {
    if (s.hidden) continue; const d = s.data || {};
    if (s.type === "profile") {
      /* Hero. Default assets -> bundled portrait; an uploaded banner becomes the cinematic backdrop; an uploaded photo replaces the portrait. */
      const b = G.assets.banner, av = G.assets.avatar, lg = G.assets.logo, bu = safeImg(b.url), lu = safeImg(lg.url), au = safeImg(av.url), dflt = bu === "assets/banner.png";
      const words = String(P(d.name) || "").trim().split(/\s+/).filter(Boolean);
      let ci = 0; const split = w => /[\u0600-\u06FF]/.test(w) ? `<span class="ch" style="--i:${ci++}">${esc(w)}</span>` : [...w].map(c => `<span class="ch" style="--i:${ci++}">${esc(c)}</span>`).join("");
      const nm = words.length ? words.map((w, i) => `<span class="w${i === words.length - 1 && words.length > 1 ? " ac" : ""}" dir="${/[\u0600-\u06FF]/.test(w) ? "rtl" : "ltr"}">${split(w)}</span>`).join(" ") : "";
      const ph = au ? `<img class="pf-photo" src="${esc(au)}" style="${focusCss(av.focus).replace(/transform[^;]*;|transform-origin[^;]*;/g, "")}" alt="${esc(P(d.name))}" width="560" height="640" fetchpriority="high" decoding="async">`
        : dflt ? `<picture><source type="image/webp" srcset="assets/portrait-420.webp 480w, assets/portrait.webp 760w" sizes="(max-width:900px) 38vw, 200px"><img class="pf-photo" src="assets/portrait.webp" alt="${esc(P(d.name))}" width="760" height="950" fetchpriority="high" decoding="async"></picture>`
        : bu ? `<img class="pf-photo" src="${esc(bu)}" style="${focusCss(b.focus)}" alt="${esc(P(d.name))}" ${b.w ? `width="${+b.w}" height="${+b.h}"` : ""} fetchpriority="high" decoding="async">` : "";
      out.push(`<section class="pf hero" id="top" data-sec="${esc(s.id)}">${bu && !dflt ? `<div class="cover" aria-hidden="true"><img src="${esc(bu)}" style="${focusCss(b.focus)}" alt="" ${b.w ? `width="${+b.w}" height="${+b.h}"` : ""} decoding="async"></div>` : ""}
      <div class="wrap hero-in"><div class="hx-top">${lu ? `<img class="pf-logo" src="${esc(lu)}" alt="O.E." width="40" height="40">` : ""}<span class="live" dir="ltr">Creativity Meets Technology.</span>${P(d.location) ? `<span class="loc" dir="ltr">${T2(d.location)}</span>` : ""}<span>${L("استوديو · أعمال مختارة", "Studio · Selected work")}</span></div>
      <div class="hero-t">${nm ? `<h1 class="hero-n" aria-label="${esc(P(d.name))}">${nm}</h1>` : ""}${P(d.headline) ? `<p class="hl" dir="ltr">${T2(d.headline)}</p>` : ""}${P(d.pitch) ? `<p class="pitch">${T2(d.pitch)}</p>` : ""}${btns(d.buttons, 1)}<button type="button" class="cue" data-go="vision"><i aria-hidden="true"></i>${L("شاهد كيف أفكّر", "See how I think")}</button></div>
      <figure class="hero-p"><div class="hero-st"><canvas class="gl" aria-hidden="true"></canvas><div class="mono-fb" aria-hidden="true" dir="ltr">O<b>.</b>E</div>${ph ? `<div class="hero-f">${ph}</div>` : ""}<span class="tag" aria-hidden="true">Fig. 01</span></div><figcaption><span>${L("الشعار ثلاثي الأبعاد", "O.E monogram")}</span><span>${L("حرّك المؤشر أو المس المجسّم", "Move or tap the monogram")}</span></figcaption></figure></div>
      <div class="mq" aria-hidden="true"><div class="mq-t">${"<span>Creativity Meets Technology</span><b>✺</b>".repeat(6)}</div></div></section>`);
    } else if (s.type === "about") {
      const ps = para(d.body); if (!ps.length) continue;
      out.push(sec(s, `<div class="about-r">${ps.map((t, i) => `<p class="${i ? "mu" : "lead"}">${esc(t)}</p>`).join("")}</div>`, { cls: "chap-about" }));
    } else if (s.type === "vision") {
      const it = vis(d.items).filter(x => P(x.title)); if (!it.length) continue;
      out.push(sec(s, `<div class="vs" style="--n:${it.length}" data-n="${it.length}"><div class="vs-pin"><div class="vs-stage"><canvas class="gl" aria-hidden="true"></canvas><div class="mono-fb" aria-hidden="true" dir="ltr">O<b>.</b>E</div><span class="tag" aria-hidden="true">${L("الفكرة ← الهوية", "Idea → Identity")}</span></div><ol class="vs-steps">${it.map((x, i) => `<li class="${i ? "" : "on"}" data-i="${i}"><span class="lbl">${String(i + 1).padStart(2, "0")}</span><b>${T2(x.title)}</b>${P(x.desc) ? `<p>${T2(x.desc)}</p>` : ""}</li>`).join("")}</ol></div></div>`, { cls: "vision", intro: 1 }));
    } else if (s.type === "process") {
      const it = vis(d.items).filter(x => P(x.title)); if (!it.length) continue;
      out.push(sec(s, `<div class="pr" data-step="0"><div class="pr-tabs" role="tablist" aria-label="${esc(P(d.title))}">${it.map((x, i) => `<button type="button" role="tab" class="pr-t${i ? "" : " on"}" id="pt-${esc(s.id)}-${i}" aria-selected="${i ? "false" : "true"}" aria-controls="pp-${esc(s.id)}" tabindex="${i ? -1 : 0}" data-i="${i}"><span class="lbl">${String(i + 1).padStart(2, "0")}</span><b>${T2(x.title)}</b></button>`).join("")}</div><div class="pr-stage" id="pp-${esc(s.id)}" role="tabpanel" aria-live="polite">${PROC_ART}<div class="pr-copy">${it.map((x, i) => `<div class="pr-c${i ? "" : " on"}" data-i="${i}"><b>${T2(x.title)}</b>${P(x.desc) ? `<p>${T2(x.desc)}</p>` : ""}</div>`).join("")}</div></div></div>`, { cls: "process", intro: 1 }));
    } else if (s.type === "values") {
      const it = vis(d.items).filter(x => P(x.title)); if (!it.length) continue;
      out.push(sec(s, `<ol class="vals">${it.map((x, i) => `<li><span class="vn" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><h3>${T2(x.title)}</h3>${P(x.desc) ? `<p>${T2(x.desc)}</p>` : ""}</li>`).join("")}</ol>`, { cls: "values" }));
    } else if (s.type === "skills") {
      const it = vis(d.items).filter(x => P(x.name)); if (!it.length) continue;
      const cats = [...new Set(it.map(x => String(x.category || "").trim()))];
      const chip = x => { const im = safeImg(x.image); return `<span class="chip sk" title="${esc(P(x.desc))}">${im ? `<img src="${esc(im)}" alt="" width="18" height="18" loading="lazy">` : ICONS[x.icon] ? LI(ICONS[x.icon]) : ""}${T2(x.name)}</span>`; };
      out.push(sec(s, cats.length > 1 || cats[0] ? cats.map(c => `${c ? `<h3 class="cat">${esc(c)}</h3>` : ""}<div class="chips big">${it.filter(x => String(x.category || "").trim() === c).map(chip).join("")}</div>`).join("") : `<div class="chips big">${it.map(chip).join("")}</div>`));
    } else if (s.type === "experience" || s.type === "education") {
      const it = vis(d.items).filter(x => P(x.title) || P(x.org)); if (!it.length) continue; out.push(sec(s, tl(it)));
    } else if (s.type === "services") {
      const it = vis(d.items).filter(x => P(x.title)); if (!it.length) continue;
      out.push(sec(s, `<div class="cap" data-n="${it.length}"><div class="cap-l" role="tablist" aria-label="${esc(P(d.title))}">${it.map((x, i) => `<button type="button" role="tab" class="cap-b${i ? "" : " on"}" id="cb-${esc(s.id)}-${i}" aria-selected="${i ? "false" : "true"}" aria-controls="cp-${esc(s.id)}-${i}" tabindex="${i ? -1 : 0}" data-i="${i}"><span class="lbl">${String(i + 1).padStart(2, "0")}</span><b>${T2(x.title)}</b>${ICN.up}</button>`).join("")}</div><div class="cap-p">${it.map((x, i) => { const h = safeHref(x.href) || "#/brief"; return `<div class="cap-i${i ? "" : " on"}" id="cp-${esc(s.id)}-${i}" role="tabpanel" aria-labelledby="cb-${esc(s.id)}-${i}" data-i="${i}"><div class="cap-art">${CAP_ART[i % CAP_ART.length]}</div>${P(x.desc) ? `<p class="cap-d">${T2(x.desc)}</p>` : ""}<a class="btn or" href="${esc(h)}">${L("ابدأ مشروعًا", "Start a project")} ${ICN.up}</a></div>`; }).join("")}</div></div>`, { cls: "chap-cap" }));
    } else if (s.type === "projects") {
      const list = ctx.projectList(d.category), more = ctx.projectsReady() && list.length && d.showAll !== false ? `<div class="row"><a class="btn gh" href="#/work">${L("عرض كل الأعمال", "View all work")} ${ICN.up}</a></div>` : "";
      out.push(sec(s, (ctx.spreads || ctx.projects)(list, Math.max(1, Math.min(24, +d.limit || 6)), false) + more, { cls: "chap-work" }));
    } else if (s.type === "gallery") {
      const im = vis(d.images).filter(x => safeImg(x.url)); if (!im.length) continue;
      out.push(sec(s, `<div class="gal" style="--c:${Math.max(1, Math.min(4, +d.cols || 3))}">${im.map(x => `<figure><img loading="lazy" decoding="async" src="${esc(safeImg(x.url))}" alt="${esc(P(x.caption))}" ${x.w ? `width="${+x.w}" height="${+x.h}"` : ""}>${P(x.caption) ? `<figcaption class="mu">${T2(x.caption)}</figcaption>` : ""}</figure>`).join("")}</div>`));
    } else if (s.type === "text") {
      const ps = para(d.body); if (!ps.length && !P(d.title)) continue;
      out.push(sec(s, `<div class="about-r">${ps.map((t, i) => `<p class="${i ? "mu" : "lead"}">${esc(t)}</p>`).join("")}</div>`));
    } else if (s.type === "custom") {
      const ps = para(d.body), im = safeImg((d.image || {}).url); if (!ps.length && !im && !P(d.title) && !(d.buttons || []).length) continue;
      out.push(sec(s, `<div class="cust ${im ? "has-img" : ""} ${d.imageSide === "end" ? "rev" : ""}">${im ? `<img src="${esc(im)}" alt="" loading="lazy" decoding="async" ${d.image.w ? `width="${+d.image.w}" height="${+d.image.h}"` : ""}>` : ""}<div>${ps.map((t, i) => `<p class="${i ? "mu" : "lead"}">${esc(t)}</p>`).join("")}${btns(d.buttons, 1)}</div></div>`));
    } else if (s.type === "contact") {
      out.push(sec(s, `<div class="cta"><div class="cta-t">${P(d.lead) ? `<p class="cta-l">${T2(d.lead)}</p>` : ""}${btns(d.buttons, 1)}${socHtml(socialLinks(G))}</div><div class="cta-m" aria-hidden="true"><canvas class="gl"></canvas><div class="mono-fb" dir="ltr">O<b>.</b>E</div></div></div>`, { cls: "chap-cta" }));
    } else if (s.type === "core") {
      out.push(`<div data-sec="${esc(s.id)}">${ctx.core(s.core || key, d)}</div>`);
    }
  }
  return out.join("");
}
window.SEC = { esc, ICN, ICON, ICONS, LI, SOCIALS, socialHref, safeHref, safeImg, socialLinks, socHtml, defaultPage, defaultGlobal, normalize, newSection, render, uid, T, bannerRatio, focusCss };
})();
