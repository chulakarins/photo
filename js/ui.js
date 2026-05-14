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
  let toastTimer = null;

  // ---- init ----

  function init() {
    els.previewPanel   = $('#preview-panel');
    els.previewEmpty   = $('#preview-empty');
    els.previewCanvas  = $('#preview-canvas');
    els.previewToggle  = $('#preview-toggle');
    els.uploadZone     = $('#upload-zone');
    els.fileInput      = document.getElementById('file-input');
    els.sliders        = $('#sliders');
    els.sliderDepth    = $('#slider-depth');
    els.sliderTexture  = $('#slider-texture');
    els.sliderAging    = $('#slider-aging');
    els.sliderNegative = $('#slider-negative');
    els.valDepth       = $('#val-depth');
    els.valTexture     = $('#val-texture');
    els.valAging       = $('#val-aging');
    els.valNegative    = $('#val-negative');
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
    // Label for="file-input" handles triggering natively — no JS click needed
    if (!els.fileInput) return;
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
    zone.addEventListener('dragleave', (e) => {
      // Only remove if actually leaving the zone (not entering a child)
      if (!zone.contains(e.relatedTarget)) {
        zone.classList.remove('drag-over');
      }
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
        blueDepth:         parseInt(els.sliderDepth.value)    / 100,
        textureIntensity:  parseInt(els.sliderTexture.value)  / 100,
        aging:             parseInt(els.sliderAging.value)    / 100,
        negativeStrength:  parseInt(els.sliderNegative.value) / 100,
      };
      els.valDepth.textContent   = Math.round(params.blueDepth * 100) + '%';
      els.valTexture.textContent = Math.round(params.textureIntensity * 100) + '%';
      els.valAging.textContent   = Math.round(params.aging * 100) + '%';
      els.valNegative.textContent = Math.round(params.negativeStrength * 100) + '%';
      if (callbacks.onSliderChange) callbacks.onSliderChange(params);
    };

    els.sliderDepth.addEventListener('input', onChange);
    els.sliderTexture.addEventListener('input', onChange);
    els.sliderAging.addEventListener('input', onChange);
    els.sliderNegative.addEventListener('input', onChange);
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
    els.sliders.style.display = '';
    els.btnExport.style.display = '';
  }

  /** Draw an Image or Canvas onto the preview canvas, fitting within bounds */
  function setPreview(source) {
    if (!source || !source.width || !source.height) return;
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
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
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
