#!/usr/bin/env node
/**
 * rms-build-web [plugin-dir]   (the current folder by default)
 *
 * The plugin as a web app: one page, web/index.html, that runs the plugin's own built code (code.js) and interface
 * (ui.html) in the browser, with a Figma of its own (web-host.js) that answers with the design system's file
 * (web-data.mjs) in place of the one open in Figma. Run rms-build first: this takes what it built, never the sources.
 *
 * The page stands alone: everything it needs is in it, so it opens from disk and from any static host.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pluginAt } from './_lib.mjs';
import { readFigmaData } from './web-data.mjs';

const p = pluginAt(process.argv[2]);
const read = (f) => readFileSync(join(p.dir, f), 'utf8');
const manifest = JSON.parse(read('manifest.json'));
for (const f of [manifest.main, manifest.ui]) if (!f || !existsSync(join(p.dir, f))) { console.error(`rms-build-web: ${f ?? 'manifest main/ui'} is missing in ${p.dir}. Run rms-build first.`); process.exit(1); }

// A string written into a <script> stays text: nothing in it can close the tag.
const inScript = (s) => String(s).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const json = (v) => inScript(JSON.stringify(v));
const data = readFigmaData();
const host = readFileSync(new URL('./web-host.js', import.meta.url), 'utf8');
const scene = readFileSync(new URL('./web-scene.js', import.meta.url), 'utf8');
// What it opens on, from package.json "rmsWeb": the layer it works on ("select": "modal"), and whether the file's screens
// are shown beside it to choose another ("canvas": true). By default the plugin alone, filling the window. "picture" is
// the same, used only when the page is opened at #picture: the screen its picture shows (web-host.js).
const web = (() => { try { return JSON.parse(read('package.json')).rmsWeb ?? {}; } catch { return {}; } })();
const select = web.select ?? null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const name = manifest.name ?? p.displayName;

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<style>
  html, body { margin: 0; height: 100%; background: #1e1e1e; color: #e6e6e6; font: 13px/1.4 Inter, system-ui, sans-serif; }
  /* The plugin fills the window and follows it, with nothing around it (but the canvas of layers, when asked for). */
  body { display: flex; flex-direction: column; overflow: hidden; }
  .web-main { flex: 1 1 auto; min-height: 0; display: flex; }
  #figma-canvas { flex: none; display: flex; flex-direction: column; gap: 8px; width: 200px; padding: 8px; box-sizing: border-box; overflow: auto; border-right: 1px solid #333; }
  #figma-canvas:empty { display: none; }
  .web-layer { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid #333; border-radius: 10px; background: #252525; color: #d4d4d4; font: inherit; text-align: left; cursor: pointer; }
  .web-layer[aria-pressed="true"] { border-color: #0d99ff; box-shadow: 0 0 0 1px #0d99ff; }
  .web-layer-pic img { display: block; width: 100%; border-radius: 6px; }
  #plugin-host { flex: 1 1 auto; min-width: 0; display: flex; }
  .plugin-frame { flex: 1 1 auto; width: 100% !important; height: 100% !important; border: 0; background: #fff; }
  .web-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); background: #2c2c2c; color: #fff; padding: 10px 16px; border-radius: 8px; }
</style>
</head>
<body>
<main class="web-main">${web.canvas ? '<aside id="figma-canvas" aria-label="Layers to choose"></aside>' : ''}<div id="plugin-host"></div></main>
<script>window.__PLUGIN_ID__ = ${json(manifest.id ?? name)}; window.__FIGMA_DATA__ = ${json(data)}; var __html__ = ${json(read(manifest.ui))}; window.__FIGMA_SELECT__ = ${json(select)}; window.__FIGMA_THEN__ = ${json(web.then ?? null)}; window.__FIGMA_PICTURE__ = ${json(web.picture ?? null)};</script>
<script>${inScript(scene)}</script>
<script>${inScript(host)}</script>
<script>${inScript(read(manifest.main))}</script>
</body>
</html>
`;
mkdirSync(join(p.dir, 'web'), { recursive: true });
writeFileSync(join(p.dir, 'web', 'index.html'), page);
console.log(`${name}: web/index.html (${Math.round(page.length / 1024)} KB, ${data.variables.length} variables from ${data.fileName})`);
