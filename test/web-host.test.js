// A plugin run on the web (rms-build-web): the design system's file as the Figma API gives it, and the Figma that answers with it.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { figmaData, rgba, readFigmaData, screensOf } from '../bin/web-data.mjs';

const SNAP = {
  figmaTokens: {
    collections: [{ name: 'Styling', modes: ['Dark', 'Light'] }],
    tokens: [
      { name: 'primitives/white', collection: 'Styling', kind: 'COLOR', values: { Dark: '#ffffff', Light: '#ffffff' } },
      { name: 'surface/color', collection: 'Styling', kind: 'COLOR', values: { Dark: '#1c1c1c', Light: '#ffffff' }, aliases: { Light: 'primitives/white' } },
      { name: 'gap/s', collection: 'Styling', kind: 'FLOAT', values: { Dark: '4px', Light: '4px' } },
    ],
  },
  tokenIds: { 'primitives/white': 'VariableID:1:1', 'surface/color': 'VariableID:1:2' },
};

describe('figmaData', () => {
  const d = figmaData(SNAP);
  it('keeps the collections, their modes and their variables', () => {
    expect(d.collections).toHaveLength(1);
    expect(d.collections[0].modes.map((m) => m.name)).toEqual(['Dark', 'Light']);
    expect(d.collections[0].variableIds).toHaveLength(3);
  });
  it('keeps the real ids, and an alias points at the id of what it names', () => {
    const v = d.variables.find((x) => x.name === 'surface/color');
    expect(v.id).toBe('VariableID:1:2');
    const [dark, light] = d.collections[0].modes.map((m) => m.modeId);
    expect(v.valuesByMode[light]).toEqual({ type: 'VARIABLE_ALIAS', id: 'VariableID:1:1' });
    expect(v.valuesByMode[dark]).toMatchObject({ r: 28 / 255, a: 1 });
  });
  it('gives a number as a number', () => {
    const v = d.variables.find((x) => x.name === 'gap/s');
    expect(v.resolvedType).toBe('FLOAT');
    expect(Object.values(v.valuesByMode)).toEqual([4, 4]);
  });
  it('reads a colour as Figma does, each channel from 0 to 1', () => {
    expect(rgba('#ff000080')).toEqual({ r: 1, g: 0, b: 0, a: 128 / 255 });
    expect(rgba('nope')).toBeNull();
  });
  it('reads the snapshot this repository keeps', () => {
    expect(readFigmaData().variables.length).toBeGreaterThan(0);
  });
});

describe('web-host', () => {
  const run = (extra = {}) => {
    const posted = [];
    const frame = { style: {}, addEventListener: (ev, fn) => { if (ev === 'load') frame.load = fn; }, contentWindow: { postMessage: (m) => posted.push(m) } };
    const store = new Map();
    const heard = [];
    const window = { __FIGMA_DATA__: figmaData(SNAP), addEventListener: (ev, fn) => heard.push(fn), open: () => {}, ...extra };
    const root = {};
    const document = { getElementById: () => ({ appendChild: () => {} }), body: { appendChild: () => {} }, createElement: () => frame, documentElement: { setAttribute: (k, v) => { root[k] = v; } } };
    const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k), get length() { return store.size; }, key: (i) => [...store.keys()][i] };
    vm.runInNewContext(readFileSync(new URL('../bin/web-host.js', import.meta.url), 'utf8'), { window, document, localStorage, console, setTimeout, JSON, Promise });
    return { figma: window.figma, posted, frame, window, root, heard };
  };
  it('answers with the file\'s variables, each a copy of its own', async () => {
    const { figma } = run();
    const all = await figma.variables.getLocalVariablesAsync();
    expect(all).toHaveLength(3);
    all[0].name = 'changed';
    expect((await figma.variables.getVariableByIdAsync('VariableID:1:1')).name).toBe('primitives/white');
    expect(await figma.variables.getLocalVariablesAsync('FLOAT')).toHaveLength(1);
  });
  it('holds a message for the interface until its frame has loaded', () => {
    const { figma, posted, frame } = run();
    figma.showUI('<p>ui</p>', { width: 600, height: 400 });
    figma.ui.postMessage({ type: 'hello' });
    expect(posted).toHaveLength(0);
    frame.load();
    expect(posted[0].pluginMessage).toEqual({ type: 'hello' });
    expect(frame.style.width).toBe('600px');
  });
  it('keeps what the plugin stores, and answers with nothing for what only Figma does', async () => {
    const { figma } = run();
    await figma.clientStorage.setAsync('size', { w: 1 });
    expect(await figma.clientStorage.getAsync('size')).toEqual({ w: 1 });
    expect(figma.currentPage.selection).toEqual([]);
    expect(await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()).toEqual([]);
  });
  it('opens on its picture\'s screen only at #picture, and says when it is there', () => {
    const picture = { select: 'card', then: [{ after: 'ready', click: '.row' }] };
    const plain = run({ __FIGMA_SELECT__: 'modal', __FIGMA_THEN__: null, __FIGMA_PICTURE__: picture, location: { hash: '' } });
    expect(plain.window.__FIGMA_SELECT__).toBe('modal');
    expect(plain.root['data-picture']).toBeUndefined();
    const pic = run({ __FIGMA_SELECT__: 'modal', __FIGMA_THEN__: null, __FIGMA_PICTURE__: picture, location: { hash: '#picture' } });
    expect(pic.window.__FIGMA_SELECT__).toBe('card');
    expect(pic.window.__FIGMA_THEN__).toEqual(picture.then);
    expect(pic.root['data-picture']).toBe('pending');
    pic.heard.forEach((fn) => fn({ data: { __rmsWebDone: true } }));
    expect(pic.root['data-picture']).toBe('ready');
  });
  it('runs its steps in the plugin\'s frame: a wait, and a scroll again until what it scrolls to stays put', () => {
    const { figma, frame } = run({ __FIGMA_THEN__: [{ after: 'ready', wait: 100 }, { scroll: '.row', block: 'center' }] });
    figma.showUI('<p>ui</p>');
    expect(frame.srcdoc).toContain('if(t.wait){setTimeout(next');
    expect(frame.srcdoc).toContain('scrollIntoView({block:t.block||"end"})');
    expect(frame.srcdoc).toContain('++n<6');
  });
});

describe('screensOf', () => {
  it('gives a component whose colours change with its variants each variant, named as Figma names it, with its own colours', () => {
    const vars = { tokenIds: { 'b/fg/red': 'V:1', 'b/bg/red': 'V:2', 'b/fg/green': 'V:3', 'b/bg/green': 'V:4' },
      color: { dark: { 'b/fg/red': '#ff0000', 'b/bg/red': '#330000', 'b/fg/green': '#00ff00', 'b/bg/green': '#003300' } } };
    const structure = { components: { badge: { box: { width: 50, height: 20 }, variantHeight: { 'Type=Red': 20, 'Type=Green': 20 },
      drawnOn: [{ fg: 'b/fg/red', on: 'b/bg/red' }, { fg: 'b/fg/green', on: 'b/bg/green' }] }, card: { box: { width: 80, height: 40 } } } };
    const { components } = screensOf(vars, null, {}, structure);
    const badge = components.find((c) => c.name === 'badge');
    expect(badge.variants.map((v) => v.name)).toEqual(['Type=Red', 'Type=Green']);
    expect(badge.variants[1].fill).toEqual({ var: 'b/bg/green', id: 'V:4', hex: '#003300' });
    expect(badge.variants[1].text.hex).toBe('#00ff00');
    expect(components.find((c) => c.name === 'card').variants).toBeNull();
  });
});
