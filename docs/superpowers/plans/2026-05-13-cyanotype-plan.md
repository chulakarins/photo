# 蓝晒 Cyanotype — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure frontend H5 SPA that applies a real-time adjustable cyanotype (蓝晒) photo effect with procedural paper texture and aging, then exports to PNG.

**Architecture:** Single HTML page, 3 JS modules (cyanotype.js for pixel processing, ui.js for DOM management, app.js as controller), 1 CSS file. All image processing via Canvas 2D pixel manipulation. Zero external dependencies. Procedural paper grain — no external assets needed.

**Tech Stack:** Vanilla JS ES6+, Canvas 2D API, FileReader API, CSS Flexbox, no build tools

---

### File Responsibilities

| File | Responsibility | Interfaces |
|------|---------------|------------|
| `index.html` | SPA entry, HTML structure, load CSS + JS | — |
| `css/style.css` | Dark theme, left-right layout, responsive <768px, slider styling | — |
| `js/cyanotype.js` | Pure pixel-processing functions. Takes ImageData + params, returns ImageData. No DOM access. | `processImage(imageData, params)` |
| `js/ui.js` | DOM creation, event binding, preview canvas management, toast, drag-drop. Exposes callbacks. | `UI.init()`, `UI.setPreviewCanvas(canvas)`, `UI.onSliderChange(fn)`, `UI.onFileSelect(fn)`, `UI.onExport(fn)`, `UI.onToggleView(fn)`, `UI.showToast(msg)` |
| `js/app.js` | Controller: holds state (original Image, params, viewMode), wires UI events to cyanotype.js, manages debounce, export pipeline | `App.init()` |

---

### Task 1: Project Scaffold — HTML + CSS

**Files:**
- Create: `~/cyanotype/index.html`
- Create: `~/cyanotype/css/style.css`

- [ ] **Step 1: Write index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, viewport-fit=cover">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <title>蓝晒 Cyanotype</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div id="app">
    <div class="layout">
      <div class="preview-panel" id="preview-panel">
        <div class="preview-empty" id="preview-empty">
          <div class="empty-icon">&#x1F5BC;</div>
          <p class="empty-text">选择照片开始</p>
        </div>
        <canvas id="preview-canvas" style="display:none"></canvas>
        <div class="preview-toggle" id="preview-toggle" style="display:none">
          <button class="toggle-btn active" data-view="cyanotype">蓝晒</button>
          <button class="toggle-btn" data-view="original">原图</button>
        </div>
      </div>
      <div class="control-panel" id="control-panel">
        <div class="upload-zone" id="upload-zone">
          <button class="btn-upload" id="btn-upload">选择照片</button>
          <p class="upload-hint">或拖拽图片到此处</p>
          <input type="file" accept="image/jpeg,image/png,image/webp" id="file-input" style="display:none">
        </div>
        <div class="sliders" id="sliders" style="display:none">
          <div class="slider-group">
            <div class="slider-header">
              <label>蓝调深度</label>
              <span class="slider-value" id="val-depth">60%</span>
            </div>
            <input type="range" id="slider-depth" min="0" max="100" value="60">
          </div>
          <div class="slider-group">
            <div class="slider-header">
              <label>纹理强度</label>
              <span class="slider-value" id="val-texture">30%</span>
            </div>
            <input type="range" id="slider-texture" min="0" max="100" value="30">
          </div>
          <div class="slider-group">
            <div class="slider-header">
              <label>做旧程度</label>
              <span class="slider-value" id="val-aging">15%</span>
            </div>
            <input type="range" id="slider-aging" min="0" max="100" value="15">
          </div>
        </div>
        <button class="btn-export" id="btn-export" style="display:none">导出图片</button>
      </div>
    </div>
    <div class="toast" id="toast" style="display:none"></div>
  </div>
  <script src="js/cyanotype.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Write css/style.css**

