/* ===== 設定（ここだけ編集すれば連携できます） ===== */
// Google Apps Script のウェブアプリURL。空のままならデモ動作（送信せずコンソール出力）
const RSVP_ENDPOINT = "";
const SLIDE_INTERVAL = 6500; // ms。0で自動送りなし

/* ===== 写真差し替え：data-photo の画像があれば表示、無ければ仮グラデーション ===== */
document.querySelectorAll(".photo[data-photo]").forEach(el => {
  const src = el.dataset.photo;
  const img = new Image();
  img.onload = () => { el.style.backgroundImage = `url("${src}")`; };
  img.src = src; // 読み込み失敗時は何もしない（仮枠のまま）
});

/* ===== スライダー（スワイプ・ドット・矢印・自動送り） ===== */
(() => {
  const root = document.querySelector(".slider");
  const track = root.querySelector(".slider__track");
  const n = track.children.length;
  const dotsBox = root.querySelector(".slider__dots");
  let i = 0, timer, startX = null;
  const dots = [...Array(n)].map((_, k) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `${k + 1}枚目`);
    b.onclick = () => { go(k); restart(); };
    dotsBox.append(b); return b;
  });
  function go(k){
    i = (k + n) % n;
    track.style.transform = `translateX(${-100 * i}%)`;
    dots.forEach((d, j) => d.setAttribute("aria-current", j === i));
  }
  function restart(){
    clearInterval(timer);
    if (SLIDE_INTERVAL && !matchMedia("(prefers-reduced-motion:reduce)").matches)
      timer = setInterval(() => go(i + 1), SLIDE_INTERVAL);
  }
  root.querySelectorAll(".slider__btn").forEach(b => b.onclick = () => { go(i + +b.dataset.dir); restart(); });
  track.addEventListener("touchstart", e => startX = e.touches[0].clientX, {passive:true});
  track.addEventListener("touchend", e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); }
    startX = null;
  });
  go(0); restart();
})();

/* ===== 出欠フォーム ===== */
(() => {
  const form = document.getElementById("rsvpForm");
  const status = form.querySelector(".form__status");
  const btn = form.querySelector(".btn");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    status.className = "form__status";
    if (!form.checkValidity()) {
      status.textContent = "未入力の項目があります。お名前・ふりがな・ご関係・ご出欠をご確認ください。";
      status.classList.add("err"); form.reportValidity(); return;
    }
    const data = Object.fromEntries(new FormData(form));
    data.submittedAt = new Date().toISOString();
    btn.disabled = true; status.textContent = "送信しています…";
    try {
      if (RSVP_ENDPOINT) {
        // GASは no-cors で送信（レスポンスは読めないが保存は行われる）
        await fetch(RSVP_ENDPOINT, { method:"POST", mode:"no-cors",
          headers:{ "Content-Type":"text/plain" }, body: JSON.stringify(data) });
      } else { console.log("RSVP (demo):", data); await new Promise(r => setTimeout(r, 600)); }
      status.textContent = "ご回答を受け付けました。ありがとうございました。";
      form.reset();
    } catch (err) {
      status.textContent = "送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。";
      status.classList.add("err");
    } finally { btn.disabled = false; }
  });
})();
