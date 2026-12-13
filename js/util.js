// Small helpers, saved progress and IPv4 math.

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const KEY = "ccna3dlab.v1";
let SAVE = { dom: {}, miss: {}, best: 0, stp: [0, 0] };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || "null");
  if (s && typeof s === "object") SAVE = Object.assign(SAVE, s);
} catch (e) {}
const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(SAVE));
  } catch (e) {}
};

// IPv4 helpers
const ip2n = (s) => s.split(".").reduce((a, o) => a * 256 + +o, 0);
const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
const maskN = (p) => (p ? (0xffffffff << (32 - p)) >>> 0 : 0);
const netN = (ip, p) => (ip2n(ip) & maskN(p)) >>> 0;
const inNet = (ip, net, p) => netN(ip, p) === ip2n(net);
const validIP = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split(".").every((o) => +o <= 255);