```css
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg-primary: #0a0a1a;
  --bg-panel: #12122a;
  --bg-control: #1a1a35;
  --text-primary: #e0e0ff;
  --text-secondary: #8888aa;
  --accent: #2563eb;
  --accent-hover: #3b82f6;
  --border: #2a2a4a;
  --radius: 8px;
}

html, body {
  height: 100%;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  overflow: hidden;
}

#app { height: 100%; }

/* Layout */
.layout {
  display: flex;
  height: 100%;
}

/* Preview Panel */
.preview-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-primary);
  position: relative;
  min-width: 0;
}

.preview-empty {
  text-align: center;
  color: var(--text-secondary);
}

.empty-icon { font-size: 48px; margin-bottom: 12px; }
.empty-text { font-size: 14px; }

.preview-panel canvas {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.preview-toggle {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 4px;
  background: rgba(10,10,26,0.8);
  border-radius: var(--radius);
  padding: 3px;
}

.toggle-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.toggle-btn.active {
  background: var(--accent);
  color: #fff;
}

/* Control Panel */
.control-panel {
  width: 320px;
  background: var(--bg-panel);
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
  border-left: 1px solid var(--border);
}

.upload-zone {
  text-align: center;
  padding: 32px 16px;
  border: 2px dashed var(--border);
  border-radius: var(--radius);
  transition: border-color 0.2s;
}

.upload-zone.drag-over {
  border-color: var(--accent);
  background: rgba(37,99,235,0.05);
}

.btn-upload {
  background: var(--accent);
  color: #fff;
  border: none;
  padding: 10px 24px;
  border-radius: var(--radius);
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-upload:hover { background: var(--accent-hover); }

.upload-hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-secondary);
}

/* Sliders */
.slider-group {
  margin-bottom: 8px;
}

.slider-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}

.slider-header label {
  font-size: 13px;
  color: var(--text-primary);
}

.slider-value {
  font-size: 12px;
  color: var(--text-secondary);
}

input[type="range"] {
  -webkit-appearance: none;
  width: 100%;
  height: 6px;
  background: var(--border);
  border-radius: 3px;
  outline: none;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--accent);
  cursor: pointer;
  border: 2px solid #fff;
}

/* Export Button */
.btn-export {
  background: var(--accent);
  color: #fff;
  border: none;
  padding: 12px;
  border-radius: var(--radius);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  width: 100%;
}

.btn-export:hover { background: var(--accent-hover); }

/* Toast */
.toast {
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.85);
  color: #fff;
  padding: 10px 24px;
  border-radius: 20px;
  font-size: 13px;
  z-index: 100;
  pointer-events: none;
  animation: toast-in 0.3s ease;
}

@keyframes toast-in {
  from { opacity: 0; transform: translateX(-50%) translateY(8px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

/* Responsive: stack on mobile */
@media (max-width: 768px) {
  .layout {
    flex-direction: column;
  }

  .preview-panel {
    flex: none;
    height: 45vh;
  }

  .control-panel {
    width: 100%;
    flex: 1;
    border-left: none;
    border-top: 1px solid var(--border);
    padding: 16px;
    gap: 14px;
  }
}
```

- [ ] **Step 3: Verify files exist and structure is correct**

```bash
ls -la ~/cyanotype/index.html ~/cyanotype/css/style.css
```

- [ ] **Step 4: Commit**

```bash
cd ~/cyanotype && git init && git add index.html css/style.css && git commit -m "feat: project scaffold — HTML structure + dark CSS theme with responsive layout"
```

---

### Task 2: Core Algorithm — cyanotype.js

**Files:**
- Create: `~/cyanotype/js/cyanotype.js`

- [ ] **Step 1: Write cyanotype.js**

