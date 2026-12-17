// 產生「大宗資材價格自動更新」PPT（與動畫簡報同架構；每一句配音 = 一次點擊動畫）
// 用法：NODE_PATH=<含 pptxgenjs、jszip 的 node_modules> node _產生PPT.js <輸出.pptx> <apply_theme.js 路徑>
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');
const JSZip = require('jszip');

const OUT = process.argv[2];
const { applyTheme } = require(process.argv[3]);
const IMG = path.join(__dirname, '..', '動畫簡報', 'img');
const SCRIPT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '動畫簡報', 'index.html'), 'utf8')
  .match(/<script id="script" type="application\/json">([\s\S]*?)<\/script>/)[1]);

const FONT = 'Microsoft JhengHei';
const THEME = {
  name: 'PCC 大宗資材', headFontFace: FONT, bodyFontFace: FONT,
  colors: { dk1: '101418', lt1: 'FFFFFF', dk2: '3F4851', lt2: 'E3E7EB', accent1: 'FFD84A', accent2: '6B7580',
    accent3: 'D7DCE1', accent4: '1F1F1F', accent5: '8A949E', accent6: 'F3F5F7', hlink: '3F4851', folHlink: '6B7580' },
};
const INK = '101418', MUTE = '3F4851', ZONE = 'E3E7EB', CHIP = 'D7DCE1', KEY = 'FFD84A', CODE = '6B7580', TERM = '1F1F1F', RUNBG = '0C0C0C', PHB = '8A949E', PHF = 'F3F5F7';

const P = px => px / 144;            // 1920×1080 px → 13.333×7.5 in
const PT = px => px / 2;              // 字級：1px = 0.5pt

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = '大宗資材價格自動更新';

pres.defineSlideMaster({ title: 'COVER', background: { color: 'FFFFFF' }, objects: [] });
pres.defineSlideMaster({
  title: 'TITLE_ONLY', background: { color: 'FFFFFF' },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: P(80), y: P(52), w: P(1500), h: P(84), fontSize: 28, bold: true, color: INK, align: 'left', valign: 'middle', margin: 0 }, text: '' } }],
});
pres.defineSlideMaster({
  title: 'TITLE_NUM', background: { color: 'FFFFFF' },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: P(178), y: P(52), w: P(1400), h: P(84), fontSize: 28, bold: true, color: INK, align: 'left', valign: 'middle', margin: 0 }, text: '' } }],
});

