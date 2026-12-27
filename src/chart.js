/**
 * Lightweight, retina-crisp Canvas 2D trajectory chart for Explore mode.
 * Plots Mean Tau Burden, Cortical Mean, and Subcortical Mean over simulated years.
 */

export class TrajectoryChart {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    /** @type {Array<{t:number, mean:number, cort:number, sub:number}>} */
    this.history = [];
    this.maxPoints = 180;
  }

  clear() {
    this.history.length = 0;
    this.draw();
  }

  /**
   * @param {number} t
   * @param {number} mean
   * @param {number} cort
   * @param {number} sub
   */
  push(t, mean, cort, sub) {
    const last = this.history[this.history.length - 1];
    if (last && Math.abs(t - last.t) < 0.08) return;
    this.history.push({ t, mean, cort, sub });
    if (this.history.length > this.maxPoints) {
      this.history.shift();
    }
    this.draw();
  }

  draw() {
    const { canvas, ctx, history } = this;
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width || 280));
    const h = Math.max(84, Math.floor(rect.height || 96));

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padL = 28;
    const padR = 10;
    const padT = 10;
    const padB = 20;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Subtle horizontal grid lines (0, 0.5, 1.0)
    ctx.strokeStyle = 'rgba(179, 163, 204, 0.14)';
    ctx.lineWidth = 1;
    ctx.font = '600 9px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(232, 224, 245, 0.55)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const yVal of [0, 0.5, 1]) {
      const py = padT + plotH * (1 - yVal);
      ctx.beginPath();
      ctx.moveTo(padL, py);
      ctx.lineTo(padL + plotW, py);
      ctx.stroke();
      ctx.fillText(yVal.toFixed(1), padL - 5, py);
    }

    if (history.length < 2) {
      ctx.fillStyle = 'rgba(232, 224, 245, 0.45)';
      ctx.textAlign = 'center';
      ctx.fillText('Simulating tau trajectory…', padL + plotW / 2, padT + plotH / 2);
      ctx.restore();
      return;
    }

    const tMin = history[0].t;
    const tMax = Math.max(tMin + 1, history[history.length - 1].t);
    const xOf = (t) => padL + ((t - tMin) / (tMax - tMin)) * plotW;
    const yOf = (v) => padT + plotH * (1 - Math.max(0, Math.min(1, v)));

    // Time labels
    ctx.fillStyle = 'rgba(232, 224, 245, 0.52)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${tMin.toFixed(0)}y`, padL, h - 14);
    ctx.textAlign = 'right';
    ctx.fillText(`${tMax.toFixed(1)}y`, padL + plotW, h - 14);

    // Filled area under Mean Tau
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, 'rgba(235, 138, 60, 0.34)');
    grad.addColorStop(1, 'rgba(235, 138, 60, 0.02)');
    ctx.beginPath();
    ctx.moveTo(xOf(history[0].t), padT + plotH);
    for (const pt of history) ctx.lineTo(xOf(pt.t), yOf(pt.mean));
    ctx.lineTo(xOf(history[history.length - 1].t), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Helper to stroke a series
    const strokeSeries = (getter, color, width, dash = []) => {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash(dash);
      for (let i = 0; i < history.length; i++) {
        const px = xOf(history[i].t);
        const py = yOf(getter(history[i]));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    };

    strokeSeries((p) => p.sub, '#4FE0C4', 1.4, [3, 3]);
    strokeSeries((p) => p.cort, '#B3A3CC', 1.5);
    strokeSeries((p) => p.mean, '#EB8A3C', 2.2);

    // Current endpoint dot
    const last = history[history.length - 1];
    ctx.beginPath();
    ctx.arc(xOf(last.t), yOf(last.mean), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFC857';
    ctx.fill();

    ctx.restore();
  }
}
