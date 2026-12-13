// Flashcards with simple spaced repetition.

// [deck, front, back]. Progress is saved by position, so add new cards at the end.
const CARDS = [
  ["Ports", "FTP", "TCP 20 (data) and 21 (control)"],
  ["Ports", "SSH", "TCP 22"],
  ["Ports", "Telnet", "TCP 23"],
  ["Ports", "SMTP", "TCP 25"],
  ["Ports", "DNS", "UDP 53 (TCP 53 for zone transfers and large replies)"],
  ["Ports", "DHCP", "UDP 67 (server) and 68 (client)"],
  ["Ports", "TFTP", "UDP 69"],
  ["Ports", "HTTP", "TCP 80"],
  ["Ports", "NTP", "UDP 123"],
  ["Ports", "SNMP", "UDP 161 (agent) and 162 (traps)"],
  ["Ports", "HTTPS", "TCP 443"],
  ["Ports", "Syslog", "UDP 514"],
  ["Ports", "TACACS+", "TCP 49"],
  ["Ports", "RADIUS", "UDP 1812 (authentication) and 1813 (accounting)"],
  ["Routing", "Administrative distance: connected, static", "Connected 0, static 1"],
  ["Routing", "Administrative distance: EIGRP, OSPF, RIP", "EIGRP 90, OSPF 110, RIP 120"],
  [
    "Routing",
    "Administrative distance: eBGP, external EIGRP, iBGP",
    "eBGP 20, external EIGRP 170, iBGP 200",
  ],
  [
    "Routing",
    "How does a router choose a route?",
    "1) Longest prefix match. 2) For the exact same prefix: lowest administrative distance. 3) Same source: lowest metric.",
  ],
  [
    "Routing",
    "OSPF hello and dead timers (broadcast and point-to-point)",
    "10 seconds and 40 seconds",
  ],
  [
    "Routing",
    "OSPF DR election",
    "Highest interface priority (default 1), then highest router ID. Priority 0 never becomes DR. Not preemptive.",
  ],
  [
    "Routing",
    "OSPF router ID selection",
    "1) router-id command. 2) Highest IP on an up loopback. 3) Highest IP on an up physical interface.",
  ],
  [
    "Routing",
    "OSPF cost formula",
    "Reference bandwidth (100 Mbps default) ÷ interface bandwidth, minimum 1",
  ],
  [
    "Routing",
    "What must match for OSPF neighbours?",
    "Area, subnet and mask, hello and dead timers, authentication, stub flags. Router IDs must be unique. MTU mismatch stalls before FULL.",
  ],
  [
    "Routing",
    "Floating static route",
    "A static route with a higher AD than the main route, e.g. ip route 0.0.0.0 0.0.0.0 203.0.113.2 200",
  ],
  [
    "Routing",
    "Routing table codes C, L, S, S*, O",
    "Connected, Local (/32 of the interface), Static, Static default (candidate default), OSPF",
  ],
  [
    "Routing",
    "HSRP key facts",
    "Cisco. Active/standby. Default priority 100. Preempt off by default. v1 virtual MAC 0000.0c07.acXX",
  ],
  [
    "Routing",
    "VRRP key facts",
    "Open standard. Master/backup. Preempt on by default. Virtual MAC 0000.5e00.01XX",
  ],
  [
    "Routing",
    "GLBP key facts",
    "Cisco. Load balances across several gateways (AVG hands out virtual MACs of AVFs)",
  ],
  [
    "Switching",
    "802.1Q tag",
    "4 bytes inserted after the source MAC; 12-bit VLAN ID (1-4094 usable)",
  ],
  [
    "Switching",
    "Native VLAN",
    "Sent untagged on a trunk. VLAN 1 by default. Must match on both ends.",
  ],
  [
    "Switching",
    "DTP: dynamic auto + dynamic auto",
    "Access link (neither side starts negotiation)",
  ],
  [
    "Switching",
    "EtherChannel negotiation modes",
    "LACP: active/passive. PAgP: desirable/auto. Static: on.",
  ],
  [
    "Switching",
    "STP root bridge election",
    "Lowest bridge ID: priority (default 32768 + VLAN ID) then lowest MAC",
  ],
  ["Switching", "STP short-method port costs", "10 Mbps 100, 100 Mbps 19, 1 Gbps 4, 10 Gbps 2"],
  ["Switching", "RSTP port states", "Discarding, learning, forwarding"],
  ["Switching", "RSTP port roles", "Root, designated, alternate, backup (plus disabled)"],
  [
    "Switching",
    "PortFast + BPDU guard",
    "PortFast: edge port goes straight to forwarding. BPDU guard: err-disables the port if a BPDU arrives.",
  ],
  [
    "Switching",
    "Root guard vs loop guard",
    "Root guard blocks superior BPDUs (protects the root). Loop guard stops a port going forwarding when BPDUs stop.",
  ],
  ["Switching", "MAC address-table aging time", "300 seconds"],
  [
    "Switching",
    "CDP vs LLDP",
    "CDP: Cisco, on by default. LLDP: IEEE 802.1AB, enable with lldp run.",
  ],
  [
    "Switching",
    "VLAN ranges",
    "Normal 1-1005, extended 1006-4094. 1002-1005 are reserved legacy VLANs.",
  ],
  ["Switching", "Voice VLAN command", "switchport voice vlan 150"],
  [
    "Switching",
    "Router on a stick",
    "One trunk link; subinterfaces like G0/0.10 with encapsulation dot1Q 10 and the VLAN gateway IP",
  ],
  [
    "Services",
    "Syslog severity levels 0-7",
    '0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notification, 6 Informational, 7 Debugging ("Every Awesome Cisco Engineer Will Need Ice cream Daily")',
  ],
  ["Services", "Syslog message format", "%FACILITY-SEVERITY-MNEMONIC: text, e.g. %LINK-3-UPDOWN"],
  [
    "Services",
    "SNMP versions",
    "v1 and v2c: community strings in clear text. v3: authentication and encryption.",
  ],
  [
    "Services",
    "SNMP message types",
    "Get and Set (manager to agent), Trap (unacknowledged) and Inform (acknowledged) from agent to manager",
  ],
  [
    "Services",
    "NAT address terms",
    "Inside local (private, inside view), inside global (public), outside local, outside global",
  ],
  ["Services", "PAT command", "ip nat inside source list 1 interface g0/1 overload"],
  ["Services", "DHCP exchange", "Discover, Offer, Request, Acknowledge (DORA)"],
  [
    "Services",
    "DHCP relay command",
    "ip helper-address <server-ip> on the client-facing interface",
  ],
  [
    "Services",
    "NTP stratum",
    "Distance from the reference clock: lower = more accurate. ntp server <ip> makes a client.",
  ],
  ["Services", "QoS markings for voice", "EF, DSCP 46, in a priority queue"],
  [
    "Services",
    "Policing vs shaping",
    "Policing drops or re-marks excess traffic. Shaping buffers it and sends later.",
  ],
  [
    "Services",
    "DNS record types",
    "A IPv4, AAAA IPv6, CNAME alias, MX mail, NS name server, PTR reverse lookup",
  ],
  [
    "Services",
    "TFTP vs FTP",
    "TFTP: UDP 69, no login. FTP: TCP 20/21, username and password. Neither encrypts.",
  ],
  [
    "Security",
    "AAA",
    "Authentication (who are you), Authorization (what can you do), Accounting (what did you do)",
  ],
  [
    "Security",
    "TACACS+ vs RADIUS",
    "TACACS+: Cisco, TCP 49, encrypts the whole body, separates AAA. RADIUS: open, UDP 1812/1813, encrypts only the password.",
  ],
  [
    "Security",
    "Port security violation modes",
    "Protect: drop silently. Restrict: drop, log and count. Shutdown (default): err-disable the port.",
  ],
  ["Security", "Port security defaults", "Maximum 1 MAC, violation shutdown, no aging, no sticky"],
  [
    "Security",
    "DHCP snooping",
    "Trusted ports may send DHCP server messages; untrusted ports cannot. Builds the binding table.",
  ],
  [
    "Security",
    "Dynamic ARP Inspection",
    "Checks ARP packets against the DHCP snooping binding table on untrusted ports",
  ],
  [
    "Security",
    "Standard ACLs",
    "Numbers 1-99 and 1300-1999. Match source only. Place close to the destination.",
  ],
  [
    "Security",
    "Extended ACLs",
    "Numbers 100-199 and 2000-2699. Match source, destination, protocol, ports. Place close to the source.",
  ],
  [
    "Security",
    "How ACLs are processed",
    "Top-down, first match wins, implicit deny any at the end",
  ],
  ["Security", "Wildcard masks for /24, /26, /30", "0.0.0.255, 0.0.0.63, 0.0.0.3"],
  ["Security", "enable secret vs enable password", "The secret is hashed and wins when both exist"],
  [
    "Security",
    "SSH setup steps",
    "hostname, ip domain-name, crypto key generate rsa (≥768 bits for v2), username + secret, ip ssh version 2, line vty: login local + transport input ssh",
  ],
  [
    "Security",
    "IPsec ESP vs AH",
    "ESP: encryption + integrity. AH: integrity and authentication only. Tunnel mode wraps the whole packet (site-to-site).",
  ],
  [
    "Security",
    "Wi-Fi security generations",
    "WPA: TKIP. WPA2: AES-CCMP. WPA3: SAE (personal), 192-bit option (enterprise).",
  ],
  [
    "Security",
    "Threat, vulnerability, exploit, mitigation",
    "Danger; weakness; method that uses the weakness; what reduces the risk",
  ],
  ["Wireless", "Non-overlapping 2.4 GHz channels", "1, 6 and 11"],
  [
    "Wireless",
    "2.4 GHz vs 5 GHz",
    "5 GHz: more non-overlapping channels, shorter range. 2.4 GHz: longer range, more interference.",
  ],
  [
    "Wireless",
    "802.11 standards",
    "a: 5 GHz. b and g: 2.4 GHz. n (Wi-Fi 4): 2.4/5. ac (Wi-Fi 5): 5. ax (Wi-Fi 6/6E): 2.4/5/6.",
  ],
  [
    "Wireless",
    "SSID vs BSSID",
    "SSID: the network name. BSSID: the AP radio's MAC address for that SSID.",
  ],
  [
    "Wireless",
    "AP modes",
    "Local, FlexConnect, monitor, sniffer, rogue detector, SE-Connect, bridge (mesh)",
  ],
  ["Wireless", "Lightweight AP to WLC protocol", "CAPWAP (control and, in local mode, data)"],
  [
    "Wireless",
    "WLC ports",
    "Service port (out-of-band management), distribution system ports (to the switch, often LAG), redundancy port, console",
  ],
  [
    "Wireless",
    "AP architectures",
    "Autonomous (standalone), lightweight with a WLC, cloud-based (managed from a cloud dashboard)",
  ],
  ["Addressing", "Private IPv4 ranges", "10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16"],
  ["Addressing", "APIPA range", "169.254.0.0/16: the host self-assigned because DHCP failed"],
  [
    "Addressing",
    "IPv4 classes by first octet",
    "A 1-126, B 128-191, C 192-223, D 224-239 (multicast), E 240-255. 127 = loopback.",
  ],
  [
    "Addressing",
    "IPv6 address types",
    "Global unicast 2000::/3, link-local FE80::/10, unique local FC00::/7, multicast FF00::/8",
  ],
  [
    "Addressing",
    "IPv6 shortening rules",
    "Drop leading zeros in a group; replace one run of zero groups with :: (only once)",
  ],
  [
    "Addressing",
    "Modified EUI-64",
    "Split MAC in half, insert FFFE, flip the 7th bit of the first byte",
  ],
  ["Addressing", "FF02::1 and FF02::2", "All nodes and all routers multicast groups"],
  ["Addressing", "Usable hosts formula", "2^(host bits) − 2"],
  [
    "Addressing",
    "/30 vs /31",
    "/30: 2 usable hosts (classic point-to-point). /31: 2 addresses, no network or broadcast, point-to-point only.",
  ],
  ["Automation", "REST verbs (CRUD)", "Create POST, Read GET, Update PUT/PATCH, Delete DELETE"],
  [
    "Automation",
    "HTTP status codes",
    "200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 500 Server Error",
  ],
  [
    "Automation",
    "JSON data types",
    'Object {}, array [], string "", number, true/false, null. Keys in double quotes.',
  ],
  [
    "Automation",
    "Network planes",
    "Data: forwards. Control: decides (OSPF, STP, ARP). Management: admin access (SSH, SNMP).",
  ],
  [
    "Automation",
    "SDN APIs",
    "Northbound: apps to controller (REST). Southbound: controller to devices (NETCONF, OpenFlow, RESTCONF).",
  ],
  [
    "Automation",
    "SD-Access terms",
    "Underlay: physical network. Overlay: virtual network (VXLAN) on top. Fabric: both together.",
  ],
  [
    "Automation",
    "Ansible vs Terraform",
    "Ansible: agentless, YAML playbooks, SSH, push. Terraform: declarative IaC, HCL, state file.",
  ],
  [
    "Automation",
    "Predictive vs generative AI",
    "Predictive: forecasts from data (e.g. link failure). Generative: creates content (configs, summaries).",
  ],
  ["Commands", "Enter privileged EXEC mode", "enable"],
  ["Commands", "Enter global configuration mode", "configure terminal (conf t)"],
  ["Commands", "Save the configuration", "copy running-config startup-config (or write memory)"],
  [
    "Commands",
    "Give an interface an address and turn it on",
    "ip address 192.168.1.1 255.255.255.0 then no shutdown",
  ],
  ["Commands", "Static default route", "ip route 0.0.0.0 0.0.0.0 <next-hop>"],
  [
    "Commands",
    "Make a port an access port in VLAN 10",
    "switchport mode access, then switchport access vlan 10",
  ],
  ["Commands", "Limit a trunk to VLANs 10 and 20", "switchport trunk allowed vlan 10,20"],
  [
    "Commands",
    "Enable OSPF on 192.168.1.0/24 in area 0",
    "router ospf 1, then network 192.168.1.0 0.0.0.255 area 0",
  ],
  ["Commands", "See interface IPs and up/down status", "show ip interface brief"],
  ["Commands", "See VLANs and their access ports", "show vlan brief"],
  ["Commands", "See trunk ports", "show interfaces trunk"],
  ["Commands", "See OSPF neighbours", "show ip ospf neighbor"],
  ["Commands", "Apply ACL 10 outbound", "ip access-group 10 out (in interface config)"],
  ["Commands", "Encrypt plain-text passwords in the config", "service password-encryption"],
  ["Commands", "Allow only SSH on the vty lines", "line vty 0 4, then transport input ssh"],
  [
    "Commands",
    "Run a show command from config mode",
    "Put do in front: do show ip interface brief",
  ],
];
const DECKS = [...new Set(CARDS.map((c) => c[0]))];
const FCI = [0, 1, 2, 4, 8, 16];
if (!SAVE.fc || typeof SAVE.fc !== "object") SAVE.fc = {};
const FC = { deck: "", q: [], cur: null, flip: false, done: 0, right: 0 };
const todayS = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const addDays = (s, n) => {
  const [y, m, d] = s.split("-").map(Number),
    x = new Date(y, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
function fcNewLeft() {
  const t = todayS();
  return Math.max(0, 20 - (SAVE.fcNew && SAVE.fcNew.d === t ? SAVE.fcNew.n : 0));
}
function fcCounts(deck) {
  const t = todayS();
  let due = 0,
    fresh = 0,
    known = 0;
  CARDS.forEach((c, i) => {
    if (deck && c[0] !== deck) return;
    const s = SAVE.fc[i];
    if (!s) fresh++;
    else {
      if (s.due <= t) due++;
      if (s.b >= 4) known++;
    }
  });
  return {
    due,
    fresh,
    known,
    total: deck ? CARDS.filter((c) => c[0] === deck).length : CARDS.length,
  };
}
function fcStart() {
  const t = todayS(),
    due = [],
    fresh = [];
  CARDS.forEach((c, i) => {
    if (FC.deck && c[0] !== FC.deck) return;
    const s = SAVE.fc[i];
    if (!s) fresh.push(i);
    else if (s.due <= t) due.push(i);
  });
  FC.q = shuffle(due).concat(fresh.slice(0, fcNewLeft()));
  FC.done = 0;
  FC.right = 0;
  fcNext();
}
function fcNext() {
  FC.cur = FC.q.length ? FC.q.shift() : null;
  FC.flip = false;
  fcRender();
}
function fcGrade(ok) {
  const i = FC.cur;
  if (i == null || !FC.flip) return;
  const t = todayS();
  const s = SAVE.fc[i];
  if (!s) {
    SAVE.fcNew = SAVE.fcNew && SAVE.fcNew.d === t ? { d: t, n: SAVE.fcNew.n + 1 } : { d: t, n: 1 };
  }
  const b = ok ? Math.min(5, (s ? s.b : 0) + 1) : 1;
  SAVE.fc[i] = { b, due: ok ? addDays(t, FCI[b]) : t };
  FC.done++;
  if (ok) FC.right++;
  else FC.q.push(i);
  persist();
  fcNext();
}
function fcRender() {
  const c = fcCounts(FC.deck),
    el = $("#fc-card");
  $("#fc-stats").innerHTML =
    `<span><b>${c.due}</b> due</span><span><b>${Math.min(c.fresh, fcNewLeft())}</b> new today</span><span><b>${c.known}</b> of ${c.total} well known</span>`;
  if (FC.cur == null) {
    el.innerHTML = FC.done
      ? `<div class="fcf"><p class="fcdeck">Session done</p><p class="fcq">${FC.right} of ${FC.done} right first time.</p><p class="mute">Cards you got right come back in 1, 2, 4, 8, then 16 days. Missed ones come back today.</p></div><div class="row"><button class="btn pri" id="fc-go">Study again</button></div>`
      : `<div class="fcf"><p class="fcdeck">${esc(FC.deck || "All decks")}</p><p class="fcq">${c.due + Math.min(c.fresh, fcNewLeft()) ? "Cards are ready." : "Nothing due right now. Come back tomorrow, or pick another deck."}</p></div><div class="row"><button class="btn pri" id="fc-go">Start session</button></div>`;
    $("#fc-go").onclick = fcStart;
    return;
  }
  const k = CARDS[FC.cur];
  el.innerHTML = `<div class="fcf${FC.flip ? " flip" : ""}"><p class="fcdeck">${esc(k[0])} · ${FC.q.length} left after this</p><p class="fcq">${esc(k[1])}</p>${FC.flip ? `<p class="fca">${gl(k[2])}</p>` : ""}</div><div class="row">${FC.flip ? `<button class="btn" id="fc-no">Missed it <kbd>1</kbd></button><button class="btn pri" id="fc-yes">Got it <kbd>2</kbd></button>` : `<button class="btn pri" id="fc-show">Show answer <kbd>Space</kbd></button>`}</div>`;
  if (FC.flip) {
    $("#fc-no").onclick = () => fcGrade(false);
    $("#fc-yes").onclick = () => fcGrade(true);
  } else
    $("#fc-show").onclick = () => {
      FC.flip = true;
      fcRender();
    };
}
function fcInit() {
  $("#fc-decks").innerHTML = ["", ...DECKS]
    .map(
      (d) =>
        `<button type="button" class="chip${d === FC.deck ? " on" : ""}" data-d="${esc(d)}">${esc(d || "All decks")}</button>`,
    )
    .join("");
  $("#fc-decks")
    .querySelectorAll(".chip")
    .forEach(
      (b) =>
        (b.onclick = () => {
          FC.deck = b.dataset.d;
          FC.q = [];
          FC.cur = null;
          FC.done = 0;
          fcInit();
        }),
    );
  fcRender();
}