// ---------- 小工具 ----------
let cur, uid = 0;
const nm = s => `${s}_${++uid}`;
function T(text, x, y, w, h, o = {}) {
  const name = nm(o.name || 'txt');
  cur.addText(text, { x: P(x), y: P(y), w: P(w), h: P(h), fontSize: PT(o.size || 30), bold: !!o.bold, color: o.color || INK,
    align: o.align || 'left', valign: o.valign || 'top', margin: 0, isTextBox: true, fontFace: o.font, objectName: name,
    fill: o.fill ? { color: o.fill } : undefined, paraSpaceAfter: o.psa, lineSpacingMultiple: o.lsPt ? undefined : o.lsm, lineSpacing: o.lsPt, fit: 'none' });
  return name;
}
function R(x, y, w, h, o = {}) {
  const name = nm(o.name || 'shape');
  cur.addShape(o.round === 0 ? pres.ShapeType.rect : pres.ShapeType.roundRect, {
    x: P(x), y: P(y), w: P(w), h: P(h), rectRadius: o.round === 0 ? undefined : (o.round || 0.1),
    fill: o.fill ? { color: o.fill, transparency: o.tr || 0 } : { type: 'none' },
    line: o.line ? { color: o.line, width: o.lw || 1.5, dashType: o.dash || 'solid' } : { type: 'none' }, objectName: name });
  return name;
}
function C(x, y, d, o = {}) {   // 圓形 + 文字
  const name = nm(o.name || 'dot');
  cur.addText(o.text || '', { shape: pres.ShapeType.ellipse, x: P(x), y: P(y), w: P(d), h: P(d), fill: { color: o.fill || INK },
    line: o.line ? { color: o.line, width: o.lw || 1.5 } : { type: 'none' }, color: o.color || 'FFFFFF', fontSize: PT(o.size || 30),
    bold: true, align: 'center', valign: 'middle', margin: 0, objectName: name });
  return name;
}
function L(x1, y1, x2, y2, o = {}) {
  const name = nm(o.name || 'line');
  cur.addShape(pres.ShapeType.line, { x: P(Math.min(x1, x2)), y: P(Math.min(y1, y2)), w: P(Math.abs(x2 - x1)), h: P(Math.abs(y2 - y1)),
    flipH: x2 < x1, flipV: y2 < y1, line: { color: o.color || INK, width: o.w || 1.8, dashType: o.dash || 'solid', endArrowType: o.arrow ? 'triangle' : undefined },
    objectName: name });
  return name;
}
function I(file, x, y, w, h) {
  const name = nm('img');
  cur.addImage({ path: path.join(IMG, file), x: P(x), y: P(y), w: P(w), h: P(h), objectName: name, altText: file });
  return name;
}
function pill(text, x, y, o = {}) {   // 標籤（圓角）
  const w = o.w || (text.length * (o.size || 30) * 0.98 + 48);
  const name = nm('pill');
  cur.addText(text, { shape: pres.ShapeType.roundRect, rectRadius: P((o.h || 56) / 2), x: P(x), y: P(y), w: P(w), h: P(o.h || 56),
    fill: { color: o.fill || ZONE }, line: o.line ? { color: o.line, width: o.lw || 2 } : { type: 'none' }, color: o.color || INK,
    fontSize: PT(o.size || 30), bold: true, align: 'center', valign: 'middle', margin: 0, objectName: name });
  return { name, w };
}
function header(num, title, opt = {}) {
  const names = [];
  if (num) names.push(C(80, 56, 76, { text: String(num), fill: opt.yellow ? KEY : INK, color: opt.yellow ? INK : 'FFFFFF', size: 42, line: opt.yellow ? INK : undefined, lw: 2 }));
  cur.addText(title, { placeholder: 'title' });
  return names;
}
function ph(x, y, w, h, title, sub) {   // 待補畫面
  return [R(x, y, w, h, { fill: PHF, line: PHB, lw: 2.5, dash: 'dash', round: 0.06 }),
    T(title, x, y + h / 2 - 46, w, 44, { size: 30, bold: true, align: 'center' }),
    T(sub, x, y + h / 2 + 4, w, 40, { size: 24, color: MUTE, align: 'center' })];
}
// 截圖卡片：kind = code / run；回傳 { names, bands:{label:[names]}, h }
function card(kind, x, y, w, title, sub, shots, pad = [12, 54, 12, 14]) {
  const run = kind === 'run', border = run ? KEY : CODE;
  const bodyW = w - 8 - pad[1] - pad[3];
  let ih = 0; for (const s of shots) ih += Math.round(bodyW * s.h / s.w) + (ih ? 4 : 0);
  const h = 8 + 44 + pad[0] + ih + pad[2];
  const names = [R(x, y, w, h, { fill: run ? RUNBG : TERM, line: border, lw: 3, round: 0.03 }),
    R(x + 2, y + 2, w - 4, 44, { fill: border, round: 0 })];
  names.push(T([{ text: title + '　', options: { bold: true } }, { text: sub, options: { bold: false, fontSize: PT(21) } }],
    x + 18, y + 2, w - 36, 44, { size: 24, color: run ? INK : 'FFFFFF', valign: 'middle', name: 'bar' }));
  const bands = {};
  let iy = y + 4 + 44 + pad[0];
  for (const s of shots) {
    const iw = bodyW, ihh = Math.round(bodyW * s.h / s.w), k = iw / s.w, ix = x + 4 + pad[3];
    names.push(I(s.file, ix, iy, iw, ihh));
    for (const b of s.bands || []) {
      const by = iy + s.lh * b.row * k, bh = s.lh * b.span * k;
      const bn = [R(ix - 8, by, iw + 8 + pad[1] - 6, bh, { fill: KEY, tr: 82, round: 0 }), R(ix - 8, by, 6, bh, { fill: KEY, round: 0 })];
      const d = 34, mx = ix + iw + pad[1] - 6 - 4 - d - (b.col || 0) * 40;
      bn.push(C(mx, by + bh / 2 - d / 2, d, { text: b.label, fill: KEY, color: INK, size: 21, line: INK, lw: 1.5 }));
      (bands[b.key || b.label] = bands[b.key || b.label] || []).push(...bn);
    }
    iy += ihh + 4;
  }
  return { names, bands, h };
}
function arrowPill(x, y) {
  const r = pill('↓  執行後，視窗顯示的結果', x, y, { fill: KEY, line: INK, lw: 2, size: 24, h: 44, w: 400 });
  return r.name;
}
function point(x, y, w, mk, text, small) {
  const n = [C(x, y, 48, { text: mk, fill: KEY, color: INK, size: 28, line: INK, lw: 2 })];
  const runs = [{ text, options: { bold: true, fontSize: PT(32) } }];
  if (small) runs.push({ text: '\n' + small, options: { bold: false, fontSize: PT(24), color: MUTE } });
  n.push(T(runs, x + 64, y + 2, w - 64, small ? 84 : 48, { size: 32, lsm: 1.0 }));
  return n;
}
function stat(x, y, w, h, label, big, unit, foot, yellow) {
  const n = [R(x, y, w, h, { fill: yellow ? KEY : ZONE, line: yellow ? INK : undefined, lw: 2.5, round: 0.1 })];
  n.push(T(label, x + 30, y + 20, w - 60, 40, { size: 30, bold: true, color: yellow ? INK : MUTE }));
  n.push(T([{ text: big, options: { fontSize: PT(92), bold: true } }, { text: unit ? ' ' + unit : '', options: { fontSize: PT(46), bold: true, color: yellow ? INK : MUTE } }],
    x + 30, y + 58, w - 60, 110, { valign: 'middle' }));
  if (foot) n.push(T(foot, x + 30, y + h - 54, w - 60, 40, { size: 28, bold: true, color: MUTE }));
  return n;
}

