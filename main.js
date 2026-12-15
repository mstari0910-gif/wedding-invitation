/* ===== 設定 ===== */
// 出欠回答の送信先（Google Apps Script ウェブアプリ）
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbyl_3F3ppIs-J38dV47dgAOEMZew2gGpOAuk-9GqI-iRFVpYhh1dDqFbnekr4bSVzV0ng/exec";
const SLIDE_INTERVAL = 6500; // ms。0で自動送りなし

/* ===== 写真差し替え：data-photo の画像があれば表示、無ければ仮グラデーション ===== */
document.querySelectorAll(".photo[data-photo]").forEach(el => {
  const layer = document.createElement("div");
  layer.className = "photo__img";
  el.append(layer);
  const img = new Image();
  img.onload = () => { layer.style.backgroundImage = `url("${el.dataset.photo}")`; layer.classList.add("on"); };
  img.src = el.dataset.photo; // 失敗時は仮枠のまま
});

/* ===== オープニング ===== */
(() => {
  const op = document.getElementById("opening");
  const open = () => {
    op.classList.add("open");
    document.body.classList.remove("locked");
    document.querySelectorAll("#opening ~ header [data-reveal]").forEach((el, k) =>
      setTimeout(() => el.classList.add("in"), 900 + k * 350));
    setTimeout(() => op.classList.add("gone"), 2000);
  };
  document.getElementById("seal").addEventListener("click", open, { once: true });
})();

/* ===== スクロール演出（IntersectionObserver） ===== */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll("[data-reveal]").forEach(el => {
  if (!el.closest("header")) io.observe(el); // ヒーローはオープニング後に表示
});

/* ===== スライダー ===== */
(() => {
  const root = document.querySelector(".slider");
  const track = root.querySelector(".slider__track");
  const slides = [...track.children];
  const n = slides.length;
  const dotsBox = root.querySelector(".slider__dots");
  let i = 0, timer, startX = null;
  const dots = slides.map((_, k) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `${k + 1}枚目`);
    b.onclick = () => { go(k); restart(); };
    dotsBox.append(b); return b;
  });
  function go(k){
    i = (k + n) % n;
    track.style.transform = `translateX(${-100 * i}%)`;
    slides.forEach((s, j) => s.classList.toggle("active", j === i));
    dots.forEach((d, j) => d.setAttribute("aria-current", j === i));
  }
  function restart(){
    clearInterval(timer);
    if (SLIDE_INTERVAL && !matchMedia("(prefers-reduced-motion:reduce)").matches)
      timer = setInterval(() => go(i + 1), SLIDE_INTERVAL);
  }
  root.querySelectorAll(".slider__btn").forEach(b => b.onclick = () => { go(i + +b.dataset.dir); restart(); });
  track.addEventListener("touchstart", e => startX = e.touches[0].clientX, { passive: true });
  track.addEventListener("touchend", e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); }
    startX = null;
  });
  go(0); restart();
})();

/* ===== 出欠フォーム（GASへJSONでPOST） ===== */
(() => {
  const form = document.getElementById("rsvpForm");
  const thanks = document.getElementById("thanks");
  const status = form.querySelector(".form__status");
  const btn = form.querySelector(".btn");
  const label = btn.textContent;
  let sending = false;
  // お子様連れ：チェック時のみ詳細欄を表示。外す／欠席を選ぶと値をクリアして隠す
  const box = document.getElementById("childBox");
  const chk = document.getElementById("withChild");
  const panel = document.getElementById("childPanel");
  const req = ["childName", "childAge", "childMeal"];
  const syncChild = () => {
    panel.hidden = !chk.checked;
    req.forEach(k => form.elements[k].required = chk.checked);
    if (!chk.checked) panel.querySelectorAll("input,select").forEach(el => el.value = "");
  };
  chk.addEventListener("change", syncChild);
  form.querySelectorAll('[name="attendance"]').forEach(r => r.addEventListener("change", () => {
    const absent = form.elements.attendance.value === "欠席";
    box.hidden = absent;
    if (absent) { chk.checked = false; syncChild(); }
  }));
  const childText = () => {
    if (!chk.checked) return "";
    const v = k => form.elements[k].value.trim();
    return `${v("childName")}（${v("childKana")}）／${v("childAge")}歳／食事：${v("childMeal")}`;
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (sending) return; // 二重送信防止
    status.className = "form__status";
    if (!form.checkValidity()) {
      status.textContent = "未入力の項目があります。必須項目をご確認ください。";
      status.classList.add("err"); form.reportValidity(); return;
    }
    const fd = new FormData(form);
    const data = {};
    ["attendance", "name", "kana", "relation", "message"].forEach(k => data[k] = (fd.get(k) || "").toString().trim());
    data.children = childText(); // お子様連れでなければ空文字
    sending = true; btn.disabled = true; btn.textContent = "送信中..."; status.textContent = "";
    try {
      // no-cors のため text/plain で送信（GAS側は e.postData.contents をJSON.parse）
      await fetch(RSVP_ENDPOINT, { method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) });
      form.hidden = true;
      document.querySelector(".rsvp__lead").hidden = true; // 回答期限の案内は回答後は不要
      thanks.hidden = false;
      thanks.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      sending = false; btn.disabled = false; btn.textContent = label;
      status.textContent = "送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。";
      status.classList.add("err");
    }
  });
})();
