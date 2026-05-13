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