```js
// cyanotype.js — Blue-cyanotype pixel processing pipeline
// All functions are pure: ImageData in → ImageData out, no DOM access

const CYANOTYPE = (() => {

  // Prussian blue gradient endpoints
  const DARK  = [8, 30, 55];    // deep Prussian blue (shadows)
  const LIGHT = [245, 250, 255]; // blue-white (highlights)

  // ---- helpers ----

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * S-curve contrast enhancement on [0,1]
   * steepness 0 = linear, higher = more contrast
   */
  function sCurve(x, steepness) {
    if (steepness <= 0) return x;
    // Rescale: center at 0, apply sigmoid, re-center
    const s = 1 + steepness * 4;
    return 1 / (1 + Math.exp(-s * (x - 0.5)));
  }

  // ---- main pipeline ----

  /**
   * Process an image through the cyanotype pipeline.
   *
   * @param {ImageData} imageData — source pixels
   * @param {Object} params
   * @param {number} params.blueDepth — 0..1 blue saturation
   * @param {number} params.textureIntensity — 0..1 paper grain
   * @param {number} params.aging — 0..1 vintage warmth + fade
   * @param {number} [params.contrast] — 0..1 S-curve steepness, default 0.5
   * @returns {ImageData}
   */
  function processImage(imageData, params) {
    const { blueDepth, textureIntensity, aging, contrast = 0.5 } = params;
    const src = imageData.data;
    const dst = new Uint8ClampedArray(src.length);
    const w = imageData.width, h = imageData.height;

    for (let i = 0; i < src.length; i += 4) {
      let r = src[i];
      let g = src[i + 1];
      let b = src[i + 2];

      // 1. Desaturate (luminance-preserving)
      let gray = 0.299 * r + 0.587 * g + 0.114 * b;

      // 2. S-curve contrast
      let t = clamp(gray / 255, 0, 1);
      t = sCurve(t, contrast);
      gray = t * 255;

      // 3. Blue tone mapping with depth blend
      const tone = clamp(gray / 255, 0, 1);
      const blueR = lerp(DARK[0], LIGHT[0], tone);
      const blueG = lerp(DARK[1], LIGHT[1], tone);
      const blueB = lerp(DARK[2], LIGHT[2], tone);

      r = lerp(gray, blueR, blueDepth);
      g = lerp(gray, blueG, blueDepth);
      b = lerp(gray, blueB, blueDepth);

      // 4. Procedural paper grain (per-pixel noise)
      if (textureIntensity > 0) {
        const noise = (Math.random() - 0.5) * textureIntensity * 100;
        r = clamp(r + noise, 0, 255);
        g = clamp(g + noise, 0, 255);
        b = clamp(b + noise, 0, 255);
      }

      // 5. Aging — warm tint + blue channel fade
      if (aging > 0) {
        r = lerp(r, r * (1 + aging * 0.12), aging);         // warm red push
        g = lerp(g, g * (1 - aging * 0.06), aging);         // slight green fade
        b = lerp(b, b * (1 - aging * 0.30), aging);         // blue channel fade
      }

      dst[i]     = clamp(r, 0, 255);
      dst[i + 1] = clamp(g, 0, 255);
      dst[i + 2] = clamp(b, 0, 255);
      dst[i + 3] = src[i + 3]; // preserve alpha
    }

    return new ImageData(dst, w, h);
  }

  return { processImage };
})();
```

- [ ] **Step 2: Commit**

```bash
cd ~/cyanotype && git add js/cyanotype.js && git commit -m "feat: cyanotype.js — pixel processing pipeline (grayscale → tone curve → blue map → grain → aging)"
```

---

### Task 3: UI Module — ui.js

**Files:**
- Create: `~/cyanotype/js/ui.js`

- [ ] **Step 1: Write ui.js**