const slides = [];   // { id, clicks:[[names]] }
function newSlide(id, master) {
  cur = pres.addSlide({ masterName: master });
  const s = { id, clicks: [], slide: cur }; slides.push(s); return s;
}
// map：第 n 次原始點擊要併入第幾次點擊（0 = 進入此頁就出現）；不給 map 則一句一擊
function notes(s, map) {
  const ls = SCRIPT[s.id];
  map = map || s.clicks.map((_, i) => i + 1);
  const merged = [];
  s.clicks.forEach((names, i) => { const c = map[i]; if (c > 0) (merged[c - 1] = merged[c - 1] || []).push(...names); });
  s.clicks = merged;
  const tag = [0, ...map], out = [];
  ls.forEach((t, i) => {
    const c = tag[i];
    if (i > 0 && c === tag[i - 1]) out[out.length - 1] += t;
    else out.push(`${c === 0 ? '【進入此頁】' : `【點擊 ${c}】`}${t}`);
  });
  s.slide.addNotes(out.join('\n'));
}

// ========== 1. 開場 ==========
let s = newSlide('s1', 'COVER');
T('工程會 tec0404 大宗資材價格', 160, 240, 1400, 60, { size: 44, bold: true, color: MUTE });
cur.addText([{ text: '從下載到 Power BI', options: { breakLine: true } }, { text: '每週 ' }, { text: '自動更新', options: { highlight: 'FFD84A' } }],
  { x: P(160), y: P(310), w: P(1500), h: P(300), fontSize: PT(118), bold: true, color: INK, margin: 0, isTextBox: true, valign: 'top', lineSpacingMultiple: 1.0, objectName: 'cover_title' });
{
  const c = []; let x = 160;
  for (const [t, y] of [['工程會網站'], ['→'], ['個人電腦'], ['→'], ['雲端（GitHub）'], ['→'], ['Power BI 報表', 1]]) {
    if (t === '→') { c.push(T('→', x, 726, 40, 50, { size: 36 })); x += 58; continue; }
    const r = pill(t, x, 720, { fill: y ? KEY : ZONE, line: y ? INK : undefined, lw: 2 }); c.push(r.name); x += r.w + 18;
  }
  s.clicks.push(c);
}
notes(s, [0]);

