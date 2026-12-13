// Study plan built around the course and the exam date.

// Course units: [id, sections, topics, days, exam domain, [[task, tab], ...]].
// Section numbers follow the published outline of Neil Anderson's CCNA course on Udemy.
const UNITS = [
  [
    "u1",
    "1-3",
    "Welcome, lab setup, host-to-host communication",
    1,
    1,
    [
      ["Start here: lessons 1 and 2", "learn"],
      [
        "Install Cisco Packet Tracer for the course labs (free with a Cisco Networking Academy account)",
        "",
      ],
    ],
  ],
  [
    "u2",
    "4-5",
    "The IOS operating system; OSI Layer 4 (TCP, UDP, ports)",
    1,
    1,
    [
      ["CLI lab 1: Get around the CLI", "cli"],
      ["Flashcards: Ports deck", "cards"],
    ],
  ],
  [
    "u3",
    "6-7",
    "OSI Layer 3; IP address classes",
    1,
    1,
    [
      ["Start here: lessons 3 and 11 (masks and binary)", "learn"],
      ["Subnet explorer: compare /8, /16, /24 and /26", "subnet"],
    ],
  ],
  [
    "u4",
    "8",
    "Subnetting",
    3,
    1,
    [
      ["Subnetting practice: get a streak of 10", "subnet"],
      ["Drill: Network fundamentals, 15 questions", "drill"],
    ],
  ],
  [
    "u5",
    "9-11",
    "OSI Layers 2 and 1; Cisco device functions",
    1,
    1,
    [
      ["Start here: lessons 4, 5 and 8", "learn"],
      ["Drill: Network fundamentals, 15 questions", "drill"],
    ],
  ],
  [
    "u6",
    "12-13",
    "The life of a packet; the Cisco troubleshooting method",
    1,
    1,
    [
      ["Packet walk: ping PC1 to PC3 and predict every step", "packet"],
      ["Packet walk: solve one troubleshooting challenge", "packet"],
    ],
  ],
  [
    "u7",
    "14-15",
    "Cisco router and switch basics; device management",
    2,
    2,
    [
      ["CLI labs 2 and 3: interfaces and local passwords", "cli"],
      ["Flashcards: Commands deck", "cards"],
    ],
  ],
  [
    "u8",
    "16",
    "Routing fundamentals",
    1,
    3,
    [
      ["CLI lab 8: static and default routes", "cli"],
      ["Drill: IP connectivity, 15 questions", "drill"],
    ],
  ],
  [
    "u9",
    "17-19",
    "Dynamic routing; connectivity troubleshooting; IGP fundamentals",
    2,
    3,
    [
      ["Flashcards: Routing deck", "cards"],
      ["Drill: IP connectivity, 20 questions", "drill"],
    ],
  ],
  [
    "u10",
    "20",
    "OSPF",
    2,
    3,
    [
      ["CLI lab 9: single-area OSPF", "cli"],
      ["Drill: IP connectivity, 20 questions", "drill"],
    ],
  ],
  [
    "u11",
    "21-22",
    "VLANs; inter-VLAN routing",
    2,
    2,
    [
      ["Start here: lesson 10", "learn"],
      ["CLI labs 5, 6 and 7: VLANs, trunk, router on a stick", "cli"],
    ],
  ],
  [
    "u12",
    "23-24",
    "DHCP; HSRP",
    1,
    4,
    [
      ["Flashcards: Services deck", "cards"],
      ["Drill: IP services, 15 questions", "drill"],
    ],
  ],
  [
    "u13",
    "25",
    "Spanning Tree Protocol",
    2,
    2,
    [
      ["Spanning tree: 5 clean solves", "stp"],
      ["Start here: lesson 12", "learn"],
    ],
  ],
  [
    "u14",
    "26-27",
    "EtherChannel; switch security",
    2,
    5,
    [
      ["CLI lab 12: port security", "cli"],
      ["Drill: Network access, 15 questions", "drill"],
    ],
  ],
  [
    "u15",
    "28",
    "Access control lists",
    2,
    5,
    [
      ["CLI lab 10: standard ACL", "cli"],
      ["Flashcards: Security deck", "cards"],
    ],
  ],
  [
    "u16",
    "29",
    "NAT",
    1,
    4,
    [
      ["CLI lab 11: PAT", "cli"],
      ["Drill: IP services, 15 questions", "drill"],
    ],
  ],
  [
    "u17",
    "30",
    "IPv6 addressing and routing",
    2,
    1,
    [
      ["EUI-64 builder: work out 3 by hand, then check", "subnet"],
      ["Flashcards: Addressing deck", "cards"],
    ],
  ],
  [
    "u18",
    "31-32",
    "WAN; the security threat landscape",
    1,
    5,
    [["Drill: Security fundamentals, 15 questions", "drill"]],
  ],
  [
    "u19",
    "33-34",
    "Cisco device security; network device management",
    2,
    4,
    [
      ["CLI labs 4 and 13: SSH, then NTP and syslog", "cli"],
      ["Drill: IP services, 15 questions", "drill"],
    ],
  ],
  ["u20", "35-36", "QoS; cloud computing", 1, 4, [["Drill: IP services, 15 questions", "drill"]]],
  [
    "u21",
    "37",
    "Wireless fundamentals",
    1,
    2,
    [
      ["Flashcards: Wireless deck", "cards"],
      ["Drill: Network access, 15 questions", "drill"],
    ],
  ],
  [
    "u22",
    "38",
    "Network automation and programmability",
    2,
    6,
    [
      ["Flashcards: Automation deck", "cards"],
      ["Drill: Automation and programmability, 15 questions", "drill"],
    ],
  ],
];
if (!SAVE.plan || typeof SAVE.plan !== "object") SAVE.plan = {};
if (!SAVE.plan.start) SAVE.plan.start = todayS();
if (!SAVE.plan.exam) SAVE.plan.exam = "2027-01-29";
if (!SAVE.plan.done) SAVE.plan.done = {};
const PV = { sel: null };
const pD = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dDiff = (a, b) => Math.round((pD(b) - pD(a)) / 864e5);
const fmtD = (s) =>
  pD(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
function buildPlan() {
  const P = SAVE.plan,
    total = dDiff(P.start, P.exam);
  if (!(total >= 10)) return null;
  const learn = Math.max(UNITS.length, Math.round(total * 0.72)),
    prac = total - learn,
    base = UNITS.reduce((a, u) => a + u[3], 0);
  const al = UNITS.map((u) => Math.max(1, Math.round((u[3] * learn) / base)));
  let diff = learn - al.reduce((a, b) => a + b, 0),
    g = 0;
  while (diff && g < 2000) {
    const k = g % UNITS.length;
    if (diff > 0 && (UNITS[k][3] > 1 || g > UNITS.length * 3)) {
      al[k]++;
      diff--;
    } else if (diff < 0 && al[k] > 1 && (UNITS[k][3] < al[k] || g > UNITS.length * 3)) {
      al[k]--;
      diff++;
    }
    g++;
  }
  const days = [];
  let n = 0;
  const push = (o) => {
    o.date = addDays(P.start, n++);
    o.i = days.length;
    days.push(o);
  };
  UNITS.forEach((u, k) => {
    for (let p = 1; p <= al[k]; p++) {
      const t = [
        [`Course: sections ${u[1]}, ${u[2]}${al[k] > 1 ? ` (part ${p} of ${al[k]})` : ""}`, ""],
      ];
      const apps = u[5];
      if (al[k] === 1) t.push(...apps);
      else if (p === 1) t.push(apps[0]);
      else if (p === al[k] && apps[1]) t.push(apps[1]);
      else t.push(["Redo the course lab for this section in Packet Tracer", ""]);
      t.push(["Flashcards: clear today's due cards", "cards"]);
      push({ kind: "learn", title: `Sections ${u[1]}: ${u[2]}`, d: u[4], t });
    }
  });
  const fin = Math.min(5, Math.ceil(prac / 2));
  for (let j = 0; j < prac; j++) {
    const left = prac - j;
    if (left === 1)
      push({
        kind: "final",
        title: "Light review before exam day",
        t: [
          ["Flashcards only: clear the due cards", "cards"],
          ["Skim your notes and the syslog, port and AD tables", "cards"],
          ["Stop early, sleep well, confirm your exam time and ID", ""],
        ],
      });
    else if (left <= fin)
      push({
        kind: "final",
        title: "Full practice exam day",
        t: [
          ["Full-length practice exam: 100 questions in 120 minutes", "exam"],
          ["Review every miss and read its explanation", "exam"],
          ["Flashcards: clear the due cards", "cards"],
        ],
      });
    else if (j % 2 === 0)
      push({
        kind: "practice",
        title: "Practice exam and labs",
        t: [
          ["Practice exam: 50 questions, then review every miss", "exam"],
          ["Redo the CLI labs you found hardest, from memory", "cli"],
          ['Drill with "Repeat questions I missed" turned on', "drill"],
        ],
      });
    else
      push({
        kind: "practice",
        title: "Fix your weakest domain",
        t: [
          ["Check readiness below and pick your weakest domain", "plan"],
          ["Rewatch the course sections for it", ""],
          ["Drill: 30 questions in that domain", "drill"],
          ["Flashcards: clear the due cards", "cards"],
        ],
      });
  }
  days.forEach((d, i) => {
    if (d.kind === "learn" && i % 7 === 6)
      d.t.push([
        "End of week: catch up anything unfinished, then a 20-question quick check",
        "exam",
      ]);
  });
  push({
    kind: "exam",
    title: "Exam day",
    t: [["Take the CCNA 200-301 v1.1. Arrive or check in early with your ID.", ""]],
  });
  return { days, total, learn, prac };
}
function domStats() {
  const s = {};
  for (let d = 1; d <= 6; d++) {
    const a = SAVE.dom[d] || { c: 0, n: 0 };
    s[d] = [a.c, a.n];
  }
  for (const e of SAVE.exams)
    for (const d in e.dom) {
      if (s[d]) {
        s[d][0] += e.dom[d][0];
        s[d][1] += e.dom[d][1];
      }
    }
  return s;
}
function readiness() {
  const s = domStats();
  let r = 0;
  for (let d = 1; d <= 6; d++) {
    const [c, n] = s[d];
    r += DOM[d].w * (n ? c / n : 0) * Math.min(1, n / 25);
  }
  return { r: Math.round(r), s };
}
function planTaskHTML(day) {
  return `<ul class="ptasks">${day.t
    .map((t, k) => {
      const key = day.date + "|" + k,
        on = !!SAVE.plan.done[key];
      return `<li class="${on ? "done" : ""}"><label><input type="checkbox" data-k="${esc(key)}"${on ? " checked" : ""}><span>${esc(t[0])}</span></label>${t[1] ? `<a class="go" href="#${t[1]}">Open</a>` : ""}</li>`;
    })
    .join("")}</ul>`;
}
function renderPlan() {
  const P = SAVE.plan,
    pl = buildPlan(),
    t = todayS();
  $("#pl-start").value = P.start;
  $("#pl-exam").value = P.exam;
  $("#pl-warn").textContent =
    P.exam > "2027-02-02"
      ? "After Feb 2, 2027 the exam is v2.0, which covers different topics than the v1.1 material here and in the course."
      : "";
  if (!pl) {
    $("#pl-today").innerHTML =
      "<h3>Set your dates</h3><p>Pick an exam date at least 10 days after the start date.</p>";
    $("#pl-all").innerHTML = "";
    renderReady();
    return;
  }
  const D = pl.days;
  let ti = D.findIndex((d) => d.date === t);
  if (ti < 0) ti = t < D[0].date ? 0 : D.length - 1;
  const si = PV.sel == null ? ti : PV.sel,
    day = D[si],
    left = dDiff(t, P.exam);
  const doneN = day.t.filter((_, k) => SAVE.plan.done[day.date + "|" + k]).length;
  $("#pl-today").innerHTML =
    `<p class="pmeta">${si === ti ? "Today" : "Selected day"} · Day ${si + 1} of ${D.length} · ${esc(fmtD(day.date))}</p><h3 class="ptitle">${esc(day.title)}</h3><p class="mute" style="margin:0 0 8px">${left > 0 ? `${left} day${left === 1 ? "" : "s"} until your exam` : left === 0 ? "Exam day" : "Exam date has passed: set a new date below if you need to"}${day.kind === "learn" ? ` · Domain ${day.d}: ${DOM[day.d].n}` : ""}</p>${planTaskHTML(day)}<p class="pmeta">${doneN} of ${day.t.length} done</p>${si !== ti ? '<button type="button" class="btn ghost" id="pl-back">Back to today</button>' : ""}`;
  const wk = [];
  D.forEach((d, i) => {
    (wk[Math.floor(i / 7)] = wk[Math.floor(i / 7)] || []).push(d);
  });
  $("#pl-all").innerHTML = wk
    .map(
      (w, k) =>
        `<div class="pweek"><p class="pwh">Week ${k + 1}</p>${w
          .map((d) => {
            const dn = d.t.filter((_, j) => SAVE.plan.done[d.date + "|" + j]).length,
              full = dn === d.t.length;
            return `<button type="button" class="pday ${d.kind}${d.i === si ? " sel" : ""}${d.date === t ? " now" : ""}${full ? " full" : ""}" data-i="${d.i}"><span class="pdt">${esc(fmtD(d.date))}</span><span class="pdn">${esc(d.title)}</span><span class="pdc">${dn}/${d.t.length}</span></button>`;
          })
          .join("")}</div>`,
    )
    .join("");
  const all = D.reduce((a, d) => a + d.t.length, 0),
    dn = Object.keys(SAVE.plan.done).filter(
      (k) => SAVE.plan.done[k] && D.some((d) => k.startsWith(d.date + "|")),
    ).length;
  $("#pl-prog").innerHTML =
    `<span class="bt"><span style="width:${all ? Math.round((100 * dn) / all) : 0}%"></span></span><span>${dn} of ${all} tasks done</span>`;
  $("#pl-today")
    .querySelectorAll("input[data-k]")
    .forEach(
      (c) =>
        (c.onchange = () => {
          if (c.checked) SAVE.plan.done[c.dataset.k] = 1;
          else delete SAVE.plan.done[c.dataset.k];
          persist();
          renderPlan();
        }),
    );
  const bk = $("#pl-back");
  if (bk)
    bk.onclick = () => {
      PV.sel = null;
      renderPlan();
    };
  $("#pl-all")
    .querySelectorAll(".pday")
    .forEach(
      (b) =>
        (b.onclick = () => {
          PV.sel = +b.dataset.i;
          renderPlan();
          $("#pl-today").scrollIntoView({ block: "nearest" });
        }),
    );
  renderReady();
}
function renderReady() {
  const { r, s } = readiness(),
    wk = [1, 2, 3, 4, 5, 6]
      .filter((d) => s[d][1])
      .sort((a, b) => s[a][0] / s[a][1] - s[b][0] / s[b][1])[0];
  $("#pl-ready").innerHTML =
    `<h3>Readiness</h3><div class="rdg"><b>${r}%</b><span>${r >= 85 ? "In range. Keep it there on full-length exams." : r >= 60 ? "Close. Work on your weakest domain." : "Not enough data yet. Answer drill and exam questions in all six domains."}</span></div>
 <div class="bars">${[1, 2, 3, 4, 5, 6]
   .map((d) => {
     const [c, n] = s[d],
       pc = n ? Math.round((100 * c) / n) : 0;
     return `<div class="bar"><span>${d} · ${DOM[d].n}<em>${DOM[d].w}%</em></span><span class="bt"><span style="width:${pc}%"></span></span><span class="bv">${n ? `${pc}% of ${n}` : "no data"}</span></div>`;
   })
   .join("")}</div>
 <p class="mute" style="font-size:14px;margin:8px 0 0">Weighted by exam domain. A domain only counts fully after 25 answers. ${wk ? `Weakest right now: ${DOM[wk].n}.` : ""} Aim for 85%+ on two full practice exams in a row before test day.</p>`;
}
function planInit() {
  $("#pl-start").onchange = (e) => {
    if (e.target.value) {
      SAVE.plan.start = e.target.value;
      PV.sel = null;
      persist();
      renderPlan();
    }
  };
  $("#pl-exam").onchange = (e) => {
    if (e.target.value) {
      SAVE.plan.exam = e.target.value;
      PV.sel = null;
      persist();
      renderPlan();
    }
  };
}
