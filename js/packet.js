// Packet walk: a ping simulated hop by hop (ARP, MAC learning, routing).

const PK_BASE = {
  nodes: {
    PC1: {
      t: "pc",
      p: [-10.5, -4],
      ip: "192.168.10.11",
      m: 24,
      gw: "192.168.10.1",
      mac: "0050.79a1.0011",
    },
    PC2: {
      t: "pc",
      p: [-10.5, 4],
      ip: "192.168.10.12",
      m: 24,
      gw: "192.168.10.1",
      mac: "0050.79a1.0012",
    },
    SW1: { t: "sw", p: [-6.6, 0], vl: { "Fa0/1": 10, "Fa0/2": 10, "Gi0/1": 10 } },
    R1: {
      t: "rt",
      p: [-2.5, 0],
      ifs: {
        "G0/0": { ip: "192.168.10.1", m: 24, mac: "aabb.cc00.0100" },
        "G0/1": { ip: "10.0.12.1", m: 30, mac: "aabb.cc00.0101" },
      },
      rt: [{ c: "O", net: "192.168.20.0", m: 24, ad: 110, met: 2, via: "10.0.12.2", ifc: "G0/1" }],
    },
    R2: {
      t: "rt",
      p: [2.5, 0],
      ifs: {
        "G0/1": { ip: "10.0.12.2", m: 30, mac: "aabb.cc00.0201" },
        "G0/0": { ip: "192.168.20.1", m: 24, mac: "aabb.cc00.0200" },
      },
      rt: [{ c: "O", net: "192.168.10.0", m: 24, ad: 110, met: 2, via: "10.0.12.1", ifc: "G0/1" }],
    },
    SW2: { t: "sw", p: [6.6, 0], vl: { "Gi0/1": 20, "Fa0/1": 20, "Fa0/2": 20 } },
    PC3: {
      t: "pc",
      p: [10.5, -4],
      ip: "192.168.20.13",
      m: 24,
      gw: "192.168.20.1",
      mac: "0050.79a1.0013",
    },
    SRV: {
      t: "srv",
      p: [10.5, 4],
      ip: "192.168.20.100",
      m: 24,
      gw: "192.168.20.1",
      mac: "0050.79a1.0100",
    },
  },
  links: [
    ["PC1", "eth0", "SW1", "Fa0/1", "cu"],
    ["PC2", "eth0", "SW1", "Fa0/2", "cu"],
    ["SW1", "Gi0/1", "R1", "G0/0", "cu"],
    ["R1", "G0/1", "R2", "G0/1", "fi"],
    ["R2", "G0/0", "SW2", "Gi0/1", "cu"],
    ["SW2", "Fa0/1", "PC3", "eth0", "cu"],
    ["SW2", "Fa0/2", "SRV", "eth0", "cu"],
  ],
};
const HOSTS = ["PC1", "PC2", "PC3", "SRV"];
const NAME = { "ffff.ffff.ffff": "broadcast", "0000.0000.0000": "unknown: being asked" };
for (const [id, n] of Object.entries(PK_BASE.nodes)) {
  if (n.mac) {
    NAME[n.mac] = id;
    NAME[n.ip] = id;
  }
  if (n.ifs)
    for (const [f, i] of Object.entries(n.ifs)) {
      NAME[i.mac] = id + " " + f;
      NAME[i.ip] = id + " " + f;
    }
}
const nm = (x) => NAME[x] || x;
const fresh = () => ({
  mac: { SW1: [], SW2: [] },
  arp: { PC1: [], PC2: [], PC3: [], SRV: [], R1: [], R2: [] },
});
const FAULTS = [
  {
    id: "gw",
    name: "PC1 has the wrong default gateway",
    apply: (c) => {
      c.nodes.PC1.gw = "192.168.10.254";
    },
    why: "PC1 points at gateway 192.168.10.254, which no device owns. Its ARP request for .254 is never answered, so nothing from PC1 leaves the subnet, but pings from PC1 to PC2 still work because local traffic never needs the gateway. Fix: set the gateway to 192.168.10.1.",
  },
  {
    id: "rt",
    name: "R2 has no route back to 192.168.10.0/24",
    apply: (c) => {
      c.nodes.R2.rt = [];
    },
    why: "The echo request reaches PC3, but when the reply arrives at R2 there is no route to 192.168.10.0/24, so it dies there. One-way routing: always check the return path. Fix: restore the route (here, the OSPF adjacency) on R2.",
  },
  {
    id: "vl",
    name: "PC3's switch port is in the wrong VLAN",
    apply: (c) => {
      c.nodes.SW2.vl["Fa0/1"] = 30;
    },
    why: "SW2 Fa0/1 sits in VLAN 30 while R2's link and SRV are in VLAN 20. R2's ARP for PC3 floods only within VLAN 20, so PC3 never hears it, while pings to SRV still work. Fix: switchport access vlan 20 on SW2 Fa0/1.",
  },
];
const DECOY = { id: "r1", name: "R1 has no route to 192.168.20.0/24" };
function rtable(cfg, id) {
  const n = cfg.nodes[id],
    t = [];
  for (const [f, i] of Object.entries(n.ifs))
    t.push(
      { c: "C", net: n2ip(netN(i.ip, i.m)), m: i.m, ifc: f },
      { c: "L", net: i.ip, m: 32, ifc: f },
    );
  return t.concat(n.rt).sort((a, b) => ip2n(a.net) - ip2n(b.net) || a.m - b.m);
}
const rkey = (r) => r.net + "/" + r.m;
const rstr = (r) =>
  r.c === "O"
    ? `O  ${rkey(r)} [${r.ad}/${r.met}] via ${r.via}, ${r.ifc}`
    : `${r.c}  ${rkey(r)} is directly connected, ${r.ifc}`;
const lpm = (tbl, ip) => {
  let b = null;
  for (const r of tbl) if (inNet(ip, r.net, r.m) && (!b || r.m > b.m)) b = r;
  return b;
};

