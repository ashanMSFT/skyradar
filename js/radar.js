import { radarPosition } from "./geo.js";

const GREEN = "#39ff7a";
const SWEEP_MS = 15000; // time for one full rotation of the sweep

export class Radar {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.aircraft = [];
    this.user = null;
    this.rangeKm = 100;
    this.selected = null;
    this.blips = [];
    this.onSelect = () => {};
    this.start = performance.now();
    canvas.addEventListener("click", (e) => this.#click(e));
    new ResizeObserver(() => this.#resize()).observe(canvas.parentElement);
    this.#resize();
    requestAnimationFrame(() => this.#frame());
  }

  setData(user, aircraft) {
    this.user = user;
    this.aircraft = aircraft;
  }

  #resize() {
    const size = Math.max(200, Math.min(this.canvas.parentElement.clientWidth, 720));
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = this.canvas.style.height = `${size}px`;
    this.canvas.width = this.canvas.height = size * dpr;
    this.size = size;
    this.dpr = dpr;
  }

  #click(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD = 18;
    for (const b of this.blips) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) [best, bestD] = [b.aircraft, d];
    }
    this.selected = best ? best.icao24 : null;
    this.onSelect(best);
  }

  #frame() {
    this.#draw();
    requestAnimationFrame(() => this.#frame());
  }

  #draw() {
    const { ctx, size, dpr } = this;
    const c = size / 2;
    const R = c - 24;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = "#031508";
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(57,255,122,0.35)";
    ctx.fillStyle = "rgba(57,255,122,0.7)";
    ctx.font = "11px monospace";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(c, c, (R * i) / 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(`${Math.round((this.rangeKm * i) / 4)} km`, c + 4, c - (R * i) / 4 + 12);
    }
    ctx.beginPath();
    ctx.moveTo(c - R, c);
    ctx.lineTo(c + R, c);
    ctx.moveTo(c, c - R);
    ctx.lineTo(c, c + R);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = GREEN;
    ctx.fillText("N", c, c - R - 8);
    ctx.fillText("S", c, c + R + 16);
    ctx.fillText("E", c + R + 12, c + 4);
    ctx.fillText("W", c - R - 12, c + 4);
    ctx.textAlign = "left";

    // Rotating sweep
    const angle = (((performance.now() - this.start) / SWEEP_MS) % 1) * Math.PI * 2 - Math.PI / 2;
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(angle - Math.PI / 2.5, c, c);
      g.addColorStop(0, "rgba(57,255,122,0)");
      g.addColorStop(0.2, "rgba(57,255,122,0.28)");
      g.addColorStop(0.2001, "rgba(57,255,122,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = GREEN;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + R * Math.cos(angle), c + R * Math.sin(angle));
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(c, c, 3, 0, Math.PI * 2);
    ctx.fill();

    this.blips = [];
    if (!this.user) return;
    for (const a of this.aircraft) {
      const p = radarPosition(this.user.lat, this.user.lon, a.lat, a.lon, this.rangeKm);
      if (p.r > 1) continue;
      const x = c + p.x * R;
      const y = c + p.y * R;
      this.blips.push({ x, y, aircraft: a });
      const sel = a.icao24 === this.selected;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(((a.track || 0) * Math.PI) / 180);
      ctx.fillStyle = a.onGround ? "#888" : sel ? "#ffd23f" : GREEN;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(4.5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-4.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (sel || this.aircraft.length < 25) {
        ctx.fillStyle = sel ? "#ffd23f" : "rgba(57,255,122,0.85)";
        ctx.fillText(a.callsign || a.icao24, x + 9, y + 3);
      }
    }
  }
}
