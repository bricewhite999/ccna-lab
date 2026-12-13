// Subnet explorer, subnetting practice and the EUI-64 builder.

const ORD = ["1st", "2nd", "3rd", "4th"];
function sub(ipS, p) {
  const n = ip2n(ipS),
    m = maskN(p),
    net = (n & m) >>> 0,
    bc = (net | ~m) >>> 0;
  return {
    n,
    m,
    net,
    bc,
    hosts: p === 32 ? 1 : p === 31 ? 2 : 2 ** (32 - p) - 2,
    first: p >= 31 ? net : net + 1,
    last: p >= 31 ? bc : bc - 1,
  };
}
function magic(ipS, p) {
  const S = sub(ipS, p);
  if (p % 8 === 0)
    return `Mask /${p} = ${n2ip(S.m)} ends on an octet boundary, so the network keeps the first ${p / 8} octet${p > 8 ? "s" : ""} and zeroes the rest: ${n2ip(S.net)}. Broadcast: ${n2ip(S.bc)}.`;
  const o = Math.floor(p / 8),
    b = 2 ** (8 - (p % 8)),
    mv = 256 - b,
    v = +ipS.split(".")[o],
    lo = Math.floor(v / b) * b,
    st = Math.max(0, lo - 2 * b),
    seq = [];
  for (let x = st; x <= Math.min(255, lo + b); x += b) seq.push(x);
  return `Mask /${p} = ${n2ip(S.m)}. The interesting octet is the ${ORD[o]} (${mv}), so the block size is 256 − ${mv} = ${b}. Subnets in that octet start at ${seq.join(", ")}${lo + b < 256 ? "…" : ""}. ${v} falls in ${lo}-${lo + b - 1}, so the network is ${n2ip(S.net)} and the broadcast is ${n2ip(S.bc)}. ${32 - p} host bits: 2^${32 - p} − 2 = ${S.hosts.toLocaleString()} usable.`;
}
function sxRender() {
  const ipS = $("#sx-ip").value.trim(),
    p = +$("#sx-p").value;
  $("#sx-pv").textContent = p;
  if (!validIP(ipS)) {
    $("#sx-out").innerHTML =
      "<div><i>Check the address</i><b>Use four numbers 0-255, like 172.16.45.130</b></div>";
    return;
  }
  const S = sub(ipS, p),
    io = p % 8 ? Math.floor(p / 8) : -1;
  let h = "";
  for (let o = 0; o < 4; o++) {
    let a = "",
      m = "";
    for (let k = 0; k < 8; k++) {
      const i = o * 8 + k,
        c = i < p ? "n" : "h";
      a += `<span class="${c}">${(S.n >>> (31 - i)) & 1}</span>`;
      m += `<span class="${c}">${i < p ? 1 : 0}</span>`;
    }
    h += `<div class="oct${o === io ? " int" : ""}"><div class="bb">${a}</div><div class="bb m">${m}</div><div class="dec">${(S.n >>> (24 - 8 * o)) & 255}<span>/ ${(S.m >>> (24 - 8 * o)) & 255}</span></div></div>`;
  }
  $("#sx-bits").innerHTML = h;
  const f = +ipS.split(".")[0];
  const kind =
    inNet(ipS, "10.0.0.0", 8) || inNet(ipS, "172.16.0.0", 12) || inNet(ipS, "192.168.0.0", 16)
      ? "Private (RFC 1918)"
      : inNet(ipS, "127.0.0.0", 8)
        ? "Loopback"
        : inNet(ipS, "169.254.0.0", 16)
          ? "Link-local (APIPA)"
          : f >= 224 && f < 240
            ? "Multicast"
            : f >= 240
              ? "Reserved"
              : "Public";
  const kv = [
    ["Network", n2ip(S.net)],
    ["Broadcast", p >= 31 ? "none (/31 and /32)" : n2ip(S.bc)],
    ["First usable", n2ip(S.first)],
    ["Last usable", n2ip(S.last)],
    ["Usable hosts", S.hosts.toLocaleString()],
    ["Subnet mask", n2ip(S.m)],
    ["Wildcard", n2ip(~S.m >>> 0)],
    ["Block size", io < 0 ? "octet boundary" : `${2 ** (8 - (p % 8))} in the ${ORD[io]} octet`],
    ["Address type", kind],
    ["Legacy class", f < 128 ? "A" : f < 192 ? "B" : f < 224 ? "C" : f < 240 ? "D" : "E"],
  ];
  $("#sx-out").innerHTML = kv.map(([k, v]) => `<div><i>${k}</i><b>${esc(v)}</b></div>`).join("");
}
$("#sx-ip").addEventListener("input", sxRender);
$("#sx-p").addEventListener("input", sxRender);
const randPriv = () =>
  rnd([
    `10.${ri(0, 255)}.${ri(0, 255)}.${ri(1, 254)}`,
    `172.${ri(16, 31)}.${ri(0, 255)}.${ri(1, 254)}`,
    `192.168.${ri(0, 255)}.${ri(1, 254)}`,
  ]);
let SP = null,
  SPstreak = 0;
