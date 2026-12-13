// Timed practice exams.

const EXLEN = [
  [20, 25, "Quick check"],
  [50, 60, "Half exam"],
  [100, 120, "Full length"],
];
const EX = {
  on: false,
  done: false,
  qs: [],
  ans: [],
  flag: [],
  cur: 0,
  end: 0,
  timer: 0,
  strict: true,
  len: 50,
  mins: 60,
  confirm: false,
  res: null,
};
if (!Array.isArray(SAVE.exams)) SAVE.exams = [];
function exBuild(n) {
  const per = {};
  let tot = 0;
  for (let d = 1; d <= 6; d++) {
    per[d] = Math.round((n * DOM[d].w) / 100);
    tot += per[d];
  }
  per[3] += n - tot;
  const qs = [];
  for (let d = 1; d <= 6; d++) {
    const pool = shuffle(BANK.map((_, i) => i).filter((i) => BANK[i][0] === d)),
      gens = GEN.filter((g) => g.d === d);
    for (let k = 0; k < per[d]; k++) {
      if (gens.length && (k >= pool.length || Math.random() < 0.18)) qs.push(rnd(gens).f());
      else {
        const b = BANK[pool[k % pool.length]];
        qs.push({ id: pool[k % pool.length], d, q: b[1], o: b[2], a: 0, e: b[3], pre: b[4] });
      }
    }
  }
  return shuffle(qs).map((q) => Object.assign(q, { ord: shuffle(q.o.map((_, k) => k)) }));
}
function exStart() {
  const L = EXLEN.find((x) => x[0] === EX.len);
  EX.qs = exBuild(L[0]);
  EX.ans = EX.qs.map(() => null);
  EX.flag = EX.qs.map(() => false);
  EX.cur = 0;
  EX.on = true;
  EX.done = false;
  EX.confirm = false;
  EX.strict = $("#ex-strict") ? $("#ex-strict").checked : EX.strict;
  EX.mins = L[1];
  EX.end = Date.now() + L[1] * 60000;
  clearInterval(EX.timer);
  EX.timer = setInterval(exTick, 1000);
  exRender();
}
function exTick() {
  if (!EX.on) return clearInterval(EX.timer);
  const left = EX.end - Date.now();
  if (left <= 0) {
    exSubmit(true);
    return;
  }
  const t = $("#ex-time");
  if (t) t.textContent = fmtT(left);
}
const fmtT = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
function exSubmit(auto) {
  clearInterval(EX.timer);
  EX.on = false;
  EX.done = true;
  const dom = {};
  let c = 0;
  EX.qs.forEach((q, i) => {
    const ok = EX.ans[i] === q.a;
    if (ok) c++;
    const s = dom[q.d] || (dom[q.d] = [0, 0]);
    s[1]++;
    if (ok) s[0]++;
    if (!ok && q.id !== undefined) SAVE.miss[q.id] = (SAVE.miss[q.id] || 0) + 1;
  });
  const used = Math.min(EX.mins * 60000, EX.mins * 60000 - (EX.end - Date.now()));
  EX.res = {
    date: todayS(),
    n: EX.qs.length,
    c,
    pct: Math.round((100 * c) / EX.qs.length),
    dom,
    mins: Math.round(used / 60000),
    auto: !!auto,
  };
  SAVE.exams.push(EX.res);
  if (SAVE.exams.length > 40) SAVE.exams.shift();
  persist();
  exRender();
}
function exRender() {
  const el = $("#ex-main");
  if (!EX.on && !EX.done) {
    const hist = SAVE.exams.slice(-6).reverse();
    el.innerHTML = `<div class="card"><h3>Start a practice exam</h3><p class="mute" style="margin:0 0 12px">Questions come from all six v1.1 domains in the same proportions as the real exam. Scores count toward readiness on the Plan tab.</p>
  <div class="row" role="radiogroup" aria-label="Exam length">${EXLEN.map(([n, m, t]) => `<button type="button" class="btn${EX.len === n ? " pri" : ""}" data-n="${n}" role="radio" aria-checked="${EX.len === n}">${t}: ${n} questions, ${m} min</button>`).join("")}</div>
  <label class="tog" style="margin-top:12px"><input type="checkbox" id="ex-strict"${EX.strict ? " checked" : ""}> Real exam rules: no going back to earlier questions</label>
  <div class="row" style="margin-top:14px"><button type="button" class="btn pri" id="ex-go">Start exam</button></div></div>
  ${hist.length ? `<div class="card" style="margin-top:14px"><h3>Recent scores</h3><div class="tbw"><table class="tb"><tr><th>Date</th><th>Questions</th><th>Score</th><th>Time</th></tr>${hist.map((h) => `<tr><td>${esc(h.date)}</td><td>${h.n}</td><td>${h.pct}%</td><td>${h.mins} min</td></tr>`).join("")}</table></div></div>` : ""}`;
    el.querySelectorAll("[data-n]").forEach(
      (b) =>
        (b.onclick = () => {
          EX.len = +b.dataset.n;
          EX.strict = $("#ex-strict").checked;
          exRender();
        }),
    );
    $("#ex-go").onclick = exStart;
    return;
  }
  if (EX.done) {
    const r = EX.res,
      miss = EX.qs.map((q, i) => [q, i]).filter(([q, i]) => EX.ans[i] !== q.a);
    el.innerHTML = `<div class="card"><h3>Your score: ${r.pct}% <span class="mute" style="font-weight:400;font-size:14px">${r.c} of ${r.n} correct · ${r.mins} min${r.auto ? " · time ran out" : ""}</span></h3>
  <p style="margin:0 0 10px">${r.pct >= 85 ? "Good score. Keep it up on a few full-length exams." : r.pct >= 70 ? "Getting there. Work on the weakest domains below, then retest." : "Go back over the course sections for the weakest domains below before the next one."}</p>
  <div class="bars">${[1, 2, 3, 4, 5, 6]
    .map((d) => {
      const s = r.dom[d] || [0, 0],
        pc = s[1] ? Math.round((100 * s[0]) / s[1]) : 0;
      return `<div class="bar"><span>${d} · ${DOM[d].n}</span><span class="bt"><span style="width:${pc}%"></span></span><span class="bv">${s[0]}/${s[1]}</span></div>`;
    })
    .join("")}</div>
  <div class="row"><button type="button" class="btn pri" id="ex-again">New exam</button></div></div>
  ${miss.length ? `<div class="card" style="margin-top:14px"><h3>Review what you missed (${miss.length})</h3>${miss.map(([q, i]) => `<div class="exr"><p class="qtag">Domain ${q.d} · ${DOM[q.d].n}</p><p class="exq">${esc(q.q)}</p>${q.pre ? `<pre>${esc(q.pre)}</pre>` : ""}<p>${EX.ans[i] == null ? '<span class="bad">No answer</span>' : `<span class="bad">Your answer:</span> ${esc(q.o[EX.ans[i]])}`}</p><p><span class="okc">Correct:</span> ${esc(q.o[q.a])}</p><p class="mute">${gl(q.e)}</p></div>`).join("")}</div>` : ""}`;
    $("#ex-again").onclick = () => {
      EX.done = false;
      exRender();
    };
    return;
  }
  const q = EX.qs[EX.cur],
    i = EX.cur,
    last = i === EX.qs.length - 1,
    ansd = EX.ans.filter((x) => x != null).length;
  el.innerHTML = `<div class="exbar"><span>Question <b>${i + 1}</b> of ${EX.qs.length}</span><span>${ansd} answered</span><span class="extime">Time left <b id="ex-time">${fmtT(EX.end - Date.now())}</b></span></div>
 <div class="card qcard"><div class="qtag"><span>Domain ${q.d} · ${DOM[q.d].n}</span>${EX.strict ? "" : `<button type="button" class="btn ghost" id="ex-flag" style="min-height:36px">${EX.flag[i] ? "Unflag" : "Flag for review"}</button>`}</div>
 <div class="qq">${esc(q.q)}</div>${q.pre ? `<pre>${esc(q.pre)}</pre>` : ""}
 <div class="opts">${q.ord.map((k, j) => `<button type="button" class="opt${EX.ans[i] === k ? " sel" : ""}" data-k="${k}" aria-pressed="${EX.ans[i] === k}"><span class="k">${j + 1}</span><span>${esc(q.o[k])}</span></button>`).join("")}</div>
 ${EX.confirm ? `<p class="fb bad"><b>${EX.qs.length - ansd} unanswered.</b> Submit anyway? Unanswered questions count as wrong.</p><div class="row"><button type="button" class="btn pri" id="ex-yes">Submit now</button><button type="button" class="btn" id="ex-no">Keep going</button></div>` : ""}
 <div class="row" style="margin-top:12px">${EX.strict ? "" : `<button type="button" class="btn" id="ex-prev"${i ? "" : " disabled"}>Previous</button>`}${last ? `<button type="button" class="btn pri" id="ex-sub">Submit exam</button>` : `<button type="button" class="btn pri" id="ex-next"${EX.strict && EX.ans[i] == null ? " disabled" : ""}>Next</button>`}${!last && !EX.strict ? `<button type="button" class="btn ghost" id="ex-sub">Submit exam</button>` : ""}</div></div>
 ${EX.strict ? '<p class="mute" style="font-size:14px">Real exam rules: no going back, same as the actual CCNA. Commit to an answer before moving on.</p>' : `<div class="exgrid">${EX.qs.map((_, k) => `<button type="button" data-g="${k}" class="${k === i ? "cur " : ""}${EX.ans[k] != null ? "ans " : ""}${EX.flag[k] ? "flg" : ""}">${k + 1}</button>`).join("")}</div>`}`;
  el.querySelectorAll(".opt").forEach(
    (b) =>
      (b.onclick = () => {
        EX.ans[i] = +b.dataset.k;
        exRender();
      }),
  );
  const on = (id, f) => {
    const b = $(id);
    if (b) b.onclick = f;
  };
  on("#ex-next", () => {
    EX.cur++;
    EX.confirm = false;
    exRender();
  });
  on("#ex-prev", () => {
    EX.cur--;
    EX.confirm = false;
    exRender();
  });
  on("#ex-flag", () => {
    EX.flag[i] = !EX.flag[i];
    exRender();
  });
  on("#ex-sub", () => {
    if (EX.ans.some((x) => x == null)) {
      EX.confirm = true;
      exRender();
    } else exSubmit(false);
  });
  on("#ex-yes", () => exSubmit(false));
  on("#ex-no", () => {
    EX.confirm = false;
    exRender();
  });
  el.querySelectorAll(".exgrid button").forEach(
    (b) =>
      (b.onclick = () => {
        EX.cur = +b.dataset.g;
        EX.confirm = false;
        exRender();
      }),
  );
}