// ========== 2. 整個流程（原生圖形重畫架構圖） ==========
s = newSlide('s2', 'TITLE_ONLY'); header(null, '整個流程');
{
  const K = 1620 / 1120, OX = 150, OY = 170;
  const X = u => OX + u * K, Y = u => OY + u * K, S = u => u * K;
  const tx = (t, x, y, sz, o = {}) => {   // SVG 文字（基線 y）
    const fs = sz * K, w = o.w || S(220);
    const left = o.anchor === 'middle' ? X(x) - w / 2 : X(x);
    return T(t, left, Y(y) - fs * 0.95, w, fs * 1.3, { size: fs, bold: o.bold, color: o.color || INK, align: o.anchor === 'middle' ? 'center' : 'left', font: o.font });
  };
  const chip = (x, y, w, t, dark) => [R(X(x), Y(y), S(w), S(24), { fill: dark ? INK : CHIP, round: 0.5 }), tx(t, x + w / 2, y + 17, 13, { anchor: 'middle', w: S(w), bold: true, font: 'Consolas', color: dark ? KEY : INK })];
  const box = (x, y, w, h, o = {}) => R(X(x), Y(y), S(w), S(h), { fill: o.fill || 'FFFFFF', line: INK, lw: 1.5, dash: o.dash, round: 0.09 });
  const num = (cx, cy, n, o = {}) => C(X(cx) - S(14), Y(cy) - S(14), S(28), { text: String(n), fill: o.fill || INK, color: o.color || 'FFFFFF', size: 15 * K });
  // 四個區塊（進入此頁即出現）
  for (const [x, w, t] of [[10, 220, '政府網站'], [260, 300, '個人電腦'], [590, 250, '雲端（GitHub）'], [870, 240, '報表']]) {
    R(X(x), Y(20), S(w), S(490), { fill: ZONE, round: 0.06 }); tx(t, x + w / 2, 52, 15, { anchor: 'middle', bold: true, w: S(w) });
  }
  const c1 = [box(290, 75, 240, 110), num(316, 105, 1), tx('自動啟動', 340, 111, 18, { bold: true }), tx('每週一 08:00 工作排程器', 340, 135, 14, { color: MUTE }), ...chip(340, 148, 142, 'run_pipeline.ps1'),
    box(30, 205, 180, 120), tx('工程會網站', 120, 252, 18, { anchor: 'middle', bold: true, w: S(180) }), tx('每月發布 6 種材料', 120, 280, 14, { anchor: 'middle', color: MUTE, w: S(180) }), tx('價格 PDF', 120, 301, 14, { anchor: 'middle', color: MUTE, w: S(180) }),
    L(X(410), Y(185), X(410), Y(211), { arrow: 1 }), L(X(210), Y(265), X(286), Y(265), { arrow: 1 }), tx('下載', 248, 255, 14, { anchor: 'middle', bold: true, w: S(60) }),
    box(290, 215, 240, 110), num(316, 245, 2), tx('下載新的 PDF', 340, 251, 18, { bold: true }), tx('已下載過的自動略過', 340, 275, 14, { color: MUTE }), ...chip(340, 288, 111, 'fetch_pdf.py')];
  const c2 = [L(X(410), Y(325), X(410), Y(351), { arrow: 1 }),
    box(290, 355, 240, 110), num(316, 385, 3), tx('整理成一張價格表', 340, 391, 18, { bold: true }), tx('讀出 PDF 裡的數字', 340, 415, 14, { color: MUTE }), ...chip(340, 428, 158, 'consolidate_pdf.py')];
  for (const [w, col] of [[5.8, INK], [2.9, KEY]]) {
    c2.push(L(X(530), Y(410), X(575), Y(410), { w, color: col }), L(X(575), Y(410), X(575), Y(265), { w, color: col }), L(X(575), Y(265), X(596), Y(265), { w, color: col }));
  }
  {
    const n = nm('tri');
    cur.addShape(pres.ShapeType.triangle, { x: P(X(600) - S(12)), y: P(Y(265) - S(8)), w: P(S(24)), h: P(S(16)), rotate: 90, fill: { color: KEY }, line: { color: INK, width: 1.5 }, objectName: n });
    // 三角形旋轉後的外框以中心為準：調整位置讓箭頭尖端落在 (608,265)
    c2.push(n);
  }
  c2.push(R(X(549), Y(296), S(52), S(82), { fill: KEY, line: INK, lw: 1.5, round: 0.22 }), tx('自動', 575, 332, 17, { anchor: 'middle', bold: true, w: S(52) }), tx('上傳', 575, 358, 17, { anchor: 'middle', bold: true, w: S(52) }));
  c2.push(box(610, 205, 210, 120), num(636, 231, 4), tx('存放價格表', 715, 257, 18, { anchor: 'middle', bold: true, w: S(210) }), tx('＋每次執行紀錄', 715, 281, 14, { anchor: 'middle', color: MUTE, w: S(210) }), ...chip(626, 293, 178, 'run_pipeline.ps1 推送'));
  const c3 = [L(X(820), Y(265), X(886), Y(265), { arrow: 1 }), tx('定時讀取', 853, 255, 14, { anchor: 'middle', bold: true, w: S(70) }),
    box(890, 205, 200, 120, { fill: KEY }), num(916, 231, 5, { fill: INK, color: KEY }), tx('Power BI', 990, 257, 18, { anchor: 'middle', bold: true, w: S(200) }), tx('讀取價格表、更新報表', 990, 281, 14, { anchor: 'middle', w: S(200) }), ...chip(911, 293, 158, 'pcc-materials.pbip', 1)];
  const c4 = [L(X(715), Y(325), X(715), Y(371), { arrow: 1, dash: 'dash' }), box(610, 375, 210, 110, { dash: 'dash' }),
    tx('失敗時寄信通知', 715, 405, 18, { anchor: 'middle', bold: true, w: S(210) }), tx('或超過 8 天沒執行', 715, 429, 14, { anchor: 'middle', color: MUTE, w: S(210) }), ...chip(628, 443, 174, 'check_run_history.py')];
  const c5 = [pill('全程自動・無需人工', 1440, 60, { fill: KEY, line: INK, lw: 2, size: 32, h: 64 }).name];
  s.clicks.push(c1, c2, c3, c4, c5);
}
notes(s, [1, 2, 3, 3, 3]);

// ========== 3. 資料來源 ==========
s = newSlide('s3', 'TITLE_ONLY'); header(null, '資料來源：工程會');
{
  // 左上：網站選單（技術雲 → 價格資料庫 → 大宗資材市場價格）；左下：查詢頁的報表項目
  const LW = 800, k1 = LW / 886, mh = Math.round(460 * k1);
  R(80, 170, LW, mh, { line: 'C9CFD5', lw: 1, round: 0 }); I('web_menu.png', 80, 170, LW, mh);
  R(80 + 606 * k1, 170 + 122 * k1, 188 * k1, 44 * k1, { line: KEY, lw: 4, fill: KEY, tr: 75, round: 0.15 });
  const k2 = LW / 1125, py = 170 + mh + 30, pgh = Math.round(490 * k2);
  s.clicks.push([R(80, py, LW, pgh, { line: 'C9CFD5', lw: 1, round: 0 }), I('web_page.png', 80, py, LW, pgh),
    R(80 + 260 * k2, py + 248 * k2, 156 * k2, 218 * k2, { line: KEY, lw: 4, fill: KEY, tr: 75, round: 0.05 })]);
  const pw = 920, phh = Math.round(pw * 1010 / 1394), PX = 920, PY = 250;
  s.clicks.push([R(PX, PY, pw, phh, { fill: 'FFFFFF', line: 'C9CFD5', lw: 1, round: 0 }), I('pdf.png', PX, PY, pw, phh), pill('真實 PDF・民國 115 年 10 月', PX + pw - 380, PY - 60, { fill: INK, color: 'FFFFFF', size: 24, h: 44, w: 380 }).name]);
  s.clicks.push([R(PX + pw * 0.506, PY + phh * 0.12, pw * 0.474, phh * 0.74, { fill: KEY, tr: 80, line: KEY, lw: 3.5, round: 0.02 })]);
}
notes(s, [1, 2, 2]);

