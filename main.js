/* ===== 設定 ===== */
// 出欠回答の送信先（Google Apps Script ウェブアプリ）
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbyl_3F3ppIs-J38dV47dgAOEMZew2gGpOAuk-9GqI-iRFVpYhh1dDqFbnekr4bSVzV0ng/exec";
const WEDDING_AT = "2027-11-27T12:15:00+09:00"; // カウントダウンの基準（挙式開始）

/* ===== 写真差し替え：data-photo の画像があれば表示、無ければ仮グラデーション ===== */
document.querySelectorAll(".photo[data-photo]").forEach(el => {
  const layer = document.createElement("div");
  layer.className = "photo__img";
  el.append(layer);
  const img = new Image();
  img.onload = () => { layer.style.backgroundImage = `url("${el.dataset.photo}")`; layer.classList.add("on"); };
  img.src = el.dataset.photo;
});

/* ===== オープニング：鍵を開ける（?skip または #skip で即スキップ／フッターから再表示） ===== */
(() => {
  const op = document.getElementById("opening"), body = document.body;
  const heroReveal = () => document.querySelectorAll(".hero [data-reveal]").forEach((el, k) => setTimeout(() => el.classList.add("in"), 300 + k * 350));
  let busy = false;
  function open(skip) {
    if (busy) return; busy = true;
    if (skip) { op.classList.add("gone"); body.classList.remove("locked"); heroReveal(); return; }
    op.classList.add("in");                                   // 鍵が差し込まれる
    setTimeout(() => op.classList.add("rot"), 1050);          // 鍵が回る
    setTimeout(() => { op.classList.add("open"); body.classList.remove("locked"); heroReveal(); }, 1950); // 扉が開く
    setTimeout(() => op.classList.add("gone"), 3900);
  }
  document.getElementById("key").addEventListener("click", () => open(false));
  document.getElementById("skip").addEventListener("click", () => open(true));
  document.getElementById("replay").addEventListener("click", () => {
    scrollTo(0, 0); body.classList.add("locked");
    op.querySelectorAll(".door,.keyg,.lock,.opening__hint,.skip").forEach(el => el.style.transition = "none");
    op.classList.remove("gone", "open", "in", "rot"); void op.offsetWidth;
    op.querySelectorAll(".door,.keyg,.lock,.opening__hint,.skip").forEach(el => el.style.transition = "");
    busy = false;
  });
  if (/skip/.test(location.search + location.hash)) open(true);
})();

/* ===== スクロール演出（IntersectionObserver） ===== */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll("[data-reveal]").forEach(el => { if (!el.closest(".hero")) io.observe(el); });

/* ===== カウントダウン（DAYS / HOURS / MINUTES / SECONDS） ===== */
(() => {
  const t = new Date(WEDDING_AT).getTime();
  const q = k => document.querySelector(`[data-cd="${k}"]`);
  const p = (n, l = 2) => String(n).padStart(l, "0");
  const run = () => {
    const d = Math.max(0, t - Date.now());
    q("d").textContent = p(Math.floor(d / 864e5), 3);
    q("h").textContent = p(Math.floor(d / 36e5) % 24);
    q("m").textContent = p(Math.floor(d / 6e4) % 60);
    q("s").textContent = p(Math.floor(d / 1e3) % 60);
  };
  run(); setInterval(run, 1000);
})();

/* ===== Album スライダー（スワイプ・ドット・矢印・自動送り） ===== */
(() => {
  const root = document.querySelector(".album .slider"), track = root.querySelector(".slider__track");
  const n = track.children.length, dotsBox = root.querySelector(".slider__dots");
  let i = 0, timer, sx = null;
  const dots = [...Array(n)].map((_, k) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `${k + 1}枚目`); b.onclick = () => { go(k); restart(); };
    dotsBox.append(b); return b;
  });
  function go(k) {
    i = (k + n) % n; track.style.transform = `translateX(${-100 * i}%)`;
    dots.forEach((d, j) => d.setAttribute("aria-current", j === i));
  }
  function restart() {
    clearInterval(timer);
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches) timer = setInterval(() => go(i + 1), 6000);
  }
  root.querySelectorAll(".slider__btn").forEach(b => b.onclick = () => { go(i + +b.dataset.dir); restart(); });
  track.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
  track.addEventListener("touchend", e => {
    if (sx === null) return; const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); } sx = null;
  });
  go(0); restart();
})();