```js
// ui.js — DOM management, event binding, preview canvas

const UI = (() => {

  // ---- element refs ----
  const $ = (sel) => document.querySelector(sel);

  let els = {};
  let callbacks = {
    onFileSelect: null,
    onSliderChange: null,
    onExport: null,
    onToggleView: null,
  };

  // ---- init ----

  function init() {
    els.previewPanel   = $('#preview-panel');
    els.previewEmpty   = $('#preview-empty');
    els.previewCanvas  = $('#preview-canvas');
    els.previewToggle  = $('#preview-toggle');
    els.uploadZone     = $('#upload-zone');
    els.btnUpload      = $('#btn-upload');
    els.fileInput      = $('#file-input');
    els.sliders        = $('#sliders');
    els.sliderDepth    = $('#slider-depth');
    els.sliderTexture  = $('#slider-texture');
    els.sliderAging    = $('#slider-aging');
    els.valDepth       = $('#val-depth');
    els.valTexture     = $('#val-texture');
    els.valAging       = $('#val-aging');
    els.btnExport      = $('#btn-export');
    els.toast          = $('#toast');

    _bindUpload();
    _bindSliders();
    _bindExport();
    _bindToggleView();
    _bindDragDrop();
  }

  // ---- file upload ----

  function _bindUpload() {
    els.btnUpload.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) _handleFile(file);
      els.fileInput.value = ''; // allow re-select same file
    });
  }

  function _handleFile(file) {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('仅支持 JPEG / PNG / WebP 格式');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast('图片不能超过 20MB');
      return;
    }
    if (callbacks.onFileSelect) callbacks.onFileSelect(file);
  }

  // ---- drag & drop ----

  function _bindDragDrop() {
    const zone = els.uploadZone;
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => {
      zone.classList.remove('drag-over');
    });
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) _handleFile(file);
    });
  }

  // ---- sliders ----

  function _bindSliders() {
    const onChange = () => {
      const params = {
        blueDepth:         parseInt(els.sliderDepth.value)   / 100,
        textureIntensity:  parseInt(els.sliderTexture.value) / 100,
        aging:             parseInt(els.sliderAging.value)   / 100,
      };
      els.valDepth.textContent   = Math.round(params.blueDepth * 100) + '%';
      els.valTexture.textContent = Math.round(params.textureIntensity * 100) + '%';
      els.valAging.textContent   = Math.round(params.aging * 100) + '%';
      if (callbacks.onSliderChange) callbacks.onSliderChange(params);
    };

    els.sliderDepth.addEventListener('input', onChange);
    els.sliderTexture.addEventListener('input', onChange);
    els.sliderAging.addEventListener('input', onChange);
  }

  // ---- export ----

  function _bindExport() {
    els.btnExport.addEventListener('click', () => {
      if (callbacks.onExport) callbacks.onExport();
    });
  }

  // ---- preview toggle ----

  function _bindToggleView() {
    els.previewToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      els.previewToggle.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view; // 'cyanotype' | 'original'
      if (callbacks.onToggleView) callbacks.onToggleView(view);
    });
  }

  // ---- public ----

  /** Show the canvas preview, hide empty state, reveal controls */
  function showEditor() {
    els.previewEmpty.style.display = 'none';
    els.previewCanvas.style.display = '';
    els.previewToggle.style.display = '';
    els.uploadZone.style.display = 'none';
    els.sliders.style.display = '';
    els.btnExport.style.display = '';
  }

  /** Draw an Image or Canvas onto the preview canvas, fitting within bounds */
  function setPreview(source) {
    const container = els.previewPanel;
    const maxW = container.clientWidth * 0.9;
    const maxH = container.clientHeight * 0.85;
    const scale = Math.min(maxW / source.width, maxH / source.height, 1);
    const cw = Math.round(source.width * scale);
    const ch = Math.round(source.height * scale);

    const canvas = els.previewCanvas;
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, cw, ch);
  }

  /** Get the preview canvas element (for pixel processing on it) */
  function getPreviewCanvas() {
    return els.previewCanvas;
  }

  /** Get current preview canvas rendering context */
  function getPreviewCtx() {
    return els.previewCanvas.getContext('2d');
  }

  /** Show a toast message, auto-hide after 2.5s */
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.style.display = '';
    clearTimeout(els.toast._timer);
    els.toast._timer = setTimeout(() => {
      els.toast.style.display = 'none';
    }, 2500);
  }

  // ---- callback setters ----

  function onFileSelect(fn)    { callbacks.onFileSelect = fn; }
  function onSliderChange(fn)  { callbacks.onSliderChange = fn; }
  function onExport(fn)        { callbacks.onExport = fn; }
  function onToggleView(fn)    { callbacks.onToggleView = fn; }

  return {
    init,
    showEditor,
    setPreview,
    getPreviewCanvas,
    getPreviewCtx,
    showToast,
    onFileSelect,
    onSliderChange,
    onExport,
    onToggleView,
  };
})();
```

- [ ] **Step 2: Commit**

```bash
cd ~/cyanotype && git add js/ui.js && git commit -m "feat: ui.js — DOM management, file upload, sliders, drag-drop, toast"
```

---

### Task 4: App Controller — app.js

**Files:**
- Create: `~/cyanotype/js/app.js`

- [ ] **Step 1: Write app.js**