// ========== 4. 步驟 1 自動啟動 ==========
s = newSlide('s4', 'TITLE_NUM'); header(1, '自動啟動');
{
  // 上半：排程圖示（每週一 → 早上 8 點 → 電腦自動執行）
  const CY = 300, CAP = 420;
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  days.forEach((d, i) => {
    const on = i === 1, x = 110 + i * 64;
    cur.addText(d, { shape: pres.ShapeType.roundRect, rectRadius: P(10), x: P(x), y: P(CY - 40), w: P(56), h: P(80),
      fill: { color: on ? KEY : ZONE }, line: on ? { color: INK, width: 2 } : { type: 'none' }, color: on ? INK : MUTE,
      fontSize: PT(30), bold: true, align: 'center', valign: 'middle', margin: 0, objectName: nm('day') });
  });
  T('每週一', 80, CAP, 500, 56, { size: 40, bold: true, align: 'center' });
  L(590, CY, 860, CY, { color: PHB, w: 4, arrow: true });
  const cx = 960, r = 75;
  cur.addShape(pres.ShapeType.ellipse, { x: P(cx - r), y: P(CY - r), w: P(2 * r), h: P(2 * r), fill: { color: 'FFFFFF' }, line: { color: INK, width: 4 }, objectName: nm('clock') });
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) L(cx + dx * 58, CY + dy * 58, cx + dx * 66, CY + dy * 66, { w: 3 });
  L(cx, CY, cx, CY - 54, { w: 4.5 });
  L(cx, CY, cx - 36, CY + 21, { w: 6 });
  C(cx - 7, CY - 7, 14, { fill: INK });
  T('早上 8 點', 710, CAP, 500, 56, { size: 40, bold: true, align: 'center' });
  L(1060, CY, 1360, CY, { color: PHB, w: 4, arrow: true });
  const mx = 1500;
  R(mx - 110, CY - 82, 220, 140, { fill: INK, round: 0.08 });
  R(mx - 96, CY - 68, 192, 112, { fill: '2B3138', round: 0 });
  T('▶', mx - 96, CY - 68, 192, 112, { size: 56, color: KEY, align: 'center', valign: 'middle' });
  R(mx - 14, CY + 58, 28, 26, { fill: INK, round: 0 });
  R(mx - 62, CY + 84, 124, 12, { fill: INK, round: 0.5 });
  T('電腦自動開始執行', 1250, CAP, 500, 56, { size: 40, bold: true, align: 'center' });
  pill('電腦沒開機？開機後自動補跑', 1500 - 230, 490, { size: 26, h: 50, w: 460, fill: ZONE });

  // 下半左：程式碼
  const k = card('code', 80, 610, 920, '程式碼：自動啟動的主流程', 'run_pipeline.ps1', [
    { file: 'c4a.png', w: 1258, h: 262, lh: 20, bands: [{ row: 0, span: 1, label: 'A' }, { row: 6, span: 7, label: 'B' }] },
    { file: 'c4b.png', w: 1258, h: 82, lh: 20, bands: [{ row: 0, span: 4, label: 'C' }] }]);

  // 下半右：依下載結果分流，最後一定留紀錄並上傳
  const box = (t, x, y, w, h, o = {}) => {
    const name = nm('node');
    cur.addText(t, { shape: pres.ShapeType.roundRect, rectRadius: P(14), x: P(x), y: P(y), w: P(w), h: P(h),
      fill: { color: o.fill || 'FFFFFF' }, line: { color: INK, width: 2 }, color: INK, fontSize: PT(o.size || 30), bold: true,
      align: 'center', valign: 'middle', margin: 0, objectName: name });
    return name;
  };
  const rows = [660, 790, 920], MID = 790;
  const a1 = [box('下載\n價格表', 1040, MID - 60, 140, 120), C(1040 - 18, MID - 60 - 18, 40, { text: 'A', fill: KEY, color: INK, size: 24, line: INK, lw: 1.5 })];
  const b1 = [L(1180, MID, 1210, MID, { w: 2.5 }), L(1210, rows[0], 1210, rows[2], { w: 2.5 })];
  const lab = ['有新資料 → 先整理', '沒有新資料', '下載失敗'];
  rows.forEach((y, i) => { b1.push(L(1210, y, 1240, y, { w: 2.5, arrow: true }), box(lab[i], 1240, y - 40, 330, 80, { size: 28, fill: ZONE })); });
  b1.push(C(1240 - 18, rows[0] - 40 - 18, 40, { text: 'B', fill: KEY, color: INK, size: 24, line: INK, lw: 1.5 }));
  const c1 = [];
  rows.forEach(y => c1.push(L(1570, y, 1600, y, { w: 2.5 })));
  c1.push(L(1600, rows[0], 1600, rows[2], { w: 2.5 }), L(1600, MID, 1630, MID, { w: 2.5, arrow: true }),
    box('記一筆紀錄\n上傳雲端', 1630, MID - 70, 210, 140, { fill: KEY }), C(1630 - 18, MID - 70 - 18, 40, { text: 'C', fill: KEY, color: INK, size: 24, line: INK, lw: 1.5 }));
  s.clicks.push([...k.bands.A, ...a1]);
  s.clicks.push([...k.bands.B, ...b1]);
  s.clicks.push([...k.bands.C, ...c1]);
}
notes(s, [1, 1, 1]);