function simulate(cfg, st0, src, dst) {
  const N = cfg.nodes,
    st = clone(st0),
    steps = [],
    q = [],
    pend = {},
    asked = new Set();
  let res = null;
  const ask = (k) => (asked.has(k) ? false : (asked.add(k), true));
  const S = (o) => {
    o.snap = clone(st);
    o.learn = o.learn || [];
    o.chg = o.chg || [];
    o.tx = o.tx || [];
    steps.push(o);
    return o;
  };
  const peer = (id, p) => {
    for (const l of cfg.links) {
      if (l[0] === id && l[1] === p) return [l[2], l[3]];
      if (l[2] === id && l[3] === p) return [l[0], l[1]];
    }
    return null;
  };
  const kind = (f) =>
    f.type === "ARP"
      ? "arp"
      : f.ip.icmp === "Echo request"
        ? "req"
        : f.ip.icmp === "Echo reply"
          ? "rep"
          : "un";
  const tx = (id, p, f) => {
    const pr = peer(id, p);
    q.push({ id: pr[0], port: pr[1], frame: clone(f) });
    return { a: id, b: pr[0], k: kind(f) };
  };
  const isRt = (id) => N[id].t === "rt";
  const mac = (id, f) => (isRt(id) ? N[id].ifs[f].mac : N[id].mac);
  const ipOf = (id, f) => (isRt(id) ? N[id].ifs[f].ip : N[id].ip);
  const aget = (id, ip) => st.arp[id].find((e) => e.ip === ip);
  const alearn = (id, ip, m, f) => {
    const e = aget(id, ip);
    if (e) {
      e.mac = m;
      e.ifc = f;
      return null;
    }
    st.arp[id].push({ ip, mac: m, ifc: f });
    return { tb: "arp", id, key: ip };
  };
  const L1 = (x) => (x ? [x] : []);
  const rewritePQ = (id) =>
    ask("rewrite")
      ? {
          q: `${id} is about to forward the packet onto its next link. Which header fields change?`,
          o: [
            "Source and destination MAC, plus the TTL",
            "Source and destination IP addresses",
            "Nothing: routers pass frames through untouched",
            "Only the destination IP",
          ],
          a: 0,
          why: "A router strips the incoming frame and builds a new one for the next link, so both MACs change, and it decrements the TTL (recomputing the checksum). Source and destination IPs stay the same unless NAT is involved.",
          hint: "Think of two envelopes: the inner one (IP) is addressed to the final destination, the outer one (MAC) only covers this one link.",
        }
      : null;
  const macPQ = (id, ip, nh) => {
    if (isRt(id) || !ask("dstmac")) return null;
    const fin = nm(ip.dst),
      hop = nm(nh);
    return nh === ip.dst
      ? {
          q: `${id} is ready to send the packet for ${ip.dst}. What destination MAC goes on the frame?`,
          o: [
            `${fin}'s MAC (the destination itself)`,
            `The default gateway's MAC (${N[id].gw})`,
            "ffff.ffff.ffff (broadcast)",
          ],
          a: 0,
          why: `${ip.dst} is on ${id}'s own subnet, so the frame goes straight to it. MAC addresses only ever get a frame across one link.`,
          hint: "MAC addresses only cover one link. Which device will this frame physically reach next?",
        }
      : {
          q: `${id} is ready to send the packet for ${ip.dst}. What destination MAC goes on the frame?`,
          o: [
            `${fin}'s MAC (the final destination)`,
            `${hop}'s MAC (the default gateway)`,
            "ffff.ffff.ffff (broadcast)",
          ],
          a: 1,
          why: `The destination IP stays ${ip.dst}, but the destination MAC is always the next hop on this link: here the gateway. MACs only get a frame across one link.`,
          hint: "MAC addresses only cover one link. Which device will this frame physically reach next?",
        };
  };
  function arpReq(id, f, nh, ip, why) {
    pend[id + "|" + nh] = { f, ip };
    const fr = {
      dst: "ffff.ffff.ffff",
      src: mac(id, f),
      type: "ARP",
      arp: { op: 1, smac: mac(id, f), sip: ipOf(id, f), tmac: "0000.0000.0000", tip: nh },
    };
    S({
      at: id,
      t: `${id} broadcasts an ARP request for ${nh}`,
      x: `${why ? why + " " : ""}${id} has no ARP entry for ${nh}, so it holds the packet and asks the whole segment: "Who has ${nh}? Tell ${ipOf(id, f)}." The destination MAC is ffff.ffff.ffff.`,
      p: `${id} knows the IP address it needs (${nh}) but not that device's MAC (hardware) address. So it shouts to everyone on the local network: "Whoever has ${nh}, tell me your MAC!"`,
      tx: [tx(id, f, fr)],
      fr,
    });
  }
  function send(id, f, nh, ip, why) {
    const e = aget(id, nh);
    if (!e) return arpReq(id, f, nh, ip, why);
    const fr = { dst: e.mac, src: mac(id, f), type: "IPv4", ip };
    S({
      at: id,
      t: `${id} sends the frame to ${nm(e.mac)}`,
      x: `ARP cache hit: ${nh} is at ${e.mac}. Ethernet destination = ${nm(e.mac)}, source = ${id}'s own MAC. No ARP needed this time.`,
      p: `${id} already remembers ${nm(nh)}'s MAC address from earlier, so there's no need to shout this time. It writes that MAC on the outer envelope and sends it.`,
      tx: [tx(id, f, fr)],
      fr,
      pq: macPQ(id, ip, nh),
    });
  }
  function originate(id, d, icmp) {
    const h = N[id],
      a = n2ip(netN(h.ip, h.m)),
      b = n2ip(netN(d, h.m)),
      local = a === b,
      nh = local ? d : h.gw;
    const ip = { src: h.ip, dst: d, ttl: 128, icmp },
      word = icmp === "Echo request" ? "echo request (ping)" : "echo reply";
    const pq = ask("local")
      ? {
          q: `${id} (${h.ip}/${h.m}) needs to send an ${word} to ${d}. Is ${d} on its own subnet?`,
          o: [
            `Yes: deliver it straight to ${nm(d)}`,
            `No: hand it to the default gateway (${h.gw})`,
          ],
          a: local ? 0 : 1,
          why: `AND each address with the mask ${n2ip(maskN(h.m))}: ${h.ip} gives ${a}, ${d} gives ${b}. ${local ? "The networks match." : "The networks differ, so it must be routed."}`,
          hint:
            h.m % 8
              ? "Compare the network parts of the two addresses."
              : `With a /${h.m} mask, compare the first ${h.m / 8} numbers of both addresses.`,
        }
      : null;
    S({
      at: id,
      t: `${id} builds an ICMP ${word}`,
      x: `${id} compares networks with its /${h.m} mask: it is in ${a}, ${d} is in ${b}. ${local ? `Same network, so ${id} delivers directly and needs ${nm(d)}'s MAC.` : `Different networks, so the frame goes to the default gateway ${h.gw}. The IP destination stays ${d} the whole way; only the Ethernet addresses change at each hop.`}`,
      fr: { dst: "?", src: h.mac, type: "IPv4", ip },
      p: local
        ? `${id} checks the address. ${d} is on the same street (subnet), so ${id} can hand the message over directly.`
        : `${id} checks the address. ${d} lives on a different street (subnet), so the message has to go out through the door: the default gateway, ${h.gw}.`,
      pq,
    });
    send(id, "eth0", nh, ip, local ? "" : `The next hop is the gateway ${h.gw}.`);
  }
  function gotReply(id, f, fr) {
    const a = fr.arp,
      L = alearn(id, a.sip, a.smac, f),
      k = id + "|" + a.sip,
      p = pend[k];
    if (!p) {
      S({
        at: id,
        t: `${id} caches ${a.sip}`,
        x: `ARP reply: ${a.sip} is at ${a.smac}.`,
        p: `${id} writes the answer down for later.`,
        fr,
        learn: L1(L),
      });
      return;
    }
    delete pend[k];
    const out = { dst: a.smac, src: mac(id, p.f), type: "IPv4", ip: p.ip },
      rt = isRt(id);
    S({
      at: id,
      t: `${id} learns ${a.sip} is at ${a.smac} and sends the held packet`,
      x: `The ARP reply goes into ${id}'s cache. ${rt ? `${id} builds a fresh frame for this link: destination MAC ${a.smac} (${nm(a.smac)}), source MAC ${out.src} (${id} ${p.f}). The IP addresses don't change; the TTL was already decremented.` : `The frame now gets destination MAC ${a.smac} (${nm(a.smac)}) and ${id}'s own source MAC.`}`,
      p: rt
        ? `${id} gets the answer and writes it down. Now it sends the waiting packet in a brand-new outer envelope (new MAC addresses for this link); the inner IP addresses stay the same.`
        : `The answer arrives: ${a.sip} is ${a.smac}. ${id} writes it in its ARP cache and finally sends the message that was waiting.`,
      tx: [tx(id, p.f, out)],
      fr: out,
      chg: rt ? ["dst", "src", "ttl"] : [],
      learn: L1(L),
      pq: rt ? rewritePQ(id) : macPQ(id, p.ip, a.sip),
    });
  }
  function arpIn(id, port, f, myIp, myMac, where) {
    const a = f.arp;
    if (a.op === 2) return gotReply(id, port, f);
    if (a.tip !== myIp) {
      S({
        at: id,
        t: `${id} ignores the ARP request`,
        x: `It asks for ${a.tip}, and ${where} is ${myIp}. ${isRt(id) ? "Routers never forward broadcasts, so the request goes no further." : "Every host in the VLAN still had to receive and inspect the broadcast."}`,
        p: `This shout is asking for ${a.tip}. That isn't ${where}, so ${id} ignores it.${isRt(id) ? " Routers never pass shouts on to other networks." : ""}`,
        fr: f,
      });
      return;
    }
    const L = alearn(id, a.sip, a.smac, port),
      rep = {
        dst: a.smac,
        src: myMac,
        type: "ARP",
        arp: { op: 2, smac: myMac, sip: myIp, tmac: a.smac, tip: a.sip },
      };
    S({
      at: id,
      t: `${id} answers the ARP request`,
      x: `${a.tip} is ${where}'s own address. ${id} caches the sender (${a.sip} is ${a.smac}) and sends back a unicast ARP reply.`,
      p: `"That's me!" ${where} replies straight back to ${nm(a.sip)} and remembers who asked.`,
      tx: [tx(id, port, rep)],
      fr: rep,
      learn: L1(L),
    });
  }
  function sw({ id, port, frame: f }) {
    const n = N[id],
      v = n.vl[port],
      T = st.mac[id];
    let e = T.find((x) => x.mac === f.src && x.vlan === v),
      L = null;
    if (!e) {
      T.push({ vlan: v, mac: f.src, port });
      L = { tb: "mac", id, key: f.src };
    } else e.port = port;
    const bc = f.dst === "ffff.ffff.ffff",
      k = !bc && T.find((x) => x.mac === f.dst && x.vlan === v);
    let outs, how, msg;
    if (k && k.port === port) {
      outs = [];
      how = "filter";
      msg = `${f.dst} lives on ${port}, the port it came in on, so the frame is filtered.`;
    } else if (k) {
      outs = [k.port];
      how = "fwd";
      msg = `${f.dst} (${nm(f.dst)}) is in the MAC table on ${k.port}, so ${id} forwards out that one port.`;
    } else {
      outs = Object.keys(n.vl).filter((p) => p !== port && n.vl[p] === v);
      how = "flood";
      msg = `${bc ? "It is a broadcast" : `${f.dst} isn't in the table yet (unknown unicast)`}, so ${id} floods it out every other port in VLAN ${v}: ${outs.join(", ") || "none: no other port is in this VLAN"}.`;
    }
    const pq = ask("sw-" + how)
      ? {
          q: `${id} receives a ${bc ? "broadcast" : "unicast"} frame for ${f.dst} on ${port}. What does it do?`,
          o: [
            `Flood it out every other port in VLAN ${v}`,
            how === "fwd" ? `Forward it out ${k.port} only` : "Forward it out one known port",
            "Drop it",
          ],
          a: how === "flood" ? 0 : how === "fwd" ? 1 : 2,
          why: "Switches learn from the source MAC and forward on the destination MAC. Broadcast or unknown destination: flood within the VLAN. Known destination: out that one port.",
          hint: "Is the destination MAC already in the switch's MAC address table (shown below)? A shout to ffff.ffff.ffff always goes everywhere.",
        }
      : null;
    S({
      at: id,
      t:
        how === "flood"
          ? `${id} floods the frame`
          : how === "fwd"
            ? `${id} forwards out ${outs[0]}`
            : `${id} filters the frame`,
      x: `${L ? `Learns ${f.src} on ${port} (VLAN ${v}).` : `Already knows ${f.src} on ${port}.`} ${msg}`,
      p:
        how === "flood"
          ? bc
            ? `${id} notes that ${nm(f.src)} is on ${port}. It's a shout to everyone, so ${id} copies it out every other port in VLAN ${v}.`
            : `${id} notes that ${nm(f.src)} is on ${port}. It hasn't seen ${nm(f.dst)} yet, so it copies the frame out every other port in VLAN ${v}.`
          : how === "fwd"
            ? `${id} has seen ${nm(f.dst)} before and knows it's on ${k.port}, so it sends the frame out that one port only.`
            : `The destination is back the way the frame came, so ${id} drops it.`,
      tx: outs.map((p) => tx(id, p, f)),
      fr: f,
      learn: L1(L),
      pq,
    });
  }
  function host({ id, frame: f }) {
    const h = N[id];
    if (f.dst !== h.mac && f.dst !== "ffff.ffff.ffff") {
      S({
        at: id,
        t: `${id} discards the frame`,
        x: `Destination MAC ${f.dst} isn't ${id}'s.`,
        p: `This frame isn't addressed to ${id}, so it ignores it.`,
        fr: f,
      });
      return;
    }
    if (f.type === "ARP") return arpIn(id, "eth0", f, h.ip, h.mac, id);
    if (f.ip.dst !== h.ip) {
      S({
        at: id,
        t: `${id} drops the packet`,
        x: "The destination IP is not this host.",
        p: `This packet is for someone else, so ${id} ignores it.`,
        fr: f,
      });
      return;
    }
    const hops = 128 - f.ip.ttl;
    if (f.ip.icmp === "Echo request") {
      S({
        at: id,
        t: `${id} receives the echo request`,
        x: `The ping arrived with TTL ${f.ip.ttl} (${hops} router hop${hops === 1 ? "" : "s"}). ${id} answers with an echo reply to ${f.ip.src}.`,
        p: `The ping arrived! ${id} now writes a reply back to ${nm(f.ip.src)}.`,
        fr: f,
      });
      originate(id, f.ip.src, "Echo reply");
      return;
    }
    if (f.ip.icmp === "Echo reply") {
      if (id === src)
        res = { ok: true, line: `Reply from ${f.ip.src}: bytes=32 time<1ms TTL=${f.ip.ttl}` };
      S({
        at: id,
        t: "Ping succeeds",
        x: `${id} gets its echo reply. TTL ${f.ip.ttl} means ${hops} router hop${hops === 1 ? "" : "s"} (128 − ${f.ip.ttl}).${hops ? "" : " No router was involved: same subnet."} Ping again and the warm ARP and MAC tables skip the broadcasts.`,
        p: `The reply made it back. Each router lowers the TTL by 1, and it went from 128 to ${f.ip.ttl}, so ${hops ? `${hops} router${hops === 1 ? " was" : "s were"} in the path` : "no routers were needed: same street"}.`,
        fr: f,
        end: "ok",
      });
      return;
    }
    if (id === src) {
      res = { ok: false, line: `Reply from ${f.ip.src}: Destination host unreachable.` };
      S({
        at: id,
        t: "Destination host unreachable",
        x: `${nm(f.ip.src)} sent an ICMP Destination Unreachable: it had no route onward. Read where the packet died, then check that device's routing table.`,
        p: "A router couldn't find a road to the destination and sent back an error message instead.",
        fr: f,
        end: "drop",
      });
    } else
      S({
        at: id,
        t: `${id} gets an ICMP unreachable`,
        x: `${nm(f.ip.src)} couldn't route ${id}'s packet and told ${id}. The original sender (${src}) never hears back, so its ping just times out.`,
        p: `A router couldn't deliver ${id}'s reply and told ${id} so. ${src} never gets an answer, so its ping fails.`,
        fr: f,
        end: "drop",
      });
  }
  function rt({ id, port, frame: f }) {
    const n = N[id],
      i = n.ifs[port];
    if (f.dst !== i.mac && f.dst !== "ffff.ffff.ffff") {
      S({
        at: id,
        t: `${id} discards the frame`,
        x: `Not addressed to ${id} ${port}.`,
        p: `This frame isn't addressed to ${id}, so it ignores it.`,
        fr: f,
      });
      return;
    }
    if (f.type === "ARP") return arpIn(id, port, f, i.ip, i.mac, `${id} ${port}`);
    const tbl = rtable(cfg, id),
      r = lpm(tbl, f.ip.dst),
      ip = Object.assign({}, f.ip, { ttl: f.ip.ttl - 1 });
    const rpq = ask("route")
      ? {
          q: `${id} receives a packet for ${f.ip.dst}. Which routing-table entry does it use?`,
          o: tbl.map(rstr).concat(r ? [] : ["No match: drop it"]),
          a: r ? tbl.indexOf(r) : tbl.length,
          why: "Longest prefix match: of every entry that contains the destination, the most specific (longest mask) wins. With no match and no default route, the packet is dropped.",
          keep: 1,
          mono: 1,
          hint: "Find every line whose network contains the destination, then pick the one with the biggest /number.",
        }
      : null;
    if (!r) {
      const back = lpm(tbl, f.ip.src);
      S({
        at: id,
        t: `${id} has no route to ${f.ip.dst}`,
        x: `Nothing in ${id}'s routing table contains ${f.ip.dst} and there's no default route, so ${id} drops the packet.${back ? ` It reports back to ${f.ip.src} with an ICMP Destination Unreachable.` : ` It would normally send an ICMP unreachable back, but it has no route to ${f.ip.src} either.`}`,
        p: `${id} checks its map and finds no road to ${f.ip.dst}, so it throws the packet away.`,
        fr: f,
        end: "drop",
        pq: rpq,
      });
      if (back)
        send(
          id,
          back.ifc,
          back.c === "O" ? back.via : f.ip.src,
          { src: n.ifs[back.ifc].ip, dst: f.ip.src, ttl: 255, icmp: "Unreachable" },
          "",
        );
      return;
    }
    const oi = r.ifc,
      nh = r.c === "O" ? r.via : f.ip.dst,
      e = aget(id, nh);
    const how = `Longest match for ${f.ip.dst}: ${rkey(r)} (${r.c === "O" ? `OSPF, via ${r.via}` : "directly connected"}), out ${oi}. TTL drops from ${f.ip.ttl} to ${ip.ttl}.`;
    if (e) {
      const out = { dst: e.mac, src: n.ifs[oi].mac, type: "IPv4", ip };
      S({
        at: id,
        t: `${id} routes the packet out ${oi}`,
        x: `${how} ARP already knows ${nh}, so ${id} builds a fresh frame: destination ${e.mac} (${nm(e.mac)}), source ${out.src} (${id} ${oi}). IP addresses don't change.`,
        p: `${id} opens the outer envelope, reads the final address (${f.ip.dst}) and checks its map (the routing table): the way there is out ${oi}. It lowers the TTL by 1 and puts the packet in a fresh outer envelope addressed to ${nm(e.mac)}.`,
        tx: [tx(id, oi, out)],
        fr: out,
        chg: ["dst", "src", "ttl"],
        route: rkey(r),
        pq: rpq || rewritePQ(id),
      });
      return;
    }
    S({
      at: id,
      t: `${id} looks up ${f.ip.dst}`,
      x: `${id} strips the incoming frame and checks its routing table. ${how} ${r.c === "C" ? `The destination is on a directly connected network, so the next hop is ${f.ip.dst} itself.` : `Next hop: ${nh}.`}`,
      fr: { strip: 1, type: "IPv4", ip },
      chg: ["ttl"],
      route: rkey(r),
      p: `${id} opens the outer envelope, reads the final address (${f.ip.dst}) and checks its map (the routing table): the way there is out ${oi}. It lowers the TTL by 1. Next it needs the MAC address of ${nm(nh)}.`,
      pq: rpq,
    });
    send(id, oi, nh, ip, "");
  }
  originate(src, dst, "Echo request");
  let g = 0;
  while (q.length && g++ < 300) {
    const ev = q.shift(),
      t = N[ev.id].t;
    t === "sw" ? sw(ev) : t === "rt" ? rt(ev) : host(ev);
  }
  for (const k in pend) {
    const [id, ip] = k.split("|");
    S({
      at: id,
      t: `ARP for ${ip} gets no answer`,
      x: `Nobody replied to "Who has ${ip}?", so ${id} gives up and drops the packet it was holding. Either ${ip} doesn't exist on this segment, or the device that owns it can't hear the broadcast (wrong VLAN, port down, wrong address).`,
      p: `Nobody answered the shout for ${ip}, so ${id} gives up and the ping fails.`,
      end: "drop",
    });
  }
  if (!res) res = { ok: false, line: "Request timed out." };
  return { steps, res, src, dst, final: clone(st) };
}

