/**
 * The design system's Figma file, as a plugin reads it through the Figma API, built from what this repository already
 * keeps of it (packages/ui/src/figma-vars.snapshot.json). A plugin run on the web (rms-build-web) gets this in place of
 * the file open in Figma: the same collections, modes and variables, with their real ids, values and aliases.
 *
 *   figmaData(snapshot) → { fileName, collections: [{ id, key, name, modes: [{ modeId, name }], defaultModeId,
 *                           variableIds }], variables: [{ id, key, name, resolvedType, variableCollectionId,
 *                           valuesByMode, description, scopes }] }
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = (f) => fileURLToPath(new URL(`../packages/ui/src/${f}`, import.meta.url));
export const SNAPSHOT = SRC('figma-vars.snapshot.json');
export const SCREENS = SRC('figma-screen-layout.snapshot.json');
export const ICONS = SRC('figma-icons.snapshot.json');
export const STRUCTURE = SRC('figma-structure.snapshot.json');

// A colour as Figma gives it: each channel from 0 to 1.
export function rgba(hex) {
  const m = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(String(hex ?? '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
}

const TYPES = { COLOR: 'COLOR', FLOAT: 'FLOAT', STRING: 'STRING', BOOLEAN: 'BOOLEAN' };
function valueOf(kind, v) {
  if (kind === 'COLOR') return rgba(v);
  if (kind === 'FLOAT') { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; }
  if (kind === 'BOOLEAN') return v === true || v === 'true';
  return v == null ? '' : String(v);
}

export function figmaData(snapshot, { fileName = 'RMS Design System' } = {}) {
  const ft = snapshot?.figmaTokens ?? { collections: [], tokens: [] };
  const ids = snapshot?.tokenIds ?? {};
  const scopes = snapshot?.variableScopes ?? {};
  const idOf = (name) => ids[name] ?? `VariableID:web:${name}`;
  const collections = (ft.collections ?? []).map((c, i) => {
    const id = `VariableCollectionId:web:${i}`;
    const modes = (c.modes ?? []).map((name, j) => ({ modeId: `${i}:${j}`, name }));
    return { id, key: id, name: c.name, modes, defaultModeId: modes[0]?.modeId ?? null, variableIds: [] };
  });
  const byName = new Map(collections.map((c) => [c.name, c]));
  const variables = [];
  for (const t of ft.tokens ?? []) {
    const c = byName.get(t.collection);
    if (!c) continue;
    const id = idOf(t.name);
    const valuesByMode = {};
    for (const m of c.modes) {
      const alias = t.aliases?.[m.name];
      valuesByMode[m.modeId] = alias ? { type: 'VARIABLE_ALIAS', id: idOf(alias) } : valueOf(t.kind, t.values?.[m.name]);
    }
    c.variableIds.push(id);
    variables.push({ id, key: id, name: t.name, resolvedType: TYPES[t.kind] ?? 'STRING', variableCollectionId: c.id, valuesByMode,
      description: t.description ?? '', scopes: scopes[id]?.scopes ?? t.scopes ?? ['ALL_SCOPES'] });
  }
  return { fileName, collections, variables };
}

/**
 * The file's screens, as layers to draw: each screen's tree (figma-screen-layout.snapshot.json) with every fill's
 * variable given its id and its colour in that screen's own mode, each text its style's line height and font-size
 * variable, and each icon its drawing (figma-icons.snapshot.json).
 *
 *   screensOf(vars, layout, icons) → { screens: [{ id, name, tree }], textStyles: { m: { id, name } }, icons: { name: { viewBox, paths } } }
 */