```js
// app.js — Controller: wires UI events to cyanotype engine, manages state

const App = (() => {

  // ---- state ----
  let originalImage = null;    // HTMLImageElement — the loaded photo
  let originalImageData = null; // ImageData of the loaded photo (for original toggle)
  let currentParams = {
    blueDepth: 0.6,
    textureIntensity: 0.3,
    aging: 0.15,
  };
  let currentView = 'cyanotype'; // 'cyanotype' | 'original'
  let debounceTimer = null;

  // ---- init ----

  function init() {
    UI.init();
    UI.onFileSelect(_handleFile);
    UI.onSliderChange(_handleSliderChange);
    UI.onExport(_handleExport);
    UI.onToggleView(_handleToggleView);
  }

  // ---- file handling ----

  function _handleFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        originalImage = img;
        // Extract original ImageData for "original" toggle
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        originalImageData = ctx.getImageData(0, 0, img.width, img.height);

        UI.showEditor();
        _renderPreview();
      };
      img.onerror = () => {
        UI.showToast('图片加载失败');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ---- rendering ----

  function _renderPreview() {
    if (!originalImage) return;

    if (currentView === 'original') {
      UI.setPreview(originalImage);
      return;
    }

    // Downscale source for preview performance (max 400px)
    const maxDim = 400;
    const srcW = originalImage.width;
    const srcH = originalImage.height;
    const scale = Math.min(maxDim / srcW, maxDim / srcH, 1);
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);

    // Draw to offscreen canvas
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const offCtx = off.getContext('2d');
    offCtx.drawImage(originalImage, 0, 0, w, h);
    const srcData = offCtx.getImageData(0, 0, w, h);

    // Run pipeline
    const resultData = CYANOTYPE.processImage(srcData, currentParams);

    // Put result back
    offCtx.putImageData(resultData, 0, 0);

    // Display
    UI.setPreview(off);
  }

  /** Debounced re-render on slider change */
  function _handleSliderChange(params) {
    currentParams = params;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => _renderPreview(), 150);
  }

  // ---- view toggle ----

  function _handleToggleView(view) {
    currentView = view;
    _renderPreview();
  }

  // ---- export ----

  function _handleExport() {
    if (!originalImage) return;

    const maxDim = 2048;
    const srcW = originalImage.width;
    const srcH = originalImage.height;
    const scale = Math.min(maxDim / srcW, maxDim / srcH, 1);
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const offCtx = off.getContext('2d');
    offCtx.drawImage(originalImage, 0, 0, w, h);
    const srcData = offCtx.getImageData(0, 0, w, h);

    const resultData = CYANOTYPE.processImage(srcData, currentParams);
    offCtx.putImageData(resultData, 0, 0);

    // Trigger download
    if (off.toBlob) {
      off.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        _download(url, 'cyanotype.png');
        URL.revokeObjectURL(url);
      }, 'image/png');
    } else {
      // Fallback for older browsers
      const url = off.toDataURL('image/png');
      _download(url, 'cyanotype.png');
    }

    UI.showToast('导出完成');
  }

  function _download(url, filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return { init };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
```

- [ ] **Step 2: Commit**

```bash
cd ~/cyanotype && git add js/app.js && git commit -m "feat: app.js — controller wiring file→preview→sliders→export pipeline"
```

---

### Task 5: Integration Smoke Test

- [ ] **Step 1: Start local dev server**

```bash
cd ~/cyanotype && python3 -m http.server 8080
```

- [ ] **Step 2: Manual verification checklist**

Open `http://localhost:8080` and verify:

| Check | Expected |
|-------|----------|
| Page loads | Dark theme, left-right layout visible |
| Upload an image | Canvas preview appears, controls reveal |
| Drag slider | Preview updates in real-time (~150ms debounce) |
| Toggle "原图" | Original image displays |
| Toggle "蓝晒" | Cyanotype effect reapplies |
| "导出图片" click | PNG downloads, correct filename |
| Resize to <768px | Layout stacks vertically |
| Upload non-image file | Toast "仅支持 JPEG / PNG / WebP 格式" |
| Upload >20MB file | Toast "图片不能超过 20MB" |

- [ ] **Step 3: Fix issues if any, then final commit**

```bash
cd ~/cyanotype && git add -A && git commit -m "chore: integration verified, smoke test passed"
```

---

### Module Interface Summary

```
UI.init()
UI.showEditor()                         // hide empty state, reveal canvas+controls
UI.setPreview(Image | Canvas)           // draw source onto preview canvas, fit to container
UI.getPreviewCanvas() → Canvas          // for direct pixel access if needed
UI.getPreviewCtx() → CanvasRenderingContext2D
UI.showToast(msg)                       // 2.5s auto-hide toast
UI.onFileSelect(file => {})             // validated File object
UI.onSliderChange(params => {})         // { blueDepth, textureIntensity, aging } each 0..1
UI.onExport(() => {})
UI.onToggleView('cyanotype' | 'original' => {})

CYANOTYPE.processImage(imageData, {     // ImageData → ImageData
  blueDepth: 0..1,
  textureIntensity: 0..1,
  aging: 0..1,
  contrast: 0..1 (optional, default 0.5)
})

App.init()                              // boot everything
```
