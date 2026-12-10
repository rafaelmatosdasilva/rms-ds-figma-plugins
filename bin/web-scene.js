/**
 * The layers of the design system's file, for a plugin run on the web (rms-build-web): each screen the file keeps
 * (window.__FIGMA_DATA__.screens) drawn as elements the browser lays out as Figma does (auto layout as flex boxes, the
 * rest placed where it sits), and a layer object over each with the properties a plugin reads and changes. A layer
 * measures from its element, so a text made bigger really reflows, and what it no longer fits in really overflows.
 *
 *   window.__FIGMA_SCENE__ = { page, screens, nodeById, exportNode }   read by web-host.js
 *
 * Plain ES2019, no modules: it runs before web-host.js, in one page.
 */
(function () {
  'use strict';
  var D = window.__FIGMA_DATA__ || {};
  var ICONS = D.icons || {};
  var STYLES = D.textStyles || {};
  var MIXED = window.__FIGMA_MIXED__ = window.__FIGMA_MIXED__ || (typeof Symbol === 'function' ? Symbol('figma.mixed') : {});
  var FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  var seq = 0, byId = {}, MASTERS = {};

  // Where the layers live: a world of its own, off the screen, at full size, so the browser lays them out as they are.
  var world = document.createElement('div');
  world.className = 'figma-world';
  world.setAttribute('aria-hidden', 'true');
  world.style.cssText = 'position:absolute;left:-200000px;top:0;width:0;height:0;overflow:visible;contain:layout style;';
  (document.body || document.documentElement).appendChild(world);

  var px = function (n) { return (Math.round(n * 100) / 100) + 'px'; };
  var JUSTIFY = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between' };
  var ALIGN = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', BASELINE: 'baseline' };
  var TYPES = { frame: 'FRAME', instance: 'INSTANCE', text: 'TEXT', shape: 'RECTANGLE' };

  // ── A layer ──────────────────────────────────────────────────────────────────────────────────────────────────
  function Layer(type, el) {
    this.id = 'web:' + (++seq);
    this.type = type;
    this.el = el;
    this.parent = null;
    this.children = [];
    this.removed = false;
    this._name = '';
    this._data = {};
    this._x = 0; this._y = 0;
    el.__layer = this;
    byId[this.id] = this;
  }
  var L = Layer.prototype;
  Object.defineProperty(L, 'name', { get: function () { return this._name; }, set: function (v) { this._name = String(v); } });

  // Does it sit where it is put (x and y its own), or where its parent's auto layout puts it?
  L._placed = function () {
    var p = this.parent;
    return !p || p.type === 'PAGE' || !p.layoutMode || p.layoutMode === 'NONE' || this.layoutPositioning === 'ABSOLUTE';
  };
  L._rect = function () { return this.el.getBoundingClientRect(); };
  L._origin = function () { return world.getBoundingClientRect(); };
  Object.defineProperty(L, 'width', { get: function () { return this.el.offsetWidth; } });
  Object.defineProperty(L, 'height', { get: function () { return this.el.offsetHeight; } });
  Object.defineProperty(L, 'x', {
    get: function () { if (this._placed()) return this._x; var r = this._rect(), q = this.parent._rect(); return r.left - q.left; },
    set: function (v) { this._x = +v || 0; if (this._placed()) this.el.style.left = px(this._x); },
  });
  Object.defineProperty(L, 'y', {
    get: function () { if (this._placed()) return this._y; var r = this._rect(), q = this.parent._rect(); return r.top - q.top; },
    set: function (v) { this._y = +v || 0; if (this._placed()) this.el.style.top = px(this._y); },
  });
  Object.defineProperty(L, 'absoluteBoundingBox', { get: function () {
    if (this.removed || !this.el.isConnected) return null;
    var r = this._rect(), o = this._origin();
    return { x: r.left - o.left, y: r.top - o.top, width: r.width, height: r.height };
  } });
  Object.defineProperty(L, 'absoluteRenderBounds', { get: function () { return this.absoluteBoundingBox; } });
  Object.defineProperty(L, 'absoluteTransform', { get: function () { var b = this.absoluteBoundingBox || { x: 0, y: 0 }; return [[1, 0, b.x], [0, 1, b.y]]; } });
  Object.defineProperty(L, 'visible', {
    get: function () { return this.el.style.display !== 'none'; },
    set: function (v) { this.el.style.display = v ? '' : 'none'; },
  });
  L.resize = function (w, h) {
    this.el.style.width = px(w); this.el.style.height = px(h);
    if (this.type === 'TEXT') { this.el.style.flex = 'none'; }
    else { this._sizeH = 'FIXED'; this._sizeV = 'FIXED'; this.el.style.flex = 'none'; }
  };
  L.resizeWithoutConstraints = L.resize;
  L.getPluginData = function (k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : ''; };
  L.setPluginData = function (k, v) { this._data[k] = String(v); };
  L.getPluginDataKeys = function () { return Object.keys(this._data); };
  L.getSharedPluginData = function () { return ''; };
  L.setSharedPluginData = function () {};
  L.findAll = function (fn) {
    var out = [];
    var walk = function (n) { n.children.forEach(function (c) { if (!fn || fn(c)) out.push(c); walk(c); }); };
    walk(this); return out;
  };
  L.findOne = function (fn) { var all = this.findAll(fn); return all[0] || null; };
  L.findChildren = function (fn) { return this.children.filter(function (c) { return !fn || fn(c); }); };
  L.findChild = function (fn) { return this.findChildren(fn)[0] || null; };
  L.findAllWithCriteria = function (c) {
    c = c || {};
    return this.findAll(function (n) {
      if (c.types && c.types.indexOf(n.type) < 0) return false;
      if (c.pluginData && c.pluginData.keys && !c.pluginData.keys.some(function (k) { return k in n._data; })) return false;
      return true;
    });
  };
  L.appendChild = function (child) { this.insertChild(this.children.length, child); };
  L.insertChild = function (i, child) {
    if (child.parent) { var p = child.parent; p.children.splice(p.children.indexOf(child), 1); }
    child.parent = this;
    this.children.splice(i, 0, child);
    var before = this.children[i + 1];
    this.el.insertBefore(child.el, before ? before.el : null);
    child._place();
  };
  L.remove = function () {
    if (this.parent) { var a = this.parent.children; var i = a.indexOf(this); if (i >= 0) a.splice(i, 1); }
    this.el.remove(); this.parent = null; this.removed = true;
    var drop = function (n) { delete byId[n.id]; n.removed = true; n.children.forEach(drop); };
    drop(this);
  };
  // How it sits in its parent: placed at its x and y, or flowing in its parent's auto layout.
  L._place = function () {
    var s = this.el.style;
    if (this._placed()) { s.position = 'absolute'; s.left = px(this._x); s.top = px(this._y); s.flex = 'none'; s.alignSelf = ''; return; }
    s.position = 'relative'; s.left = ''; s.top = '';
    this._applySizing();
  };
  // Hug, fill or fixed, on each axis, as Figma sizes a layer in auto layout.
  L._applySizing = function () {
    var s = this.el.style, p = this.parent;
    if (!p || this._placed()) return;
    var row = p.layoutMode === 'HORIZONTAL';
    var h = this.layoutSizingHorizontal, v = this.layoutSizingVertical;
    var main = row ? h : v, cross = row ? v : h;
    s.flex = main === 'FILL' ? '1 1 0' : 'none';
    s.minWidth = row && main === 'FILL' ? '0' : '';
    s.minHeight = !row && main === 'FILL' ? '0' : '';
    s.alignSelf = cross === 'FILL' ? 'stretch' : '';
    if (h === 'FIXED') s.width = px(this._w); else if (h === 'HUG') s.width = 'max-content'; else s.width = row ? '' : 'auto';
    if (v === 'FIXED') s.height = px(this._h); else s.height = '';
    if (this.type === 'TEXT') this._textMode();
  };
  Object.defineProperty(L, 'layoutSizingHorizontal', {
    get: function () { return this._sizeH || 'FIXED'; },
    set: function (v) { this._sizeH = v; if (v === 'FIXED') this._w = this.width; this._applySizing(); },
  });
  Object.defineProperty(L, 'layoutSizingVertical', {
    get: function () { return this._sizeV || 'FIXED'; },
    set: function (v) { this._sizeV = v; if (v === 'FIXED') this._h = this.height; this._applySizing(); },
  });
  // An instance's own component, the one the Components page holds under its name.
  L.getMainComponentAsync = function () { return Promise.resolve(this.type === 'INSTANCE' && this._component ? (MASTERS[this._component] || null) : null); };
  Object.defineProperty(L, 'mainComponent', { get: function () { return this.type === 'INSTANCE' && this._component ? (MASTERS[this._component] || null) : null; } });
  L.remote = false;
  Object.defineProperty(L, 'key', { get: function () { return this.type === 'COMPONENT' || this.type === 'COMPONENT_SET' ? 'web-key:' + this._name : ''; } });
  L.componentProperties = {};
  L.componentPropertyDefinitions = {};
  L.constraints = { horizontal: 'MIN', vertical: 'MIN' };
  L.layoutPositioning = 'AUTO';
  L.maxWidth = null; L.maxHeight = null; L.minWidth = null; L.minHeight = null;
  L.opacity = 1; L.locked = false; L.rotation = 0;
  Object.defineProperty(L, 'fills', {
    get: function () { return this._fills || []; },
    set: function (v) {
      this._fills = v || [];
      var f = this._fills[0], c = f && f.type === 'SOLID' && f.color;
      var css = c ? 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + (f.opacity == null ? 1 : f.opacity) + ')' : '';
      if (this.type === 'TEXT') this.el.style.color = css || 'inherit'; else this.el.style.background = css;
    },
  });
  Object.defineProperty(L, 'strokes', { get: function () { return this._strokes || []; }, set: function (v) { this._strokes = v || []; } });
  Object.defineProperty(L, 'boundVariables', { get: function () {
    var out = {};
    if (this._fills && this._fills[0] && this._fills[0].boundVariables) out.fills = [this._fills[0].boundVariables.color];
    if (this._strokes && this._strokes[0] && this._strokes[0].boundVariables) out.strokes = [this._strokes[0].boundVariables.color];
    if (this._sizeVar) out.fontSize = { type: 'VARIABLE_ALIAS', id: this._sizeVar };
    var bv = this._bv || {};
    Object.keys(bv).forEach(function (k) { if (bv[k]) out[k] = { type: 'VARIABLE_ALIAS', id: bv[k] }; });
    return out;
  } });

  // A frame's own: its auto layout, spacing and padding, read and set as Figma's.
  var frameProps = {
    layoutMode: function (v) { this._layout = v; var s = this.el.style; if (v === 'HORIZONTAL' || v === 'VERTICAL') { s.display = 'flex'; s.flexDirection = v === 'HORIZONTAL' ? 'row' : 'column'; } else { s.display = 'block'; } this.children.forEach(function (c) { c._place(); }); },
    itemSpacing: function (v) { this._gap = v; this.el.style.gap = px(v); },
    paddingTop: function (v) { this._pt = v; this.el.style.paddingTop = px(v); },
    paddingRight: function (v) { this._pr = v; this.el.style.paddingRight = px(v); },
    paddingBottom: function (v) { this._pb = v; this.el.style.paddingBottom = px(v); },
    paddingLeft: function (v) { this._pl = v; this.el.style.paddingLeft = px(v); },
    layoutWrap: function (v) { this._wrap = v; this.el.style.flexWrap = v === 'WRAP' ? 'wrap' : 'nowrap'; },
    clipsContent: function (v) { this._clips = !!v; this.el.style.overflow = v ? 'hidden' : 'visible'; },
    cornerRadius: function (v) { this._radius = v; this.el.style.borderRadius = px(v); },
    primaryAxisAlignItems: function (v) { this._justify = v; this.el.style.justifyContent = JUSTIFY[v] || 'flex-start'; },
    counterAxisAlignItems: function (v) { this._align = v; this.el.style.alignItems = ALIGN[v] || 'flex-start'; },
  };
  var FRAME_KEY = { layoutMode: '_layout', itemSpacing: '_gap', paddingTop: '_pt', paddingRight: '_pr', paddingBottom: '_pb', paddingLeft: '_pl',
    layoutWrap: '_wrap', clipsContent: '_clips', cornerRadius: '_radius', primaryAxisAlignItems: '_justify', counterAxisAlignItems: '_align' };
  var FRAME_DEF = { layoutMode: 'NONE', itemSpacing: 0, paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, layoutWrap: 'NO_WRAP',
    clipsContent: false, cornerRadius: 0, primaryAxisAlignItems: 'MIN', counterAxisAlignItems: 'MIN' };
  function Frame(type) {
    var el = document.createElement('div');
    el.style.cssText = 'box-sizing:border-box;position:absolute;';
    Layer.call(this, type || 'FRAME', el);
  }
  Frame.prototype = Object.create(L);
  Object.keys(frameProps).forEach(function (k) {
    Object.defineProperty(Frame.prototype, k, {
      get: function () { var v = this[FRAME_KEY[k]]; return v === undefined ? FRAME_DEF[k] : v; },
      set: frameProps[k],
    });
  });
  // How its own size follows: along its layout, and across it (FIXED or AUTO, as Figma says them).
  Object.defineProperty(Frame.prototype, 'primaryAxisSizingMode', { get: function () {
    var h = this.layoutMode === 'HORIZONTAL' ? this.layoutSizingHorizontal : this.layoutSizingVertical; return h === 'HUG' ? 'AUTO' : 'FIXED'; } });
  Object.defineProperty(Frame.prototype, 'counterAxisSizingMode', { get: function () {
    var h = this.layoutMode === 'HORIZONTAL' ? this.layoutSizingVertical : this.layoutSizingHorizontal; return h === 'HUG' ? 'AUTO' : 'FIXED'; } });
  Frame.prototype._copy = function () {
    var c = new Frame(this.type);
    copyInto(this, c);
    c.el.style.cssText = this.el.style.cssText;
    this.children.forEach(function (k) { c.appendChild(k._copy()); });
    return c;
  };
  var copyInto = function (from, to) {
    ['_name', '_x', '_y', '_w', '_h', '_sizeH', '_sizeV', '_layout', '_gap', '_pt', '_pr', '_pb', '_pl', '_wrap', '_clips', '_radius', '_justify', '_align',
      '_fills', '_strokes', '_sizeVar', '_component', '_bv'].forEach(function (k) { if (from[k] !== undefined) to[k] = from[k]; });
    to._data = JSON.parse(JSON.stringify(from._data));
    to.constraints = from.constraints; to.layoutPositioning = from.layoutPositioning;
  };

  // A text: its words, its size, line height and spacing, and how its box follows them.
  function Text() {
    var el = document.createElement('div');
    el.style.cssText = 'box-sizing:border-box;position:absolute;margin:0;font-family:' + FONT + ';overflow-wrap:break-word;';
    Layer.call(this, 'TEXT', el);
    this._size = 12; this._lh = null; this._ls = 0; this._auto = 'WIDTH_AND_HEIGHT'; this._weight = 400;
  }
  Text.prototype = Object.create(L);
  Object.defineProperty(Text.prototype, 'characters', { get: function () { return this.el.textContent; }, set: function (v) { this.el.textContent = v; } });
  Object.defineProperty(Text.prototype, 'fontSize', { get: function () { return this._size; }, set: function (v) { this._size = +v; this.el.style.fontSize = px(v); } });
  Object.defineProperty(Text.prototype, 'fontName', {
    get: function () { return { family: 'Inter', style: this._weight >= 700 ? 'Bold' : this._weight >= 600 ? 'Semi Bold' : this._weight >= 500 ? 'Medium' : 'Regular' }; },
    set: function () {},
  });
  Object.defineProperty(Text.prototype, 'fontWeight', { get: function () { return this._weight; } });
  Object.defineProperty(Text.prototype, 'lineHeight', {
    get: function () { return this._lh ? { unit: 'PIXELS', value: this._lh } : { unit: 'AUTO' }; },
    set: function (v) { this._lh = v && v.unit === 'PIXELS' ? +v.value : null; this.el.style.lineHeight = this._lh ? px(this._lh) : 'normal'; },
  });
  Object.defineProperty(Text.prototype, 'letterSpacing', {
    get: function () { return { unit: 'PIXELS', value: this._ls }; },
    set: function (v) { this._ls = v && v.unit === 'PIXELS' ? +v.value : 0; this.el.style.letterSpacing = px(this._ls); },
  });
  Object.defineProperty(Text.prototype, 'textAutoResize', { get: function () { return this._auto; }, set: function (v) { this._auto = v; this._textMode(); } });
  Object.defineProperty(Text.prototype, 'textStyleId', { get: function () { return this._styleId || ''; }, set: function (v) { this._styleId = v; } });
  Text.prototype.textTruncation = 'DISABLED';
  Text.prototype.maxLines = null;
  Text.prototype.textAlignHorizontal = 'LEFT';
  Text.prototype.getRangeFontSize = function () { return this._size; };
  Text.prototype.setRangeFontSize = function (a, b, v) { this.fontSize = v; };
  Text.prototype.getRangeFontName = function () { return this.fontName; };
  Text.prototype.getRangeLineHeight = function () { return this.lineHeight; };
  Text.prototype.setRangeLineHeight = function (a, b, v) { this.lineHeight = v; };
  Text.prototype.getRangeLetterSpacing = function () { return this.letterSpacing; };
  Text.prototype.setRangeLetterSpacing = function (a, b, v) { this.letterSpacing = v; };
  // Width and height: one line as long as its words. Height: its width kept, its lines wrapping. Fixed or truncated:
  // its box kept, the words beyond it spilling or cut.
  Text.prototype._textMode = function () {
    var s = this.el.style, a = this._auto;
    if (a === 'WIDTH_AND_HEIGHT') { s.whiteSpace = 'pre'; if (this.layoutSizingHorizontal !== 'FILL') s.width = 'max-content'; s.height = ''; }
    else if (a === 'HEIGHT') { s.whiteSpace = 'pre-wrap'; s.height = ''; if (this.layoutSizingHorizontal === 'FIXED' || this._placed()) s.width = px(this._w); }
    else { s.whiteSpace = 'pre-wrap'; s.width = px(this._w); s.height = px(this._h); s.overflow = a === 'TRUNCATE' ? 'hidden' : 'visible'; }
  };
  Text.prototype._copy = function () {
    var c = new Text();
    copyInto(this, c);
    ['_size', '_lh', '_ls', '_auto', '_weight', '_styleId'].forEach(function (k) { c[k] = this[k]; }, this);
    c.el.style.cssText = this.el.style.cssText; c.el.textContent = this.el.textContent;
    return c;
  };

  // A shape or an icon: a box of its size, drawn when the file keeps its drawing.
  function Shape(type) {
    var el = document.createElement('div');
    el.style.cssText = 'box-sizing:border-box;position:absolute;';
    Layer.call(this, type || 'RECTANGLE', el);
  }
  Shape.prototype = Object.create(L);
  Shape.prototype._copy = function () {
    var c = new Shape(this.type); copyInto(this, c);
    c.el.style.cssText = this.el.style.cssText; c.el.innerHTML = this.el.innerHTML;
    return c;
  };
  // A copy of a layer, its layers with it, put beside it in its parent as Figma puts one.
  L.clone = function () {
    var c = this._copy(), p = this.parent;
    if (p && p.type === 'PAGE') p.appendChild(c);
    else if (p) p.insertChild(p.children.indexOf(this) + 1, c);
    return c;
  };

  // ── Building a screen from what the file keeps ──────────────────────────────────────────────────────────────
  var rgb = function (hex) {
    var m = /^#?([0-9a-f]{6})/i.exec(hex || ''); if (!m) return null;
    var n = parseInt(m[1], 16); return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
  };
  var paint = function (f) {
    var c = f && rgb(f.hex); if (!c) return [];
    var p = { type: 'SOLID', color: c, opacity: 1, visible: true };
    if (f.id) p.boundVariables = { color: { type: 'VARIABLE_ALIAS', id: f.id } };
    return [p];
  };
  var sizing = function (n, axis) { return n['fill' + axis] ? 'FILL' : n['hug' + axis] ? 'HUG' : 'FIXED'; };
  var iconFor = function (name) {
    var key = String(name || '').replace(/^Icon-/i, '').toLowerCase();
    var hit = ICONS['Icon-' + key] || ICONS[name] || ICONS['icon-' + key];
    if (!hit) for (var k in ICONS) if (k.toLowerCase() === ('icon-' + key)) { hit = ICONS[k]; break; }
    return hit;
  };

  function build(n, parent, rootOrigin) {
    var node;
    if (n.kind === 'text') {
      node = new Text();
      node._name = n.name || 'Text';
      node.characters = n.text || '';
      node._weight = n.weight || 400; node.el.style.fontWeight = String(node._weight);
      node.fontSize = n.size || 12;
      if (n.lh) node.lineHeight = { unit: 'PIXELS', value: n.lh };
      if (n.sizeVar) node._sizeVar = n.sizeVar;
      if (n.style && STYLES[n.style]) node._styleId = STYLES[n.style].id;
      if (n.fill) node.fills = paint(n.fill);
      node._auto = n.fillW || n.w > 0 && n.fillH ? 'HEIGHT' : 'WIDTH_AND_HEIGHT';
    } else if (n.kind === 'shape' || (n.kind === 'instance' && n.textless && !n.children)) {
      node = new Shape(n.kind === 'instance' ? 'INSTANCE' : (n.type || 'RECTANGLE'));
      node._name = n.name || 'Shape';
      var icon = iconFor(n.component || n.name);
      if (icon) node.el.innerHTML = '<svg viewBox="' + icon.viewBox + '" width="100%" height="100%" fill="currentColor" style="display:block;color:#bfbfbf">' + icon.paths.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</svg>';
      if (n.fill) node.fills = paint(n.fill);
    } else {
      node = new Frame(n.kind === 'instance' ? 'INSTANCE' : (n.type === 'COMPONENT' ? 'COMPONENT' : 'FRAME'));
      node._name = n.name || 'Frame';
      node._component = n.component || null;
      var part = n.part;
      var layout = n.layout || (part ? part.layout : null);
      node.layoutMode = layout === 'HORIZONTAL' || layout === 'VERTICAL' ? layout : 'NONE';
      var pad = n.pad || (part && part.pad) || [0, 0, 0, 0];
      node.paddingTop = pad[0]; node.paddingRight = pad[1]; node.paddingBottom = pad[2]; node.paddingLeft = pad[3];
      node.itemSpacing = n.gap != null ? n.gap : part ? part.gap : 0;
      if (n.wrap) node.layoutWrap = 'WRAP';
      node.primaryAxisAlignItems = n.justify || 'MIN';
      node.counterAxisAlignItems = n.align || (part ? 'CENTER' : 'MIN');
      node.clipsContent = !!n.clips;
      if (n.radius || (part && part.radius)) node.cornerRadius = n.radius || part.radius;
      if (n.fill) node.fills = paint(n.fill); else if (part && part.fill) node.fills = paint({ hex: part.fill });
      if (n.stroke) { node._strokes = paint(n.stroke); var sc = n.stroke.hex; if (sc) node.el.style.boxShadow = 'inset 0 0 0 1px ' + sc; }
      if (part && part.minH) node.el.style.minHeight = px(part.minH);
    }
    node._w = n.w || 0; node._h = n.h || 0;
    node._sizeH = sizing(n, 'W'); node._sizeV = sizing(n, 'H');
    if (n.absolute) node.layoutPositioning = 'ABSOLUTE';
    if (node.type !== 'TEXT') { node.el.style.width = px(node._w); node.el.style.height = px(node._h); }
    // Positions are the page's: a layer's x and y are kept from its parent's corner.
    node._x = (n.x || 0) - (rootOrigin ? rootOrigin.x : 0);
    node._y = (n.y || 0) - (rootOrigin ? rootOrigin.y : 0);
    if (parent) { parent.appendChild(node); } else { world.appendChild(node.el); node._place(); }
    var origin = { x: n.x || 0, y: n.y || 0 };
    if (n.children) n.children.forEach(function (c) { build(c, node, origin); });
    // A component kept whole: its words, laid out as the component lays them out.
    else if (n.texts && n.texts.length && node instanceof Frame) {
      n.texts.forEach(function (words) {
        var t = new Text(); t._name = words; t.characters = words;
        var part = n.part || {};
        t._weight = part.weight || 400; t.el.style.fontWeight = String(t._weight);
        t.fontSize = part.size || 12; if (part.lh) t.lineHeight = { unit: 'PIXELS', value: part.lh };
        if (part.text) t.fills = paint({ hex: part.text });
        t._sizeH = 'HUG'; t._sizeV = 'HUG'; t._auto = 'WIDTH_AND_HEIGHT';
        node.appendChild(t);
      });
    }
    if (node.type === 'TEXT') node._textMode();
    return node;
  }

  // ── The pages: the screens, one under another, and the system's components ─────────────────────────────────
  var makePage = function (id, name) {
    var pg = {
      id: id, type: 'PAGE', name: name, children: [], removed: false, parent: null, _sel: [], visible: true,
      el: world,
      _rect: function () { return world.getBoundingClientRect(); },
      findAll: L.findAll, findOne: L.findOne, findAllWithCriteria: L.findAllWithCriteria, findChildren: L.findChildren, findChild: L.findChild,
      appendChild: function (c) {
        if (c.parent && c.parent !== pg) { var a = c.parent.children; a.splice(a.indexOf(c), 1); }
        if (pg.children.indexOf(c) < 0) pg.children.push(c);
        c.parent = pg; world.appendChild(c.el); c._place();
      },
      insertChild: function (i, c) { pg.appendChild(c); },
      loadAsync: function () { return Promise.resolve(); },
      getPluginData: function () { return ''; }, setPluginData: function () {},
    };
    Object.defineProperty(pg, 'selection', {
      get: function () { return pg._sel.filter(function (n) { return !n.removed; }); },
      set: function (v) { pg._sel = (v || []).slice(); if (window.__FIGMA_SELECTED__) window.__FIGMA_SELECTED__(pg._sel); },
    });
    return pg;
  };
  var page = makePage('0:1', 'Screens');
  var compPage = makePage('0:2', 'Components');
  // A layer added inside another lands in the page when its parent is the page.
  var appendTo = function (parent, node) { if (parent.type === 'PAGE') parent.appendChild(node); else parent.appendChild(node); };

  var y = 0, screens = [];
  (D.screens || []).forEach(function (s) {
    var tree = JSON.parse(JSON.stringify(s.tree));
    var root = build(tree, null, null);
    root._name = s.name;
    page.children.push(root); root.parent = page;
    root.x = 0; root.y = y; y += (tree.h || 0) + 200;
    screens.push(root);
  });
  // Each component of the system as its own master: its padding, gap, corners and colours bound to the variables its
  // layers use, and a text bound to its colour and size, so what uses a variable is found as Figma finds it.
  var cx = 0;
  // One with variants is a set of them, as Figma keeps it: each variant a component in it, named as Figma names it
  // ("Type=Warning"), with its own colours; the first is the one an instance of it shows.
  var master = function (k, v) {
    var c = new Frame('COMPONENT');
    c._name = v ? v.name : k.name; c._component = k.name; c._w = k.w; c._h = k.h; c._sizeH = 'FIXED'; c._sizeV = 'FIXED';
    c.layoutMode = k.layout; c.itemSpacing = k.gap; c.counterAxisAlignItems = 'CENTER';
    c.paddingTop = k.pad[0]; c.paddingRight = k.pad[1]; c.paddingBottom = k.pad[2]; c.paddingLeft = k.pad[3];
    if (k.radius) c.cornerRadius = k.radius;
    c._bv = k.vars;
    if (k.fill) c.fills = paint(k.fill);
    if (k.stroke) { c._strokes = paint(k.stroke); c.el.style.boxShadow = 'inset 0 0 0 1px ' + k.stroke.hex; }
    c.el.style.width = px(k.w); c.el.style.height = px(k.h);
    if (k.text) {
      var t = new Text(); t._name = 'Label'; t.characters = k.name;
      t._weight = k.weight; t.el.style.fontWeight = String(k.weight); t.fontSize = k.size;
      if (k.lh) t.lineHeight = { unit: 'PIXELS', value: k.lh };
      if (k.sizeVar) t._sizeVar = k.sizeVar;
      t.fills = paint(k.text); t._sizeH = 'HUG'; t._sizeV = 'HUG';
      c.appendChild(t); t._textMode();
    }
    return c;
  };
  (D.components || []).forEach(function (k) {
    if (!(k.variants && k.variants.length)) { var one = master(k, null); compPage.appendChild(one); one.x = cx; one.y = 0; cx += k.w + 40; MASTERS[k.name] = one; return; }
    var set = new Frame('COMPONENT_SET'); set._name = k.name; set._sizeH = 'FIXED'; set._sizeV = 'FIXED';
    var w = 16 + k.variants.length * (k.w + 16), h = k.h + 32;
    set._w = w; set._h = h; set.el.style.width = px(w); set.el.style.height = px(h);
    compPage.appendChild(set); set.x = cx; set.y = 0; cx += w + 40;
    k.variants.forEach(function (v, i) {
      var c = master({ name: k.name, w: k.w, h: k.h, layout: k.layout, gap: k.gap, pad: k.pad, radius: k.radius, vars: k.vars, fill: v.fill || k.fill, stroke: k.stroke, text: v.text || k.text, size: k.size, weight: k.weight, lh: k.lh, sizeVar: k.sizeVar }, v);
      set.appendChild(c); c.x = 16 + i * (k.w + 16); c.y = 16;
      if (!i) { MASTERS[k.name] = c; set.defaultVariant = c; }
    });
  });

  // A frame made new (figma.createFrame) lands on the page.
  var createFrame = function () { var f = new Frame('FRAME'); f._w = 100; f._h = 100; f.el.style.width = '100px'; f.el.style.height = '100px'; appendTo(page, f); return f; };

  // ── A layer as a picture ────────────────────────────────────────────────────────────────────────────────────
  // Drawn as the browser draws it: its element, styles and all, put in an SVG and painted on a canvas.
  var exportNode = function (node, settings) {
    settings = settings || {};
    if (settings.format && settings.format !== 'PNG' && settings.format !== 'JPG') return Promise.resolve(new Uint8Array(0));
    var c = settings.constraint || {};
    var b = node.absoluteBoundingBox || { width: node.width, height: node.height };
    var w = Math.max(1, Math.ceil(b.width)), h = Math.max(1, Math.ceil(b.height));
    var scale = c.type === 'SCALE' ? c.value || 1 : c.type === 'WIDTH' ? c.value / w : c.type === 'HEIGHT' ? c.value / h : 1;
    var copy = node.el.cloneNode(true);
    copy.style.position = 'relative'; copy.style.left = '0'; copy.style.top = '0'; copy.style.margin = '0';
    copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    var html = new XMLSerializer().serializeToString(copy);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject x="0" y="0" width="100%" height="100%">' + html + '</foreignObject></svg>';
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
        var g = cv.getContext('2d'); g.scale(scale, scale); g.drawImage(img, 0, 0);
        cv.toBlob(function (blob) {
          if (!blob) { resolve(new Uint8Array(0)); return; }
          blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); });
        }, settings.format === 'JPG' ? 'image/jpeg' : 'image/png');
      };
      img.onerror = function () { resolve(new Uint8Array(0)); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };
  L.exportAsync = function (settings) { return exportNode(this, settings); };

  window.__FIGMA_SCENE__ = {
    page: page, pages: [page, compPage], screens: screens, createFrame: createFrame, exportNode: exportNode,
    nodeById: function (id) { return byId[id] || null; },
    // The layer a plugin opens on: the first named so (a component's name or a layer's), else none. "Components / badge"
    // looks on that page only: the component itself, all its variants, not a screen's copy of it.
    find: function (name) {
      var hit = null, at = String(name).split(' / ');
      if (at.length === 2 && at[0] === compPage.name) {
        compPage.children.some(function (n) { if (n._name === at[1]) { hit = n; return true; } return false; });
        return hit;
      }
      screens.some(function (s) { if (s._component === name || s._name === name) { hit = s; return true; }
        hit = s.findOne(function (n) { return n._component === name || n._name === name; }); return !!hit; });
      return hit;
    },
  };
})();