const PK = {
  cfg: clone(PK_BASE),
  st: fresh(),
  run: null,
  cur: -1,
  reach: -1,
  ans: {},
  play: false,
  timer: 0,
  score: [0, 0],
  fault: null,
  W: null,
};
const speed = () => +$("#pk-speed").value || 1;
const flying = [];
function launch(W, list) {
  const d = 0.95 / speed();
  for (const t of list) {
    const m = new THREE.Mesh(PKGEO, MAT[t.k]);
    m.castShadow = true;
    W.scene.add(m);
    flying.push({
      W,
      m,
      a: W.nodes[t.a].position.clone(),
      b: W.nodes[t.b].position.clone(),
      bid: t.b,
      t: 0,
      d,
    });
  }
}
function clearPk() {
  for (const p of flying) p.W.scene.remove(p.m);
  flying.length = 0;
}
function flash(L) {
  if (!L) return;
  L.el.classList.remove("flash");
  void L.el.offsetWidth;
  L.el.classList.add("flash");
  setTimeout(() => L.el.classList.remove("flash"), 700);
}
function buildPW() {
  const W = makeWorld($("#st-packet"));
  W.nodes = {};
  W.fit = (a) => {
    const m = a < 0.95 ? "p" : "l";
    if (W.mode !== m) {
      W.mode = m;
      Object.assign(W.orbit, m === "p" ? { th: Math.PI / 2, ph: 0.5 } : { th: 0, ph: 0.93 });
      for (const [id, g] of Object.entries(W.nodes))
        if (id.startsWith("PC") || id === "SRV") g.rotation.y = W.orbit.th;
      if (W.wan) W.wan.pos.z = m === "p" ? -6.3 : -0.8;
    }
    W.orbit.r = m === "p" ? 43 * Math.max(1, 0.62 / a) : 26 * Math.max(1, 1.62 / a);
  };
  const N = PK_BASE.nodes;
  for (const [id, n] of Object.entries(N)) {
    const g = n.t === "pc" ? mkPC() : n.t === "sw" ? mkSW() : n.t === "rt" ? mkRT() : mkSRV();
    g.position.set(n.p[0], 0, n.p[1]);
    g.userData.id = id;
    W.scene.add(g);
    W.picks.push(g);
    W.nodes[id] = g;
    const sub =
      n.t === "sw" ? "VLAN " + Object.values(n.vl)[0] : n.t === "rt" ? "OSPF area 0" : n.ip;
    g.lb = addLabel(W, `<b>${id}</b><span class="mono">${sub}</span>`, [
      n.p[0],
      n.t === "srv" ? 2.6 : n.t === "pc" ? 2.05 : n.t === "sw" ? 1.35 : 1.15,
      n.p[1],
    ]);
  }
  for (const l of PK_BASE.links) {
    W.scene.add(cable(N[l[0]].p, N[l[2]].p, l[4] === "fi" ? MAT.fi : MAT.cu));
    for (const [id, port, o] of [
      [l[0], l[1], l[2]],
      [l[2], l[3], l[0]],
    ]) {
      const n = N[id];
      if (!n.vl && !n.ifs) continue;
      const P = n.p,
        Q = N[o].p,
        t = (n.ifs ? 1.35 : 1.75) / Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      addLabel(
        W,
        port + (n.ifs ? " ." + n.ifs[port].ip.split(".")[3] : ""),
        [P[0] + (Q[0] - P[0]) * t, 0.15, P[1] + (Q[1] - P[1]) * t + (n.ifs ? 1 : 0)],
        "pt",
      );
    }
  }
  addLabel(W, "192.168.10.0/24", [-6.6, 0.05, 2.9], "net");
  W.wan = addLabel(W, "10.0.12.0/30", [0, 0.05, -0.8], "net");
  addLabel(W, "192.168.20.0/24", [6.6, 0.05, 2.9], "net");
  W.ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.7, 56), RINGMAT);
  W.ring.rotation.x = -Math.PI / 2;
  W.ring.position.y = 0.03;
  W.ring.visible = false;
  W.scene.add(W.ring);
  W.onPick = (id) => {
    $("#pk-dev").value = id;
    renderTables();
  };
  W.tick = (dt, t) => {
    for (let i = flying.length - 1; i >= 0; i--) {
      const p = flying[i];
      p.t += dt;
      const u = Math.min(1, p.t / p.d),
        e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      p.m.position.lerpVectors(p.a, p.b, e);
      p.m.position.y = 0.6 + Math.sin(Math.PI * e) * 1.0;
      p.m.rotation.y += dt * 2.5;
      p.m.rotation.x += dt * 1.5;
      if (p.t >= p.d && !p.hit) {
        p.hit = 1;
        flash(W.nodes[p.bid].lb);
      }
      if (p.t > p.d + 0.45) {
        W.scene.remove(p.m);
        flying.splice(i, 1);
      }
    }
    const s = 1 + 0.05 * Math.sin(t / 220);
    W.ring.scale.set(s, s, 1);
  };
  return W;
}
function fill(sel, ids, v) {
  sel.innerHTML = ids.map((i) => `<option value="${i}">${i}</option>`).join("");
  sel.value = v;
}
fill($("#pk-src"), HOSTS, "PC1");
fill($("#pk-dst"), HOSTS, "PC3");
$("#pk-dev").innerHTML =
  '<option value="">Follow the packet</option>' +
  Object.keys(PK_BASE.nodes)
    .map((i) => `<option>${i}</option>`)
    .join("");

