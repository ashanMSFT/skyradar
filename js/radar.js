import { radarPosition } from "./geo.js";

const GREEN = "#39ff7a";
const AMBER = "#ffd23f";
const SWEEP_MS = 30000; // time for one full rotation of the sweep
const FRAME_MS = 33; // the glasses panel runs at 30 Hz; a faster loop only wastes power

/** Display-only radar. Selection is driven from the focusable aircraft list (no pointer on the glasses). */
export class Radar {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.aircraft = [];
    this.user = null;
    this.rangeKm = 100;
    this.selected = null;
    this.running = false;
    this.last = 0;
    this.start = performance.now();
    new ResizeObserver(() => this.#resize()).observe(canvas.parentElement);
    this.#resize();
  }

  setData(user, aircraft) {
    this.user = user;
    this.aircraft = aircraft;
  }

  select(icao24) {
    this.selected = icao24;
  }

  /** Animate only while the radar is on screen. */
  setRunning(on) {
    if (on === this.running) return;
    this.running = on;
    if (on) requestAnimationFrame((t) => this.#frame(t));
  }

  #resize() {
    const box = this.canvas.parentElement;
    const size = Math.max(120, Math.min(box.clientWidth, box.clientHeight) || 290);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = this.canvas.style.height = `${size}px`;
    this.canvas.width = this.canvas.height = size * dpr;
    this.size = size;
    this.dpr = dpr;
  }

  #frame(t) {
    if (!this.running) return;
    if (t - this.last >= FRAME_MS) {
      this.last = t;
      this.#draw();
    }
    requestAnimationFrame((n) => this.#frame(n));
  }

  #draw() {
    const { ctx, size, dpr } = this;
    const c = size / 2;
    const R = c - 18;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = "#04140a";
    ctx.beginPath();
    ctx.arc(c, c, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(57,255,122,0.45)";
    ctx.fillStyle = "rgba(57,255,122,0.85)";
    ctx.font = "12px monospace";
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(c, c, (R * i) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillText(`${this.rangeKm} km`, c + 4, c - R + 14);
    ctx.beginPath();
    ctx.moveTo(c - R, c);
    ctx.lineTo(c + R, c);
    ctx.moveTo(c, c - R);
    ctx.lineTo(c, c + R);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = GREEN;
    ctx.fillText("N", c, 12);
    ctx.fillText("S", c, size - 3);
    ctx.fillText("E", size - 7, c + 4);
    ctx.fillText("W", 7, c + 4);
    ctx.textAlign = "left";

    const angle = (((performance.now() - this.start) / SWEEP_MS) % 1) * Math.PI * 2 - Math.PI / 2;
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(angle - Math.PI / 2.5, c, c);
      g.addColorStop(0, "rgba(57,255,122,0)");
      g.addColorStop(0.2, "rgba(57,255,122,0.3)");
      g.addColorStop(0.2001, "rgba(57,255,122,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + R * Math.cos(angle), c + R * Math.sin(angle));
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(c, c, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (!this.user) return;
    for (const a of this.aircraft) {
      const p = radarPosition(this.user.lat, this.user.lon, a.lat, a.lon, this.rangeKm);
      if (p.r > 1) continue;
      const x = c + p.x * R;
      const y = c + p.y * R;
      const sel = a.icao24 === this.selected;
      const s = sel ? 1.6 : 1.1;
      ctx.save();
      ctx.translate(x, y);
      if (sel) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.rotate(((a.track || 0) * Math.PI) / 180);
      ctx.scale(s, s);
      ctx.fillStyle = a.onGround ? "#888" : sel ? AMBER : GREEN;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(4.5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-4.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      if (sel) {
        ctx.fillStyle = AMBER;
        ctx.font = "bold 13px monospace";
        ctx.fillText(a.callsign || a.icao24, Math.min(x + 16, size - 70), y + 4);
      }
    }
  }
}
