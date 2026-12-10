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
  // The page as it is pictured (package.json "rmsWeb": { "picture": { "select", "then" } }): opened at #picture, it
  // shows the screen its picture is of, chosen and stepped to as a person would, and says when it is there
  // (data-picture="ready" on its root, "pending" until then). Opened any other way, it starts as it always does.
  var PIC = window.location && window.location.hash === '#picture' && window.__FIGMA_PICTURE__ ? window.__FIGMA_PICTURE__ : null;
  if (PIC) {
    window.__FIGMA_SELECT__ = PIC.select || null; window.__FIGMA_THEN__ = PIC.then || null;
    document.documentElement.setAttribute('data-picture', PIC.then ? 'pending' : 'ready');
    window.addEventListener('message', function (e) { if (e.data && e.data.__rmsWebDone) document.documentElement.setAttribute('data-picture', 'ready'); });
  }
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

  // The page: the file's screens as layers (web-scene.js), else an empty one. Choosing a layer (in the canvas beside the
  // plugin, or the one it opens on) is the selection, and says so as Figma does (selectionchange).
  var SC = window.__FIGMA_SCENE__ || null;
  var page = SC ? SC.page : { id: '0:1', type: 'PAGE', name: 'Page 1', children: [], selection: [], removed: false,
    findAll: function () { return []; }, findOne: function () { return null; }, findAllWithCriteria: function () { return []; },
    loadAsync: function () { return later(); }, getPluginData: function () { return ''; }, setPluginData: function () {} };
  var root = { id: '0:0', type: 'DOCUMENT', name: D.fileName, children: SC && SC.pages ? SC.pages : [page], getPluginData: function () { return ''; }, setPluginData: function () {} };
  var nodeById = function (id) { if (id === root.id) return root; for (var i = 0; i < root.children.length; i++) if (root.children[i].id === id) return root.children[i]; return SC ? SC.nodeById(id) : null; };
  window.__FIGMA_SELECTED__ = function (sel) { emit('selectionchange'); if (window.__FIGMA_CANVAS__) window.__FIGMA_CANVAS__(sel); };

  // The interface, in its frame, and the messages both ways. A message sent before the frame has loaded waits for it.
  var frame = null, ready = false, queue = [];
  // What the web version does on its own once the plugin is ready (package.json "rmsWeb": { "then": { "after":
  // "index-ready", "call": "triggerCanvasScan", "args": [3] } }): once the plugin first sends that message to its
  // interface, the interface's own function is called, as the person would by its button. Once only.
  // "then" may also be a list of steps, run one after another, the first one's "after" starting them: a step calls the
  // interface's own function ({ "call", "args" }), clicks what a selector finds ({ "click": ".var-item" }) or scrolls it
  // into view, its bottom at its list's ({ "scroll": ".tableRow:last-child" }, or "block": "center" or "start"), once it is there, as the person would; again until it stays put, for a list that sizes its rows as they come into view. A
  // step may also wait ({ "wait": 1000 }, in ms), for what the plugin does by itself first
  // (a scan, then a token in its results, then a node of its graph).
  var STEPS = window.__FIGMA_THEN__ ? [].concat(window.__FIGMA_THEN__) : [];
  var THEN = STEPS[0] || null, thenDone = false, thenSeen = false, thenTimer = null;
  var STEP_RUNNER = 'addEventListener("message",function(e){var s=e.data&&e.data.__rmsWebSteps;if(!s)return;var i=0;'
    + 'var done=function(){try{parent.postMessage({__rmsWebDone:true},"*")}catch(x){}};'
    + 'var next=function(){var t=s[i++];if(!t){done();return;}'
    + 'if(t.wait){setTimeout(next,+t.wait||0);return;}'
    + 'if(t.call){if(typeof window[t.call]==="function")window[t.call].apply(null,t.args||[]);setTimeout(next,400);return;}'
    + 'var sel=t.click||t.scroll;if(sel){var w=0,h=setInterval(function(){var el=document.querySelector(sel);'
    + 'if(el){clearInterval(h);if(t.click){el.click();setTimeout(next,400);return;}var n=0,y=null,go=function(){el.scrollIntoView({block:t.block||"end"});setTimeout(function(){var z=el.getBoundingClientRect().top;if(z!==y&&++n<6){y=z;go();}else next();},300);};go();}else if((w+=100)>=15000){clearInterval(h);done();}},100);return;}'
    + 'next();};next();})';
  var send = function (msg) {
    if (!frame) return; if (!ready) { queue.push(msg); return; }
    frame.contentWindow.postMessage({ pluginMessage: msg, pluginId: 'web' }, '*');
    // Once that message has come and the plugin has gone quiet (its start finished), never in the middle of it.
    if (THEN && !thenDone && (thenSeen || (msg && msg.type === THEN.after))) {
      thenSeen = true;
      clearTimeout(thenTimer);
      thenTimer = setTimeout(function () {
        thenDone = true;
        frame.contentWindow.postMessage({ __rmsWebSteps: STEPS }, '*');
      }, 400);
    }
  };
  var ui = {
    onmessage: null,
    postMessage: send,
    on: function (ev, fn) { if (ev === 'message') on('ui-message', fn); },
    off: function (ev, fn) { if (ev === 'message') off('ui-message', fn); },
    once: function (ev, fn) { var w = function (m) { off('ui-message', w); fn(m); }; if (ev === 'message') on('ui-message', w); },
    resize: function () {},   // the plugin fills the window and follows it, whatever size it asks for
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
      // The steps the page asks for once the plugin is ready (rmsWeb.then) arrive as a message, never by reaching into
      // the frame: inside a sandbox (a page shown in another, the control center's window) each frame is its own origin.
      // Each runs when the one before has: a click waits for what it names to be there (up to 15 seconds, then the
      // steps stop), and the next starts once the page has had a moment to answer it.
      if (THEN) html = String(html) + '<script>' + STEP_RUNNER + '<\/script>';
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
    getNodeByIdAsync: function (id) { return later(nodeById(id)); },
    getNodeById: nodeById,
    createFrame: function () { return SC ? SC.createFrame() : null; },
    loadFontAsync: function () { return later(); },
    listAvailableFontsAsync: function () { return later([]); },
    getStyleByIdAsync: function (id) { var s = null; Object.keys(D.textStyles || {}).forEach(function (k) { if (D.textStyles[k].id === String(id).replace(/,$/, '')) s = { id: id, type: 'TEXT', name: k, remote: false }; }); return later(s); },
    mixed: window.__FIGMA_MIXED__ || {},
    getImageByHash: function () { return null; },
    getLocalTextStylesAsync: function () { return later([]); }, getLocalPaintStylesAsync: function () { return later([]); },
    getLocalEffectStylesAsync: function () { return later([]); },
    viewport: { center: { x: 0, y: 0 }, zoom: 1, scrollAndZoomIntoView: function (nodes) { if (nodes && nodes.length) page.selection = nodes.filter(function (n) { return n && n.type !== 'PAGE'; }); } },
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

  // ── The canvas beside the plugin: the file's screens to choose from, each as it is drawn ─────────────────────
  var CANVAS = document.getElementById('figma-canvas');
  var pick = SC && window.__FIGMA_SELECT__ ? SC.find(window.__FIGMA_SELECT__) : null;
  if (SC && CANVAS) {
    var items = (pick ? [pick] : []).concat(SC.screens.filter(function (s) { return s !== pick; }));
    var btns = items.map(function (n) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'web-layer';
      b.innerHTML = '<span class="web-layer-pic"></span>';
      b.setAttribute('aria-label', n.name); b.title = n.name;
      b.addEventListener('click', function () { page.selection = [n]; });
      CANVAS.appendChild(b);
      SC.exportNode(n, { format: 'PNG', constraint: { type: 'SCALE', value: 0.5 } }).then(function (bytes) {
        if (!bytes.length) return;
        var img = document.createElement('img'); img.alt = '';
        img.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
        b.querySelector('.web-layer-pic').appendChild(img);
      });
      return { b: b, n: n };
    });
    window.__FIGMA_CANVAS__ = function (sel) { btns.forEach(function (x) { x.b.setAttribute('aria-pressed', sel.indexOf(x.n) >= 0 ? 'true' : 'false'); }); };
    window.__FIGMA_CANVAS__([]);
  }
  // The layer it opens on is chosen, as if the person had selected it in Figma.
  if (pick) page.selection = [pick];
})();