// ========== 5. 步驟 2 下載 ==========
s = newSlide('s5', 'TITLE_NUM'); header(2, '下載新的價格表');
{
  const k = card('code', 80, 160, 1000, '程式碼：下載價格表', 'fetch_pdf.py', [
    { file: 'c3.png', w: 840, h: 542, lh: 20, bands: [{ row: 2, span: 3, label: 'D' }, { row: 7, span: 4, label: 'E' }, { row: 20, span: 1, label: 'F' }, { row: 24, span: 1, label: 'G' }] }]);
  const pts = [['D', '下載過的直接略過', '不會重複下載'], ['E', '一份失敗，繼續下一份', '不會整批中斷'], ['F', '每份間隔 0.15 秒', '不造成政府網站負擔'], ['G', '回報新增、已存在、失敗各幾份']];
  let y = 180;
  for (const [m, t, sm] of pts) { s.clicks.push([...k.bands[m], ...point(1140, y, 700, m, t, sm)]); y += sm ? 112 : 64; }
  const a = arrowPill(1290, 596);
  const r = card('run', 1140, 656, 700, '執行結果', '排程實際執行的紀錄', [
    { file: 'r0.png', w: 600, h: 208, lh: 16, bands: [{ row: 5, span: 1, label: 'G', key: 'G2' }, { row: 6, span: 2, label: 'B', col: 1 }, { row: 8, span: 5, label: 'C' }] }], [6, 54, 6, 14]);
  s.clicks.push([a, ...r.names, ...r.bands.G2]);
  s.clicks.push([...r.bands.B, ...r.bands.C]);
}
notes(s, [1, 1, 1, 1, 2, 2]);

// ========== 6. 步驟 3 整理（PDF → 總表） ==========
s = newSlide('s6', 'TITLE_NUM'); header(3, '整理成一張價格表');
{
  const pw = 900, phh = Math.round(pw * 1010 / 1394), PY = 190;
  R(80, PY, pw, phh, { fill: 'FFFFFF', line: 'C9CFD5', lw: 1, round: 0 }); I('pdf.png', 80, PY, pw, phh);
  const rows = [];
  for (let i = 0; i < 6; i++) rows.push(R(80 + pw * 0.025, PY + phh * (0.228 + 0.105 * i), pw * 0.95, phh * 0.104, { fill: KEY, tr: 80, line: KEY, lw: 3, round: 0.04 }));
  s.clicks.push([...rows, pill('規格 6 種', 1060, 170, { fill: ZONE, size: 34, h: 70, w: 220 }).name]);
  // 右側：總表裡實際的 18 筆（data/history/material_price_history.csv，115-10 鋼筋）
  const data = [['SD280', 'D10mm', 18750, 18600, 18133], ['SD280', 'D16mm', 18400, 18300, 17733], ['SD280W', 'D10mm', 18950, 18800, 18367],
    ['SD280W', 'D16mm', 18600, 18500, 17967], ['SD420W', 'D32mm', 19500, 19300, 18800], ['SD420W', 'D36mm', 19900, 19700, 19200]];
  const TX = 1060, TW = 780, TY = 270, HH = 44, RH = 34, cols = [[110, '月份'], [100, '材料'], [270, '規格'], [100, '地區'], [200, '價格（元/噸）']];
  const t = [R(TX, TY, TW, HH + RH * 18, { fill: 'FFFFFF', line: 'C9CFD5', lw: 1, round: 0 }), R(TX, TY, TW, HH, { fill: INK, round: 0 })];
  for (let i = 0; i < 18; i++) if (Math.floor(i / 3) % 2 === 0) t.push(R(TX, TY + HH + RH * i, TW, RH, { fill: PHF, round: 0 }));
  const lines = [[], [], [], [], []];
  data.forEach(([g, d, ...p]) => ['北區', '中區', '南區'].forEach((r, j) => {
    lines[0].push('115-10'); lines[1].push('鋼筋'); lines[2].push(`${g}　${d}`); lines[3].push(r); lines[4].push(p[j].toLocaleString('en-US'));
  }));
  let cx = TX;
  cols.forEach(([w, h], ci) => {
    const al = ci === 4 ? 'right' : 'left', pad = 16;
    t.push(T(h, cx + pad, TY, w - 2 * pad, HH, { size: 22, bold: true, color: 'FFFFFF', valign: 'middle', align: al }));
    t.push(T(lines[ci].map((v, i) => ({ text: v, options: { breakLine: i < 17 } })), cx + pad, TY + HH, w - 2 * pad, RH * 18,
      { size: 22, color: INK, align: al, font: ci === 4 ? 'Consolas' : undefined, lsPt: PT(RH) }));
    cx += w;
  });
  s.clicks.push([...t, pill('× 3 區 ＝ 18 筆', 1300, 170, { fill: KEY, line: INK, lw: 2.5, size: 34, h: 70, w: 320 }).name,
    T('整理後：總表中這個月的鋼筋', TX, TY + HH + RH * 18 + 10, TW, 36, { size: 22, color: MUTE, align: 'right' })]);
  s.clicks.push([T([{ text: '每個月 × 6 種材料，全部整理進 ' }, { text: '1 張總表', options: { highlight: 'FFD84A' } }], 80, PY + phh + 40, 960, 60, { size: 38, bold: true })]);
}
notes(s, [1, 2, 2]);

