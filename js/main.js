// Tab routing, keyboard shortcuts and startup.

const VIEWS = ["plan", "learn", "packet", "stp", "subnet", "cli", "drill", "cards", "exam"];
function route() {
  let v = location.hash.slice(1);
  if (!VIEWS.includes(v)) v = "plan";
  for (const x of VIEWS) $("#v-" + x).classList.toggle("on", x === v);
  document.querySelectorAll(".tabs a").forEach((a) => {
    if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (v !== "packet") stopPlay();
  if (v === "stp" && !STP.d) initSTP();
  if (HAS3D) {
    active = null;
    if (v === "packet") {
      if (!PK.W) PK.W = buildPW();
      mount(PK.W);
    } else if (v === "stp") mount(STP.W);
  }
  if (v === "learn" && LES.cur == null) initLearn();
  if (v === "plan") renderPlan();
  if (v === "cli" && !CL.d) clInit();
  if (v === "cards") fcInit();
  if (v === "exam") exRender();
  if (v === "drill" && !DR.cur) {
    if (DR.d === undefined) DR.d = BEG() ? 0 : null;
    drBars();
    drNext();
  }
  if (v === "subnet" && !SP) {
    sxRender();
    spNew();
    euRender();
  }
}
addEventListener("hashchange", route);
addEventListener("keydown", (e) => {
  const tg = e.target.tagName;
  if (tg === "INPUT" || tg === "SELECT" || tg === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey)
    return;
  const v = location.hash.slice(1) || "plan";
  if (v === "cards" && FC.cur != null) {
    if (e.key === " " && !FC.flip) {
      e.preventDefault();
      FC.flip = true;
      fcRender();
    } else if (FC.flip && e.key === "1") fcGrade(false);
    else if (FC.flip && e.key === "2") fcGrade(true);
  }
  if (v === "exam" && EX.on && /^[1-4]$/.test(e.key)) {
    const q = EX.qs[EX.cur],
      k = q.ord[+e.key - 1];
    if (k !== undefined) {
      EX.ans[EX.cur] = k;
      exRender();
    }
  }
  if (v === "packet" && PK.run) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stopPlay();
      nextStep();
    } else if (e.key === "ArrowLeft" && PK.cur > 0) {
      e.preventDefault();
      stopPlay();
      go(PK.cur - 1, false);
    }
  }
  if (v === "drill" && DR.cur) {
    if (/^[1-4]$/.test(e.key) && !DR.ans) {
      const k = DR.cur.ord[+e.key - 1];
      if (k !== undefined) drAnswer(k);
    } else if (e.key === "Enter" && DR.ans && tg !== "BUTTON") {
      e.preventDefault();
      drNext();
    }
  }
});
planInit();
applyBeg();
$("#beg").onchange = () => {
  SAVE.beg = $("#beg").checked;
  persist();
  applyBeg();
};
route();
startPing();
try {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
    navigator.serviceWorker.register("sw.js").catch(() => {});
} catch (e) {}
