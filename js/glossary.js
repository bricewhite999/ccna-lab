// Glossary popups and beginner mode.

const GLOSS = {
  "IP address": `The address a device uses to be found across networks, like a mailing address. IPv4 addresses are four numbers from 0 to 255, e.g. 192.168.10.11. It can change when the device moves to another network.`,
  "MAC address": `A hardware ID set at the factory for each network card, like a name tag. 12 hex digits, e.g. 0050.79a1.0011. Used to deliver a frame across one local link.`,
  subnet: `A slice of a network where devices can reach each other directly, without a router. Think of one street.`,
  "subnet mask": `Says which part of an IP address is the network (the street) and which is the host (the house number). 255.255.255.0, also written /24, means the first three numbers are the network.`,
  prefix: `The /number after an address, like /24: how many of the 32 bits are the network part. A bigger number means a smaller subnet.`,
  host: `Any device that sends or receives data: a PC, phone, server or printer.`,
  "default gateway": `The router address a device sends traffic to when the destination is on a different network: your street's door to everywhere else.`,
  switch: `Connects devices on the same local network. It learns which MAC address is on which port and delivers frames only where they need to go. Like the mailroom inside one building.`,
  router: `Connects different networks and picks the path between them using IP addresses and its routing table. Like a post office sending mail between towns.`,
  ARP: `Address Resolution Protocol. Finds the MAC address that belongs to an IP address on the local network by broadcasting "Who has 192.168.10.1?" and waiting for the owner to answer.`,
  "ARP cache": `A device's saved list of IP-to-MAC answers from ARP, so it doesn't need to ask again. On Windows you can see it with arp -a.`,
  frame: `The Layer 2 wrapper: source and destination MAC addresses around a packet. It only lasts for one link; routers build a new one at every hop.`,
  packet: `The Layer 3 wrapper: source and destination IP addresses plus a TTL. It stays the same from start to finish.`,
  broadcast: `A message for every device on the local network (destination MAC ffff.ffff.ffff), like an announcement over a building's speakers. Routers don't pass broadcasts on.`,
  unicast: `A message addressed to exactly one device.`,
  flood: `When a switch copies a frame out every port in the VLAN (except the one it came in on), because the frame is a broadcast or the switch doesn't know where the destination is yet.`,
  "MAC address table": `A switch's list of which MAC address lives on which port. It builds the list by noting the source address of every frame it receives.`,
  "routing table": `A router's map: every network it knows, and which interface and next hop to use for each. Codes: C = directly connected, L = the router's own address, O = learned through OSPF, S = static.`,
  TTL: `Time To Live. A number in every packet that each router lowers by 1. At 0 the packet is thrown away, so lost packets can't loop forever. Windows starts it at 128.`,
  ICMP: `The network's messaging protocol. Ping uses ICMP echo request and echo reply; routers use ICMP to report errors such as "destination unreachable".`,
  ping: `A connectivity test: send an ICMP echo request ("are you there?") and wait for an echo reply ("yes, I'm here").`,
  VLAN: `Virtual LAN. Splits one switch into separate networks, like separate floors in a building. Devices in different VLANs need a router to talk.`,
  port: `A physical socket on a switch or router. Fa0/1 is FastEthernet (100 Mbps); Gi0/1 is GigabitEthernet (1 Gbps). Layer 4 also has "ports", like TCP 443, which are a different thing.`,
  interface: `One network connection on a device, like G0/0 on a router. Each router interface has its own IP address and MAC address and sits in its own network.`,
  OSPF: `Open Shortest Path First, a routing protocol. Routers tell each other which networks they know, and each one works out the best path automatically.`,
  "longest prefix match": `How a router chooses between routes: of every route that contains the destination, the most specific one (the biggest /number) wins.`,
  "next hop": `The next device a packet is handed to: another router, or the destination itself if it is on a directly connected network.`,
  "directly connected": `A network plugged straight into one of the router's own interfaces. No other router is needed to reach it.`,
  EtherType: `A field in the frame that says what is inside: 0x0800 means an IPv4 packet, 0x0806 means ARP.`,
  LAN: `Local Area Network: the devices in one place, like a home or an office floor.`,
  encapsulation: `Wrapping data in headers one layer at a time, like putting a letter in an envelope and the envelope in a shipping box.`,
  "OSI model": `A seven-layer way of describing networking jobs. For CCNA: Layer 1 cables and signals, Layer 2 frames and switches, Layer 3 packets and routers, Layer 4 TCP and UDP.`,
  "spanning tree": `Spanning Tree Protocol (STP). Stops switch loops by blocking just enough ports, while keeping the extra links as backups.`,
  "root bridge": `The switch at the centre of spanning tree. Every other switch measures its path cost to it. The lowest bridge ID wins the election.`,
  "bridge ID": `A switch's spanning-tree ID: its priority plus its MAC address. Lower wins.`,
  "root port": `On each switch that isn't the root bridge, the one port with the cheapest path to the root. It forwards traffic.`,
  "designated port": `The forwarding port on each link: the one on the side closer to the root bridge.`,
  "alternate port": `A spanning-tree port that blocks (discards) traffic to prevent a loop. It is kept as a backup path to the root.`,
  cost: `A "distance" number used by spanning tree and OSPF. Faster links cost less, and the path with the lowest total wins.`,
  BPDU: `Bridge Protocol Data Unit: the messages switches exchange to run spanning tree.`,
  binary: `Counting with only 0 and 1. Each number in an IPv4 address is 8 binary digits (bits).`,
  bit: `A single binary digit: 0 or 1. An IPv4 address has 32 bits.`,
  octet: `One of the four numbers in an IPv4 address: 8 bits, so a value from 0 to 255.`,
  "network address": `The first address of a subnet (all host bits 0). It names the subnet and can't be given to a device.`,
  "broadcast address": `The last address of a subnet (all host bits 1). A packet sent to it reaches every host in that subnet.`,
  "block size": `In subnetting, the gap between one subnet and the next in the interesting octet: 256 minus that octet of the mask.`,
  "wildcard mask": `An upside-down subnet mask used by ACLs and OSPF: 0 bits must match, 1 bits are ignored. /24 becomes 0.0.0.255.`,
  DHCP: `Hands out IP addresses, masks and gateways automatically, like a front desk assigning room numbers.`,
  DNS: `Turns names like example.com into IP addresses, like a phone book.`,
  NAT: `Network Address Translation: swaps private inside addresses for a public one at the edge of the network.`,
  ACL: `Access Control List: an ordered list of permit and deny rules that a router or switch applies to traffic.`,
  "administrative distance": `How much a router trusts a source of routes. When two sources offer the same network, the lower number wins (connected 0, static 1, OSPF 110).`,
  trunk: `A link that carries many VLANs at once between switches, tagging each frame with its VLAN number (802.1Q).`,
  IPv6: `The newer address format: 128 bits, written in hexadecimal like 2001:db8::1.`,
  "EUI-64": `A way to build the last 64 bits of an IPv6 address from a device's MAC address: insert FFFE in the middle and flip one bit.`,
  hexadecimal: `Base-16 numbers using 0-9 and a-f. MAC addresses and IPv6 addresses are written in hex.`,
};
const GALIAS = {
  IP: "IP address",
  MAC: "MAC address",
  "MAC table": "MAC address table",
  mask: "subnet mask",
  gateway: "default gateway",
  "ARP request": "ARP",
  "ARP reply": "ARP",
  "echo request": "ping",
  "echo reply": "ping",
  STP: "spanning tree",
  hex: "hexadecimal",
};
const GKEY = {};
for (const k in GLOSS) GKEY[k.toLowerCase()] = k;
for (const a in GALIAS) GKEY[a.toLowerCase()] = GALIAS[a];
const GRE = new RegExp(
  "\\b(" +
    Object.keys(GKEY)
      .sort((a, b) => b.length - a.length)
      .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|") +
    ")(?:s|es)?\\b",
  "gi",
);
function gl(t, seen) {
  seen = seen || new Set();
  return esc(t).replace(GRE, (m, w) => {
    const k = GKEY[w.toLowerCase()];
    if (!k || seen.has(k)) return m;
    seen.add(k);
    return `<button type="button" class="term" data-g="${esc(k)}">${m}</button>`;
  });
}
function glNode(root, seen) {
  if (!root) return;
  seen = seen || new Set();
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.parentElement &&
        n.parentElement.closest("button,code,pre,h2,h3,h4,.term,label,input,select,.lnum")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    }),
    ns = [];
  while (w.nextNode()) ns.push(w.currentNode);
  for (const n of ns) {
    const v = n.nodeValue;
    if (!v.trim()) continue;
    const h = gl(v, seen);
    if (h === esc(v)) continue;
    const tp = document.createElement("template");
    tp.innerHTML = h;
    n.replaceWith(tp.content);
  }
}
const GP = $("#gpop");
function showG(t) {
  const k = t.dataset.g;
  GP.dataset.k = k;
  GP.querySelector("b").textContent = k;
  GP.querySelector("p").textContent = GLOSS[k] || "";
  GP.hidden = false;
  if (innerWidth < 600) {
    GP.classList.add("sheet");
    GP.style.left = GP.style.top = "";
    return;
  }
  GP.classList.remove("sheet");
  const r = t.getBoundingClientRect(),
    w = GP.offsetWidth;
  GP.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  const y = r.bottom + 8;
  GP.style.top = y + "px";
  const h = GP.offsetHeight;
  if (y + h > innerHeight - 8) GP.style.top = Math.max(8, r.top - h - 8) + "px";
}
document.addEventListener(
  "click",
  (e) => {
    const t = e.target.closest && e.target.closest(".term");
    if (t) {
      e.preventDefault();
      e.stopPropagation();
      if (!GP.hidden && GP.dataset.k === t.dataset.g) {
        GP.hidden = true;
        return;
      }
      showG(t);
      return;
    }
    if (!GP.hidden && (!e.target.closest("#gpop") || e.target.closest(".x"))) GP.hidden = true;
  },
  true,
);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") GP.hidden = true;
});
addEventListener(
  "scroll",
  () => {
    if (!GP.hidden && innerWidth >= 600) GP.hidden = true;
  },
  true,
);
// Beginner mode
const BEG = () => SAVE.beg !== false;
function applyBeg() {
  document.body.classList.toggle("beg", BEG());
  const c = $("#beg");
  if (c) c.checked = BEG();
}
