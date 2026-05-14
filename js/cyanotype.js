// cyanotype.js — Blue-cyanotype pixel processing pipeline
// All functions are pure: ImageData in → ImageData out, no DOM access

const CYANOTYPE = (() => {

  // Prussian blue gradient endpoints
  const DARK  = [5, 18, 72];     // deep Prussian blue (shadows) — richer, less green
  const LIGHT = [185, 215, 248]; // blue-white (highlights) — noticeably blue-tinted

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

  // Deterministic pseudo-random from pixel position (stable grain)
  function pixelNoise(x, y) {
    let h = x * 374761393 + y * 668265263 + 123456789;
    h = (h ^ (h >> 13)) * 1274126177;
    h = h ^ (h >> 16);
    return (h & 0x7fffffff) / 0x7fffffff;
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

      const px = (i / 4) % w;
      const py = Math.floor((i / 4) / w);

      // 0. Negative inversion (simulate cyanotype negative step)
      const neg = params.negativeStrength || 0;
      if (neg > 0) {
        r = Math.round(lerp(r, 255 - r, neg));
        g = Math.round(lerp(g, 255 - g, neg));
        b = Math.round(lerp(b, 255 - b, neg));
      }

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
        const noise = (pixelNoise(px, py) - 0.5) * textureIntensity * 100;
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