// ========== 7. 步驟 3 整理（程式碼與執行畫面） ==========
s = newSlide('s7', 'TITLE_NUM'); header(3, '整理：程式碼與執行畫面');
{
  const k = card('code', 80, 160, 1000, '程式碼：印出整理結果', 'consolidate_pdf.py', [
    { file: 'c1.png', w: 1120, h: 442, lh: 20, bands: [{ row: 2, span: 1, label: '1' }, { row: 7, span: 1, label: '2' }] }]);
  const ay = 160 + k.h + 12; arrowPill(380, ay);
  const r = card('run', 80, ay + 56, 1000, '執行結果', '實際執行後的視窗', [
    { file: 'r1b.png', w: 1020, h: 160, lh: 16, bands: [{ row: 0, span: 1, label: '1' }, { row: 4, span: 6, label: '2' }] }], [8, 54, 8, 14]);
  s.clicks.push([...k.bands['1'], ...r.bands['1'], ...stat(1140, 180, 700, 220, '整理出價格', '15,316', '筆', null, true), ...stat(1140, 430, 700, 260, '涵蓋期間', '147', '個月', '民國 103 年 1 月～115 年 10 月')]);
  s.clicks.push([...k.bands['2'], ...r.bands['2'], ...stat(1140, 720, 700, 220, '材料種類', '6', '種，各自列出筆數')]);
}
notes(s, [1, 1]);

// ========== 8. 步驟 4 上傳與檢查 ==========
s = newSlide('s8', 'TITLE_NUM'); header(4, '上傳雲端・自動檢查');
{
  const gh = Math.round(700 * 402 / 820);   // GitHub：執行紀錄的提交清單（已遮個資）
  const ghn = [R(1140, 170, 700, gh, { line: '3D444D', lw: 1, round: 0 }), I('gh_commits.png', 1140, 170, 700, gh)];
  const k = card('code', 80, 160, 1000, '程式碼：兩項自動檢查', 'check_run_history.py', [
    { file: 'c2.png', w: 888, h: 482, lh: 20, bands: [{ row: 3, span: 1, label: '1' }, { row: 19, span: 1, label: '2' }] }]);
  const ay = 160 + k.h + 12; const a = arrowPill(380, ay);
  const r = card('run', 80, ay + 56, 1000, '執行結果', '實際執行後的視窗', [
    { file: 'r2.png', w: 888, h: 80, lh: 16, bands: [{ row: 1, span: 2, label: '1' }, { row: 3, span: 2, label: '2' }] }], [6, 54, 6, 14]);
  const all = [...k.names, a, ...r.names]; const bandSet = new Set([...Object.values(k.bands).flat(), ...Object.values(r.bands).flat()]);
  s.clicks.push(ghn);   // 左邊（程式碼、執行結果）進入此頁就出現；色帶與右邊點一下後一起出現
  s.clicks.push([...k.bands['1'], ...r.bands['1'], ...point(1140, 545, 700, '1', '每次上傳後：更新成功了嗎？', '成功顯示「本次自動更新正常」')]);
  s.clicks.push([...k.bands['2'], ...r.bands['2'], ...point(1140, 650, 700, '2', '每週二晚上：多久沒更新？', '超過 8 天就寄信提醒')]);
  const mw = 660, mh = Math.round(mw * 662 / 1550), my = 765;   // 通知信（已遮個資）：最後一句出現在右下
  const mn = nm('mailbg');
  cur.addShape(pres.ShapeType.rect, { x: P(1160), y: P(my), w: P(mw), h: P(mh), fill: { color: 'FFFFFF' }, line: { color: '8A949E', width: 1 },
    shadow: { type: 'outer', color: '101418', opacity: 0.35, blur: 18, offset: 6, angle: 90 }, objectName: mn });
  s.clicks.push([mn, I('mail.png', 1160, my, mw, mh)]);
}
notes(s, [1, 1, 1, 1]);

// ========== 9. 步驟 5 Power BI ==========
s = newSlide('s9', 'TITLE_NUM'); header(5, 'Power BI 報表', { yellow: 1 });
const bw = 1260, bk = bw / 1320, bh = Math.round(758 * bk);
R(80, 190, bw, bh, { line: 'C9CFD5', lw: 1, round: 0 }); I('powerbi.png', 80, 190, bw, bh);
const hl = R(80 + 1006 * bk, 190 + 30 * bk, 136 * bk, 28 * bk, { line: KEY, lw: 4, fill: KEY, tr: 70, round: 0.2 });
s.clicks.push([hl, ...stat(1390, 240, 450, 200, '每天自動讀取', '12:00', '', null, true), T([{ text: '打開報表，看到的', options: { breakLine: true } }, { text: '就是 ' }, { text: '最新價格', options: { highlight: 'FFD84A' } }], 1390, 520, 450, 140, { size: 40, bold: true, lsm: 1.2 })]);
notes(s);

