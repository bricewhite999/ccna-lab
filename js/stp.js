// Spanning tree trainer: random topologies and the Rapid PVST+ election.

const STP = { W: null, d: null, phase: "root", miss: 0, msg: "", ok: true, grp: null };
const SPEED = { 2: "10 Gbps", 4: "1 Gbps", 19: "100 Mbps" };
const cmpK = (A, B) => {
  for (let k = 0; k < A.length; k++) {
    if (A[k] < B[k]) return -1;
    if (A[k] > B[k]) return 1;
  }
  return 0;
};
function genSTP() {
  const n = rnd([3, 4, 4]),
    pos =
      n === 3
        ? [
            [0, -4.8],
            [-6.2, 3.8],
            [6.2, 3.8],
          ]
        : [
            [-6, -4.2],
            [6, -4.2],
            [6, 4.2],
            [-6, 4.2],
          ];
  const lk =
    n === 3
      ? [
          [0, 1],
          [0, 2],
          [1, 2],
        ]
      : [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ];
  if (n === 4 && Math.random() < 0.55)
    lk.push(
      rnd([
        [0, 2],
        [1, 3],
      ]),
    );
  const same = Math.random() < 0.4,
    h = () => ri(0, 65535).toString(16).padStart(4, "0");
  const sw = pos.map((p, i) => ({
    id: "SW" + (i + 1),
    p,
    prio: same ? 32768 : rnd([32768, 32768, 28672, 24576, 32768]),
    mac: h() + "." + h() + "." + h(),
    ports: [],
  }));
  const L = lk.map(([a, b]) => {
    const c = rnd([4, 4, 4, 19, 2]),
      pa = { sw: a, num: sw[a].ports.length + 1 },
      pb = { sw: b, num: sw[b].ports.length + 1 };
    sw[a].ports.push(pa);
    sw[b].ports.push(pb);
    const l = { a, b, c, pa, pb };
    pa.l = pb.l = l;
    return l;
  });
  let root = 0;
  for (let i = 1; i < n; i++)
    if (cmpK([sw[i].prio, sw[i].mac], [sw[root].prio, sw[root].mac]) < 0) root = i;
  const rpc = sw.map((_, i) => (i === root ? 0 : Infinity));
  for (let it = 0; it < n; it++)
    for (const l of L) {
      if (rpc[l.a] + l.c < rpc[l.b]) rpc[l.b] = rpc[l.a] + l.c;
      if (rpc[l.b] + l.c < rpc[l.a]) rpc[l.a] = rpc[l.b] + l.c;
    }
  const other = (pt) => (pt.l.pa === pt ? pt.l.pb : pt.l.pa);
  const rpKey = (pt) => {
    const o = other(pt);
    return [rpc[o.sw] + pt.l.c, sw[o.sw].prio, sw[o.sw].mac, o.num];
  };
  const rp = sw.map((s, i) =>
    i === root
      ? null
      : s.ports.reduce((b, pt) => (!b || cmpK(rpKey(pt), rpKey(b)) < 0 ? pt : b), null),
  );
  for (const l of L) {
    const des =
      cmpK(
        [rpc[l.a], sw[l.a].prio, sw[l.a].mac, l.pa.num],
        [rpc[l.b], sw[l.b].prio, sw[l.b].mac, l.pb.num],
      ) < 0
        ? l.pa
        : l.pb;
    for (const pt of [l.pa, l.pb])
      pt.role = rp[pt.sw] === pt ? "root" : pt === des ? "desig" : "alt";
  }
  return { sw, L, root, rpc, rp, other, rpKey, ports: L.flatMap((l) => [l.pa, l.pb]) };
}
const pn = (pt) => `${STP.d.sw[pt.sw].id} Gi0/${pt.num}`;
const bid = (s) => `${s.prio + 1} · ${s.mac}`;
function whyRoot() {
  const d = STP.d,
    r = d.sw[d.root],
    tied = d.sw.filter((s) => s.prio === r.prio);
  return tied.length === d.sw.length
    ? `Every switch has priority ${r.prio} (shown as ${r.prio + 1} because VLAN 1 is added), so the lowest MAC wins: ${r.mac}.`
    : `Its priority ${r.prio} is the lowest${tied.length > 1 ? `; among the switches tied at ${r.prio} it has the lowest MAC, ${r.mac}` : ""}.`;
}
function whyNotRoot(i) {
  const d = STP.d,
    s = d.sw[i],
    r = d.sw[d.root];
  return `${s.id} (${bid(s)}) loses to ${r.id} (${bid(r)}): ${s.prio !== r.prio ? "lower priority wins" : "same priority, so the lower MAC wins"}.`;
}
function whyNotRP(pt) {
  const d = STP.d,
    s = d.sw[pt.sw],
    rp = d.rp[pt.sw],
    A = d.rpKey(pt),
    B = d.rpKey(rp);
  if (A[0] > B[0])
    return `Through ${pn(pt)} the path to the root costs ${A[0]}; ${s.id} has a cheaper path (${B[0]}).`;
  const oa = d.other(pt),
    ob = d.other(rp),
    na = d.sw[oa.sw],
    nb = d.sw[ob.sw];
  return na !== nb
    ? `Both ports reach the root for ${A[0]}. Tie-breaker: lower neighbour bridge ID. ${nb.id} (${bid(nb)}) beats ${na.id} (${bid(na)}).`
    : `Both paths cost ${A[0]} through ${nb.id}, so the lower neighbour port ID wins: Gi0/${ob.num} beats Gi0/${oa.num}.`;
}
function rpOK(pt) {
  const d = STP.d,
    s = d.sw[pt.sw],
    B = d.rpKey(pt),
    tie = s.ports.some((p) => p !== pt && d.rpKey(p)[0] === B[0]);
  return `${pn(pt)} is ${s.id}'s root port: total cost ${B[0]} to the root.${tie ? ` Another port ties on cost, so the tie-breaker (neighbour bridge ID, then neighbour port ID) picked this one.` : ""}`;
}
function whyDesig(l) {
  const d = STP.d,
    des = l.pa.role === "desig" ? l.pa : l.pb,
    non = des === l.pa ? l.pb : l.pa,
    sd = d.sw[des.sw],
    sn = d.sw[non.sw];
  if (!d.rpc[des.sw]) return `${sd.id} is the root bridge, so all of its ports are designated.`;
  return d.rpc[des.sw] < d.rpc[non.sw]
    ? `On this link ${sd.id} reaches the root for ${d.rpc[des.sw]}, cheaper than ${sn.id}'s ${d.rpc[non.sw]}, so ${pn(des)} is designated.`
    : `On this link ${sd.id} and ${sn.id} both have root cost ${d.rpc[des.sw]}; ${sd.id} has the lower bridge ID, so ${pn(des)} is designated.`;
}
function say(ok, m) {
  STP.ok = ok;
  STP.msg = m;
}
function shake(o) {
  if (o) {
    o.userData.sh = 0.45;
    o.userData.bx = o.userData.bx ?? o.position.x;
  }
}
function stpPick(id) {
  const d = STP.d;
  if (!d || STP.phase === "done") return;
  const [t, a, b] = id.split(":");
  if (STP.phase === "root") {
    if (t !== "sw") say(false, "Start with the root bridge: click a switch.");
    else if (+a === d.root) {
      STP.phase = "rp";
      say(
        true,
        `${d.sw[d.root].id} is the root bridge. ${whyRoot()} Next: each other switch's root port.`,
      );
    } else {
      STP.miss++;
      say(false, whyNotRoot(+a));
      shake(d.sw[+a].g);
    }
  } else if (t !== "p") say(false, "Now click the dots beside each switch: those are its ports.");
  else {
    const pt = d.L[+a][b === "a" ? "pa" : "pb"];
    if (pt.found) say(true, `${pn(pt)} is already marked.`);
    else if (STP.phase === "rp") {
      if (pt.sw === d.root) {
        STP.miss++;
        say(
          false,
          `${d.sw[pt.sw].id} is the root bridge. The root has no root port; all of its ports are designated.`,
        );
        shake(pt.mesh);
      } else if (pt.role === "root") {
        pt.found = 1;
        say(true, rpOK(pt));
        if (d.rp.every((p) => !p || p.found)) {
          STP.phase = "alt";
          STP.msg += " Every root port is found. Last step: which ports end up discarding?";
        }
      } else {
        STP.miss++;
        const rp = d.rp[pt.sw];
        say(
          false,
          rp.found
            ? `${d.sw[pt.sw].id} already has its root port (${pn(rp)}). Each non-root switch has exactly one.`
            : whyNotRP(pt),
        );
        shake(pt.mesh);
      }
    } else if (pt.role === "alt") {
      pt.found = 1;
      const rp = d.rp[pt.sw];
      say(
        true,
        `${pn(pt)} discards. It isn't ${d.sw[pt.sw].id}'s root port (that's Gi0/${rp.num}, cost ${d.rpc[pt.sw]} to the root), and it loses the designated role on its link. ${whyDesig(pt.l)}`,
      );
      if (d.ports.every((p) => p.role !== "alt" || p.found)) finishSTP();
    } else {
      STP.miss++;
      say(
        false,
        pt.role === "root"
          ? `${pn(pt)} is ${d.sw[pt.sw].id}'s root port, so it forwards.`
          : `${pn(pt)} is designated, so it forwards. ${whyDesig(pt.l)}`,
      );
      shake(pt.mesh);
    }
  }
  paintSTP();
  renderSTPSide();
}
function finishSTP() {
  STP.phase = "done";
  SAVE.stp[1]++;
  if (!STP.miss) SAVE.stp[0]++;
  persist();
  STP.msg += ` Solved ${STP.miss ? `with ${STP.miss} wrong click${STP.miss > 1 ? "s" : ""}` : "with no wrong clicks"}. The blue ports are designated: one per link, all forwarding.`;
}
function newSTP() {
  STP.d = genSTP();
  STP.phase = "root";
  STP.miss = 0;
  say(true, "");
  if (HAS3D && STP.W) buildSTP3D();
  renderSTPSide();
}
function buildSTP3D() {
  const W = STP.W,
    d = STP.d;
  if (STP.grp) W.scene.remove(STP.grp);
  W.clearLabels();
  W.picks = [];
  const G = new THREE.Group();
  STP.grp = G;
  W.scene.add(G);
  const cx = d.sw.reduce((a, s) => a + s.p[0], 0) / d.sw.length,
    cz = d.sw.reduce((a, s) => a + s.p[1], 0) / d.sw.length;
  d.sw.forEach((s, i) => {
    const g = mkSW(3);
    g.top.material = new THREE.MeshStandardMaterial({ color: pal().top, roughness: 0.5 });
    g.position.set(s.p[0], 0, s.p[1]);
    g.userData.id = "sw:" + i;
    G.add(g);
    W.picks.push(g);
    s.g = g;
    s.dx = s.p[0] - cx;
    s.dz = s.p[1] - cz;
    s.back = s.dz < -0.5;
    s.lb = addLabel(W, "", [0, 0, 0], s.back ? "" : "below");
  });
  placeSTPLabels();
  d.L.forEach((l, k) => {
    const A = d.sw[l.a].p,
      B = d.sw[l.b].p;
    G.add(cable(A, B, MAT.top));
    addLabel(
      W,
      `<span>cost ${l.c}<span class="sp"> · ${SPEED[l.c]}</span></span>`,
      [(A[0] + B[0]) / 2, 0.2, (A[1] + B[1]) / 2],
      "pl",
    );
    for (const e of ["a", "b"]) {
      const pt = l["p" + e],
        S = d.sw[pt.sw].p,
        O = d.sw[pt === l.pa ? l.b : l.a].p,
        t = 2.15 / Math.hypot(O[0] - S[0], O[1] - S[1]),
        x = S[0] + (O[0] - S[0]) * t,
        z = S[1] + (O[1] - S[1]) * t;
      const m = new THREE.Mesh(
        SPH,
        new THREE.MeshStandardMaterial({ color: pal().mark, roughness: 0.4 }),
      );
      m.position.set(x, 0.5, z);
      m.castShadow = true;
      m.userData.id = `p:${k}:${e}`;
      G.add(m);
      W.picks.push(m);
      pt.mesh = m;
      pt.lb = addLabel(W, "", [x, 0.95, z], "pl");
    }
  });
  paintSTP();
}
function placeSTPLabels() {
  const d = STP.d;
  if (!d || !d.sw[0].lb) return;
  for (const s of d.sw) {
    const dl = Math.hypot(s.dx, s.dz) || 1,
      push = STP.narrow ? 0 : 1.7;
    s.lb.pos.set(
      s.p[0] + (s.dx / dl) * push,
      s.back ? 0.7 : 0,
      s.p[1] + (STP.narrow ? (s.back ? -1.1 : 1.2) : (s.dz / dl) * (s.back ? 1.2 : 1.5)),
    );
  }
}
function paintSTP() {
  if (!HAS3D || !STP.W || !STP.d || !STP.d.sw[0].lb) return;
  const d = STP.d,
    P = pal(),
    AB = { root: "RP", desig: "DP", alt: "ALT" };
  d.sw.forEach((s, i) => {
    const isR = STP.phase !== "root" && i === d.root;
    s.g.top.material.color.setHex(isR ? P.gold : P.top);
    s.lb.el.innerHTML = `<b>${s.id}</b><span class="mono">${bid(s)}</span>${isR ? '<span class="tag">Root bridge</span>' : ""}${STP.phase === "done" && !isR ? `<span class="mono">root cost ${d.rpc[i]}</span>` : ""}`;
  });
  for (const pt of d.ports) {
    const show = pt.found || STP.phase === "done",
      col = show ? { root: P.rp, desig: P.dp, alt: P.alt }[pt.role] : P.mark;
    pt.mesh.material.color.setHex(col);
    pt.mesh.material.emissive.setHex(show ? col : 0);
    pt.mesh.material.emissiveIntensity = show ? 0.3 : 0;
    pt.lb.el.innerHTML = `<span>Gi0/${pt.num}${show ? ` <b>${AB[pt.role]}</b>` : ""}</span>`;
  }
}
function renderSTPSide() {
  const d = STP.d,
    rps = d.rp.filter(Boolean),
    alts = d.ports.filter((p) => p.role === "alt"),
    ph = STP.phase;
  const items = [
    ["root", "Click the root bridge", ph !== "root"],
    [
      "rp",
      `Click each root port (${rps.filter((p) => p.found).length} of ${rps.length})`,
      ph === "alt" || ph === "done",
    ],
    [
      "alt",
      `Click each discarding port (${alts.filter((p) => p.found).length} of ${alts.length})`,
      ph === "done",
    ],
  ];
  $("#stp-task").innerHTML =
    `<h3>Solve the election</h3><ol class="phases">${items.map(([k, t, dn]) => `<li class="${dn ? "done" : ph === k ? "now" : ""}">${t}</li>`).join("")}</ol>${STP.msg ? `<p class="fb ${STP.ok ? "ok" : "bad"}"><b>${STP.ok ? "Yes." : "Not that one."}</b> ${gl(STP.msg)}</p>` : `<p class="fb mute">Compare the bridge IDs in the table below, then click a switch.</p><p class="plain mute" style="font-size:14px;margin:6px 0 0">${gl("Lesson 12 in Start here explains why switches block ports.")}</p>`}`;
  $("#stp-tbl").innerHTML =
    `<tr><th>Switch</th><th>Priority</th><th>MAC</th><th>Root cost</th></tr>` +
    d.sw
      .map(
        (s, i) =>
          `<tr${ph !== "root" && i === d.root ? ' class="new"' : ""}><td>${s.id}</td><td>${s.prio + 1}</td><td>${s.mac}</td><td>${ph === "done" ? d.rpc[i] : "?"}</td></tr>`,
      )
      .join("");
  $("#stp-rec").textContent = SAVE.stp[1] ? `Clean solves: ${SAVE.stp[0]} of ${SAVE.stp[1]}` : "";
  if (!HAS3D) {
    $("#stp-task").insertAdjacentHTML(
      "beforeend",
      '<p class="mute">The 3D view is unavailable, so the clicking game is off. Use the table to work the election out on paper, then reveal.</p>',
    );
  }
}
function initSTP() {
  glNode($("#v-stp .rules"));
  if (HAS3D) {
    const W = makeWorld($("#st-stp"));
    W.orbit.ph = 0.85;
    W.fit = (a) => {
      STP.narrow = a < 0.95;
      W.orbit.r = 24 * Math.max(1, (STP.narrow ? 1.62 : 1.45) / a);
      placeSTPLabels();
    };
    W.onPick = stpPick;
    STP.W = W;
    W.tick = (dt) => {
      if (!STP.grp) return;
      for (const o of STP.grp.children) {
        const u = o.userData;
        if (u.sh > 0) {
          u.sh -= dt;
          o.position.x = u.bx + Math.sin(u.sh * 40) * 0.12 * (u.sh > 0 ? 1 : 0);
        }
      }
    };
  }
  newSTP();
}
$("#stp-new").onclick = newSTP;
$("#stp-show").onclick = () => {
  if (!STP.d || STP.phase === "done") return;
  STP.d.ports.forEach((p) => (p.found = 1));
  STP.phase = "done";
  STP.miss++;
  say(
    true,
    `Root bridge ${STP.d.sw[STP.d.root].id}: ${whyRoot()} Green = root ports, blue = designated, orange = discarding. Try a new topology.`,
  );
  paintSTP();
  renderSTPSide();
};