/* ===== Album ライトボックス（×・背景タップ・前後・矢印キー・スワイプ） ===== */
(() => {
  const items = [...document.querySelectorAll(".alb .photo")].map(p => p.dataset.photo);
  const lb = document.getElementById("lb"), img = document.getElementById("lbImg"), ph = document.getElementById("lbPh");
  let i = 0, x0 = null;
  function show(k) {
    i = (k + items.length) % items.length;
    img.hidden = true; ph.hidden = false; // 画像が無い間は仮枠
    img.onload = () => { img.hidden = false; ph.hidden = true; };
    img.src = items[i];
  }
  const close = () => { lb.classList.remove("on"); document.body.classList.remove("locked"); };
  document.querySelectorAll(".alb").forEach((b, k) => b.addEventListener("click", () => { show(k); lb.classList.add("on"); document.body.classList.add("locked"); }));
  document.getElementById("lbX").onclick = close;
  document.getElementById("lbP").onclick = () => show(i - 1);
  document.getElementById("lbN").onclick = () => show(i + 1);
  lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => {
    if (!lb.classList.contains("on")) return;
    if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1);
  });
  lb.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
  lb.addEventListener("touchend", e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); x0 = null;
  });
})();

/* ===== 出欠フォーム（GASへJSONでPOST） ===== */
(() => {
  const form = document.getElementById("rsvpForm"), thanks = document.getElementById("thanks");
  const status = form.querySelector(".form__status"), btn = form.querySelector(".btn"), label = btn.textContent;
  let sending = false;

  // お子様連れ：チェック時のみ詳細欄を表示。外す／挙式・披露宴ともご欠席なら値をクリアして隠す
  const box = document.getElementById("childBox"), chk = document.getElementById("withChild"), panel = document.getElementById("childPanel");
  const req = ["childName", "childAge", "childMeal"];
  const syncChild = () => {
    panel.hidden = !chk.checked;
    req.forEach(k => form.elements[k].required = chk.checked);
    if (!chk.checked) panel.querySelectorAll("input,select").forEach(el => el.value = "");
  };
  chk.addEventListener("change", syncChild);
  form.querySelectorAll('[name="ceremony"],[name="reception"]').forEach(r => r.addEventListener("change", () => {
    const absent = form.elements.ceremony.value === "ご欠席" && form.elements.reception.value === "ご欠席";
    box.hidden = absent;
    if (absent) { chk.checked = false; syncChild(); }
  }));
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (sending) return;
    status.className = "form__status";
    if (!form.checkValidity()) {
      status.textContent = "未入力の項目があります。必須項目をご確認ください。";
      status.classList.add("err"); form.reportValidity(); return;
    }
    const fd = new FormData(form), data = {};
    const withChild = chk.checked && !box.hidden; // オフ／両方ご欠席で非表示のときは false
    const KEYS = ["name", "kana", "relation", "ceremony", "reception", "childName", "childKana", "childAge", "childMeal", "message"];
    const CHILD_KEYS = ["childName", "childKana", "childAge", "childMeal"];
    KEYS.forEach(k => {
      data[k] = (CHILD_KEYS.includes(k) && !withChild) ? "" : (fd.get(k) || "").toString().trim();
    });
    sending = true; btn.disabled = true; btn.textContent = "送信中..."; status.textContent = "";
    try {
      await fetch(RSVP_ENDPOINT, { method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) });
      form.hidden = true;
      document.querySelector(".rsvp__lead").hidden = true;
      thanks.hidden = false;
      thanks.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      sending = false; btn.disabled = false; btn.textContent = label;
      status.textContent = "送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。";
      status.classList.add("err");
    }
  });
})();
