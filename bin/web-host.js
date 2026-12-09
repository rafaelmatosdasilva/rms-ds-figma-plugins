/**
 * A Figma for a plugin run on the web (rms-build-web): the figma global its code.js calls, answering with the design
 * system's own file (window.__FIGMA_DATA__, from web-data.mjs) instead of the file open in Figma.
 *
 * Its interface opens as Figma opens it, in a frame of its own (figma.showUI), and the two talk as they do in Figma:
 * figma.ui.postMessage reaches the interface's window.onmessage as { pluginMessage }, and what the interface sends with
 * parent.postMessage({ pluginMessage }) reaches figma.ui.onmessage.
 *
 * Read as Figma reads it: the variables, their collections and modes. Kept in this browser: figma.clientStorage.
 * What only Figma can do (export a layer, select one, change the file) answers with nothing, never an error, so the
 * plugin keeps running. Nothing leaves the page.
 *
 * Plain ES2019, no modules: it runs before the plugin's own code, in one page.
 */
(function () {
  'use strict';
  var D = window.__FIGMA_DATA__ || { fileName: 'Untitled', collections: [], variables: [] };
  var HOST = document.getElementById('plugin-host') || document.body;
  var listeners = {};
  var on = function (ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); };
  var off = function (ev, fn) { listeners[ev] = (listeners[ev] || []).filter(function (f) { return f !== fn; }); };
  var emit = function (ev, arg) { (listeners[ev] || []).slice().forEach(function (fn) { try { fn(arg); } catch (e) { console.error(e); } }); };
  var clone = function (v) { return v == null ? v : JSON.parse(JSON.stringify(v)); };
  var later = function (v) { return Promise.resolve(v); };

  // The variables and collections, each a fresh copy as Figma hands out, never this page's own.
  var VARS = {}, COLLS = {};
  D.variables.forEach(function (v) { VARS[v.id] = v; });
  D.collections.forEach(function (c) { COLLS[c.id] = c; });
  var variable = function (v) {
    if (!v) return null;
    var o = clone(v);
    o.remote = false; o.hiddenFromPublishing = false; o.codeSyntax = {};
    o.resolveForConsumer = function () { return { value: null, resolvedType: v.resolvedType }; };
    o.setValueForMode = function () {}; o.remove = function () {};
    return o;
  };
  var collection = function (c) { if (!c) return null; var o = clone(c); o.remote = false; o.hiddenFromPublishing = false; return o; };

  // The one page, with nothing on it: no layer is chosen, and none can be found.
  var page = { id: '0:1', type: 'PAGE', name: 'Page 1', children: [], selection: [], removed: false,
    findAll: function () { return []; }, findOne: function () { return null; }, findAllWithCriteria: function () { return []; },
    loadAsync: function () { return later(); }, getPluginData: function () { return ''; }, setPluginData: function () {} };
  var root = { id: '0:0', type: 'DOCUMENT', name: D.fileName, children: [page], getPluginData: function () { return ''; }, setPluginData: function () {} };

  // The interface, in its frame, and the messages both ways. A message sent before the frame has loaded waits for it.
  var frame = null, ready = false, queue = [];
  var send = function (msg) { if (!frame) return; if (!ready) { queue.push(msg); return; } frame.contentWindow.postMessage({ pluginMessage: msg, pluginId: 'web' }, '*'); };
  var ui = {
    onmessage: null,
    postMessage: send,
    on: function (ev, fn) { if (ev === 'message') on('ui-message', fn); },
    off: function (ev, fn) { if (ev === 'message') off('ui-message', fn); },
    once: function (ev, fn) { var w = function (m) { off('ui-message', w); fn(m); }; if (ev === 'message') on('ui-message', w); },
    resize: function (w, h) { if (frame) { frame.style.width = w + 'px'; frame.style.height = h + 'px'; } },
    reposition: function () {}, show: function () { if (frame) frame.hidden = false; }, hide: function () { if (frame) frame.hidden = true; },
    close: function () { if (frame) frame.remove(); frame = null; },
  };
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data || !('pluginMessage' in e.data)) return;
    var m = e.data.pluginMessage;
    if (typeof ui.onmessage === 'function') { try { ui.onmessage(m, { origin: 'web' }); } catch (err) { console.error(err); } }
    emit('ui-message', m);
  });

  var store = function (k) { return 'figma-web:' + (window.__PLUGIN_ID__ || 'plugin') + ':' + k; };
  var toast = function (text) {
    var t = document.createElement('div'); t.className = 'web-toast'; t.textContent = String(text || '');
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3000);
    return { cancel: function () { t.remove(); } };
  };

  window.figma = {
    editorType: 'figma', mode: 'default', apiVersion: '1.0.0', pluginId: window.__PLUGIN_ID__ || 'web',
    root: root, currentPage: page,
    showUI: function (html, opts) {
      opts = opts || {};
      frame = document.createElement('iframe');
      frame.className = 'plugin-frame'; frame.title = opts.title || 'Plugin';
      frame.style.width = (opts.width || 300) + 'px'; frame.style.height = (opts.height || 200) + 'px';
      frame.addEventListener('load', function () { ready = true; var q = queue; queue = []; q.forEach(send); });
      frame.srcdoc = html;
      if (opts.visible === false) frame.hidden = true;
      HOST.appendChild(frame);
    },
    ui: ui,
    on: on, off: off, once: function (ev, fn) { var w = function (a) { off(ev, w); fn(a); }; on(ev, w); },
    closePlugin: function (msg) { if (msg) toast(msg); ui.close(); },
    notify: function (msg) { return toast(msg); },
    openExternal: function (url) { window.open(url, '_blank', 'noopener'); },
    loadAllPagesAsync: function () { return later(); },
    setCurrentPageAsync: function () { return later(); },
    getNodeByIdAsync: function (id) { return later(id === page.id ? page : id === root.id ? root : null); },
    getNodeById: function (id) { return id === page.id ? page : id === root.id ? root : null; },
    getImageByHash: function () { return null; },
    getLocalTextStylesAsync: function () { return later([]); }, getLocalPaintStylesAsync: function () { return later([]); },
    getLocalEffectStylesAsync: function () { return later([]); },
    viewport: { center: { x: 0, y: 0 }, zoom: 1, scrollAndZoomIntoView: function () {} },
    clientStorage: {
      getAsync: function (k) { try { var v = localStorage.getItem(store(k)); return later(v == null ? undefined : JSON.parse(v)); } catch (e) { return later(undefined); } },
      setAsync: function (k, v) { try { localStorage.setItem(store(k), JSON.stringify(v)); } catch (e) { /* full or blocked */ } return later(); },
      deleteAsync: function (k) { try { localStorage.removeItem(store(k)); } catch (e) { /* blocked */ } return later(); },
      keysAsync: function () { var out = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(store('')) === 0) out.push(k.slice(store('').length)); } } catch (e) { /* blocked */ } return later(out); },
    },
    variables: {
      getLocalVariablesAsync: function (type) { return later(D.variables.filter(function (v) { return !type || v.resolvedType === type; }).map(variable)); },
      getLocalVariables: function (type) { return D.variables.filter(function (v) { return !type || v.resolvedType === type; }).map(variable); },
      getVariableByIdAsync: function (id) { return later(variable(VARS[id])); },
      getVariableById: function (id) { return variable(VARS[id]); },
      getLocalVariableCollectionsAsync: function () { return later(D.collections.map(collection)); },
      getLocalVariableCollections: function () { return D.collections.map(collection); },
      getVariableCollectionByIdAsync: function (id) { return later(collection(COLLS[id])); },
      getVariableCollectionById: function (id) { return collection(COLLS[id]); },
      importVariableByKeyAsync: function (key) { return VARS[key] ? later(variable(VARS[key])) : Promise.reject(new Error('Not in this file')); },
      setBoundVariableForPaint: function (p) { return p; },
    },
    // The design system's own file is the library here: nothing else is linked.
    teamLibrary: {
      getAvailableLibraryVariableCollectionsAsync: function () { return later([]); },
      getVariablesInLibraryCollectionAsync: function () { return later([]); },
    },
    util: { rgb: function (c) { return c; }, rgba: function (c) { return c; }, solidPaint: function (c) { return { type: 'SOLID', color: c }; } },
  };
})();