// ========== 10. 成果與效益 ==========
s = newSlide('s10', 'TITLE_ONLY'); header(null, '成果與效益');
// 數字依「11510 運用科技簡化工作及提升行政效率提報表」（執行成效、附件 5）
const st10 = [...stat(80, 180, 560, 230, '節省行政工時', '72', '人時／年', '每月 6 人時', true),
  ...stat(680, 180, 560, 230, '新增經費', '0', '元', '免費開源工具'),
  ...stat(1280, 180, 560, 230, '查詢、製圖效率提升', '90%', '以上', '比較圖由 30～60 分鐘變即時')];
{
  const rows = [['每月資料更新', '每月 2 人時', '下載、登打、重繪圖表', '全自動', '每週自動檢查更新'],
    ['各科室查價整理', '每月 4 人時', '依需求篩選、計算、繪圖', '選單即時查詢', '圖表可直接匯出'],
    ['特定材料比較圖', '30～60 分鐘／次', '人工重新篩選、拉圖', '即時呈現', '']];
  const c = [...st10, T('以前（人工）', 520, 450, 560, 40, { size: 26, bold: true, color: MUTE }), T('現在（自動化）', 1220, 450, 620, 40, { size: 26, bold: true, color: MUTE })];
  rows.forEach(([k, a1, a2, b1, b2], i) => {
    const y = 500 + i * 112;
    c.push(R(80, y, 1760, 100, { fill: i % 2 ? 'FFFFFF' : PHF, line: ZONE, lw: 1, round: 0.08 }));
    c.push(T(k, 110, y, 400, 100, { size: 32, bold: true, valign: 'middle' }));
    c.push(T([{ text: a1, options: { bold: true, fontSize: PT(32), breakLine: true } }, { text: a2, options: { fontSize: PT(24), color: MUTE } }], 520, y + 8, 560, 84, { size: 32, valign: 'middle' }));
    c.push(T('→', 1100, y, 80, 100, { size: 44, bold: true, align: 'center', valign: 'middle' }));
    c.push(T(b2 ? [{ text: b1, options: { bold: true, fontSize: PT(32), breakLine: true, highlight: 'FFD84A' } }, { text: b2, options: { fontSize: PT(24), color: MUTE } }]
      : [{ text: b1, options: { bold: true, fontSize: PT(32), highlight: 'FFD84A' } }], 1220, y + 8, 600, 84, { size: 32, valign: 'middle' }));
  });
  s.clicks.push(c);
  s.clicks.push([pill('從下載到報表，全程自動', 80, 860, { fill: KEY, line: INK, lw: 3, size: 64, h: 130, w: 1760 }).name]);
}
notes(s);

// ---------- 寫檔、套主題、加點擊動畫 ----------
(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  for (let i = 0; i < slides.length; i++) {
    const f = `ppt/slides/slide${i + 1}.xml`;
    let xml = await zip.file(f).async('string');
    const idOf = {}, isSp = {};
    for (const m of xml.matchAll(/<p:(sp|pic|cxnSp)>\s*<p:nv\w+>\s*<p:cNvPr id="(\d+)" name="([^"]+)"/g)) { idOf[m[3]] = m[2]; isSp[m[3]] = m[1] === 'sp'; }
    let id = 3; const nid = () => id++;
    const bld = new Set();
    const groups = slides[i].clicks.map(names => {
      const eff = names.map((n, j) => {
        const sp = idOf[n]; if (!sp) throw new Error(`slide ${i + 1}: 找不到 ${n}`);
        if (isSp[n]) bld.add(sp);
        return `<p:par><p:cTn id="${nid()}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold"${isSp[n] ? ' grpId="0"' : ''} nodeType="${j === 0 ? 'clickEffect' : 'withEffect'}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>` +
          `<p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>` +
          `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${nid()}" dur="500"/><p:tgtEl><p:spTgt spid="${sp}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>`;
      }).join('');
      return `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${eff}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
    }).join('');
    if (!groups) continue;
    const timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${groups}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>` +
      (bld.size ? `<p:bldLst>${[...bld].map(b => `<p:bldP spid="${b}" grpId="0"/>`).join('')}</p:bldLst>` : '') + `</p:timing>`;
    xml = xml.replace('</p:sld>', timing + '</p:sld>');
    zip.file(f, xml);
  }
  const z2 = new JSZip();   // 只放檔案、不放資料夾項目（雲端開啟較穩）
  for (const [n, f] of Object.entries(zip.files)) if (!f.dir) z2.file(n, await f.async('uint8array'), { createFolders: false });
  fs.writeFileSync(OUT, await z2.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('ok', OUT, slides.map(s => s.clicks.length).join(','), '合計', slides.reduce((a, s) => a + s.clicks.length, 0));
})();
