// IOS command line simulator and guided labs.

const IFL = [
  ["gigabitethernet", "GigabitEthernet", "Gi"],
  ["fastethernet", "FastEthernet", "Fa"],
  ["vlan", "Vlan", "Vl"],
];
function ifName(tok) {
  const m = /^([a-z]+)(\d+(?:\/\d+)*(?:\.\d+)?)$/i.exec(tok || "");
  if (!m) return null;
  const k = m[1].toLowerCase(),
    t = IFL.find((x) => x[0].startsWith(k));
  return t ? t[1] + m[2] : null;
}
const ifShort = (n) => {
  for (const t of IFL) if (n.startsWith(t[1])) return t[2] + n.slice(t[1].length);
  return n;
};
function mkDev(kind, host) {
  const d = {
    kind,
    host,
    mode: "u",
    cur: null,
    ifs: {},
    vlans: { 1: "default" },
    routes: [],
    ospf: null,
    secret: null,
    enpw: null,
    users: {},
    domain: null,
    rsa: 0,
    sshv: null,
    lines: { con: {}, vty: {} },
    lsel: null,
    acl: {},
    nat: { list: null, ifc: null, over: false, stat: [] },
    pwenc: false,
    ntp: [],
    log: { hosts: [], trap: null },
    dgw: null,
    stpMode: "pvst",
    flags: new Set(),
    ask: null,
  };
  if (kind === "r")
    for (const n of ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2"])
      d.ifs[n] = mkIf(true);
  else {
    for (let i = 1; i <= 24; i++) d.ifs["FastEthernet0/" + i] = mkIf(false);
    d.ifs["GigabitEthernet0/1"] = mkIf(false);
    d.ifs["GigabitEthernet0/2"] = mkIf(false);
    d.ifs.Vlan1 = mkIf(true);
  }
  return d;
}
function mkIf(shut) {
  return {
    ip: null,
    mask: null,
    shut,
    desc: "",
    sw: { mode: "dynamic auto", acc: 1, voice: null, allowed: null, native: 1 },
    ps: null,
    pf: false,
    bg: false,
    nat: null,
    acg: {},
    enc: null,
    ospf: null,
    helper: null,
  };
}
const vlist = (s) => {
  const o = new Set();
  for (const p of String(s).split(",")) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(p.trim());
    if (!m) return null;
    const a = +m[1],
      b = m[2] ? +m[2] : a;
    if (a < 1 || b > 4094 || b < a) return null;
    for (let x = a; x <= b; x++) o.add(x);
  }
  return [...o].sort((x, y) => x - y);
};
const listStr = (a) => {
  const r = [];
  for (let i = 0; i < a.length; i++) {
    let j = i;
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
    r.push(j > i + 1 ? `${a[i]}-${a[j]}` : j === i + 1 ? `${a[i]},${a[j]}` : `${a[i]}`);
    i = j;
  }
  return r.join(",");
};
const fakeHash = (s) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const b = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let o = "";
  for (let i = 0; i < 22; i++) {
    o += b[h % 64];
    h = (h * 1103515245 + 12345) >>> 0;
  }
  return "$1$" + o.slice(0, 4) + "$" + o.slice(4);
};
const type7 = (s) =>
  "0822" +
  [...s]
    .map((c, i) => ((c.charCodeAt(0) ^ (0x5a + i * 7)) & 255).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
const LOGN = [
  "emergencies",
  "alerts",
  "critical",
  "errors",
  "warnings",
  "notifications",
  "informational",
  "debugging",
];
const CMDS = [];
// Command table. Modes: u user, p privileged, c config, i interface, v vlan, r router ospf, l line.
// The optional last argument limits a command to routers ('r') or switches ('s').
const def = (m, p, f, k) => CMDS.push({ m, p: p.split(" "), f, k });
const linkMsg = (n, up) =>
  `%LINK-5-CHANGED: Interface ${n}, changed state to ${up ? "up" : "administratively down"}\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to ${up ? "up" : "down"}`;
const curIf = (d) => d.ifs[d.cur];
def("u", "enable", (d) => {
  d.mode = "p";
  d.flags.add("enable");
});
def("up", "exit", (d) => {
  d.mode = "u";
  return d.mode === "u" ? `\n${d.host} con0 is now available\n\nPress RETURN to get started.` : "";
});
def("p", "disable", (d) => {
  d.mode = "u";
});
def("p", "configure terminal", (d) => {
  d.mode = "c";
  d.flags.add("conft");
  return "Enter configuration commands, one per line.  End with CNTL/Z.";
});
def("up", "show ip interface brief", (d) => {
  d.flags.add("sh-ipib");
  return shIPIB(d);
});
def("p", "show running-config", (d) => {
  d.flags.add("sh-run");
  return shRun(d);
});
def(
  "p",
  "show vlan brief",
  (d) => {
    d.flags.add("sh-vlan");
    return shVlan(d);
  },
  "s",
);
def(
  "p",
  "show vlan",
  (d) => {
    d.flags.add("sh-vlan");
    return shVlan(d);
  },
  "s",
);
def(
  "p",
  "show interfaces trunk",
  (d) => {
    d.flags.add("sh-trunk");
    return shTrunk(d);
  },
  "s",
);
def(
  "up",
  "show ip route",
  (d) => {
    d.flags.add("sh-route");
    if (d.routes.some((r) => r.ad > 1)) d.flags.add("sh-route-float");
    return shRoute(d);
  },
  "r",
);
def("p", "show access-lists", (d) => {
  d.flags.add("sh-acl");
  return shACL(d);
});
def("p", "show ip ssh", (d) =>
  d.rsa
    ? `SSH Enabled - version ${d.sshv === 2 ? "2.0" : "1.99"}\nAuthentication timeout: 120 secs; Authentication retries: 3`
    : "SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).",
);
def("p", "show port-security interface <if>", (d, a) => shPS(d, a[0]), "s");
def(
  "p",
  "show ip nat translations",
  (d) =>
    d.nat.stat
      .map((s) => `--- ${s[1].padEnd(19)}${s[0].padEnd(19)}---                ---`)
      .join("\n")
      ? "Pro Inside global      Inside local       Outside local      Outside global\n" +
        d.nat.stat
          .map((s) => `--- ${s[1].padEnd(19)}${s[0].padEnd(19)}---                ---`)
          .join("\n")
      : "",
  "r",
);
def("p", "copy running-config startup-config", (d) => {
  d.flags.add("save");
  return "Destination filename [startup-config]? \nBuilding configuration...\n[OK]";
});
def("p", "write memory", (d) => {
  d.flags.add("save");
  return "Building configuration...\n[OK]";
});
def("p", "write", (d) => {
  d.flags.add("save");
  return "Building configuration...\n[OK]";
});
def("c", "hostname <w>", (d, a) => {
  d.host = a[0];
});
def("c", "interface <if>", (d, a) => enterIf(d, a[0]));
def(
  "c",
  "vlan <n>",
  (d, a) => {
    const n = +a[0];
    if (n < 1 || n > 4094) return "% Bad VLAN list - character #1 is a non-numeric character.";
    if (!d.vlans[n]) d.vlans[n] = "VLAN" + String(n).padStart(4, "0");
    d.mode = "v";
    d.cur = n;
  },
  "s",
);
def(
  "c",
  "router ospf <n>",
  (d, a) => {
    if (!d.ospf) d.ospf = { pid: +a[0], rid: null, nets: [], pass: [], dio: false };
    d.mode = "r";
  },
  "r",
);
const addRoute = (d, net, mask, nh, ifc, ad) => {
  if ((ip2n(net) & ~ip2n(mask)) >>> 0 !== 0) return "%Inconsistent address and mask";
  if (
    !d.routes.some(
      (r) => r.net === net && r.mask === mask && r.nh === nh && r.ifc === ifc && r.ad === ad,
    )
  )
    d.routes.push({ net, mask, nh, ifc, ad });
  return "";
};
def("c", "ip route <ip> <mask> <ip>", (d, a) => addRoute(d, a[0], a[1], a[2], null, 1), "r");
def(
  "c",
  "ip route <ip> <mask> <ip> <n>",
  (d, a) => addRoute(d, a[0], a[1], a[2], null, +a[3]),
  "r",
);
def("c", "ip route <ip> <mask> <if>", (d, a) => addRoute(d, a[0], a[1], null, a[2], 1), "r");
def("c", "enable secret <w>", (d, a) => {
  d.secret = a[0];
});
def("c", "enable password <w>", (d, a) => {
  d.enpw = a[0];
});
def("c", "username <w> secret <w>", (d, a) => {
  d.users[a[0]] = { sec: true, pw: a[1] };
});
def("c", "username <w> password <w>", (d, a) => {
  d.users[a[0]] = { sec: false, pw: a[1] };
});
def("c", "username <w> privilege <n> secret <w>", (d, a) => {
  d.users[a[0]] = { sec: true, pw: a[2], priv: +a[1] };
});
def("c", "ip domain-name <w>", (d, a) => {
  d.domain = a[0];
});
def("c", "ip domain name <w>", (d, a) => {
  d.domain = a[0];
});
def("c", "no ip domain-lookup", () => "");
def("c", "no ip domain lookup", () => "");
const rsaPre = (d) =>
  /^(router|switch)$/i.test(d.host)
    ? "% Please define a hostname other than Router."
    : !d.domain
      ? "% Please define a domain-name first."
      : null;
const rsaGen = (d, n) => {
  n = +n;
  if (!(n >= 360 && n <= 4096)) return "% Invalid modulus size. Use 360 to 4096 bits.";
  d.rsa = n;
  return `% Generating ${n} bit RSA keys, keys will be non-exportable...[OK]\n%SSH-5-ENABLED: SSH 1.99 has been enabled`;
};
def("c", "crypto key generate rsa", (d) => {
  const e = rsaPre(d);
  if (e) return e;
  d.ask = "mod";
  return `The name for the keys will be: ${d.host}.${d.domain}\nChoose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n`;
});
def(
  "c",
  "crypto key generate rsa modulus <n>",
  (d, a) => rsaPre(d) || `The name for the keys will be: ${d.host}.${d.domain}\n` + rsaGen(d, a[0]),
);
def(
  "c",
  "crypto key generate rsa general-keys modulus <n>",
  (d, a) => rsaPre(d) || `The name for the keys will be: ${d.host}.${d.domain}\n` + rsaGen(d, a[0]),
);
def("c", "ip ssh version <n>", (d, a) => {
  const v = +a[0];
  if (v !== 1 && v !== 2) return "% Invalid input: version must be 1 or 2";
  if (v === 2 && d.rsa < 768)
    return "Please create RSA keys (of atleast 768 bits size) to enable SSH v2.";
  d.sshv = v;
});
def("c", "line vty <n> <n>", (d) => {
  d.mode = "l";
  d.lsel = "vty";
});
def("c", "line console <n>", (d) => {
  d.mode = "l";
  d.lsel = "con";
});
def("c", "service password-encryption", (d) => {
  d.pwenc = true;
});
const aclAdd = (d, n, act, spec) => {
  n = +n;
  if ((n >= 100 && n <= 199) || (n >= 2000 && n <= 2699))
    return "% This trainer covers standard ACLs (1-99, 1300-1999).";
  if (!((n >= 1 && n <= 99) || (n >= 1300 && n <= 1999))) return "% Invalid access list number";
  (d.acl[n] = d.acl[n] || []).push(Object.assign({ act }, spec));
  return "";
};
def("c", "access-list <n> permit|deny any", (d, a) => aclAdd(d, a[0], a[1], { any: true }));
def("c", "access-list <n> permit|deny host <ip>", (d, a) =>
  aclAdd(d, a[0], a[1], { ip: a[2], w: "0.0.0.0" }),
);
def("c", "access-list <n> permit|deny <ip> <wild>", (d, a) =>
  aclAdd(d, a[0], a[1], { ip: a[2], w: a[3] }),
);
def("c", "access-list <n> permit|deny <ip>", (d, a) =>
  aclAdd(d, a[0], a[1], { ip: a[2], w: "0.0.0.0" }),
);
def(
  "c",
  "ip nat inside source list <n> interface <if> overload",
  (d, a) => {
    d.nat.list = a[0];
    d.nat.ifc = a[1];
    d.nat.over = true;
  },
  "r",
);
def(
  "c",
  "ip nat inside source static <ip> <ip>",
  (d, a) => {
    d.nat.stat.push([a[0], a[1]]);
  },
  "r",
);
def("c", "ntp server <ip>", (d, a) => {
  if (!d.ntp.includes(a[0])) d.ntp.push(a[0]);
});
def("c", "logging host <ip>", (d, a) => {
  if (!d.log.hosts.includes(a[0])) d.log.hosts.push(a[0]);
});
def("c", "logging <ip>", (d, a) => {
  if (!d.log.hosts.includes(a[0])) d.log.hosts.push(a[0]);
});
def("c", "logging trap <w>", (d, a) => {
  const w = a[0].toLowerCase(),
    n = /^\d$/.test(w) ? +w : LOGN.findIndex((x) => x.startsWith(w));
  if (n < 0 || n > 7) return "% Invalid input detected at '^' marker.";
  d.log.trap = n;
});
def(
  "c",
  "ip default-gateway <ip>",
  (d, a) => {
    d.dgw = a[0];
  },
  "s",
);
def(
  "c",
  "spanning-tree mode rapid-pvst",
  (d) => {
    d.stpMode = "rapid-pvst";
  },
  "s",
);
def("c", "spanning-tree vlan <n> root primary", () => "", "s");
def(
  "c",
  "spanning-tree vlan <n> priority <n>",
  (d, a) =>
    +a[1] % 4096
      ? "% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440"
      : "",
  "s",
);
def("c", "banner motd <rest>", () => "");
def("c", "cdp run", () => "");
def("c", "no cdp run", () => "");
def("c", "lldp run", () => "");
def("civrl", "end", (d) => {
  d.mode = "p";
  d.cur = null;
  d.flags.add("end");
});
def("c", "exit", (d) => {
  d.mode = "p";
});
def("ivrl", "exit", (d) => {
  d.mode = "c";
  d.cur = null;
});
def("i", "ip address <ip> <mask>", (d, a) => {
  const i = curIf(d);
  if (d.kind === "s" && !d.cur.startsWith("Vlan"))
    return "% On this Layer 2 switch, IP addresses go on a VLAN interface (SVI), such as interface vlan 1.";
  if (d.cur.includes(".") && i.enc == null)
    return "% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.";
  i.ip = a[0];
  i.mask = a[1];
});
def("i", "no ip address", (d) => {
  const i = curIf(d);
  i.ip = null;
  i.mask = null;
});
def("i", "shutdown", (d) => {
  const i = curIf(d);
  if (i.shut) return "";
  i.shut = true;
  return linkMsg(d.cur, false);
});
def("i", "no shutdown", (d) => {
  const i = curIf(d);
  if (!i.shut) return "";
  i.shut = false;
  let o = linkMsg(d.cur, true);
  if (!d.cur.includes("."))
    for (const n in d.ifs)
      if (n.startsWith(d.cur + ".") && !d.ifs[n].shut) o += "\n" + linkMsg(n, true);
  return o;
});
def("i", "description <rest>", (d, a) => {
  curIf(d).desc = a[0];
});
def(
  "i",
  "switchport mode access|trunk",
  (d, a) => {
    curIf(d).sw.mode = a[0];
  },
  "s",
);
def(
  "i",
  "switchport access vlan <n>",
  (d, a) => {
    const n = +a[0];
    curIf(d).sw.acc = n;
    if (!d.vlans[n]) {
      d.vlans[n] = "VLAN" + String(n).padStart(4, "0");
      return `% Access VLAN does not exist. Creating vlan ${n}`;
    }
  },
  "s",
);
def(
  "i",
  "switchport voice vlan <n>",
  (d, a) => {
    curIf(d).sw.voice = +a[0];
  },
  "s",
);
def(
  "i",
  "switchport trunk allowed vlan <vl>",
  (d, a) => {
    const l = vlist(a[0]);
    if (!l) return "% Invalid input detected at '^' marker.";
    curIf(d).sw.allowed = l;
  },
  "s",
);
def(
  "i",
  "switchport trunk native vlan <n>",
  (d, a) => {
    curIf(d).sw.native = +a[0];
  },
  "s",
);
def("i", "switchport nonegotiate", () => "", "s");
const psOn = (d) => {
  const i = curIf(d);
  if (i.sw.mode !== "access" && i.sw.mode !== "trunk")
    return `Command rejected: ${d.cur} is a dynamic port.`;
  if (!i.ps) i.ps = { max: 1, vio: "shutdown", sticky: false };
  delete i.ps.off;
  return "";
};
def("i", "switchport port-security", (d) => psOn(d), "s");
def(
  "i",
  "switchport port-security maximum <n>",
  (d, a) => {
    const i = curIf(d);
    if (!i.ps) i.ps = { max: 1, vio: "shutdown", sticky: false, off: 1 };
    i.ps.max = +a[0];
  },
  "s",
);
def(
  "i",
  "switchport port-security violation protect|restrict|shutdown",
  (d, a) => {
    const i = curIf(d);
    if (!i.ps) i.ps = { max: 1, vio: "shutdown", sticky: false, off: 1 };
    i.ps.vio = a[0];
  },
  "s",
);
def(
  "i",
  "switchport port-security mac-address sticky",
  (d) => {
    const i = curIf(d);
    if (!i.ps) i.ps = { max: 1, vio: "shutdown", sticky: false, off: 1 };
    i.ps.sticky = true;
  },
  "s",
);
def(
  "i",
  "spanning-tree portfast",
  (d) => {
    curIf(d).pf = true;
    return `%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION`;
  },
  "s",
);
def(
  "i",
  "spanning-tree bpduguard enable",
  (d) => {
    curIf(d).bg = true;
  },
  "s",
);
def(
  "i",
  "ip nat inside|outside",
  (d, a) => {
    curIf(d).nat = a[0];
  },
  "r",
);
def("i", "ip access-group <n> in|out", (d, a) => {
  curIf(d).acg[a[1]] = a[0];
});
def(
  "i",
  "ip ospf <n> area <n>",
  (d, a) => {
    curIf(d).ospf = { pid: +a[0], area: a[1] };
  },
  "r",
);
def(
  "i",
  "encapsulation dot1q <n>",
  (d, a) => {
    if (!d.cur.includes("."))
      return "% Configure encapsulation on a subinterface, such as interface g0/0.10";
    curIf(d).enc = +a[0];
  },
  "r",
);
def("i", "ip helper-address <ip>", (d, a) => {
  curIf(d).helper = a[0];
});
def("i", "speed <w>", () => "");
def("i", "duplex <w>", () => "");
def("v", "name <w>", (d, a) => {
  d.vlans[d.cur] = a[0];
});
def("r", "network <ip> <wild> area <n>", (d, a) => {
  const o = d.ospf;
  if (!o.nets.some((n) => n.ip === a[0] && n.w === a[1] && n.area === a[2]))
    o.nets.push({ ip: a[0], w: a[1], area: a[2] });
});
def("r", "router-id <ip>", (d, a) => {
  const had = d.ospf.rid;
  d.ospf.rid = a[0];
  return had ? 'Reload or use "clear ip ospf process" command, for this to take effect' : "";
});
def("r", "passive-interface <if>", (d, a) => {
  if (!d.ifs[a[0]]) return "% Invalid input detected at '^' marker.";
  if (!d.ospf.pass.includes(a[0])) d.ospf.pass.push(a[0]);
});
def("r", "default-information originate", (d) => {
  d.ospf.dio = true;
});
def(
  "r",
  "auto-cost reference-bandwidth <n>",
  () =>
    "% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.",
);
def("l", "password <w>", (d, a) => {
  d.lines[d.lsel].pw = a[0];
});
def("l", "login", (d) => {
  const L = d.lines[d.lsel];
  L.login = "line";
  return L.pw
    ? ""
    : `% Login disabled on line ${d.lsel === "con" ? 0 : 1}, until 'password' is set`;
});
def("l", "login local", (d) => {
  d.lines[d.lsel].login = "local";
});
def("l", "transport input ssh|telnet|all|none", (d, a) => {
  d.lines[d.lsel].tr = a[0];
});
def("l", "exec-timeout <n> <n>", () => "");
def("l", "logging synchronous", () => "");
def("l", "access-class <n> in", (d, a) => {
  d.lines[d.lsel].acl = a[0];
});
function enterIf(d, name) {
  const base = name.split(".")[0];
  if (!d.ifs[base]) {
    if (d.kind === "s" && base.startsWith("Vlan")) {
      d.ifs[base] = mkIf(true);
    } else return "%Invalid interface type and number";
  }
  if (name.includes(".")) {
    if (d.kind !== "r") return "% Invalid input detected at '^' marker.";
    if (!d.ifs[name]) d.ifs[name] = mkIf(false);
  }
  d.mode = "i";
  d.cur = name;
  return "";
}
function matchPat(p, t) {
  const a = [];
  let j = 0,
    exact = 0;
  for (let i = 0; i < p.length; i++) {
    const k = p[i];
    if (j >= t.length) return { partial: true };
    if (k[0] === "<") {
      if (k === "<rest>") {
        a.push(t.slice(j).join(" "));
        j = t.length;
        continue;
      }
      if (k === "<if>") {
        let s = t[j];
        if (/^[a-z]+$/i.test(s) && t[j + 1] && /^\d/.test(t[j + 1])) {
          s += t[j + 1];
          j++;
        }
        const n = ifName(s);
        if (!n) return { fail: j };
        a.push(n);
        j++;
        continue;
      }
      const v = t[j];
      if ((k === "<ip>" || k === "<mask>" || k === "<wild>") && !validIP(v)) return { fail: j };
      if (k === "<n>" && !/^\d+$/.test(v)) return { fail: j };
      if (k === "<vl>" && !/^[\d,-]+$/.test(v)) return { fail: j };
      a.push(v);
      j++;
      continue;
    }
    const alts = k.split("|"),
      v = t[j].toLowerCase(),
      ex = alts.find((x) => x === v),
      hit = ex ? [ex] : alts.filter((x) => x.startsWith(v));
    if (hit.length !== 1) return { fail: j };
    if (alts.length > 1) a.push(hit[0]);
    if (hit[0] === v) exact++;
    j++;
  }
  return j < t.length ? { fail: j } : { args: a, exact };
}
function tryMode(d, t, m) {
  const full = [],
    part = [];
  let far = 0;
  for (const c of CMDS) {
    if (!c.m.includes(m) || (c.k && c.k !== d.kind)) continue;
    const r = matchPat(c.p, t);
    if (r.args) full.push([c, r]);
    else if (r.partial) part.push(c);
    else far = Math.max(far, r.fail);
  }
  return { full, part, far };
}
function runCmd(d, line) {
  const t = line.trim().split(/\s+/).filter(Boolean);
  if (!t.length) return "";
  if (d.ask === "mod") {
    d.ask = null;
    const n = /^\d+$/.test(t[0]) ? t[0] : "512";
    return rsaGen(d, n);
  }
  let R,
    isDo = false,
    tok = t;
  if (t[0].toLowerCase() === "do" && !"up".includes(d.mode)) {
    isDo = true;
    tok = t.slice(1);
    if (!tok.length) return "% Incomplete command.";
    R = tryMode(d, tok, "p");
  } else {
    R = tryMode(d, t, d.mode);
    if (!R.full.length && "ivrl".includes(d.mode)) {
      const R2 = tryMode(d, t, "c");
      if (R2.full.length) {
        d.mode = "c";
        d.cur = null;
        R = R2;
      }
    }
  }
  if (R.full.length && ambig(d, tok, isDo ? "p" : d.mode))
    return `% Ambiguous command:  "${tok.join(" ")}"`;
  if (R.full.length > 1) {
    R.full.sort((x, y) => y[1].exact - x[1].exact);
    if (
      R.full[0][1].exact === R.full[1][1].exact &&
      R.full[0][0].p.join() !== R.full[1][0].p.join()
    )
      return `% Ambiguous command:  "${tok.join(" ")}"`;
  }
  if (R.full.length) {
    const [c, r] = R.full[0];
    if (isDo) {
      const m = d.mode;
      const o = c.f(d, r.args);
      if (d.mode === "u" || d.mode === "p") d.mode = m;
      return o || "";
    }
    return c.f(d, r.args) || "";
  }
  if (R.part.length) return "% Incomplete command.";
  return { caret: R.far + (isDo ? 1 : 0) };
}
function ambig(d, t, m) {
  for (let i = 0; i < t.length; i++) {
    const v = t[i].toLowerCase(),
      ws = new Set();
    for (const c of CMDS) {
      if (!c.m.includes(m) || (c.k && c.k !== d.kind) || c.p.length <= i) continue;
      let ok = true;
      for (let k = 0; k < i; k++) {
        const pk = c.p[k];
        if (pk[0] === "<") continue;
        if (!pk.split("|").some((x) => x.startsWith(t[k].toLowerCase()))) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const pk = c.p[i];
      if (pk[0] === "<") continue;
      for (const x of pk.split("|")) if (x.startsWith(v)) ws.add(x);
    }
    if (ws.size > 1 && !ws.has(v)) return true;
  }
  return false;
}
function nextWords(d, t, partial) {
  const m = d.mode,
    out = new Set();
  const modes = "ivrl".includes(m) ? [m, "c"] : [m];
  for (const mm of modes)
    for (const c of CMDS) {
      if (!c.m.includes(mm) || (c.k && c.k !== d.kind)) continue;
      const p = c.p;
      if (t.length >= p.length) continue;
      let ok = true;
      for (let i = 0; i < t.length; i++) {
        const k = p[i];
        if (k[0] === "<") continue;
        if (!k.split("|").some((x) => x.startsWith(t[i].toLowerCase()))) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const k = p[t.length];
      if (k[0] === "<") {
        out.add(k);
        continue;
      }
      for (const x of k.split("|")) if (x.startsWith(partial.toLowerCase())) out.add(x);
    }
  return [...out]
    .sort()
    .map(
      (x) =>
        ({
          "<if>": "INTERFACE  e.g. g0/0, fa0/1",
          "<ip>": "A.B.C.D",
          "<mask>": "A.B.C.D  subnet mask",
          "<wild>": "A.B.C.D  wildcard mask",
          "<n>": "<number>",
          "<w>": "WORD",
          "<rest>": "LINE",
          "<vl>": "WORD  VLAN list, e.g. 10,20,99",
        })[x] || x,
    );
}
function shIPIB(d) {
  const rows = Object.keys(d.ifs)
    .sort(ifSort)
    .map((n) => {
      const i = d.ifs[n],
        up =
          !i.shut &&
          (d.kind === "r" ||
            n.startsWith("Vlan") ||
            (/0\/([1-6]|1$)$/.test(n) && !n.startsWith("GigabitEthernet0/2")));
      const st = i.shut ? "administratively down" : up ? "up" : "down";
      return `${n.padEnd(23)}${(i.ip || "unassigned").padEnd(16)}YES ${(i.ip ? "manual" : "unset").padEnd(7)}${st.padEnd(22)}${i.shut ? "down" : up ? "up" : "down"}`;
    });
  return (
    "Interface              IP-Address      OK? Method Status                Protocol\n" +
    rows.join("\n")
  );
}
function ifSort(a, b) {
  const k = (n) => {
    const m = /(\D+)(\d+)\/(\d+)(?:\.(\d+))?|Vlan(\d+)/.exec(n);
    return m[5] != null
      ? [9, +m[5], 0, 0]
      : [m[1] === "FastEthernet" ? 1 : 2, +m[2], +m[3], m[4] ? +m[4] : -1];
  };
  const x = k(a),
    y = k(b);
  for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
function shVlan(d) {
  const L = [
    "",
    "VLAN Name                             Status    Ports",
    "---- -------------------------------- --------- -------------------------------",
  ];
  const all = Object.keys(d.vlans)
    .map(Number)
    .sort((a, b) => a - b);
  for (const v of all) {
    const ports = Object.keys(d.ifs)
      .filter((n) => !n.startsWith("Vlan") && d.ifs[n].sw.mode !== "trunk" && d.ifs[n].sw.acc === v)
      .sort(ifSort)
      .map(ifShort);
    const ch = [];
    for (let i = 0; i < ports.length; i += 4) ch.push(ports.slice(i, i + 4).join(", "));
    L.push(`${String(v).padEnd(5)}${d.vlans[v].padEnd(33)}active    ${ch[0] || ""}`);
    for (const c of ch.slice(1)) L.push(" ".repeat(48) + c);
  }
  L.push(
    "1002 fddi-default                     act/unsup ",
    "1003 token-ring-default               act/unsup ",
    "1004 fddinet-default                  act/unsup ",
    "1005 trnet-default                    act/unsup ",
  );
  return L.join("\n");
}
function shTrunk(d) {
  const tr = Object.keys(d.ifs)
    .filter((n) => d.ifs[n].sw.mode === "trunk")
    .sort(ifSort);
  if (!tr.length) return "";
  const al = (i) => (i.sw.allowed ? listStr(i.sw.allowed) : "1-4094");
  return [
    "Port        Mode             Encapsulation  Status        Native vlan",
    ...tr.map(
      (n) =>
        `${ifShort(n).padEnd(12)}on               802.1q         trunking      ${d.ifs[n].sw.native}`,
    ),
    "",
    "Port        Vlans allowed on trunk",
    ...tr.map((n) => `${ifShort(n).padEnd(12)}${al(d.ifs[n])}`),
    "",
    "Port        Vlans allowed and active in management domain",
    ...tr.map((n) => {
      const i = d.ifs[n],
        act = Object.keys(d.vlans)
          .map(Number)
          .filter((v) => !i.sw.allowed || i.sw.allowed.includes(v));
      return `${ifShort(n).padEnd(12)}${listStr(act.sort((a, b) => a - b))}`;
    }),
  ].join("\n");
}
function shRoute(d) {
  const R = [];
  const cand = {};
  for (const n in d.ifs) {
    const i = d.ifs[n];
    if (!i.ip || i.shut || (n.includes(".") && d.ifs[n.split(".")[0]].shut)) continue;
    const p = bits(i.mask);
    R.push(["C", `${n2ip(netN(i.ip, p))}/${p}`, `is directly connected, ${n}`]);
    R.push(["L", `${i.ip}/32`, `is directly connected, ${n}`]);
  }
  for (const r of d.routes) {
    const k = r.net + "/" + bits(r.mask);
    if (!cand[k] || r.ad < cand[k].ad) cand[k] = r;
  }
  let gw = "Gateway of last resort is not set";
  for (const k in cand) {
    const r = cand[k],
      dflt = k === "0.0.0.0/0";
    if (dflt) gw = `Gateway of last resort is ${r.nh || "0.0.0.0"} to network 0.0.0.0`;
    R.push([
      dflt ? "S*" : "S",
      k,
      r.nh ? `[${r.ad}/0] via ${r.nh}` : `is directly connected, ${r.ifc}`,
    ]);
  }
  R.sort(
    (a, b) =>
      ip2n(a[1].split("/")[0]) - ip2n(b[1].split("/")[0]) ||
      +a[1].split("/")[1] - +b[1].split("/")[1],
  );
  return (
    `Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP\n       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area\n       * - candidate default\n\n${gw}\n\n` +
    R.map((r) => `${r[0].padEnd(6)}${r[1]} ${r[2]}`).join("\n")
  );
}
const bits = (m) => ip2n(m).toString(2).replace(/0/g, "").length;
function shACL(d) {
  return Object.keys(d.acl)
    .map(Number)
    .sort((a, b) => a - b)
    .map(
      (n) =>
        `Standard IP access list ${n}\n` +
        d.acl[n]
          .map(
            (e, k) =>
              `    ${(k + 1) * 10} ${e.act.padEnd(6)} ${e.any ? "any" : e.w === "0.0.0.0" ? e.ip : `${e.ip}, wildcard bits ${e.w}`}`,
          )
          .join("\n"),
    )
    .join("\n");
}
function shPS(d, n) {
  const i = d.ifs[n];
  if (!i) return "%Invalid interface type and number";
  const p = i.ps && !i.ps.off;
  return `Port Security              : ${p ? "Enabled" : "Disabled"}\nPort Status                : ${p ? "Secure-up" : "Secure-down"}\nViolation Mode             : ${i.ps ? i.ps.vio[0].toUpperCase() + i.ps.vio.slice(1) : "Shutdown"}\nAging Time                 : 0 mins\nAging Type                 : Absolute\nSecureStatic Address Aging : Disabled\nMaximum MAC Addresses      : ${i.ps ? i.ps.max : 1}\nTotal MAC Addresses        : 0\nConfigured MAC Addresses   : 0\nSticky MAC Addresses       : 0\nLast Source Address:Vlan   : 0000.0000.0000:0\nSecurity Violation Count   : 0`;
}
function shRun(d) {
  const L = [
    "Building configuration...",
    "",
    "Current configuration : 1342 bytes",
    "!",
    "version 15.2",
    d.pwenc ? "service password-encryption" : "no service password-encryption",
    "!",
    `hostname ${d.host}`,
    "!",
  ];
  if (d.secret) L.push(`enable secret 5 ${fakeHash(d.secret)}`);
  if (d.enpw) L.push(`enable password ${d.pwenc ? "7 " + type7(d.enpw) : d.enpw}`);
  if (d.secret || d.enpw) L.push("!");
  for (const u in d.users) {
    const x = d.users[u];
    L.push(
      `username ${u}${x.priv ? " privilege " + x.priv : ""} ${x.sec ? "secret 5 " + fakeHash(x.pw) : "password " + (d.pwenc ? "7 " + type7(x.pw) : x.pw)}`,
    );
  }
  if (d.domain) L.push(`ip domain-name ${d.domain}`);
  if (d.sshv) L.push(`ip ssh version ${d.sshv}`);
  if (d.kind === "s") L.push(`spanning-tree mode ${d.stpMode}`);
  L.push("!");
  for (const n of Object.keys(d.ifs).sort(ifSort)) {
    const i = d.ifs[n];
    L.push(`interface ${n}`);
    if (i.desc) L.push(` description ${i.desc}`);
    if (i.enc != null) L.push(` encapsulation dot1Q ${i.enc}`);
    if (d.kind === "s" && !n.startsWith("Vlan")) {
      if (i.sw.mode === "access") {
        if (i.sw.acc !== 1) L.push(` switchport access vlan ${i.sw.acc}`);
        L.push(" switchport mode access");
      }
      if (i.sw.voice) L.push(` switchport voice vlan ${i.sw.voice}`);
      if (i.sw.mode === "trunk") {
        if (i.sw.native !== 1) L.push(` switchport trunk native vlan ${i.sw.native}`);
        if (i.sw.allowed) L.push(` switchport trunk allowed vlan ${listStr(i.sw.allowed)}`);
        L.push(" switchport mode trunk");
      }
      if (i.ps) {
        if (!i.ps.off) L.push(" switchport port-security");
        if (i.ps.max !== 1) L.push(` switchport port-security maximum ${i.ps.max}`);
        if (i.ps.vio !== "shutdown") L.push(` switchport port-security violation ${i.ps.vio}`);
        if (i.ps.sticky) L.push(" switchport port-security mac-address sticky");
      }
      if (i.pf) L.push(" spanning-tree portfast");
      if (i.bg) L.push(" spanning-tree bpduguard enable");
    }
    if (i.ip) L.push(` ip address ${i.ip} ${i.mask}`);
    else if (d.kind === "r" || n.startsWith("Vlan")) L.push(" no ip address");
    if (i.helper) L.push(` ip helper-address ${i.helper}`);
    if (i.acg.in) L.push(` ip access-group ${i.acg.in} in`);
    if (i.acg.out) L.push(` ip access-group ${i.acg.out} out`);
    if (i.nat) L.push(` ip nat ${i.nat}`);
    if (i.ospf) L.push(` ip ospf ${i.ospf.pid} area ${i.ospf.area}`);
    if (i.shut) L.push(" shutdown");
    L.push("!");
  }
  if (d.ospf) {
    const o = d.ospf;
    L.push(`router ospf ${o.pid}`);
    if (o.rid) L.push(` router-id ${o.rid}`);
    for (const p of o.pass) L.push(` passive-interface ${p}`);
    for (const n of o.nets) L.push(` network ${n.ip} ${n.w} area ${n.area}`);
    if (o.dio) L.push(" default-information originate");
    L.push("!");
  }
  if (d.nat.list) L.push(`ip nat inside source list ${d.nat.list} interface ${d.nat.ifc} overload`);
  for (const s of d.nat.stat) L.push(`ip nat inside source static ${s[0]} ${s[1]}`);
  for (const r of d.routes)
    L.push(`ip route ${r.net} ${r.mask} ${r.nh || r.ifc}${r.ad !== 1 ? " " + r.ad : ""}`);
  if (d.dgw) L.push(`ip default-gateway ${d.dgw}`);
  L.push("!");
  for (const n of Object.keys(d.acl).sort((a, b) => a - b))
    for (const e of d.acl[n])
      L.push(
        `access-list ${n} ${e.act} ${e.any ? "any" : e.w === "0.0.0.0" ? e.ip : e.ip + " " + e.w}`,
      );
  if (d.log.trap != null) L.push(`logging trap ${LOGN[d.log.trap]}`);
  for (const h of d.log.hosts) L.push(`logging host ${h}`);
  for (const s of d.ntp) L.push(`ntp server ${s}`);
  L.push("!");
  for (const [k, lab] of [
    ["con", "line con 0"],
    ["vty", "line vty 0 4"],
  ]) {
    const x = d.lines[k];
    L.push(lab);
    if (x.acl) L.push(` access-class ${x.acl} in`);
    if (x.pw) L.push(` password ${d.pwenc ? "7 " + type7(x.pw) : x.pw}`);
    if (x.login) L.push(x.login === "local" ? " login local" : " login");
    if (x.tr) L.push(` transport input ${x.tr}`);
  }
  L.push("!", "end");
  return L.join("\n");
}
// Guided labs
const IFp = (d, n, ip, m) => {
  Object.assign(d.ifs[n], { ip, mask: m, shut: false });
};
const covers = (d, ip) =>
  d.ospf &&
  d.ospf.nets.some(
    (n) =>
      /^0(\.0\.0\.0)?$/.test(n.area) &&
      (ip2n(ip) & ~ip2n(n.w)) >>> 0 === (ip2n(n.ip) & ~ip2n(n.w)) >>> 0,
  );
const hasRoute = (d, net, mask, nh, ad) =>
  d.routes.some(
    (r) => r.net === net && r.mask === mask && r.nh === nh && (ad == null ? r.ad === 1 : r.ad > 1),
  );
const G0 = "GigabitEthernet0/0",
  G1 = "GigabitEthernet0/1",
  G2 = "GigabitEthernet0/2";
const LABS = [
  {
    id: "c1",
    t: "Get around the CLI",
    k: "r",
    h: "Router",
    intro:
      "IOS has modes, and the prompt shows where you are: Router> is user EXEC, Router# is privileged EXEC, Router(config)# is global configuration. Commands can be shortened, so conf t means configure terminal.",
    s: [
      ["Go to privileged EXEC mode", (d) => d.flags.has("enable"), "enable"],
      ["Go to global configuration mode", (d) => d.flags.has("conft"), "configure terminal"],
      ["Name the router R1", (d) => d.host === "R1", "hostname R1"],
      ["Jump straight back to privileged EXEC mode", (d) => d.flags.has("end"), "end"],
      [
        "Save the running config to NVRAM",
        (d) => d.flags.has("save"),
        "copy running-config startup-config",
      ],
    ],
  },
  {
    id: "c2",
    t: "Bring up a router interface",
    k: "r",
    h: "R1",
    intro:
      "Router interfaces start shut down with no address. Give G0/0 its LAN gateway address and turn it on.",
    s: [
      [
        "Give G0/0 the address 192.168.1.1/24",
        (d) => d.ifs[G0].ip === "192.168.1.1" && d.ifs[G0].mask === "255.255.255.0",
        "interface g0/0\nip address 192.168.1.1 255.255.255.0",
      ],
      ["Describe it as LAN", (d) => /lan/i.test(d.ifs[G0].desc), "description LAN"],
      ["Turn the interface on", (d) => !d.ifs[G0].shut, "no shutdown"],
      [
        "Check it with show ip interface brief",
        (d) => d.flags.has("sh-ipib"),
        "do show ip interface brief",
      ],
    ],
  },
  {
    id: "c3",
    t: "Lock down local access",
    k: "r",
    h: "R1",
    intro:
      "Protect privileged mode and the console port, and stop passwords showing in plain text.",
    s: [
      ["Set an enable secret", (d) => !!d.secret, "enable secret Cisc0Lab!"],
      [
        "Set a console password and require it at login",
        (d) => !!d.lines.con.pw && d.lines.con.login === "line",
        "line console 0\npassword C0nsole!\nlogin",
      ],
      ["Encrypt plain-text passwords in the config", (d) => d.pwenc, "service password-encryption"],
      [
        "Look at the running config to see the result",
        (d) => d.flags.has("sh-run"),
        "do show running-config",
      ],
    ],
  },
  {
    id: "c4",
    t: "Set up SSH",
    k: "r",
    h: "Router",
    intro:
      "SSH needs a hostname and domain name before keys can be made, then a local user and locked-down vty lines.",
    s: [
      [
        "Give the router a hostname other than Router",
        (d) => !/^router$/i.test(d.host),
        "hostname R1",
      ],
      ["Set the domain name ccna.lab", (d) => !!d.domain, "ip domain-name ccna.lab"],
      ["Generate 2048-bit RSA keys", (d) => d.rsa >= 768, "crypto key generate rsa modulus 2048"],
      ["Force SSH version 2", (d) => d.sshv === 2, "ip ssh version 2"],
      [
        "Create a local user admin with a secret",
        (d) => !!(d.users.admin && d.users.admin.sec),
        "username admin secret Adm1nLab!",
      ],
      [
        "Make vty lines use local logins and SSH only",
        (d) => d.lines.vty.login === "local" && d.lines.vty.tr === "ssh",
        "line vty 0 4\nlogin local\ntransport input ssh",
      ],
    ],
  },
  {
    id: "c5",
    t: "Create VLANs and access ports",
    k: "s",
    h: "SW1",
    intro: "Split the switch into a SALES VLAN and an HR VLAN and put one PC in each.",
    s: [
      ["Create VLAN 10 named SALES", (d) => d.vlans[10] === "SALES", "vlan 10\nname SALES"],
      ["Create VLAN 20 named HR", (d) => d.vlans[20] === "HR", "vlan 20\nname HR"],
      [
        "Make Fa0/1 an access port in VLAN 10",
        (d) => {
          const s = d.ifs["FastEthernet0/1"].sw;
          return s.mode === "access" && s.acc === 10;
        },
        "interface fa0/1\nswitchport mode access\nswitchport access vlan 10",
      ],
      [
        "Make Fa0/2 an access port in VLAN 20",
        (d) => {
          const s = d.ifs["FastEthernet0/2"].sw;
          return s.mode === "access" && s.acc === 20;
        },
        "interface fa0/2\nswitchport mode access\nswitchport access vlan 20",
      ],
      ["Check with show vlan brief", (d) => d.flags.has("sh-vlan"), "do show vlan brief"],
    ],
  },
  {
    id: "c6",
    t: "Build a trunk",
    k: "s",
    h: "SW1",
    intro:
      "G0/1 connects to another switch. VLANs 10 and 20 exist. Make the link a trunk with a dedicated native VLAN and only the VLANs it needs.",
    setup: (d) => {
      d.vlans[10] = "SALES";
      d.vlans[20] = "HR";
    },
    s: [
      [
        "Make G0/1 a trunk",
        (d) => d.ifs[G1].sw.mode === "trunk",
        "interface g0/1\nswitchport mode trunk",
      ],
      ["Create VLAN 99 named NATIVE", (d) => d.vlans[99] === "NATIVE", "vlan 99\nname NATIVE"],
      [
        "Use VLAN 99 as the native VLAN on G0/1",
        (d) => d.ifs[G1].sw.native === 99,
        "interface g0/1\nswitchport trunk native vlan 99",
      ],
      [
        "Allow only VLANs 10, 20 and 99 on the trunk",
        (d) => {
          const a = d.ifs[G1].sw.allowed;
          return !!a && a.join() === "10,20,99";
        },
        "switchport trunk allowed vlan 10,20,99",
      ],
      [
        "Check with show interfaces trunk",
        (d) => d.flags.has("sh-trunk"),
        "do show interfaces trunk",
      ],
    ],
  },
  {
    id: "c7",
    t: "Router on a stick",
    k: "r",
    h: "R1",
    intro:
      "G0/0 is a trunk to the switch carrying VLANs 10 and 20. Give each VLAN a gateway on its own subinterface.",
    s: [
      ["Turn on G0/0", (d) => !d.ifs[G0].shut, "interface g0/0\nno shutdown"],
      [
        "G0/0.10: VLAN 10, gateway 192.168.10.1/24",
        (d) => {
          const i = d.ifs[G0 + ".10"];
          return !!i && i.enc === 10 && i.ip === "192.168.10.1" && i.mask === "255.255.255.0";
        },
        "interface g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0",
      ],
      [
        "G0/0.20: VLAN 20, gateway 192.168.20.1/24",
        (d) => {
          const i = d.ifs[G0 + ".20"];
          return !!i && i.enc === 20 && i.ip === "192.168.20.1" && i.mask === "255.255.255.0";
        },
        "interface g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0",
      ],
      [
        "Check that both networks show as connected",
        (d) => d.flags.has("sh-route"),
        "do show ip route",
      ],
    ],
  },
  {
    id: "c8",
    t: "Static and default routes",
    k: "r",
    h: "R1",
    intro:
      "G0/1 (10.0.0.1/30) leads to R2 at 10.0.0.2, which owns 10.2.2.0/24 and the main internet link. G0/2 (203.0.113.1/30) leads to a backup ISP at 203.0.113.2.",
    setup: (d) => {
      IFp(d, G0, "192.168.1.1", "255.255.255.0");
      IFp(d, G1, "10.0.0.1", "255.255.255.252");
      IFp(d, G2, "203.0.113.1", "255.255.255.252");
    },
    s: [
      [
        "Route to 10.2.2.0/24 via 10.0.0.2",
        (d) => hasRoute(d, "10.2.2.0", "255.255.255.0", "10.0.0.2"),
        "ip route 10.2.2.0 255.255.255.0 10.0.0.2",
      ],
      [
        "Default route via 10.0.0.2",
        (d) => hasRoute(d, "0.0.0.0", "0.0.0.0", "10.0.0.2"),
        "ip route 0.0.0.0 0.0.0.0 10.0.0.2",
      ],
      [
        "Backup (floating) default route via 203.0.113.2 with AD 200",
        (d) => hasRoute(d, "0.0.0.0", "0.0.0.0", "203.0.113.2", true),
        "ip route 0.0.0.0 0.0.0.0 203.0.113.2 200",
      ],
      [
        "Look at the routing table: the backup route stays hidden until it is needed",
        (d) => d.flags.has("sh-route-float"),
        "do show ip route",
      ],
    ],
  },
  {
    id: "c9",
    t: "Single-area OSPF",
    k: "r",
    h: "R1",
    intro:
      "G0/0 is the LAN 192.168.1.1/24. G0/1 (10.0.12.1/30) connects to R2. Run OSPF in area 0 on both, but don't send hellos onto the LAN.",
    setup: (d) => {
      IFp(d, G0, "192.168.1.1", "255.255.255.0");
      IFp(d, G1, "10.0.12.1", "255.255.255.252");
    },
    s: [
      ["Start OSPF process 1", (d) => !!d.ospf, "router ospf 1"],
      [
        "Set the router ID to 1.1.1.1",
        (d) => !!d.ospf && d.ospf.rid === "1.1.1.1",
        "router-id 1.1.1.1",
      ],
      [
        "Enable area 0 on the link to R2 (10.0.12.0/30)",
        (d) => covers(d, "10.0.12.1") || !!(d.ifs[G1].ospf && /^0/.test(d.ifs[G1].ospf.area)),
        "network 10.0.12.0 0.0.0.3 area 0",
      ],
      [
        "Advertise the LAN 192.168.1.0/24 in area 0",
        (d) => covers(d, "192.168.1.1") || !!(d.ifs[G0].ospf && /^0/.test(d.ifs[G0].ospf.area)),
        "network 192.168.1.0 0.0.0.255 area 0",
      ],
      [
        "Stop OSPF hellos on the LAN interface",
        (d) => !!d.ospf && d.ospf.pass.includes(G0),
        "passive-interface g0/0",
      ],
    ],
  },
  {
    id: "c10",
    t: "Standard ACL",
    k: "r",
    h: "R1",
    intro:
      "Users are on G0/0 (192.168.1.0/24), servers are behind G0/1. Block the PC at 192.168.1.50 from the servers and allow everyone else. Standard ACLs go close to the destination.",
    setup: (d) => {
      IFp(d, G0, "192.168.1.1", "255.255.255.0");
      IFp(d, G1, "10.10.10.1", "255.255.255.0");
    },
    s: [
      [
        "ACL 10: deny host 192.168.1.50",
        (d) =>
          (d.acl[10] || []).some(
            (e) => e.act === "deny" && e.ip === "192.168.1.50" && e.w === "0.0.0.0",
          ),
        "access-list 10 deny host 192.168.1.50",
      ],
      [
        "ACL 10: then permit everything else",
        (d) => {
          const a = d.acl[10] || [],
            x = a.findIndex((e) => e.act === "deny" && e.ip === "192.168.1.50"),
            y = a.findIndex((e) => e.act === "permit" && e.any);
          return x >= 0 && y > x;
        },
        "access-list 10 permit any",
      ],
      [
        "Apply ACL 10 outbound on G0/1",
        (d) => d.ifs[G1].acg.out === "10",
        "interface g0/1\nip access-group 10 out",
      ],
      ["Check it with show access-lists", (d) => d.flags.has("sh-acl"), "do show access-lists"],
    ],
  },
  {
    id: "c11",
    t: "PAT for internet access",
    k: "r",
    h: "R1",
    intro:
      "G0/0 is the inside LAN (192.168.1.1/24). G0/1 (203.0.113.2/30) faces the ISP. Let every LAN host share G0/1's public address.",
    setup: (d) => {
      IFp(d, G0, "192.168.1.1", "255.255.255.0");
      IFp(d, G1, "203.0.113.2", "255.255.255.252");
    },
    s: [
      [
        "Mark G0/0 as NAT inside",
        (d) => d.ifs[G0].nat === "inside",
        "interface g0/0\nip nat inside",
      ],
      [
        "Mark G0/1 as NAT outside",
        (d) => d.ifs[G1].nat === "outside",
        "interface g0/1\nip nat outside",
      ],
      [
        "ACL 1 matching 192.168.1.0/24",
        (d) =>
          (d.acl[1] || []).some(
            (e) => e.act === "permit" && e.ip === "192.168.1.0" && e.w === "0.0.0.255",
          ),
        "access-list 1 permit 192.168.1.0 0.0.0.255",
      ],
      [
        "Turn on PAT using G0/1's address",
        (d) => d.nat.list === "1" && d.nat.ifc === G1 && d.nat.over,
        "ip nat inside source list 1 interface g0/1 overload",
      ],
    ],
  },
  {
    id: "c12",
    t: "Port security",
    k: "s",
    h: "SW1",
    intro:
      "Fa0/5 is a desk port. Allow at most two devices, learn them automatically, and log violations without killing the port.",
    s: [
      [
        "Make Fa0/5 a static access port",
        (d) => d.ifs["FastEthernet0/5"].sw.mode === "access",
        "interface fa0/5\nswitchport mode access",
      ],
      [
        "Turn on port security",
        (d) => {
          const p = d.ifs["FastEthernet0/5"].ps;
          return !!p && !p.off;
        },
        "switchport port-security",
      ],
      [
        "Allow at most 2 MAC addresses",
        (d) => {
          const p = d.ifs["FastEthernet0/5"].ps;
          return !!p && p.max === 2;
        },
        "switchport port-security maximum 2",
      ],
      [
        "Drop and log violations, keep the port up",
        (d) => {
          const p = d.ifs["FastEthernet0/5"].ps;
          return !!p && p.vio === "restrict";
        },
        "switchport port-security violation restrict",
      ],
      [
        "Learn the MACs as sticky",
        (d) => {
          const p = d.ifs["FastEthernet0/5"].ps;
          return !!p && p.sticky;
        },
        "switchport port-security mac-address sticky",
      ],
    ],
  },
  {
    id: "c13",
    t: "NTP and syslog",
    k: "r",
    h: "R1",
    intro:
      "Point the router at the company time server and log server, and only send warnings or worse.",
    s: [
      [
        "Use 10.10.10.10 as the NTP server",
        (d) => d.ntp.includes("10.10.10.10"),
        "ntp server 10.10.10.10",
      ],
      [
        "Send logs to 10.10.10.20",
        (d) => d.log.hosts.includes("10.10.10.20"),
        "logging host 10.10.10.20",
      ],
      [
        "Only send levels 0-4 (warnings and worse)",
        (d) => d.log.trap === 4,
        "logging trap warnings",
      ],
      ["Save the config", (d) => d.flags.has("save"), "end\ncopy running-config startup-config"],
    ],
  },
];
if (!SAVE.cli || typeof SAVE.cli !== "object") SAVE.cli = {};
const CL = { i: 0, d: null, hist: [], hi: 0, shown: new Set() };
const cliPrompt = (d) =>
  d.host +
  {
    u: ">",
    p: "#",
    c: "(config)#",
    i: d.cur && String(d.cur).includes(".") ? "(config-subif)#" : "(config-if)#",
    v: "(config-vlan)#",
    r: "(config-router)#",
    l: "(config-line)#",
  }[d.mode];
function clLoad(i) {
  CL.i = i;
  const L = LABS[i];
  const d = mkDev(L.k, L.h);
  if (L.setup) L.setup(d);
  CL.d = d;
  CL.shown = new Set();
  $("#cl-out").textContent = `${L.h} con0 is now available\n\nPress RETURN to get started.\n\n`;
  clSteps();
  clPrompt();
  $("#cl-sel").value = String(i);
}
function clPrompt() {
  $("#cl-pr").textContent =
    CL.d.ask === "mod" ? "How many bits in the modulus [512]: " : cliPrompt(CL.d);
}
function clPrint(s) {
  const o = $("#cl-out");
  o.textContent += s;
  const t = $("#cl-tty");
  t.scrollTop = t.scrollHeight;
}
function clSteps() {
  const L = LABS[CL.i],
    d = CL.d,
    st = L.s.map((s) => {
      try {
        return !!s[1](d);
      } catch (e) {
        return false;
      }
    }),
    all = st.every(Boolean);
  if (all && !SAVE.cli[L.id]) {
    SAVE.cli[L.id] = 1;
    persist();
  }
  $("#cl-intro").textContent = L.intro;
  $("#cl-steps").innerHTML = L.s
    .map(
      (s, k) =>
        `<li class="${st[k] ? "done" : ""}"><span>${esc(s[0])}</span>${st[k] ? "" : CL.shown.has(k) ? `<code>${esc(s[2])}</code>` : `<button type="button" class="btn ghost hintc" data-k="${k}">Show command</button>`}</li>`,
    )
    .join("");
  $("#cl-steps")
    .querySelectorAll(".hintc")
    .forEach(
      (b) =>
        (b.onclick = () => {
          CL.shown.add(+b.dataset.k);
          clSteps();
          $("#cl-in").focus();
        }),
    );
  $("#cl-done").hidden = !all;
  $("#cl-done").innerHTML = all
    ? `<b>Lab complete.</b> ${CL.i < LABS.length - 1 ? "Move on, or restart it and do it without hints." : "That was the last one. Redo any of them from memory."}`
    : "";
  $("#cl-sel").innerHTML = LABS.map(
    (l, k) => `<option value="${k}">${k + 1}. ${esc(l.t)}${SAVE.cli[l.id] ? "  ✓" : ""}</option>`,
  ).join("");
  $("#cl-sel").value = String(CL.i);
}
function clExec(line) {
  const d = CL.d,
    p = $("#cl-pr").textContent;
  clPrint(p + line + "\n");
  if (line.trim()) {
    CL.hist.push(line);
    if (CL.hist.length > 60) CL.hist.shift();
  }
  CL.hi = CL.hist.length;
  const r = runCmd(d, line);
  if (r && r.caret != null) {
    const t = line.trim().split(/\s+/);
    let pos = p.length + (line.length - line.trimStart().length);
    for (let k = 0; k < r.caret && k < t.length; k++) pos += t[k].length + 1;
    clPrint(" ".repeat(pos) + "^\n% Invalid input detected at '^' marker.\n\n");
  } else if (r) clPrint(r + "\n");
  clPrompt();
  clSteps();
}
function clInit() {
  $("#cl-form").onsubmit = (e) => {
    e.preventDefault();
    const v = $("#cl-in").value;
    $("#cl-in").value = "";
    clExec(v);
  };
  $("#cl-in").addEventListener("keydown", (e) => {
    const inp = e.target;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (CL.hi > 0) {
        CL.hi--;
        inp.value = CL.hist[CL.hi];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (CL.hi < CL.hist.length - 1) {
        CL.hi++;
        inp.value = CL.hist[CL.hi];
      } else {
        CL.hi = CL.hist.length;
        inp.value = "";
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const v = inp.value,
        t = v.trim().split(/\s+/).filter(Boolean),
        end = /\s$/.test(v) || !v;
      if (end || !t.length) return;
      const last = t.pop(),
        w = nextWords(CL.d, t, last).filter((x) => /^[a-z][a-z0-9-]*$/.test(x));
      if (w.length === 1) inp.value = [...t, w[0]].join(" ") + " ";
    } else if (e.key === "?") {
      e.preventDefault();
      const v = inp.value,
        t = v.trim().split(/\s+/).filter(Boolean),
        end = /\s$/.test(v) || !v,
        part = end ? "" : t.pop(),
        w = nextWords(CL.d, t, part);
      clPrint(
        $("#cl-pr").textContent +
          v +
          "?\n" +
          (w.length ? w.map((x) => "  " + x).join("\n") : "% Unrecognized command") +
          "\n",
      );
    } else if (e.key === "z" && e.ctrlKey) {
      e.preventDefault();
      if (!"up".includes(CL.d.mode)) {
        clPrint($("#cl-pr").textContent + "^Z\n");
        CL.d.mode = "p";
        CL.d.cur = null;
        CL.d.flags.add("end");
        clPrompt();
        clSteps();
      }
    }
  });
  $("#cl-tty").addEventListener("click", () => {
    if (!getSelection().toString()) $("#cl-in").focus({ preventScroll: true });
  });
  $("#cl-sel").onchange = (e) => clLoad(+e.target.value);
  $("#cl-reset").onclick = () => clLoad(CL.i);
  $("#cl-next").onclick = () => clLoad((CL.i + 1) % LABS.length);
  const first = LABS.findIndex((l) => !SAVE.cli[l.id]);
  clLoad(first < 0 ? 0 : first);
}
