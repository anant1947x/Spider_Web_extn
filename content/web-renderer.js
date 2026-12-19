/* Spider Web & Dust — cached silk patches and animated supporting threads. */
class WebRenderer {
  constructor(settings) {
    this.settings = settings;
    this.webs = [];
    this.width = 0;
    this.height = 0;
    this.time = 0;
    this.scrollMotion = 0;
    this.reducedMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The scene geometry is extension-wide, not based on a hostname. This
    // makes the same settings read as the same abandoned room on every page.
    this._baseSeed = this._hashString(this._sceneKey());
  }

  _sceneKey() {
    return [
      'spw-global-web-layout-v4',
      this.settings.webDensity || 'medium',
      this.settings.dustIntensity || 'medium'
    ].join('::');
  }

  _hashString(value) {
    let hash = 0;
    for (let index = 0; index < value.length; index++) {
      hash = ((hash << 5) - hash) + value.charCodeAt(index);
      hash |= 0;
    }
    return Math.abs(hash) || 42;
  }

  _mulberry32(seed) {
    return function () {
      let value = seed += 0x6D2B79F5;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  onResize(width, height) {
    this.width = width;
    this.height = height;
    this.generateWebs();
  }

  getDensityConfig() {
    const density = { low: 1, medium: 2, high: 3, extreme: 4 }[this.settings.webDensity] || 2;
    return {
      corners: [0, 2, 3, 3, 4][density],
      drapes: density,
      strands: density * 2,
      age: Math.max(0, Math.min(1, Number(this.settings._ageIntensity) || 0))
    };
  }

  generateWebs() {
    this.cleanAll();
    if (!this.width || !this.height) return;
    const { corners, drapes, strands, age } = this.getDensityConfig();
    const rng = this._mulberry32(this._baseSeed);
    const w = this.width, h = this.height;
    const short = Math.min(w, h);
    const add = (x, y, width, height, angle, mirror, corner, opacity) => {
      const cos = Math.round(Math.cos(angle)), sin = Math.round(Math.sin(angle));
      const tile = this._weave(rng, width, height, corner, { x: sin * mirror, y: cos });
      const dx = width * cos * mirror - height * sin;
      const dy = width * sin * mirror + height * cos;
      this.webs.push({
        type: 'patch', x, y, width, height, angle, mirror, tile,
        bounds: { left: Math.min(x, x + dx), right: Math.max(x, x + dx),
          top: Math.min(y, y + dy), bottom: Math.max(y, y + dy) },
        opacity: Math.min(1, opacity + 0.13 * age), fade: 1, cleanStrength: 0.32
      });
    };
    for (let i = 0; i < corners; i++) {
      const right = i % 2 === 1, bottom = i >= 2;
      const scale = short * [0.47, 0.36, 0.31, 0.39][i];
      add(right ? w : 0, bottom ? h : 0, scale * (1 + rng() * 0.13), scale * (0.75 + rng() * 0.36),
        bottom ? Math.PI : 0, right !== bottom ? -1 : 1, true, [0.97, 0.86, 0.7, 0.81][i]);
    }
    const slots = [
      [w * 0.38, 0, 0, 0.4, 0.16],
      [w, h * 0.25, Math.PI / 2, 0.31, 0.11],
      [0, h * 0.75, -Math.PI / 2, 0.26, 0.085],
      [w * 0.73, h, Math.PI, 0.35, 0.14]
    ];
    for (const [x, y, angle, length, depth] of slots.slice(0, drapes)) {
      add(x, y, short * length, short * depth, angle, 1, false, 0.74);
    }
    // Long loose loops tie the hanging patch back to the corners.
    const paths = this.getStrandBlueprints().slice(0, strands);
    for (const [x1, x2, drop] of [[0.16, 0.62, 0.22], [0.27, 0.83, 0.13], [0.48, 0.89, 0.19]].slice(0, drapes)) {
      paths.push({ start: { x: w * x1, y: 0 }, end: { x: w * x2, y: 0 },
        control: { x: w * (x1 * 0.57 + x2 * 0.43), y: short * drop } });
    }
    for (const path of paths) {
      this.webs.push({ type: 'strand', ...path, opacity: 0.27 + rng() * 0.15 + age * 0.09,
        thickness: 0.57 + rng() * 0.29, phase: rng() * 2 * Math.PI, fade: 1, cleanStrength: 0.46 });
    }
  }

  // Bake hundreds of threads into a small transparent tile once per layout.
  // The frame is pinned to the two walls. Each spoke ends on that frame,
  // so when the weave breaks the surviving lines still have real anchors.
_weave(rng, width, height, corner, gravity) {
    const canvas = document.createElement('canvas');
    const scale = Math.min(2, 1200 / Math.max(width, height));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const silk = this.settings.webColor || '#e6ded1';
    const dark = this.settings._adaptiveColors?.isDark !== false;
    const pt = (x, y) => ({ x: x * width, y: y * height });
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const size = Math.min(1.25, Math.max(0.76, width / 340));
    ctx.lineCap = 'round';

    const thread = (a, b, weight, sag, shine = 1, mid = lerp(a, b, 0.5)) => {
      mid.x += sag * gravity.x;
      mid.y += sag * gravity.y;
      const path = new Path2D();
      path.moveTo(a.x, a.y);
      path.quadraticCurveTo(mid.x, mid.y, b.x, b.y);
      const light = (0.56 + rng() * 0.44) * shine;
      // A narrow occlusion line gives the same silk depth over white pages.
      ctx.save();
      ctx.translate(0.95 * gravity.x, 0.95 * gravity.y);
      ctx.lineWidth = weight * size * 1.55;
      ctx.strokeStyle = '#241d19';
      ctx.globalAlpha = light * (dark ? 0.37 : 0.22);
      ctx.stroke(path);
      ctx.restore();
      ctx.strokeStyle = silk;
      ctx.globalAlpha = light * (dark ? 0.89 : 0.7);
      ctx.lineWidth = weight * size;
      ctx.stroke(path);
      const point = t => {
        return lerp(lerp(a, mid, t), lerp(mid, b, t), t);
      };
      // Dust collects in small groups along some strands.
      if (rng() < 0.28) {
        const t = rng() * 0.8;
        const count = 2 + rng() * 6;
        for (let i = 0; i < count; i++) {
          const p = point(t + rng() * 0.2);
          const radius = (0.19 + rng() ** 3 * 0.93) * size;
          ctx.fillStyle = rng() < 0.35 ? '#655646' : silk;
          ctx.beginPath();
          ctx.arc(p.x, p.y + radius * 0.6, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return point;
    };

    const hub = corner ? pt(0.145 + rng() * 0.09, 0.16 + rng() * 0.075)
      : pt(0.26 + rng() * 0.41, 0.21 + rng() * 0.12);
    const frame = corner
      ? [pt(0, 0), pt(0.37, 0), pt(0.99, 0), pt(0.54, 0.12 + rng() * 0.13),
         pt(0.4, 0.31 + rng() * 0.15), pt(0.08 + rng() * 0.11, 0.57), pt(0, 0.97), pt(0, 0.34)]
      : [pt(0.01, 0), pt(0.33, 0), pt(0.64, 0), pt(0.99, 0),
         pt(0.68 + rng() * 0.12, 0.26), pt(0.37, 0.44 + rng() * 0.14), pt(0.22, 0.34)];
    const spokes = [];
    for (let i = 0; i < frame.length; i++) {
      const a = frame[i], b = frame[(i + 1) % frame.length];
      const edge = thread(a, b, 0.59, Math.abs(a.x - b.x) * (0.04 + rng() * 0.18), 0.75);
      const count = 3 + Math.floor(rng() * 3);
      for (let j = 0; j < count; j++) {
        const anchor = edge(j ? (j + 0.48 * (rng() - 0.5)) / count : 0);
        const root = lerp(hub, anchor, rng() * 0.15);
        const strand = thread(root, anchor, j === 0 ? 0.88 : 0.49, rng() * height * 0.04);
        spokes.push(strand);
        if (rng() < 0.56) {
          const split = strand(0.4 + rng() * 0.47);
          thread(split, edge((j + rng()) / count), 0.46, rng() * 5);
        }
      }
    }

    // Looser spacing toward the rim, with torn sectors and a few repairs.
    const rows = [0.06];
    while (rows[rows.length - 1] < 0.87) {
      const r = rows[rows.length - 1];
      rows.push(r + (0.028 + r * 0.084) * (0.63 + rng() * 0.81));
    }
    const knots = spokes.map(spoke => rows.map(r => spoke(r + (rng() - 0.5) * r * 0.09)));
    for (let i = 0; i < spokes.length; i++) {
      const left = knots[i], right = knots[(i + 1) % spokes.length];
      const torn = rng() < (corner ? 0.27 : 0.49);
      for (let row = 1; row < rows.length; row++) {
        const a = left[row], b = right[row];
        const span = Math.hypot(b.x - a.x, b.y - a.y);
        if (torn && row > 3 && rng() < 0.78) continue;
        if (rng() < 0.17) continue;
        const mid = lerp(a, b, 0.5);
        const tension = (0.15 + rng() * 0.26) * span;
        const angle = Math.atan2(hub.y - mid.y, hub.x - mid.x);
        const bend = { x: mid.x + Math.cos(angle) * tension, y: mid.y + Math.sin(angle) * tension + span * 0.056 };
        thread(a, b, 0.47 + rng() * 0.33, 0, 1, bend);
        if (rng() < 0.3) thread(left[row - 1], b, 0.44, span * 0.12, 0.74);
      }
      // Fine irregular strands accumulate behind the stronger radial net.
      for (let j = 0; j < 6; j++) {
        const a = spokes[i](rng() ** 1.4);
        const b = spokes[(i + 1 + Math.floor(rng() * 4)) % spokes.length](rng());
        thread(a, b, 0.39, rng() * height * 0.055, 0.62);
      }
    }
    // Sagging support lines, torn tails and soft flecks beyond the main weave.
    const outside = corner ? [frame[2], frame[3], frame[4], frame[5], frame[6]]
      : [frame[0], frame[6], frame[5], frame[4], frame[3]];
    for (let i = 0; i < outside.length - 2; i++) {
      const [a, knot, b] = outside.slice(i, i + 3);
      const bridge = thread(a, b, 0.69, (0.08 + rng() * 0.21) * height);
      for (let j = 0; j < 7; j++) {
        const tie = bridge(rng());
        thread(lerp(knot, j % 2 ? a : b, rng() * 0.65), tie, 0.45, rng() * height * 0.12);
        if (rng() < 0.42) {
          const drift = (rng() - 0.5) * width * 0.05;
          const drop = height * (0.02 + rng() ** 2 * 0.23);
          const end = { x: tie.x + drift * gravity.y + drop * gravity.x,
            y: tie.y + drop * gravity.y - drift * gravity.x };
          thread(tie, end, 0.49, 0, 0.8);
        }
      }
    }
    return canvas;
  }

  getStrandBlueprints() {
    const width = this.width;
    const height = this.height;

    // Every endpoint lies on a screen edge or a screen corner. This is the
    // structural difference that makes long threads feel connected to walls.
    return [
      { start: { x: 0, y: 0 }, control: { x: width * 0.34, y: height * 0.23 }, end: { x: width, y: height * 0.27 } },
      { start: { x: width, y: 0 }, control: { x: width * 0.62, y: height * 0.26 }, end: { x: 0, y: height * 0.31 } },
      { start: { x: 0, y: height }, control: { x: width * 0.14, y: height * 0.68 }, end: { x: width * 0.23, y: 0 } },
      { start: { x: width, y: height }, control: { x: width * 0.86, y: height * 0.64 }, end: { x: width * 0.77, y: 0 } },
      { start: { x: 0, y: height * 0.64 }, control: { x: width * 0.43, y: height * 0.88 }, end: { x: width, y: height * 0.77 } },
      { start: { x: width, y: height * 0.47 }, control: { x: width * 0.78, y: height * 0.72 }, end: { x: width * 0.67, y: height } },
      { start: { x: 0, y: height * 0.25 }, control: { x: width * 0.2, y: height * 0.52 }, end: { x: width * 0.34, y: height } },
      { start: { x: width * 0.45, y: 0 }, control: { x: width * 0.57, y: height * 0.48 }, end: { x: width * 0.79, y: height } }
    ];
  }

  setScrollMotion(impulse) {
    this.scrollMotion = Math.max(-18, Math.min(18, Number(impulse) || 0));
  }

  update(delta) {
    this.time += delta;
  }

  render(ctx) {
    ctx.save();
    for (const item of this.webs) {
      ctx.globalAlpha = item.opacity * item.fade;
      if (item.type === 'patch') {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.angle);
        ctx.scale(item.mirror, 1);
        ctx.drawImage(item.tile, 0, 0, item.width, item.height);
        ctx.restore();
        continue;
      }

      const { start, control, end } = item;
      const sway = this.reducedMotion ? 0 : Math.sin(this.time * 0.47 + item.phase) * 1.65 + this.scrollMotion * 0.19;
      const path = new Path2D();
      path.moveTo(start.x, start.y);
      path.quadraticCurveTo(control.x + sway * 0.32, control.y + sway, end.x, end.y);
      ctx.save();
      ctx.translate(0.5, 1.2);
      ctx.strokeStyle = 'rgba(35, 28, 21, 0.31)';
      ctx.lineWidth = item.thickness * 1.25;
      ctx.stroke(path);
      ctx.restore();
      const silk = this.settings.webColor || '#e6ded1';
      const gradient = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
      gradient.addColorStop(0, silk);
      gradient.addColorStop(0.26, silk + '84');
      gradient.addColorStop(0.45 + 0.13 * Math.cos(item.phase), silk + '30');
      gradient.addColorStop(0.74, silk + 'aa');
      gradient.addColorStop(1, silk);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = item.thickness;
      ctx.stroke(path);
    }
    ctx.restore();
  }

  cleanArea(x, y, radius) {
    for (let index = this.webs.length - 1; index >= 0; index--) {
      const item = this.webs[index];
      if (item.type === 'patch') {
        const { left, right, top, bottom } = item.bounds;
        const dx = Math.max(0, left - x, x - right);
        const dy = Math.max(0, top - y, y - bottom);
        if (dx * dx + dy * dy > radius * radius) continue;
      } else if (this._distanceToQuadratic(item, x, y) > radius + item.thickness * 4) continue;
      item.fade -= item.cleanStrength;
      if (item.fade < 0.05) this.webs.splice(index, 1);
    }
  }

  _distanceToQuadratic(path, x, y) {
    let shortest = Infinity;
    let previous = path.start;
    const steps = 22;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const inverse = 1 - t;
      const current = {
        x: inverse * inverse * path.start.x + 2 * inverse * t * path.control.x + t * t * path.end.x,
        y: inverse * inverse * path.start.y + 2 * inverse * t * path.control.y + t * t * path.end.y
      };
      shortest = Math.min(shortest, this._distanceToSegment(x, y, previous.x, previous.y, current.x, current.y));
      previous = current;
    }
    return shortest;
  }

  _distanceToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  cleanAll() {
    this.webs = [];
  }

  isAllCleaned() {
    return this.webs.length === 0;
  }

  destroy() {
    this.cleanAll();
  }
}

window.__spiderWebRenderer = WebRenderer;
