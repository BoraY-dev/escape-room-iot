// Obecný generátor UuBml.Draw.Diagram: bloky s textem a spojnice mezi nimi.
// Struktura prvků odpovídá diagramu ze zadání (Block, Connector, sockety po 8 px).
import crypto from "node:crypto";

const STEP = 8;
const snap = (v) => Math.round(v / STEP) * STEP;
const snapUp = (v) => Math.ceil(v / STEP) * STEP;
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// zalomí text do řádků nejvýš `max` znaků
export function wrap(text, max = 34) {
  const out = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      if (line && (line + " " + word).length > max) { out.push(line); line = word; } else line = line ? line + " " + word : word;
    }
    out.push(line);
  }
  return out;
}

// nodes: [{ key, title, lines: [], x, y, w? }]; edges: [{ from, to, label?, arrow = true, fromSide?, toSide? }]
export function buildDiagram(nodes, edges) {
  const used = new Set();
  const rid = () => { let id; do id = crypto.randomBytes(4).toString("hex"); while (used.has(id)); used.add(id); return id; };
  const elements = {}, blocks = {}, connectors = [];

  for (const n of nodes) {
    const lines = n.lines ?? [];
    const longest = Math.max(n.title.length, ...lines.map((l) => l.length));
    const w = snapUp(n.w ?? Math.max(144, longest * 7 + 24));
    const h = snapUp(n.h ?? Math.max(48, (1 + lines.length) * 17 + 20));   // n.h = pevná výška (zarovnání v řadě)
    const x = snap(n.x), y = snap(n.y);
    const id = rid();
    const text = `<uu5string/><div><strong>${escHtml(n.title)}</strong></div>` + lines.map((l) => `<div>${escHtml(l)}</div>`).join("");
    blocks[n.key] = elements[id] = {
      id, elementType: "Block", searchKey: "", size: { width: w, height: h }, position: { x, y }, importance: "normal",
      text, textLocation: "top",
      topSocketList: Array.from({ length: w / STEP + 1 }, rid), bottomSocketList: Array.from({ length: w / STEP + 1 }, rid),
      leftSocketList: Array.from({ length: h / STEP - 1 }, rid), rightSocketList: Array.from({ length: h / STEP - 1 }, rid),
      anchorPositionMap: Object.fromEntries(["topLeft", "topMiddle", "topRight", "right", "bottomRight", "bottomMiddle", "bottomLeft", "left"].map((k) => [k, rid()])),
      pluggedSocketsMap: {},
    };
  }

  const center = (b) => ({ x: b.position.x + b.size.width / 2, y: b.position.y + b.size.height / 2 });
  // strana bloku natočená k druhému bloku
  const pickSide = (a, b) => {
    const ca = center(a), cb = center(b), dx = cb.x - ca.x, dy = cb.y - ca.y;
    const horizontal = Math.abs(dx) > (a.size.width + b.size.width) / 2 && Math.abs(dx) >= Math.abs(dy) * 0.6;
    return horizontal ? (dx > 0 ? "right" : "left") : (dy > 0 ? "bottom" : "top");
  };
  // socket na straně co nejblíž směru k cílovému bodu
  const socket = (b, side, toward) => {
    const { x, y } = b.position, { width: w, height: h } = b.size;
    if (side === "top" || side === "bottom") {
      const list = side === "top" ? b.topSocketList : b.bottomSocketList;
      const i = Math.min(list.length - 2, Math.max(1, Math.round((toward.x - x) / STEP)));
      return { id: list[i], pos: { x: x + i * STEP, y: side === "top" ? y : y + h } };
    }
    const list = side === "left" ? b.leftSocketList : b.rightSocketList;
    const i = Math.min(list.length - 1, Math.max(0, Math.round((toward.y - y) / STEP) - 1));
    return { id: list[i], pos: { x: side === "left" ? x : x + w, y: y + (i + 1) * STEP } };
  };

  for (const e of edges) {
    const a = blocks[e.from], b = blocks[e.to];
    if (!a || !b) throw new Error(`neznámý blok ve spojnici ${e.from} -> ${e.to}`);
    const sa = e.fromSide ?? pickSide(a, b), sb = e.toSide ?? pickSide(b, a);
    // bloky se překrývají ve směru kolmém na spoj → oba konce do středu společného rozsahu (rovná čára)
    let ta = center(b), tb = center(a);
    const horiz = (s) => s === "left" || s === "right";
    if (horiz(sa) && horiz(sb)) {
      const lo = Math.max(a.position.y, b.position.y), hi = Math.min(a.position.y + a.size.height, b.position.y + b.size.height);
      if (hi - lo >= 2 * STEP) { const y = snap((lo + hi) / 2); ta = { ...ta, y }; tb = { ...tb, y }; }
    } else if (!horiz(sa) && !horiz(sb)) {
      const lo = Math.max(a.position.x, b.position.x), hi = Math.min(a.position.x + a.size.width, b.position.x + b.size.width);
      if (hi - lo >= 2 * STEP) { const x = snap((lo + hi) / 2); ta = { ...ta, x }; tb = { ...tb, x }; }
    }
    const pa = socket(a, sa, ta), pb = socket(b, sb, tb);
    const c = rid(), p1 = rid(), p2 = rid(), arrow = e.arrow !== false;
    elements[c] = {
      id: c, elementType: "Connector", searchKey: "",
      plugMap: {
        [p1]: { id: p1, position: pa.pos, elementId: a.id, socketId: pa.id },
        [p2]: { id: p2, position: pb.pos, elementId: b.id, socketId: pb.id },
      },
      socketMap: {}, middlePointList: [], importance: "normal", lineStyle: e.dashed ? "dashed" : "solid",
      relationType: "general",
      startPoint: { pointType: "Plug", id: p1, pointer: null },
      endPoint: { pointType: "Plug", id: p2, pointer: arrow ? "general" : null },
      label: e.label ?? null, labelPosition: e.label ? 0 : null,
    };
    (a.pluggedSocketsMap[pa.id] ??= []).push({ elementId: c, plugId: p1 });
    (b.pluggedSocketsMap[pb.id] ??= []).push({ elementId: c, plugId: p2 });
    connectors.push(c);
  }

  const all = Object.values(blocks);
  const width = snapUp(Math.max(...all.map((b) => b.position.x + b.size.width)) + 40);
  const height = snapUp(Math.max(...all.map((b) => b.position.y + b.size.height)) + 40);
  return {
    id: crypto.randomBytes(16).toString("hex"),
    size: { width, height },
    editMode: { frameVisible: true, gridVisible: true, socketsVisible: false, plugsVisible: false, anchorsVisible: false, consoleVisible: false },
    presentationMode: { frameVisible: false, gridVisible: false, socketsVisible: false, plugsVisible: false, anchorsVisible: false, descriptionVisible: true },
    elementMap: elements,
    elementZOrderList: [...all.map((b) => b.id), ...connectors],
    underConstruction: false,
  };
}

