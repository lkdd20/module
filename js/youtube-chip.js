// YouTube 顶部标签自定义 (测试版): 隐藏/显示 + 自定义文字
// 通用 protobuf 树处理: 找到含 首页/订阅/音乐/直播/播客/更多 的重复条目组后增删/改名
const LABELS = { home: "首页", subs: "订阅", music: "音乐", live: "直播", podcast: "播客", more: "更多" };
const enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true });

function readVarint(b, p) {
  let v = 0n, s = 0n;
  while (p < b.length) {
    const c = b[p++];
    v |= BigInt(c & 0x7f) << s;
    if (!(c & 0x80)) return [v, p];
    s += 7n;
    if (s > 70n) throw 0;
  }
  throw 0;
}
function writeVarint(v) {
  const out = [];
  v = BigInt(v);
  do { let c = Number(v & 0x7fn); v >>= 7n; if (v) c |= 0x80; out.push(c); } while (v);
  return out;
}
function parse(b) {
  const fields = [];
  let p = 0;
  while (p < b.length) {
    const [tag, p1] = readVarint(b, p); p = p1;
    const num = Number(tag >> 3n), wire = Number(tag & 7n);
    if (num <= 0 || num > 536870911) throw 0;
    if (wire === 0) { const [v, p2] = readVarint(b, p); p = p2; fields.push({ num, wire, varint: v }); }
    else if (wire === 2) {
      const [len, p2] = readVarint(b, p); p = p2;
      if (len > BigInt(b.length - p)) throw 0;
      const data = b.slice(p, p + Number(len)); p += Number(len);
      fields.push({ num, wire, data, children: tryParse(data) });
    } else if (wire === 1) { if (p + 8 > b.length) throw 0; fields.push({ num, wire, data: b.slice(p, p + 8) }); p += 8; }
    else if (wire === 5) { if (p + 4 > b.length) throw 0; fields.push({ num, wire, data: b.slice(p, p + 4) }); p += 4; }
    else throw 0;
  }
  return fields;
}
function tryParse(data) {
  if (!data.length || data.length > 1048576) return null;
  try { const f = parse(data); return f.length ? f : null; } catch (e) { return null; }
}
function encode(fields) {
  const parts = [];
  for (const f of fields) {
    parts.push(...writeVarint((BigInt(f.num) << 3n) | BigInt(f.wire)));
    if (f.wire === 0) parts.push(...writeVarint(f.varint));
    else if (f.wire === 2) {
      const data = f.children ? encode(f.children) : f.data;
      parts.push(...writeVarint(data.length), ...data);
    } else parts.push(...f.data);
  }
  return Uint8Array.from(parts);
}
function findLabel(fields, depth) {
  for (const f of fields) {
    if (f.wire !== 2) continue;
    try {
      const s = dec.decode(f.data);
      for (const k in LABELS) if (s === LABELS[k]) return { field: f, key: k };
      if (/FEwhat_to_watch/.test(s)) return { field: f, key: "home", byId: true };
      if (/FEsubscriptions/.test(s)) return { field: f, key: "subs", byId: true };
    } catch (e) {}
    if (f.children && depth < 5) { const r = findLabel(f.children, depth + 1); if (r) return r; }
  }
  return null;
}
function findTitle(fields, depth) {
  for (const f of fields) {
    if (f.wire !== 2) continue;
    try {
      const s = dec.decode(f.data);
      if (s.length >= 1 && s.length <= 24 && !/FE|http|^[A-Za-z0-9_\-]{16,}$/.test(s) && !f.children)
        return f;
    } catch (e) {}
    if (f.children && depth < 5) { const r = findTitle(f.children, depth + 1); if (r) return r; }
  }
  return null;
}
let changed = false;
function process(fields, opts, depth) {
  if (depth > 12) return fields;
  const groups = {};
  fields.forEach((f, i) => {
    if (f.wire === 2 && f.children && f.data.length <= 65536) {
      const hit = findLabel(f.children, 0);
      if (hit) (groups[f.num] = groups[f.num] || []).push({ i, key: hit.key, labelField: hit.field, byId: hit.byId });
    }
  });
  const drop = new Set();
  for (const num in groups) {
    const g = groups[num];
    const keys = new Set(g.map((x) => x.key));
    if (keys.size < 2) continue; // 首页可能被单独置顶成小组, 2 个同组也处理
    for (const item of g) {
      const o = opts[item.key] || {};
      if (o.hide === true) { drop.add(item.i); changed = true; }
      else if (o.text && o.text !== LABELS[item.key]) {
        const target = item.byId ? findTitle(fields[item.i].children, 0) : item.labelField;
        if (target) {
          target.data = enc.encode(o.text);
          target.children = null;
          changed = true;
        }
      }
    }
  }
  const out = [];
  fields.forEach((f, i) => {
    if (drop.has(i)) return;
    if (f.wire === 2 && f.children) f.children = process(f.children, opts, depth + 1);
    out.push(f);
  });
  return out;
}
try {
  const opts = typeof $argument === "string" && !$argument.includes("{{{") ? JSON.parse($argument) : {};
  const body = $response.body;
  if (!body || !body.length) $done({});
  else {
    const fields = parse(body instanceof Uint8Array ? body : new Uint8Array(body));
    const out = process(fields, opts, 0);
    $done(changed ? { body: encode(out) } : {});
  }
} catch (e) {
  console.log("yt-chip: " + e);
  $done({});
}