function spNew() {
  const t = Math.random();
  if (t < 0.6) {
    const p = rnd([18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 26, 27, 28, 29]),
      ip = randPriv(),
      S = sub(ip, p);
    SP = {
      q: `For <code>${ip}/${p}</code>, find the network address, the broadcast address and the number of usable hosts.`,
      f: [
        ["Network address", n2ip(S.net)],
        ["Broadcast address", n2ip(S.bc)],
        ["Usable hosts", String(S.hosts)],
      ],
      why: magic(ip, p),
    };
  } else if (t < 0.85) {
    const need = rnd([2, 5, 10, 14, 20, 25, 30, 50, 60, 62, 100, 120, 200, 250, 500, 1000, 2000]),
      hb = Math.ceil(Math.log2(need + 2)),
      p = 32 - hb;
    SP = {
      q: `Each subnet needs <code>${need}</code> usable hosts. What is the longest prefix (smallest subnet) that fits?`,
      f: [["Prefix length, like /26", `/${p}`, [String(p), n2ip(maskN(p))]]],
      why: `${need} hosts + network + broadcast = ${need + 2} addresses. The next power of two is ${2 ** hb} (${hb} host bits), so the prefix is 32 − ${hb} = /${p} (${n2ip(maskN(p))}), giving ${2 ** hb - 2} usable hosts.${2 ** (hb - 1) - 2 >= 0 ? ` One bit fewer would give only ${2 ** (hb - 1) - 2}.` : ""}`,
    };
  } else {
    const p = ri(16, 30),
      w = n2ip(~maskN(p) >>> 0);
    SP = {
      q: `What wildcard mask matches a <code>/${p}</code> network in an ACL or OSPF network statement?`,
      f: [["Wildcard mask", w]],
      why: `Wildcard = 255.255.255.255 − mask. /${p} is ${n2ip(maskN(p))}, so the wildcard is ${w}. Zero bits must match; one bits are ignored.`,
    };
  }
  $("#sp-q").innerHTML = SP.q;
  $("#sp-f").innerHTML = SP.f
    .map(
      (f, i) =>
        `<label>${f[0]}<input type="text" data-i="${i}" autocomplete="off" spellcheck="false" inputmode="decimal"></label>`,
    )
    .join("");
  $("#sp-fb").innerHTML = "";
  spStreak();
  $("#sp-f")
    .querySelectorAll("input")
    .forEach((inp) =>
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") spCheck();
      }),
    );
}
function spStreak() {
  $("#sp-streak").textContent = `Streak ${SPstreak} · best ${SAVE.best || 0}`;
}
function spCheck() {
  if (!SP) return;
  let all = true;
  $("#sp-f")
    .querySelectorAll("input")
    .forEach((inp) => {
      const f = SP.f[+inp.dataset.i],
        v = inp.value.trim().replace(/\s+/g, "").toLowerCase(),
        ok = v === f[1].toLowerCase() || (f[2] || []).includes(v);
      inp.classList.toggle("ok", ok);
      inp.classList.toggle("bad", !ok);
      if (!ok) all = false;
    });
  SPstreak = all ? SPstreak + 1 : 0;
  if (SPstreak > (SAVE.best || 0)) {
    SAVE.best = SPstreak;
    persist();
  }
  spStreak();
  $("#sp-fb").innerHTML =
    `<p class="fb ${all ? "ok" : "bad"}"><b>${all ? "All correct." : "Not yet."}</b> ${all ? "" : `Answers: ${SP.f.map((f) => `${f[0].replace(/, like.*/, "")} <code>${f[1]}</code>`).join(" · ")}. `}${gl(SP.why)}</p>`;
}
$("#sp-check").onclick = spCheck;
$("#sp-new").onclick = spNew;
function v6(groups) {
  const g = groups.map((x) => x.replace(/^0+(?=.)/, "").toLowerCase());
  let bs = -1,
    bl = 0;
  for (let i = 0; i < 8;) {
    if (g[i] === "0") {
      let j = i;
      while (j < 8 && g[j] === "0") j++;
      if (j - i > bl && j - i > 1) {
        bs = i;
        bl = j - i;
      }
      i = j;
    } else i++;
  }
  return bs < 0 ? g.join(":") : g.slice(0, bs).join(":") + "::" + g.slice(bs + bl).join(":");
}
function euRender() {
  const hex = $("#eu-mac")
      .value.replace(/[^0-9a-f]/gi, "")
      .toLowerCase(),
    out = $("#eu-steps");
  if (hex.length !== 12) {
    out.innerHTML =
      "<li>Enter a 48-bit MAC (12 hex digits), in any format: 0050.79a1.0011 or 00:50:79:a1:00:11.</li>";
    return;
  }
  const b = hex.match(/../g),
    f = parseInt(b[0], 16),
    ff = f ^ 2,
    fb = ff.toString(16).padStart(2, "0");
  const mid = `${b[0]}${b[1]}:${b[2]}ff:fe${b[3]}:${b[4]}${b[5]}`,
    iid = [fb + b[1], b[2] + "ff", "fe" + b[3], b[4] + b[5]];
  let pg = $("#eu-pfx")
    .value.trim()
    .toLowerCase()
    .split("::")[0]
    .split(":")
    .filter(Boolean)
    .slice(0, 4);
  while (pg.length < 4) pg.push("0");
  const okP = pg.every((x) => /^[0-9a-f]{1,4}$/.test(x));
  out.innerHTML = `<li>Split the MAC in half: <code>${b.slice(0, 3).join(":")}</code> | <code>${b.slice(3).join(":")}</code></li><li>Insert <code>FFFE</code> in the middle: <code>${mid}</code></li><li>Flip the 7th bit (U/L) of the first byte: ${b[0]} = <code>${f.toString(2).padStart(8, "0")}</code> becomes <code>${ff.toString(2).padStart(8, "0")}</code> = ${fb}. Interface ID: <code>${iid.join(":")}</code></li><li>${okP ? `Global address: <code>${v6(pg.concat(iid))}</code>` : "Enter a valid /64 prefix such as 2001:db8:acad:1::"}</li><li>Link-local address: <code>${v6(["fe80", "0", "0", "0"].concat(iid))}</code></li>`;
}
$("#eu-mac").addEventListener("input", euRender);
$("#eu-pfx").addEventListener("input", euRender);