// sekvenční diagram (Mermaid) -> svislý sled očíslovaných kroků
export function sequenceDiagram(lines) {
  const alias = {}, steps = [];
  for (const l of lines) {
    const p = /^\s*(?:participant|actor)\s+(\w+)\s+as\s+(.+)$/.exec(l);
    if (p) { alias[p[1]] = p[2].trim(); continue; }
    const n = /^\s*Note over [\w,]+:\s*(.+)$/.exec(l);
    if (n) { steps.push({ title: "Poznámka", text: n[1] }); continue; }
    const m = /^\s*(\w+)\s*(-->>|->>|--x|-x|-->|->)\s*(\w+)\s*:\s*(.+)$/.exec(l);
    if (!m) continue;
    const [, a, arrow, b, text] = m, A = alias[a] ?? a, B = alias[b] ?? b;
    steps.push({ title: a === b ? A : `${A} → ${B}`, text: text + (arrow.includes("x") ? " (nedoručeno)" : "") });
  }
  let num = 0, y = 24;
  const nodes = steps.map((s, i) => {
    const title = s.title === "Poznámka" ? "Poznámka" : `${++num}. ${s.title}`;
    const node = { key: "s" + i, title, lines: wrap(s.text, 60), x: 40, y, w: 480 };
    y += (1 + node.lines.length) * 17 + 20 + 40;
    return node;
  });
  const edges = nodes.slice(1).map((n, i) => ({ from: nodes[i].key, to: n.key, fromSide: "bottom", toSide: "top" }));
  return buildDiagram(nodes, edges);
}
