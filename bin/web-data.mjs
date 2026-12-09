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

export const SNAPSHOT = fileURLToPath(new URL('../packages/ui/src/figma-vars.snapshot.json', import.meta.url));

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

export const readFigmaData = (file = SNAPSHOT) => figmaData(JSON.parse(readFileSync(file, 'utf8')));
