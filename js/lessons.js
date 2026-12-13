// Start here: beginner lessons, their visuals and the glossary list.

// Each lesson: t = title, h = text before the visual, viz = which visual, h2 = text after it,
// go = [tab, button label, action], q = quick-check questions in the same format as the question bank.
const LESSONS = [
  {
    t: "What a network is",
    h: `<p>A network is two or more devices connected so they can send each other data. Your phone, laptop and printer on home Wi-Fi are a small network. The internet is millions of networks linked together.</p>
<div class="ana"><b>Analogy</b>The postal system. Data is cut into small pieces called packets, and each one travels like a letter with an address on it.</div>
<p>Three kinds of device show up everywhere in CCNA:</p>
<ul><li><b>Hosts</b> send and receive data: PCs, phones, servers, printers.</li><li><b>Switches</b> connect hosts that are in the same local network (a LAN).</li><li><b>Routers</b> connect different networks to each other.</li></ul>`,
    viz: "chain",
    go: ["packet", "See this network in 3D"],
    q: [
      [
        0,
        `Which device connects different networks together?`,
        [`A router`, `A switch`, `A host`, `A patch cable`],
        `Switches connect devices inside one network; routers connect networks to each other.`,
      ],
      [
        0,
        `Which of these is a host?`,
        [`A laptop`, `A switch`, `A router`, `A network cable`],
        `A host is any end device that sends or receives data: PCs, phones, servers, printers.`,
      ],
    ],
  },
  {
    t: "IP addresses: the mailing address",
    h: `<p>Every host gets an IP address so data can find it. An IPv4 address is four numbers from 0 to 255 separated by dots, like <code>192.168.10.11</code>. Each of the four numbers is called an octet.</p>
<div class="ana"><b>Analogy</b>A mailing address has a street and a house number. An IP address has a network part (the street, shared by everyone on it) and a host part (the house number, different for each device on that street).</div>`,
    viz: "ipsplit",
    h2: `<ul><li>Two hosts on the same street can hand data to each other directly.</li><li>Data for another street has to go through a router, like mail going through the post office.</li><li>Some ranges are private, for use inside homes and companies: 10.x.x.x, 172.16.x.x to 172.31.x.x, and 192.168.x.x.</li></ul>`,
    q: [
      [
        0,
        `In 192.168.10.11 with a /24 mask, which part is the host part?`,
        [`11`, `192.168.10`, `192`, `168.10.11`],
        `With /24 the first three numbers are the network (the street) and the last number is the host (the house number).`,
      ],
      [
        0,
        `With a /24 mask, are 192.168.10.11 and 192.168.20.13 on the same network?`,
        [
          `No: the third numbers differ (10 and 20)`,
          `Yes: both start with 192.168`,
          `Yes: all private addresses are one network`,
          `Only if they plug into the same switch`,
        ],
        `With /24 the first three numbers must all match. 192.168.10 and 192.168.20 are different streets, so a router is needed between them.`,
      ],
    ],
  },
  {
    t: "The subnet mask: where the street ends",
    h: `<p>How does a device know where the street part ends? The subnet mask tells it. <code>255.255.255.0</code>, also written <b>/24</b>, means the first three numbers are the network and the last one is the host. Click the buttons to compare.</p>`,
    viz: "mask",
    h2: `<ul><li>/8 = 255.0.0.0: only the first number is the network.</li><li>/16 = 255.255.0.0: the first two numbers.</li><li>/24 = 255.255.255.0: the first three numbers.</li><li>The /number counts network bits out of 32. Masks like /26 split a number in the middle; lesson 11 shows how.</li></ul>
<div class="ana"><b>Analogy</b>Before sending anything, a device compares its own street with the destination's street. Same street: deliver directly. Different street: hand it to the default gateway, the router that is your street's door to the rest of the world.</div>`,
    go: ["subnet", "Play with the subnet explorer"],
    q: [
      [
        0,
        `With a /24 mask, is 10.1.1.5 on the same network as 10.1.2.5?`,
        [
          `No: the third numbers differ`,
          `Yes: the first numbers match`,
          `Yes: /24 covers all of 10.x.x.x`,
          `It depends on the switch`,
        ],
        `/24 means the first three numbers must match: 10.1.1 and 10.1.2 are different networks.`,
      ],
      [
        0,
        `What is a default gateway?`,
        [
          `The router a device sends traffic to when the destination is on another network`,
          `The fastest switch on the network`,
          `The device that hands out IP addresses`,
          `The first host that was switched on`,
        ],
        `Hosts don't need to know the way to far-away networks; they hand anything that isn't local to their default gateway.`,
      ],
    ],
  },
  {
    t: "MAC addresses: the name tag",
    h: `<p>Besides its IP address, every network card has a MAC address set at the factory. It is 12 hexadecimal digits (0-9 and a-f), written like <code>0050.79a1.0011</code>.</p>
<div class="ana"><b>Analogy</b>The IP address is where you live: it changes if you move to a different network. The MAC address is the name tag on the device: it stays with the hardware.</div>
<ul><li>Switches deliver data using MAC addresses.</li><li>MAC addresses only matter on the local link, one hop at a time.</li><li>IP addresses get data across networks, from start to finish.</li></ul>`,
    q: [
      [
        0,
        `Which address does a switch use to deliver frames?`,
        [`The MAC address`, `The IP address`, `The subnet mask`, `The default gateway`],
        `Switches work at Layer 2 and only look at MAC addresses.`,
      ],
      [
        0,
        `A ping travels from PC1 through two routers to PC3. Which address stays the same the whole way?`,
        [
          `The destination IP address`,
          `The destination MAC address`,
          `The source MAC address`,
          `None of them`,
        ],
        `IP addresses are end to end. MAC addresses are rewritten at every router, one link at a time.`,
      ],
    ],
  },
  {
    t: "Switches: the mailroom",
    h: `<p>A switch connects devices on the same local network (LAN). Each device plugs into a port on the switch, with names like Fa0/1 or Gi0/1.</p>
<p>For each frame that comes in, the switch:</p>
<ul><li>writes down the sender's MAC address and the port it arrived on (this list is the MAC address table)</li><li>sends the frame out one port if it already knows where the destination is</li><li>otherwise, or if the frame is a broadcast, copies it out every other port. This is called flooding.</li></ul>`,
    viz: "mactable",
    h2: `<div class="ana"><b>Analogy</b>A new mailroom clerk. The first time a letter comes for someone, they walk it to every desk. After that they remember where each person sits and go straight there.</div>`,
    go: ["packet", "Watch a switch learn in 3D", "fresh"],
    q: [
      [
        0,
        `A switch receives a frame for a MAC address it has never seen. What does it do?`,
        [
          `Floods it out every other port in that VLAN`,
          `Drops it`,
          `Sends it back to the sender`,
          `Asks the router`,
        ],
        `Unknown destination means flood. Once the destination replies, the switch learns its port and stops flooding.`,
      ],
      [
        0,
        `Where does a switch learn MAC addresses from?`,
        [
          `The source MAC of frames it receives`,
          `The destination MAC of frames it receives`,
          `The router's routing table`,
          `A list an admin types in`,
        ],
        `Every incoming frame tells the switch "this sender lives on this port".`,
      ],
    ],
  },
  {
    t: "Routers: the post office",
    h: `<p>A router connects different networks. Each router interface sits in a different network and has its own IP address and MAC address.</p>
<ul><li>The router reads the destination IP and checks its routing table: its map of every network it knows.</li><li>It picks the best matching route and sends the packet out the right interface.</li><li>It lowers the TTL by 1 at every hop, so a lost packet can't circle forever.</li><li>It does not pass broadcasts on: a shout stays on its own street.</li></ul>
<div class="ana"><b>Analogy</b>Your default gateway is the post office counter on your street. You don't need to know the way to another town; you hand the letter over the counter and the postal system works out the rest.</div>`,
    go: ["packet", "Look inside a router in 3D"],
    q: [
      [
        0,
        `What does a router look at to decide where to send a packet?`,
        [
          `The destination IP address, checked against its routing table`,
          `The source MAC address`,
          `The port the packet came in on`,
          `The size of the packet`,
        ],
        `Routers work at Layer 3: the destination IP plus the routing table decides the way out.`,
      ],
      [
        0,
        `What happens to a packet's TTL at each router?`,
        [`It goes down by 1`, `It goes up by 1`, `It resets to 128`, `Nothing`],
        `TTL (time to live) drops by one per router. At zero the packet is thrown away, which stops endless loops.`,
      ],
    ],
  },
  {
    t: "ARP: shouting for a name tag",
    h: `<p>To build a frame, a device needs the destination's MAC address, but usually it only knows the IP address. ARP (Address Resolution Protocol) finds the missing MAC.</p>`,
    viz: "arp",
    h2: `<ul><li>The device broadcasts: "Who has 192.168.10.1? Tell 192.168.10.11."</li><li>Every device on the local network hears it. Only the owner of that IP answers, directly, with its MAC.</li><li>The asker saves the answer in its ARP cache, so next time it doesn't need to ask.</li></ul>
<div class="ana"><b>Analogy</b>Shouting "Who's Sam?" across an office. Sam waves back, and next time you walk straight to Sam's desk.</div>
<p>If the destination is on another network, the host ARPs for its default gateway, not for the far-away host. Expect this on the exam.</p>`,
    go: ["packet", "Watch the amber ARP packets", "fresh"],
    q: [
      [
        0,
        `PC1 (192.168.10.11/24) wants to reach 192.168.20.13. Whose MAC address does it ARP for?`,
        [
          `Its default gateway's (192.168.10.1)`,
          `192.168.20.13's`,
          `The switch's`,
          `Nobody's: it broadcasts the ping itself`,
        ],
        `The destination is on another network, so the frame goes to the gateway. PC1 needs the gateway's MAC, not the far host's.`,
      ],
      [
        0,
        `Where does a device keep the ARP answers it learns?`,
        [`In its ARP cache`, `In the switch's MAC address table`, `In the routing table`, `In DNS`],
        `The ARP cache maps IP addresses to MAC addresses. On Windows you can see it with arp -a.`,
      ],
    ],
  },
  {
    t: "Envelopes inside envelopes",
    h: `<p>Data travels wrapped in layers. Adding each layer is called encapsulation.</p>`,
    viz: "encap",
    h2: `<ul><li>The <b>packet</b> (Layer 3) carries the source and destination IP. It stays the same from start to finish.</li><li>The <b>frame</b> (Layer 2) carries the source and destination MAC. It is only good for the current link.</li><li>At every router the old frame is thrown away and a new one is built for the next link.</li></ul>
<div class="ana"><b>Analogy</b>The letter inside is addressed to your friend across the country. The shipping label on the outside box is replaced at every depot along the way.</div>
<p>The OSI model names these layers. For CCNA, know at least: Layer 1 = cables and signals; Layer 2 = frames, MAC addresses, switches; Layer 3 = packets, IP addresses, routers; Layer 4 = TCP and UDP.</p>`,
    q: [
      [
        0,
        `Which addresses change at every router hop?`,
        [
          `The source and destination MAC addresses`,
          `The source and destination IP addresses`,
          `All four addresses`,
          `None of them`,
        ],
        `The frame (with the MACs) is rebuilt for each link. The packet's IP addresses stay the same.`,
      ],
      [
        0,
        `At which OSI layer do routers make their forwarding decisions?`,
        [`Layer 3 (network)`, `Layer 1 (physical)`, `Layer 2 (data link)`, `Layer 7 (application)`],
        `Routers use IP addresses, which are Layer 3. Switches use MAC addresses at Layer 2.`,
      ],
    ],
  },
  {
    t: "One ping, start to finish",
    h: `<p>Here is everything so far in one trip. PC1 (192.168.10.11) pings PC3 (192.168.20.13), two networks away.</p>
<ol class="trip"><li>PC1 compares networks: PC3 is on another street, so the ping goes to the default gateway, R1.</li><li>PC1 doesn't know R1's MAC, so it broadcasts an ARP request. The switch floods it, and R1 answers.</li><li>PC1 sends the ping in a frame addressed to R1's MAC. The switch forwards it straight to R1.</li><li>R1 checks its routing table, lowers the TTL, and builds a new frame toward R2 (using ARP first if it needs to).</li><li>R2 does the same toward PC3, and PC3 gets the ping.</li><li>PC3 replies. The reply goes back the same way, and this time nobody needs ARP because everyone remembers.</li></ol>`,
    go: ["packet", "Walk through it in 3D", "fresh"],
    q: [
      [
        0,
        `You ping the same host a second time. Why are there fewer steps?`,
        [
          `The ARP caches and MAC address tables already have the answers`,
          `The routers skip the routing table`,
          `The TTL is higher`,
          `Pings always take a shortcut the second time`,
        ],
        `The first ping fills in every ARP cache and MAC table on the path. The second ping just uses them.`,
      ],
    ],
  },
  {
    t: "VLANs: separate floors",
    h: `<p>A VLAN (virtual LAN) splits one switch into separate networks. Ports in VLAN 10 can't hear ports in VLAN 20, even on the same switch.</p>`,
    viz: "vlan",
    h2: `<ul><li>Each VLAN is its own broadcast area: its own street.</li><li>Traffic between VLANs has to go through a router (or a Layer 3 switch).</li><li>A trunk link carries many VLANs between switches, tagging each frame with its VLAN number (802.1Q).</li></ul>
<div class="ana"><b>Analogy</b>An office building where each floor has its own mailroom. An announcement on floor 10 isn't heard on floor 20.</div>`,
    go: ["packet", "Try the troubleshooting challenge", "chal"],
    q: [
      [
        0,
        `Two PCs plug into the same switch but are in different VLANs. Can they talk without a router?`,
        [
          `No: different VLANs are different networks`,
          `Yes: they share a switch`,
          `Yes, if they use the same gateway`,
          `Only with a crossover cable`,
        ],
        `A VLAN is a separate network, so traffic between VLANs must be routed.`,
      ],
      [
        0,
        `What kind of link carries traffic for many VLANs between two switches?`,
        [`A trunk`, `An access link`, `A console cable`, `A loopback`],
        `Trunks tag each frame with its VLAN number (802.1Q). An access port belongs to one VLAN only.`,
      ],
    ],
  },
  {
    t: "Binary: eight light switches",
    h: `<p>Each octet of an IP address is stored as 8 bits. Picture 8 light switches, each worth a fixed amount: 128, 64, 32, 16, 8, 4, 2, 1. Turn some on and add up their values.</p>`,
    viz: "binary",
    h2: `<ul><li><code>11000000</code> = 128 + 64 = 192.</li><li>All eight on = 255, the biggest an octet can be.</li><li>A /24 mask is 24 ones then 8 zeros: 255.255.255.0. A /26 mask turns on two more bits in the last octet (128 + 64 = 192), so it is 255.255.255.192.</li></ul>
<div class="ana"><b>Note</b>Subnetting is just this: deciding how many bits are the network part and how many are left over for hosts.</div>`,
    go: ["subnet", "Practise subnetting"],
    q: [
      [0, `What is 11100000 in decimal?`, [`224`, `192`, `240`, `112`], `128 + 64 + 32 = 224.`],
      [
        0,
        `How many bits are in an IPv4 address?`,
        [`32`, `8`, `24`, `128`],
        `Four octets of 8 bits each. (IPv6 addresses are 128 bits.)`,
      ],
    ],
  },
  {
    t: "Spanning tree: stopping loops",
    h: `<p>Companies connect switches with extra cables so that one broken cable doesn't take the network down. But a loop is dangerous: a broadcast would go round and round forever, copying itself until the network grinds to a halt. That is called a broadcast storm.</p>
<ul><li>Spanning tree (STP) breaks every loop by blocking just enough ports.</li><li>The switches elect one root bridge: the one with the lowest bridge ID.</li><li>Every other switch keeps its cheapest path toward the root (its root port).</li><li>Ports that would complete a loop block, and stay ready as backups.</li></ul>
<div class="ana"><b>Analogy</b>Closing a few roads so traffic can't drive in circles, while keeping them ready to reopen if a main road breaks.</div>`,
    go: ["stp", "Solve a spanning-tree election"],
    q: [
      [
        0,
        `Why does spanning tree block some switch ports?`,
        [
          `To stop loops that would cause broadcast storms`,
          `To save electricity`,
          `To slow down attackers`,
          `To force traffic through the router`,
        ],
        `Extra links create loops. STP blocks just enough ports to leave one loop-free path, keeping the rest as backups.`,
      ],
      [
        0,
        `Which switch becomes the root bridge?`,
        [
          `The one with the lowest bridge ID`,
          `The one with the most ports`,
          `The newest switch`,
          `The one closest to the router`,
        ],
        `Lowest priority wins; if priorities tie, the lowest MAC address wins.`,
      ],
    ],
  },
];
for (const L of LESSONS) {
  L.qi = [];
  for (const q of L.q) {
    L.qi.push(BANK.length);
    BANK.push(q);
  }
}
const VIZ = {
  chain: (el) => {
    el.innerHTML = `<div class="chain">${[
      ["PC1", "host"],
      ["SW1", "switch"],
      ["R1", "router"],
      ["R2", "router"],
      ["SW2", "switch"],
      ["PC3", "host"],
    ]
      .map(
        ([n, t], i) =>
          `${i ? '<span class="ln"></span>' : ""}<span class="dv ${t}"><b>${n}</b><small>${t}</small></span>`,
      )
      .join(
        "",
      )}</div><p class="vcap">Two local networks (one on each side), joined by two routers. This is the network you'll explore in the Packet walk.</p>`;
  },
  ipsplit: (el) => {
    el.innerHTML = `<div class="ips"><div><span class="nw">192.168.10</span><span class="hs">.11</span><small>PC1</small></div><div><span class="nw">192.168.10</span><span class="hs">.12</span><small>PC2: same street</small></div><div><span class="nw alt">192.168.20</span><span class="hs">.13</span><small>PC3: a different street</small></div></div><p class="vcap"><span class="key nw">Blue: network part (the street)</span><span class="key hs">Orange: host part (the house number)</span></p>`;
  },
  mask: (el) => {
    let p = 24;
    const ip = [172, 16, 45, 130];
    const draw = () => {
      el.innerHTML = `<div class="row" role="group" aria-label="Choose a mask">${[8, 16, 24].map((x) => `<button type="button" class="btn${x === p ? " pri" : ""}" data-p="${x}" aria-pressed="${x === p}">/${x}</button>`).join("")}</div><div class="ips" style="margin-top:12px"><div>${ip.map((o, i) => `<span class="${i < p / 8 ? "nw" : "hs"}">${i ? "." : ""}${o}</span>`).join("")}</div></div><p class="vcap">/${p} = ${n2ip(maskN(p))}. Blue is the network (street), orange is the host (house number).</p>`;
      el.querySelectorAll("[data-p]").forEach(
        (b) =>
          (b.onclick = () => {
            p = +b.dataset.p;
            draw();
            el.querySelector(`[data-p="${p}"]`).focus();
          }),
      );
    };
    draw();
  },
  mactable: (el) => {
    el.innerHTML = `<div class="tbw"><table class="tb"><tr><th>Mac Address</th><th>Port</th><th>Learned when</th></tr><tr><td>0050.79a1.0011</td><td>Fa0/1</td><td style="white-space:normal">PC1 sent its first frame</td></tr><tr><td>aabb.cc00.0100</td><td>Gi0/1</td><td style="white-space:normal">R1 replied</td></tr></table></div><p class="vcap">SW1's table after PC1 and R1 have each sent one frame. PC2 isn't listed yet because it hasn't sent anything.</p>`;
  },
  arp: (el) => {
    el.innerHTML = `<ol class="seq"><li><b>1. PC1, to everyone</b><span>"Who has 192.168.10.1? Tell 192.168.10.11."</span><small>Broadcast to ffff.ffff.ffff</small></li><li><b>2. R1, to PC1 only</b><span>"192.168.10.1 is at aabb.cc00.0100."</span><small>Reply to one device</small></li><li><b>3. PC1 remembers</b><span>192.168.10.1 = aabb.cc00.0100</span><small>Saved in its ARP cache</small></li></ol>`;
  },
  encap: (el) => {
    el.innerHTML = `<div class="env"><span class="elab">Frame (Layer 2): destination MAC, source MAC, type</span><div class="env p"><span class="elab">Packet (Layer 3): source IP, destination IP, TTL</span><div class="env d">Data: the ping itself</div></div><span class="elab">End of frame: error check (FCS)</span></div><p class="vcap">The outer frame is replaced at every router. The packet inside travels unchanged, except that its TTL drops by 1 at each router.</p>`;
  },
  vlan: (el) => {
    const ports = [10, 10, 10, 20, 20, 20, 10, 20];
    el.innerHTML = `<div class="vsw">${ports.map((v, i) => `<span class="vp v${v}"><b>${i + 1}</b><small>VLAN ${v}</small></span>`).join("")}</div><p class="vcap">One switch, two networks. Ports 1-3 and 7 (VLAN 10) only hear each other; ports 4-6 and 8 (VLAN 20) only hear each other.</p>`;
  },
  binary: (el) => {
    const bits = [0, 0, 0, 0, 0, 0, 0, 0];
    let target = rnd([192, 224, 10, 168, 255, 172, 100, 240, 128, 252]);
    const draw = () => {
      const v = bits.reduce((a, b, i) => a + b * (128 >> i), 0),
        hit = v === target;
      el.innerHTML = `<div class="bin">${bits.map((b, i) => `<button type="button" class="bit${b ? " on" : ""}" data-i="${i}" aria-pressed="${b ? "true" : "false"}" aria-label="Bit worth ${128 >> i}"><b>${b}</b><small>${128 >> i}</small></button>`).join("")}</div><p class="binv">${bits.join("")} = ${v}</p><p class="bint">Challenge: switch bits on and off to make <b>${target}</b>. ${hit ? '<span class="ok">Got it.</span> <button type="button" class="btn ghost" id="bnew">Another number</button>' : ""}</p>`;
      el.querySelectorAll(".bit").forEach(
        (b) =>
          (b.onclick = () => {
            const i = +b.dataset.i;
            bits[i] ^= 1;
            draw();
            el.querySelector(`.bit[data-i="${i}"]`).focus();
          }),
      );
      const nb = el.querySelector("#bnew");
      if (nb)
        nb.onclick = () => {
          let t;
          do t = ri(1, 255);
          while (t === target);
          target = t;
          draw();
        };
    };
    draw();
  },
};
const LES = { cur: null };
if (!SAVE.les || typeof SAVE.les !== "object") SAVE.les = {};
function lsList() {
  const done = LESSONS.filter((_, i) => SAVE.les[i]).length;
  $("#ls-prog").textContent = `${done} of ${LESSONS.length} lessons done`;
  $("#ls-list").innerHTML = LESSONS.map(
    (L, i) =>
      `<button type="button" data-i="${i}" class="${i === LES.cur ? "cur" : ""}${SAVE.les[i] ? " done" : ""}"${i === LES.cur ? ' aria-current="step"' : ""}><span class="n">${i + 1}</span><span class="t">${L.t}</span></button>`,
  ).join("");
  $("#ls-list")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => showLesson(+b.dataset.i, true)));
  const cur = $("#ls-list .cur");
  if (cur && innerWidth <= 900) cur.scrollIntoView({ block: "nearest", inline: "center" });
}
function showLesson(i, scroll) {
  LES.cur = i;
  const L = LESSONS[i],
    last = i === LESSONS.length - 1,
    B = $("#ls-body");
  B.innerHTML = `<p class="lnum">Lesson ${i + 1} of ${LESSONS.length}</p><h3>${L.t}</h3>${L.h}${L.viz ? '<div class="viz" id="ls-viz"></div>' : ""}${L.h2 || ""}<div class="checks"><h4>Quick check</h4>${L.q.map((q, k) => `<div class="qc" data-k="${k}"><p>${esc(q[1])}</p><div class="opts"></div><div class="fbx"></div></div>`).join("")}</div><div class="row lnav">${L.go ? `<button type="button" class="btn" id="ls-go">${L.go[1]}</button>` : ""}${last ? '<button type="button" class="btn pri" id="ls-drill">Practise with Foundations questions</button>' : `<button type="button" class="btn pri" id="ls-next">Next: ${LESSONS[i + 1].t}</button>`}</div>`;
  glNode(B);
  if (L.viz) VIZ[L.viz]($("#ls-viz"));
  lessonQuiz(B, L, i);
  if (L.go) $("#ls-go").onclick = () => goLab(L.go[0], L.go[2]);
  if (last)
    $("#ls-drill").onclick = () => {
      DR.d = 0;
      location.hash = "#drill";
      setTimeout(() => {
        drBars();
        drNext();
      }, 60);
    };
  else $("#ls-next").onclick = () => showLesson(i + 1, true);
  lsList();
  if (scroll) $("#v-learn").scrollIntoView({ block: "start" });
}
function lessonQuiz(B, L, i) {
  let n = 0;
  L.q.forEach((q, k) => {
    const d = B.querySelector(`.qc[data-k="${k}"]`),
      o = d.querySelector(".opts");
    o.innerHTML = shuffle(q[2].map((_, j) => j))
      .map((j) => `<button type="button" class="opt" data-j="${j}">${esc(q[2][j])}</button>`)
      .join("");
    o.querySelectorAll(".opt").forEach(
      (b) =>
        (b.onclick = () => {
          const j = +b.dataset.j,
            ok = j === 0;
          o.querySelectorAll(".opt").forEach((x) => {
            x.disabled = true;
            const y = +x.dataset.j;
            if (y === 0) x.classList.add("ok");
            else if (y === j) x.classList.add("bad");
          });
          d.querySelector(".fbx").innerHTML =
            `<p class="fb ${ok ? "ok" : "bad"}"><b>${ok ? "Right." : "Not quite."}</b> ${gl(q[3])}</p>`;
          const s = SAVE.dom[0] || (SAVE.dom[0] = { c: 0, n: 0 });
          s.n++;
          if (ok) s.c++;
          const id = L.qi[k];
          if (!ok) SAVE.miss[id] = (SAVE.miss[id] || 0) + 1;
          if (++n === L.q.length) {
            SAVE.les[i] = 1;
            lsList();
          }
          persist();
        }),
    );
  });
}
function goLab(v, act) {
  location.hash = "#" + v;
  setTimeout(() => {
    if (v !== "packet") return;
    if (act === "fresh") {
      PK.cfg = clone(PK_BASE);
      PK.fault = null;
      $("#pk-chal").hidden = true;
      PK.st = fresh();
      PK.run = null;
      $("#pk-src").value = "PC1";
      $("#pk-dst").value = "PC3";
      startPing();
    } else if (act === "chal") challenge();
  }, 60);
}
function renderGloss() {
  const f = ($("#gl-f").value || "").trim().toLowerCase(),
    ks = Object.keys(GLOSS)
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
      .filter((k) => !f || k.toLowerCase().includes(f) || GLOSS[k].toLowerCase().includes(f));
  $("#gl-list").innerHTML = ks.length
    ? ks.map((k) => `<div><dt>${esc(k)}</dt><dd>${esc(GLOSS[k])}</dd></div>`).join("")
    : '<p class="mute">No terms match.</p>';
}
function initLearn() {
  let i = LESSONS.findIndex((_, k) => !SAVE.les[k]);
  if (i < 0) i = 0;
  showLesson(i, false);
  renderGloss();
}
$("#gl-f").addEventListener("input", renderGloss);
