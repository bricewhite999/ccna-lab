// Drill: domains, generated questions and the quiz UI.

const DOM = [
  { n: "Foundations", w: 0 },
  { n: "Network fundamentals", w: 20 },
  { n: "Network access", w: 20 },
  { n: "IP connectivity", w: 25 },
  { n: "IP services", w: 10 },
  { n: "Security fundamentals", w: 15 },
  { n: "Automation and programmability", w: 10 },
];
function genSub() {
  const p = rnd([20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 26, 27, 28]),
    ip = randPriv(),
    S = sub(ip, p),
    b = 2 ** (32 - p),
    kind = rnd(["network", "broadcast", "first usable", "last usable"]);
  const val = { network: S.net, broadcast: S.bc, "first usable": S.first, "last usable": S.last }[
      kind
    ],
    seen = new Set([val]),
    o = [n2ip(val)];
  for (const c of shuffle([
    S.net,
    S.bc,
    S.first,
    S.last,
    val + b,
    val - b,
    val + b / 2,
    val - b / 2,
  ]))
    if (o.length < 4 && c >= 0 && c < 2 ** 32 && !seen.has(c)) {
      seen.add(c);
      o.push(n2ip(c >>> 0));
    }
  return { d: 1, q: `What is the ${kind} address of ${ip}/${p}?`, o, a: 0, e: magic(ip, p) };
}
function genLPM() {
  const X = ri(1, 200),
    Y = ri(0, 60) * 4,
    R = [
      { c: "O", net: `10.${X}.0.0`, m: 16, via: "10.0.0.1", ifc: "G0/0", ad: 110, met: 20 },
      { c: "S", net: `10.${X}.${Y}.0`, m: 22, via: "10.0.0.5", ifc: "G0/1", ad: 1, met: 0 },
      { c: "D", net: `10.${X}.${Y + 1}.0`, m: 24, via: "10.0.0.9", ifc: "G0/2", ad: 90, met: 3072 },
      {
        c: "O",
        net: `10.${X}.${Y + 1}.64`,
        m: 26,
        via: "10.0.0.13",
        ifc: "G0/3",
        ad: 110,
        met: 30,
      },
      { c: "S*", net: "0.0.0.0", m: 0, via: "10.0.0.17", ifc: "G0/4", ad: 1, met: 0 },
    ];
  const t = rnd([3, 2, 1, 0, 4]),
    dst =
      t === 3
        ? `10.${X}.${Y + 1}.${ri(65, 126)}`
        : t === 2
          ? `10.${X}.${Y + 1}.${rnd([ri(1, 63), ri(128, 254)])}`
          : t === 1
            ? `10.${X}.${rnd([Y, Y + 2, Y + 3])}.${ri(1, 254)}`
            : t === 0
              ? `10.${X}.${(Y + 4 + ri(0, 40)) % 256}.${ri(1, 254)}`
              : `${rnd([172, 192, 11, 8])}.${ri(0, 255)}.${ri(0, 255)}.${ri(1, 254)}`;
  const m = R.filter((r) => inNet(dst, r.net, r.m)).map(rkey);
  return {
    d: 3,
    q: `Which next hop does this router use for a packet to ${dst}?`,
    pre: R.map(
      (r) => `${r.c.padEnd(4)} ${rkey(r).padEnd(17)} [${r.ad}/${r.met}] via ${r.via}, ${r.ifc}`,
    ).join("\n"),
    o: R.map((r) => `${r.via} (${r.ifc})`),
    a: t,
    e: `${dst} matches ${m.join(", ")}. The longest prefix wins: ${rkey(R[t])}, so the packet goes via ${R[t].via}. AD and metric only matter between routes for the exact same prefix.`,
  };
}
const ADS = [
  ["a static route", 1],
  ["eBGP", 20],
  ["internal EIGRP", 90],
  ["OSPF", 110],
  ["RIP", 120],
  ["external EIGRP", 170],
  ["iBGP", 200],
];
function genAD() {
  const [a, b] = shuffle(ADS).slice(0, 2),
    w = a[1] < b[1] ? a : b,
    l = w === a ? b : a;
  return {
    d: 3,
    q: `A router learns 172.${ri(16, 31)}.${ri(0, 255)}.0/24 from ${a[0]} and from ${b[0]}. Which source is installed in the routing table?`,
    o: [
      `${w[0]} (AD ${w[1]})`,
      `${l[0]} (AD ${l[1]})`,
      "Both, load-balanced",
      "Whichever has the lower metric",
    ],
    a: 0,
    e: `Lowest administrative distance wins between sources: ${w[0]} = ${w[1]}, ${l[0]} = ${l[1]}. Metrics only compare routes from the same protocol.`,
  };
}
function genWild() {
  const p = ri(16, 30),
    w = (x) => n2ip(~maskN(x) >>> 0),
    o = [...new Set([w(p), n2ip(maskN(p)), w(p + 1), w(p - 1)])];
  return {
    d: 4,
    q: `Which wildcard mask matches a /${p} network?`,
    o,
    a: 0,
    e: `Wildcard = 255.255.255.255 − mask. /${p} is ${n2ip(maskN(p))}, so the wildcard is ${w(p)}.`,
  };
}
const GEN = [
  { d: 1, f: genSub },
  { d: 3, f: genLPM },
  { d: 3, f: genAD },
  { d: 5, f: genWild },
];
const DR = { d: undefined, cur: null, recent: [], sc: [0, 0], ans: false };
function drPick() {
  let d = DR.d;
  if (d == null) {
    let x = Math.random() * 100;
    for (d = 1; d < 6 && x >= DOM[d].w; d++) x -= DOM[d].w;
  }
  const pool = BANK.map((_, i) => i).filter((i) => BANK[i][0] === d && !DR.recent.includes(i)),
    miss = pool.filter((i) => SAVE.miss[i]),
    gens = GEN.filter((g) => g.d === d);
  if ($("#dr-weak").checked && miss.length && Math.random() < 0.7) return fromBank(rnd(miss));
  if (gens.length && (Math.random() < 0.22 || !pool.length)) return rnd(gens).f();
  return fromBank(rnd(pool.length ? pool : BANK.map((_, i) => i).filter((i) => BANK[i][0] === d)));
}
function fromBank(i) {
  const b = BANK[i];
  DR.recent.push(i);
  if (DR.recent.length > 25) DR.recent.shift();
  return { id: i, d: b[0], q: b[1], o: b[2], a: 0, e: b[3], pre: b[4] };
}
function drNext() {
  const Q = (DR.cur = drPick());
  DR.ans = false;
  Q.ord = shuffle(Q.o.map((_, k) => k));
  $("#dr-tag").textContent =
    Q.d === 0
      ? "Foundations · from the Start here lessons"
      : `Domain ${Q.d} · ${DOM[Q.d].n}${Q.id === undefined ? " · generated" : ""}`;
  $("#dr-q").innerHTML = gl(Q.q);
  $("#dr-pre").innerHTML = Q.pre ? `<pre>${esc(Q.pre)}</pre>` : "";
  $("#dr-o").innerHTML = Q.ord
    .map(
      (k, j) =>
        `<button class="opt" data-k="${k}"><span class="k">${j + 1}</span><span>${esc(Q.o[k])}</span></button>`,
    )
    .join("");
  $("#dr-o")
    .querySelectorAll(".opt")
    .forEach((b) => (b.onclick = () => drAnswer(+b.dataset.k)));
  $("#dr-fb").innerHTML = "";
  drScore();
}
function drAnswer(k) {
  const Q = DR.cur;
  if (!Q || DR.ans) return;
  DR.ans = true;
  const ok = k === Q.a,
    s = SAVE.dom[Q.d] || (SAVE.dom[Q.d] = { c: 0, n: 0 });
  s.n++;
  if (ok) s.c++;
  DR.sc[1]++;
  if (ok) DR.sc[0]++;
  if (Q.id !== undefined) {
    if (!ok) SAVE.miss[Q.id] = (SAVE.miss[Q.id] || 0) + 1;
    else if (SAVE.miss[Q.id] && --SAVE.miss[Q.id] <= 0) delete SAVE.miss[Q.id];
  }
  persist();
  $("#dr-o")
    .querySelectorAll(".opt")
    .forEach((b) => {
      const j = +b.dataset.k;
      b.disabled = true;
      if (j === Q.a) b.classList.add("ok");
      else if (j === k) b.classList.add("bad");
    });
  $("#dr-fb").innerHTML =
    `<p class="fb ${ok ? "ok" : "bad"}"><b>${ok ? "Correct." : "Not quite."}</b> ${gl(Q.e)}</p>`;
  drScore();
  drBars();
  $("#dr-next").focus({ preventScroll: true });
}
function drScore() {
  $("#dr-sc").textContent = DR.sc[1] ? `This session ${DR.sc[0]}/${DR.sc[1]}` : "";
}
function drBars() {
  $("#dr-bars").innerHTML = [0, 1, 2, 3, 4, 5, 6]
    .map((d) => {
      const s = SAVE.dom[d] || { c: 0, n: 0 },
        pc = s.n ? Math.round((100 * s.c) / s.n) : 0;
      return `<button class="bar${DR.d === d ? " on" : ""}" data-d="${d}"><span>${d} · ${DOM[d].n}<em>${d ? DOM[d].w + "% of the exam" : "start here"}</em></span><span class="bt"><span style="width:${pc}%"></span></span><span class="bv">${s.n ? `${pc}% of ${s.n}` : "not started"}</span></button>`;
    })
    .join("");
  $("#dr-bars")
    .querySelectorAll(".bar")
    .forEach(
      (b) =>
        (b.onclick = () => {
          DR.d = +b.dataset.d;
          drBars();
          drNext();
        }),
    );
  $("#dr-all").classList.toggle("pri", DR.d == null);
}
$("#dr-next").onclick = drNext;
$("#dr-all").onclick = () => {
  DR.d = null;
  drBars();
  drNext();
};