function startPing() {
  const s = $("#pk-src").value,
    d = $("#pk-dst").value;
  if (s === d) {
    $("#pk-step").innerHTML = "<p>Pick two different hosts.</p>";
    return;
  }
  stopPlay();
  if (PK.run) PK.st = PK.run.final;
  PK.run = simulate(PK.cfg, PK.st, s, PK.cfg.nodes[d].ip);
  PK.cur = -1;
  PK.reach = -1;
  PK.ans = {};
  if (HAS3D) clearPk();
  $("#pk-pq").hidden = true;
  renderStep();
  renderTL();
  renderTables();
  nextStep();
}
function nextStep() {
  const r = PK.run;
  if (!r) return "end";
  if (PK.cur >= r.steps.length - 1) return "end";
  const i = PK.cur + 1,
    s = r.steps[i];
  if (s.pq && $("#pk-pred").checked && PK.ans[i] === undefined) {
    showPQ(i);
    return "pq";
  }
  go(i, true);
  return "moved";
}
function go(i, anim) {
  const s = PK.run.steps[i];
  PK.cur = i;
  PK.reach = Math.max(PK.reach, i);
  if (PK.ans[i] === undefined) $("#pk-pq").hidden = true;
  renderStep();
  renderTables();
  renderTL();
  if (HAS3D && PK.W) {
    const g = PK.W.nodes[s.at];
    PK.W.ring.visible = true;
    PK.W.ring.position.x = g.position.x;
    PK.W.ring.position.z = g.position.z;
    if (anim) launch(PK.W, s.tx);
    else clearPk();
    for (const L of s.learn) flash(PK.W.nodes[L.id].lb);
  }
}
function showPQ(i) {
  const pq = PK.run.steps[i].pq,
    c = $("#pk-pq"),
    ord = pq.keep ? pq.o.map((_, k) => k) : shuffle(pq.o.map((_, k) => k));
  c.hidden = false;
  c.innerHTML = `<h3>Predict the next move</h3><p>${gl(pq.q)}</p>${pq.hint ? `<button type="button" class="btn ghost hintb" id="pk-hint" style="margin:0 0 10px">Show a hint</button><p class="phint" id="pk-hinttx" hidden>${gl(pq.hint)}</p>` : ""}<div class="opts">${ord.map((k) => `<button class="opt${pq.mono ? " mono" : ""}" data-k="${k}">${esc(pq.o[k])}</button>`).join("")}</div>`;
  c.querySelectorAll(".opt").forEach((b) => (b.onclick = () => answer(i, +b.dataset.k)));
  const hb = $("#pk-hint");
  if (hb)
    hb.onclick = () => {
      $("#pk-hinttx").hidden = false;
      hb.remove();
    };
  $("#pk-step").querySelector(".meta span").textContent = `Answer to continue`;
}
function answer(i, k) {
  const pq = PK.run.steps[i].pq,
    ok = k === pq.a,
    c = $("#pk-pq");
  PK.ans[i] = ok;
  PK.score[1]++;
  if (ok) PK.score[0]++;
  const hb2 = $("#pk-hint");
  if (hb2) hb2.remove();
  c.querySelectorAll(".opt").forEach((b) => {
    const j = +b.dataset.k;
    b.disabled = true;
    if (j === pq.a) b.classList.add("ok");
    else if (j === k) b.classList.add("bad");
  });
  c.insertAdjacentHTML(
    "beforeend",
    `<p class="fb ${ok ? "ok" : "bad"}"><b>${ok ? "Right." : "Not quite."}</b> ${gl(pq.why)}</p>`,
  );
  go(i, true);
  if (PK.play) {
    clearTimeout(PK.timer);
    PK.timer = setTimeout(tickPlay, 2600 / speed());
  }
}
function tickPlay() {
  if (!PK.play) return;
  const r = nextStep();
  if (r === "end") {
    stopPlay();
    return;
  }
  if (r === "moved") PK.timer = setTimeout(tickPlay, 2300 / speed());
}
function stopPlay() {
  PK.play = false;
  clearTimeout(PK.timer);
  const b = $("#pk-play");
  if (b) b.textContent = "Play";
}
function togglePlay() {
  if (PK.play) {
    stopPlay();
    return;
  }
  PK.play = true;
  $("#pk-play").textContent = "Pause";
  tickPlay();
}
function renderStep() {
  const r = PK.run,
    i = PK.cur,
    c = $("#pk-step"),
    last = r.steps.length - 1;
  const nav = `<div class="row"><button class="btn" id="pk-prev"${i <= 0 ? " disabled" : ""}>Back</button><button class="btn" id="pk-play">${PK.play ? "Pause" : "Play"}</button><button class="btn pri" id="pk-next"${i >= last ? " disabled" : ""}>Next step</button></div>`;
  if (i < 0) {
    c.className = "card step";
    c.innerHTML = `<div class="meta"><span>${r.src} pings ${nm(r.dst)} (${r.dst})</span><span>${r.steps.length} steps</span></div><h2>Ready to send</h2><p class="plain">New to this? Lessons 1-9 in <a href="#learn">Start here</a> cover everything in this walk.</p><p>Each step shows one device's decision. Predict the move, then watch the frame and the tables change.</p>${nav}`;
  } else {
    const s = r.steps[i];
    c.className = "card step" + (s.end ? " " + s.end : "");
    c.innerHTML = `<div class="meta"><span>Step ${i + 1} of ${r.steps.length}</span><span>at ${s.at}</span></div><h2>${esc(s.t)}</h2>${s.p ? `<p class="plain"><b>In plain English:</b> ${gl(s.p)}</p>` : ""}<p class="tech">${gl(s.x)}</p>${i === last ? `<pre class="con">${esc(`${r.src}> ping ${r.dst}\n\nPinging ${r.dst} with 32 bytes of data:\n${r.res.line}`)}</pre>` : ""}${nav}`;
  }
  $("#pk-prev").onclick = () => {
    stopPlay();
    if (PK.cur > 0) go(PK.cur - 1, false);
  };
  $("#pk-next").onclick = () => {
    stopPlay();
    nextStep();
  };
  $("#pk-play").onclick = togglePlay;
  $("#pk-frame").innerHTML =
    i < 0 ? '<p class="empty">Nothing sent yet.</p>' : frameHTML(r.steps[i].fr, r.steps[i].chg);
  $("#pk-score").textContent = PK.score[1] ? `Predictions ${PK.score[0]}/${PK.score[1]}` : "";
}
function frameHTML(fr, chg) {
  if (!fr) return '<p class="empty">No frame on the wire in this step.</p>';
  const c = (k) => (chg.includes(k) ? " chg" : ""),
    F = (k, l, v, sub) =>
      `<span class="fld${c(k)}"><i>${l}</i><b>${esc(v)}</b>${sub && sub !== v ? `<small>${esc(sub)}</small>` : ""}</span>`;
  let h = fr.strip
    ? `<div class="lay l2 off"><em>Ethernet ${gl("frame")}</em><span class="note">Stripped: the router discarded the incoming frame. A new one is built for the outgoing link.</span></div>`
    : fr.dst === "?"
      ? `<div class="lay l2 off"><em>Ethernet II ${gl("frame")}</em><span class="note">Not built yet: the next hop's MAC comes first.</span></div>`
      : `<div class="lay l2"><em>Ethernet II ${gl("frame")}</em>${F("dst", "Dst MAC", fr.dst, nm(fr.dst))}${F("src", "Src MAC", fr.src, nm(fr.src))}${F("type", gl("EtherType"), fr.type === "ARP" ? "0x0806" : "0x0800", fr.type)}</div>`;
  if (fr.type === "ARP") {
    const a = fr.arp;
    h += `<div class="lay arp"><em>${gl("ARP")}</em>${F("op", "Opcode", a.op === 1 ? "1 (request)" : "2 (reply)")}${F("sm", "Sender MAC", a.smac, nm(a.smac))}${F("si", "Sender IP", a.sip)}${F("tm", "Target MAC", a.tmac, nm(a.tmac))}${F("ti", "Target IP", a.tip)}</div>`;
  } else {
    const p = fr.ip;
    h += `<div class="lay l3"><em>IPv4 ${gl("packet")}</em>${F("sip", "Src IP", p.src, nm(p.src))}${F("dip", "Dst IP", p.dst, nm(p.dst))}${F("ttl", gl("TTL"), String(p.ttl))}${F("pr", "Protocol", "1", "ICMP")}</div><div class="lay l4"><em>${gl("ICMP")}</em>${F("ic", "Type", p.icmp === "Echo request" ? "8" : p.icmp === "Echo reply" ? "0" : "3", p.icmp === "Unreachable" ? "Destination unreachable" : p.icmp)}</div>`;
  }
  return h;
}
function tableHTML(head, rows, empty) {
  return rows.length
    ? `<div class="tbw"><table class="tb"><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr>${rows.map((r) => `<tr class="${r.cls || ""}">${r.c.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table></div>`
    : `<p class="empty">${empty}</p>`;
}
function renderTables() {
  const r = PK.run,
    s = r && PK.cur >= 0 ? r.steps[PK.cur] : null,
    id = $("#pk-dev").value || (s ? s.at : r ? r.src : "PC1"),
    n = PK.cfg.nodes[id],
    snap = s ? s.snap : PK.st;
  const L = new Set((s ? s.learn : []).filter((x) => x.id === id).map((x) => x.key));
  let h = "";
  if (n.t === "sw") {
    h +=
      `<p class="cap">${id}# show mac address-table</p><p class="plain cap2">${gl(`Which MAC address the switch has seen on which port. It starts empty and fills in as frames arrive.`)}</p>` +
      tableHTML(
        ["Vlan", "Mac Address", "Type", "Ports"],
        snap.mac[id].map((e) => ({
          c: [e.vlan, e.mac, "DYNAMIC", e.port],
          cls: L.has(e.mac) ? "new" : "",
        })),
        "Empty: the switch hasn't seen any frames yet.",
      );
    const vs = {};
    for (const [p, v] of Object.entries(n.vl)) (vs[v] = vs[v] || []).push(p);
    h +=
      `<p class="cap">${id}# show vlan brief</p><p class="plain cap2">${gl(`Which ports are in which VLAN. A port only talks to ports in the same VLAN.`)}</p>` +
      tableHTML(
        ["VLAN", "Ports"],
        Object.entries(vs).map(([v, p]) => ({ c: [v, p.join(", ")] })),
        "",
      );
  } else if (n.t === "rt") {
    const tbl = rtable(PK.cfg, id);
    h += `<p class="cap">${id}# show ip route</p><p class="plain cap2">${gl(`The router's map of networks. C = plugged in directly, L = the router's own address, O = learned from another router through OSPF.`)}</p><pre class="rt">${tbl.map((x) => `<span class="${s && s.at === id && s.route === rkey(x) ? "hit" : ""}">${esc(rstr(x))}</span>`).join("")}</pre>`;
    h +=
      `<p class="cap">${id}# show ip arp</p><p class="plain cap2">${gl(`IP-to-MAC answers this router has learned with ARP.`)}</p>` +
      tableHTML(
        ["Address", "MAC", "Interface"],
        snap.arp[id].map((e) => ({ c: [e.ip, e.mac, e.ifc], cls: L.has(e.ip) ? "new" : "" })),
        "No dynamic entries yet.",
      );
    h +=
      `<p class="cap">${id}# show ip interface brief</p><p class="plain cap2">${gl(`Each interface has its own IP address, in a different network.`)}</p>` +
      tableHTML(
        ["Interface", "IP-Address", "Status"],
        Object.entries(n.ifs).map(([f, i]) => ({ c: [f, i.ip + "/" + i.m, "up"] })),
        "",
      );
  } else {
    h +=
      `<p class="cap">${id}> ipconfig</p><p class="plain cap2">${gl(`This PC's settings. The default gateway is where it sends anything meant for another network.`)}</p>` +
      tableHTML(
        ["Setting", "Value"],
        [
          ["IPv4 address", n.ip],
          ["Subnet mask", n2ip(maskN(n.m))],
          ["Default gateway", n.gw],
          ["MAC", n.mac],
        ].map((c) => ({ c })),
        "",
      );
    h +=
      `<p class="cap">${id}> arp -a</p><p class="plain cap2">${gl(`IP-to-MAC answers this PC has learned, so it doesn't have to ask again.`)}</p>` +
      tableHTML(
        ["Internet address", "Physical address"],
        snap.arp[id].map((e) => ({ c: [e.ip, e.mac], cls: L.has(e.ip) ? "new" : "" })),
        "Empty ARP cache.",
      );
  }
  $("#pk-tbl").innerHTML = h;
}
function renderTL() {
  const r = PK.run;
  $("#pk-tl").innerHTML = r.steps
    .map(
      (s, i) =>
        `<button data-i="${i}" class="${i === PK.cur ? "cur" : ""} ${s.end || ""}"${i > PK.reach ? " disabled" : ""} title="${esc(s.t)}">${i + 1}</button>`,
    )
    .join("");
  $("#pk-tl")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          stopPlay();
          go(+b.dataset.i, false);
        }),
    );
}
function challenge() {
  const f = rnd(FAULTS);
  PK.fault = f;
  PK.cfg = clone(PK_BASE);
  f.apply(PK.cfg);
  PK.st = fresh();
  PK.run = null;
  const c = $("#pk-chal");
  c.hidden = false;
  c.innerHTML = `<h3>Troubleshooting challenge</h3><p>Something in this network is misconfigured. Ping between different hosts, watch where packets stop, and check device tables (switch VLANs, router routes, PC settings). Then name the fault.</p><div class="opts">${shuffle(
    FAULTS.concat([DECOY]),
  )
    .map((x) => `<button class="opt" data-id="${x.id}">${esc(x.name)}</button>`)
    .join(
      "",
    )}</div><div class="row" style="margin-top:8px"><button class="btn ghost" id="pk-give">Show me</button></div>`;
  const done = (id) => {
    const ok = id === f.id;
    c.querySelectorAll(".opt").forEach((b) => {
      b.disabled = true;
      if (b.dataset.id === f.id) b.classList.add("ok");
      else if (b.dataset.id === id) b.classList.add("bad");
    });
    $("#pk-give").remove();
    c.insertAdjacentHTML(
      "beforeend",
      `<p class="fb ${ok ? "ok" : "bad"}"><b>${id ? (ok ? "Found it." : "Not this time.") : "The fault:"}</b> ${esc(f.why)}</p><div class="row" style="margin-top:8px"><button class="btn pri" id="pk-fix">Fix the network</button></div>`,
    );
    $("#pk-fix").onclick = () => {
      PK.cfg = clone(PK_BASE);
      PK.fault = null;
      PK.st = fresh();
      PK.run = null;
      c.hidden = true;
      startPing();
    };
  };
  c.querySelectorAll(".opt").forEach((b) => (b.onclick = () => done(b.dataset.id)));
  $("#pk-give").onclick = () => done(null);
  $("#pk-src").value = "PC1";
  $("#pk-dst").value = "PC3";
  startPing();
}
$("#pk-go").onclick = startPing;
$("#pk-clear").onclick = () => {
  PK.st = fresh();
  PK.run = null;
  startPing();
};
$("#pk-fault").onclick = challenge;
$("#pk-dev").onchange = renderTables;
$("#pk-pred").onchange = () => {
  if (!$("#pk-pred").checked) $("#pk-pq").hidden = true;
};