export function screensOf(vars, layout, icons = {}, structure = {}) {
  const ids = vars?.tokenIds ?? {};
  const typo = vars?.typography ?? {};
  const colors = vars?.color ?? {};
  const paint = (f, mode) => {
    if (!f || !f.var) return null;
    const hex = colors[mode]?.[f.var] ?? colors.dark?.[f.var] ?? colors.light?.[f.var] ?? vars?.primitives?.[mode]?.[f.var] ?? null;
    return hex ? { var: f.var, id: ids[f.var] ?? null, hex } : null;
  };
  const comps = structure?.components ?? {};
  const partOf = (c, mode) => {
    const k = comps[c]; if (!k) return null;
    const t = typo[k.fontSizeVar] ?? typo.m ?? {};
    const tok = (name) => colors[mode]?.[name] ?? null;
    return {
      layout: k.layout === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL', pad: k.paddingPx ?? [0, 0, 0, 0], gap: k.gapPx ?? 4,
      radius: k.radiusPx?.[0] ?? 0, minH: k.minH ?? null,
      fill: k.colors?.fill?.hex ?? tok(`${c}/background/default/color`) ?? tok(`${c}/background/color`),
      text: k.colors?.text?.hex ?? tok(`${c}/text/color`) ?? null,
      size: parseFloat(t.size) || 12, weight: parseFloat(t.weight) || 400, lh: parseFloat(t.lh) || null,
    };
  };
  const node = (n, mode) => {
    const o = { ...n };
    if (n.fill) o.fill = paint(n.fill, mode);
    if (n.stroke) o.stroke = paint(n.stroke, mode);
    if (n.kind === 'text') {
      const t = typo[n.style] ?? {};
      o.lh = parseFloat(t.lh) || null;
      o.sizeVar = t.vars?.size && ids[t.vars.size] ? ids[t.vars.size] : null;
    }
    if (n.children) o.children = n.children.map((c) => node(c, mode));
    // A component the capture kept whole (its words, not its layers) is drawn from the component's own measures.
    else if (n.kind === 'instance' && n.texts?.length && n.component) o.part = partOf(n.component, mode);
    return o;
  };
  const screens = (layout?.screens ?? []).filter((s) => s?.tree).map((s) => {
    const mode = String(s.modes?.Styling ?? 'Dark').toLowerCase();
    return { id: s.id, name: s.name, tree: node(s.tree, mode) };
  });
  const textStyles = {};
  for (const [k, id] of Object.entries(vars?.textStyleIds ?? {})) textStyles[k] = { id: String(id).replace(/,$/, ''), name: k };
  const shapes = {};
  for (const [k, v] of Object.entries(icons ?? {})) if (v?.paths) shapes[v.name ?? k] = { viewBox: v.viewBox, paths: v.paths };
  // The system's components, each with the variables its layers are bound to (figma-structure.snapshot.json): its
  // background and text colours, its padding, gap and corners, and its text's size.
  const id = (name) => (name && ids[name]) || null;
  // Its variants, when its colours change with them (drawnOn: the words' colour and the ground they sit on, a pair per
  // variant): each its own name as Figma gives it ("Type=Warning") and its own two colours, so the file holds every one.
  const variantsOf = (k) => {
    const names = Object.keys(k.variantHeight ?? k.variantStroke ?? {}), on = k.drawnOn ?? [];
    if (names.length < 2 || on.length < 2) return null;
    const word = (v) => String(v).split('=').pop().trim().toLowerCase();
    return names.map((v, i) => {
      const d = on.find((x) => String(x.fg).split('/').includes(word(v))) ?? on[i];
      return d ? { name: v, fill: paint({ var: d.on }, 'dark'), text: paint({ var: d.fg }, 'dark') } : null;
    }).filter(Boolean);
  };
  const components = Object.entries(comps).map(([name, k]) => {
    const pv = k.paddingVar && typeof k.paddingVar === 'object' ? k.paddingVar : {};
    const t = typo[k.fontSizeVar] ?? {};
    return {
      name, w: k.box?.width ?? 80, h: k.box?.height ?? k.h ?? 32, layout: k.layout === 'VERTICAL' ? 'VERTICAL' : 'HORIZONTAL',
      pad: k.paddingPx ?? [0, 0, 0, 0], gap: k.gapPx ?? 0, radius: k.radiusPx?.[0] ?? 0,
      vars: { paddingTop: id(pv.tb), paddingBottom: id(pv.tb), paddingLeft: id(pv.lr), paddingRight: id(pv.lr), itemSpacing: id(k.gapVar),
        topLeftRadius: id(k.innerRadiusVar), topRightRadius: id(k.innerRadiusVar), bottomLeftRadius: id(k.innerRadiusVar), bottomRightRadius: id(k.innerRadiusVar) },
      fill: k.colors?.fill ? { var: k.colors.fill.token, id: id(k.colors.fill.token), hex: k.colors.fill.hex } : null,
      stroke: k.colors?.stroke ? { var: k.colors.stroke.token, id: id(k.colors.stroke.token), hex: k.colors.stroke.hex } : null,
      text: k.colors?.text ? { var: k.colors.text.token, id: id(k.colors.text.token), hex: k.colors.text.hex } : null,
      size: parseFloat(t.size) || 12, weight: parseFloat(t.weight) || 400, lh: parseFloat(t.lh) || null, sizeVar: id(t.vars?.size),
      variants: variantsOf(k),
    };
  });
  return { screens, textStyles, icons: shapes, components };
}

const readJSON = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
export const readFigmaData = (file = SNAPSHOT) => {
  const vars = readJSON(file);
  return { ...figmaData(vars), ...screensOf(vars, readJSON(SCREENS), readJSON(ICONS) ?? {}, readJSON(STRUCTURE) ?? {}) };
};
