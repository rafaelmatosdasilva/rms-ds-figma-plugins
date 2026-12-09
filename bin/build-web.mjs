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
// The layer it opens on, for a plugin that works on one (package.json "rmsWeb": { "select": "modal" }).
const select = (() => { try { return JSON.parse(read('package.json')).rmsWeb?.select ?? null; } catch { return null; } })();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const name = manifest.name ?? p.displayName;

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<style>
  html, body { margin: 0; min-height: 100%; background: #1e1e1e; color: #e6e6e6; font: 13px/1.4 Inter, system-ui, sans-serif; }
  .web-bar { display: flex; gap: 12px; align-items: baseline; justify-content: center; padding: 12px 16px; color: #a3a3a3; }
  .web-bar strong { color: #f5f5f5; font-weight: 600; }
  .web-main { display: flex; gap: 16px; align-items: flex-start; justify-content: center; padding: 8px 16px 32px; }
  #figma-canvas { display: flex; flex-direction: column; gap: 8px; width: 220px; max-height: calc(100vh - 80px); overflow: auto; }
  #figma-canvas:empty { display: none; }
  .web-layer { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid #333; border-radius: 10px; background: #252525; color: #d4d4d4; font: inherit; text-align: left; cursor: pointer; }
  .web-layer[aria-pressed="true"] { border-color: #0d99ff; box-shadow: 0 0 0 1px #0d99ff; }
  .web-layer-pic img { display: block; width: 100%; border-radius: 6px; }
  #plugin-host { display: flex; justify-content: center; }
  .plugin-frame { border: 0; border-radius: 12px; background: #fff; box-shadow: 0 4px 96px rgba(0, 0, 0, 0.4); max-width: 100%; }
  .web-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); background: #2c2c2c; color: #fff; padding: 10px 16px; border-radius: 8px; }
</style>
</head>
<body>
<header class="web-bar"><strong>${esc(name)}</strong><span>On the web, with ${esc(data.fileName)}'s own variables and screens. Choose a layer on the left. What it changes stays in this tab.</span></header>
<main class="web-main"><aside id="figma-canvas" aria-label="Layers to choose"></aside><div id="plugin-host"></div></main>
<script>window.__PLUGIN_ID__ = ${json(manifest.id ?? name)}; window.__FIGMA_DATA__ = ${json(data)}; var __html__ = ${json(read(manifest.ui))}; window.__FIGMA_SELECT__ = ${json(select)};</script>
<script>${inScript(scene)}</script>
<script>${inScript(host)}</script>
<script>${inScript(read(manifest.main))}</script>
</body>
</html>
`;
mkdirSync(join(p.dir, 'web'), { recursive: true });
writeFileSync(join(p.dir, 'web', 'index.html'), page);
console.log(`${name}: web/index.html (${Math.round(page.length / 1024)} KB, ${data.variables.length} variables from ${data.fileName})`);
