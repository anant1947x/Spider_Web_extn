/* Spider Web & Dust — wolf spider artwork.
   Paint the coat once at macro scale. The moving joints reuse small, transparent
   tiles, so neither the markings nor individual hairs flicker between frames. */
class SpiderCoat {
  constructor() {
    this.seed = 87341;
    this.abdomen = this.tile(46, 38, ctx => this.fur(ctx, 17, 13, false));
    this.carapace = this.tile(38, 32, ctx => this.fur(ctx, 13, 11, true));
    this.leg = [
      this.segment(26, 3.1, 2.55, [0.72]),
      this.segment(8, 2.65, 2.28, [0.26]),
      this.segment(22, 2.1, 1.54, [0.18, 0.72]),
      this.segment(17, 1.4, 0.83, [0.13, 0.68]),
      this.segment(8, 0.88, 0.39, [0.14])
    ];
  }

  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  tile(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w * 5;
    canvas.height = h * 5;
    const ctx = canvas.getContext('2d');
    ctx.scale(5, 5);
    ctx.translate(w / 2, h / 2);
    paint(ctx);
    return canvas;
  }

  oval(ctx, x, y, a, b, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  hair(ctx, x, y, dx, dy, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - dy * width, y + dx * width);
    ctx.lineTo(x + dx, y + dy);
    ctx.lineTo(x + dy * width, y - dx * width);
    ctx.fill();
  }

  fur(ctx, a, b, head) {
    const shade = ctx.createRadialGradient(-3, -4, 1, 0, 0, a);
    shade.addColorStop(0, head ? '#604538' : '#50392b');
    shade.addColorStop(0.67, '#261c19');
    shade.addColorStop(1, '#090709');
    this.oval(ctx, 0, 0, a, b, shade);
    // Grow hairs from the rim inward so their tips overlap the previous layer.
    for (let i = 5400; i > 0; i--) {
      const r = Math.sqrt(i / 5400);
      const theta = this.random() * 6.283;
      const u = r * Math.cos(theta), v = r * Math.sin(theta);
      const x = a * u, y = b * v;
      const flank = Math.abs(v) + (this.random() - 0.5) * 0.085;
      const ridge = Math.sin(3.7 * u + 0.2) * 0.035;
      let stripe, shadow;
      if (head) {
        const ray = Math.cos(13 * Math.atan2(flank, u + 0.21) + r * 2.7);
        stripe = flank < 0.135 + ridge || Math.abs(flank - 0.68 + u * u * 0.26) < 0.09;
        shadow = ray > 0.6 || u > 0.55;
      } else {
        // Broken chevrons behind a dark lance on the abdomen.
        const bar = Math.sin((u + flank * 0.61 + 0.03 * Math.sin(y)) * 22);
        stripe = Math.abs(flank - 0.39 + ridge + u * u * 0.23) < 0.075 ||
          (u < 0.05 && flank < 0.43 && bar > 0.49);
        shadow = (u >= 0.05 && flank < 0.24 - Math.abs(u - 0.35) * 0.38) ||
          (flank < 0.46 && bar < -0.2);
      }
      const light = Math.max(0, 0.78 - 0.55 * r * r - v * 0.38 - u * 0.12);
      const glint = this.random();
      const intensity = (stripe ? 172 : shadow ? 37 : 79) * (0.4 + glint) * light +
        (glint > 0.955 ? 71 : 9);
      const c = Math.round(intensity);
      const color = 'rgb(' + c + ',' + Math.round(c * 0.81) + ',' + Math.round(c * 0.64) + ')';
      const sweep = head ? u + 0.18 : u * 0.5 - 0.69;
      const angle = Math.atan2(v, sweep) + (this.random() - 0.5) * 0.62;
      const len = (head ? 0.54 : 0.92) + this.random() * (r > 0.89 ? 2.6 : 1.56);
      this.hair(ctx, x, y, Math.cos(angle) * len, Math.sin(angle) * len, 0.16 / len, color);
    }
    if (!head) return;
    for (const side of [-1, 1]) {
      this.oval(ctx, 12, side * 2.3, 4.1, 2.42, '#140f0e', side * 0.14);
      this.oval(ctx, 13.4, side * 2.7, 1.9, 0.42, '#453129', side * 0.25);
      for (const [x, y, radius] of [[6, 4.6, 1.12], [9.2, 1.84, 1.54], [11.3, 0.82, 0.52], [11, 2.65, 0.54]]) {
        this.oval(ctx, x, side * y, radius * 1.24, radius * 1.22, '#604937');
        this.oval(ctx, x, side * y, radius, radius, '#080609');
        this.oval(ctx, x - radius * 0.23, side * y - radius * 0.4, radius * 0.33, radius * 0.22, '#d8e1df');
      }
    }
  }

  segment(length, start, end, bands) {
    return this.tile(length + 10, 16, ctx => {
      ctx.translate(-length / 2, 0);
      const color = ctx.createLinearGradient(0, -start, 0, end);
      ['#221918', '#795b45', '#3d2b21', '#201614', '#0c090b'].forEach((stop, i) => {
        color.addColorStop(i / 4, stop);
      });
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, start, Math.PI / 2, 1.5 * Math.PI);
      ctx.arc(length, 0, end, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      for (let i = 0; i < length * 22; i++) {
        const t = this.random();
        const radius = start + t * (end - start);
        const side = this.random() > 0.5 ? -1 : 1;
        const y = this.random() * radius * side;
        const light = bands.some(band => Math.abs(band - t) < 0.085);
        const color = this.random() < (light ? 0.7 : 0.18)
          ? (y < 0 ? '#f0d7a6b0' : '#ad825b99') : '#100b0aa0';
        const bristle = i % 17 === 0;
        const lengthScale = bristle ? 1.35 : 0.65;
        this.hair(ctx, t * length, y, (1 + this.random() * 2) * lengthScale,
          side * (bristle ? 1.3 + this.random() * 2.7 : this.random() * 1.2),
          bristle ? 0.028 : 0.083, color);
      }
    });
  }

  drawSegment(ctx, index, from, to, width) {
    const tile = this.leg[index];
    const dx = to.x - from.x, dy = to.y - from.y;
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(Math.hypot(dx, dy) / (tile.width / 5 - 10), width);
    ctx.drawImage(tile, -5, -8, tile.width / 5, 16);
    ctx.restore();
  }

  drawBody(ctx, phase, time) {
    for (const side of [-1, 1]) {
      const twitch = Math.sin(time * 9 + side) * 1.2 + Math.sin(phase) * side;
      const base = { x: 15, y: side * 6 };
      const joint = { x: 23, y: side * (10 + twitch) };
      const tip = { x: 29 + twitch, y: side * (6 + twitch) };
      this.drawSegment(ctx, 1, base, joint, 0.83);
      this.drawSegment(ctx, 1, joint, tip, 0.67);
      this.oval(ctx, tip.x, tip.y, 1.8, 1.45, '#231813');
      this.oval(ctx, -31, side * 1.85, 3, 1.26, '#231813');
    }
    ctx.drawImage(this.abdomen, -38, -19, 46, 38);
    ctx.drawImage(this.carapace, -11, -16, 38, 32);
  }
}

/* Spider Web & Dust — distance-driven crawling in screen coordinates. */
class SpiderRenderer {
  static INTRO_DURATION = 4.6;

  constructor(settings, webRenderer, introTime = 0) {
    this.settings = settings;
    this.webRenderer = webRenderer;
    this.spiders = [];
    this.fading = new Set();
    this.time = 0;
    this.introTime = introTime;
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMotionChange = () => {
      if (this.motion.matches) this.cleanAll();
    };
    this.motion.addEventListener('change', this.onMotionChange);
  }

  getDensityConfig() {
    const count = Number(this.settings.spiderCount);
    if (count > 0) return Math.min(6, Math.max(1, Math.round(count)));
    const density = this.settings.webDensity;
    const extra = density === 'extreme' && this.settings._ageIntensity > 0.82 ? 1 : 0;
    return ({ low: 1, medium: 2, high: 3, extreme: 4 }[density] || 2) + extra;
  }

  onResize(width, height) {
    this.width = width;
    this.height = height;
    if (this.settings.spiderEnabled === false || this.motion.matches) return;
    if (!this.coat) {
      this.coat = new SpiderCoat();
      const mask = document.createElement('canvas');
      mask.width = mask.height = 100;
      this.shadow = mask.getContext('2d');
      if (this.introTime < SpiderRenderer.INTRO_DURATION) this._spawn(-1);
      else this._startCrawlers();
      return;
    }
    // Keep the current pass and the cleaned set across viewport changes.
    for (const spider of this.spiders) {
      const fraction = spider.distance / spider.path.length;
      this._layout(spider);
      spider.distance = fraction * spider.path.length;
      spider.nextRest = this._nextRest(spider);
    }
  }

  _startCrawlers() {
    this.introTime = SpiderRenderer.INTRO_DURATION;
    for (let i = 0; i < this.getDensityConfig(); i++) this._spawn(i);
  }

  _spawn(index) {
    const element = document.createElement('div');
    element.className = 'spw-spider';
    element.dataset.spwSpider = 'true';
    element.setAttribute('aria-hidden', 'true');
    element.style.cssText = [
      'all:initial', 'position:fixed', 'top:0', 'left:0', 'display:block',
      'pointer-events:none', 'z-index:2147483647', 'contain:strict',
      'will-change:transform', 'transform-origin:center', 'visibility:hidden'
    ].map(rule => rule + ' !important').join(';');
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
    element.attachShadow({ mode: 'closed' }).append(canvas);
    const spider = {
      index, giant: index === -1, route: [0, 3, 2, 1, 4, 5][index],
      element, canvas, ctx: canvas.getContext('2d'),
      distance: 0, speed: 0, pause: 0, delay: this.time + Math.max(0, index) * 0.22,
      lastDraw: -Infinity, position: null
    };
    this._layout(spider);
    spider.nextRest = this._nextRest(spider);
    this.spiders.push(spider);
    document.documentElement.append(element);
  }

  _layout(spider) {
    const short = Math.min(this.width, this.height);
    const base = Math.max(64, Math.min(short * 0.126, 124));
    const size = Math.round(spider.giant ? Math.min(580, short * 0.64)
      : base * [1.12, 0.79, 0.97, 1.03, 0.65, 0.88][spider.index]);
    spider.size = size;
    spider.unit = size / 200;
    spider.stride = 42 * spider.unit;
    const pixels = Math.ceil(size * Math.min(2, Math.max(1.25, window.devicePixelRatio || 1)));
    spider.canvas.width = spider.canvas.height = pixels;
    spider.element.style.setProperty('width', size + 'px', 'important');
    spider.element.style.setProperty('height', size + 'px', 'important');
    const w = this.width, h = this.height;
    let path;
    if (spider.giant) {
      // Cross the shorter dimension with a curved approach and a faster exit.
      const portrait = h > w;
      const point = (across, along) => portrait
        ? { x: along * w, y: across * h } : { x: across * w, y: along * h };
      const sweep = Math.min(w, h) / Math.max(w, h);
      path = { start: point(0.5 - 0.34 * sweep, 0), control: point(0.5 + 0.33 * sweep, 0.38),
        end: point(0.5 + 0.14 * sweep, 1) };
    } else {
      const routes = this.webRenderer.getStrandBlueprints();
      const occupied = new Set(this.spiders.filter(s => s !== spider).map(s => s.route));
      spider.route %= routes.length;
      while (occupied.has(spider.route)) spider.route = (spider.route + 1) % routes.length;
      path = routes[spider.route];
    }
    spider.path = this._samplePath(path, size * (spider.giant ? 0.46 : 0.42));
  }

  // Measure the curved route in pixels. Extend both tangents past the edges so
  // legs enter and leave naturally, including on narrow viewports.
  _samplePath({ start, control, end }, margin) {
    const points = [];
    let length = margin;
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, s = 1 - t;
      const x = s*s*start.x + 2*s*t*control.x + t*t*end.x;
      const y = s*s*start.y + 2*s*t*control.y + t*t*end.y;
      const dx = s*(control.x - start.x) + t*(end.x - control.x);
      const dy = s*(control.y - start.y) + t*(end.y - control.y);
      const mag = Math.hypot(dx, dy) || 1;
      if (i) length += Math.hypot(x - points[i-1].x, y - points[i-1].y);
      points.push({ x, y, cos: dx / mag, sin: dy / mag, distance: length });
    }
    return { points, length: length + margin };
  }

  _at({ points }, distance) {
    let lo = 0, hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].distance < distance) lo = mid;
      else hi = mid;
    }
    const a = points[lo], b = points[hi];
    const t = Math.max(0, Math.min(1, (distance - a.distance) / (b.distance - a.distance)));
    const extra = distance - (a.distance + t * (b.distance - a.distance));
    const cos = a.cos + t * (b.cos - a.cos), sin = a.sin + t * (b.sin - a.sin);
    return { x: a.x + t * (b.x - a.x) + extra * cos, y: a.y + t * (b.y - a.y) + extra * sin,
      cos, sin };
  }

  _nextRest(spider) {
    const strides = Math.floor(spider.distance / spider.stride) + 6 + Math.floor(Math.random() * 8);
    return strides * spider.stride;
  }

  _advance(spider, dt) {
    if (spider.giant) {
      this.introTime += dt;
      const t = this.introTime, length = spider.path.length;
      const rest = Math.round(length * 0.49 / spider.stride) * spider.stride;
      if (t < 2.12) {
        const p = t / 2.12;
        spider.distance = rest * (p + p*p - p*p*p);
      } else if (t < 2.72) {
        spider.distance = rest;
      } else {
        const p = Math.min(1, (t - 2.72) / (SpiderRenderer.INTRO_DURATION - 2.72));
        spider.distance = rest + (length - rest) * p*p * (2 - p);
      }
      return;
    }

    if (spider.pause > 0) {
      spider.pause -= dt;
      return;
    }
    const target = spider.stride * (4.3 + 1.1 * Math.sin(this.time * 3 + spider.index));
    spider.speed += (target - spider.speed) * (1 - Math.exp(-dt * 13));
    spider.distance += spider.speed * dt;
    if (spider.distance >= spider.path.length) {
      spider.route += 1 + Math.floor(Math.random() * 4);
      spider.distance = 0;
      this._layout(spider);
      spider.nextRest = this._nextRest(spider);
    } else if (spider.distance >= spider.nextRest) {
      spider.distance = spider.nextRest;
      spider.speed = 0;
      spider.pause = 0.28 + Math.random() ** 2 * 1.35;
      spider.nextRest = this._nextRest(spider);
    }
  }

  // Two sets of four feet alternate. For the first 59% of a stride the toe
  // stays at one world-space contact, even when the body turns or accelerates.
  _leg(spider, position, leg, side, cycle) {
    const [hipX, hipY, kneeX, kneeY, toeX, toeY, offset] = leg;
    const phase = offset + (side > 0 ? 0.5 : 0);
    const step = Math.floor(cycle + phase);
    const progress = cycle + phase - step;
    const swing = Math.max(0, (progress - 0.59) / 0.41);
    const lift = Math.sin(Math.PI * swing);
    const plant = n => {
      const p = this._at(spider.path, (n - phase + 0.295) * spider.stride);
      return {
        x: p.x + (p.cos * toeX - p.sin * side * toeY) * spider.unit,
        y: p.y + (p.sin * toeX + p.cos * side * toeY) * spider.unit
      };
    };
    const foot = plant(step);
    if (swing > 0) {
      const next = plant(step + 1);
      const ease = swing * swing * (3 - 2 * swing);
      foot.x += (next.x - foot.x) * ease;
      foot.y += (next.y - foot.y) * ease;
    }
    const dx = (foot.x - position.x) / spider.unit;
    const dy = (foot.y - position.y) / spider.unit;
    const tip = {
      x: position.cos * dx + position.sin * dy - Math.sign(toeX) * lift * 3,
      y: position.cos * dy - position.sin * dx - side * lift * 6
    };
    const reach = tip.x - toeX;
    const hip = { x: hipX, y: side * hipY };
    const knee = {
      x: kneeX + 0.38 * reach - Math.sign(toeX) * lift * 2,
      y: side * (kneeY - 0.19 * reach * Math.sign(toeX) - 3 * lift)
    };
    const joint = (t, bow) => ({
      x: knee.x + (tip.x - knee.x) * t,
      y: knee.y + (tip.y - knee.y) * t + side * bow
    });
    const bend = 1 + 0.08 * lift - Math.sign(toeX) * reach * 0.025;
    return { joints: [hip, knee, joint(0.16, 1.9 * bend), joint(0.57, 2.7 * bend),
      joint(0.87, -0.55), tip], lift };
  }

  _shadow(ctx, legs, position) {
    // Offset remains down-screen as the spider changes heading. The higher
    // knees cast a softer, more distant shadow than the tips of the feet.
    const dx = 2 * position.cos + 4 * position.sin;
    const dy = 4 * position.cos - 2 * position.sin;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(1.55, 1);
    const shadow = ctx.createRadialGradient(-4, 0, 2, -4, 0, 23);
    shadow.addColorStop(0, '#070402bb');
    shadow.addColorStop(0.55, '#140a0670');
    shadow.addColorStop(1, '#10080000');
    ctx.fillStyle = shadow;
    ctx.fillRect(-27, -23, 46, 46);
    ctx.restore();

    // A shared low-resolution mask softens the penumbra when magnified.
    const mask = this.shadow;
    mask.clearRect(0, 0, 100, 100);
    mask.save();
    mask.translate(50, 50);
    mask.scale(0.5, 0.5);
    mask.lineCap = mask.lineJoin = 'round';
    mask.strokeStyle = '#100700';
    for (const { joints, lift } of legs) {
      const heights = [0.5, 1.4, 1.3, 0.64, 0.18, 0.03];
      let prev = joints[0];
      for (let i = 1; i < joints.length; i++) {
        const height = heights[i] + lift * i / 7;
        const x = joints[i].x + dx * height, y = joints[i].y + dy * height;
        mask.beginPath();
        mask.moveTo(prev.x, prev.y);
        mask.lineTo(x, y);
        mask.lineWidth = 6.8 - i;
        mask.stroke();
        prev = { x, y };
      }
    }
    mask.restore();
    ctx.globalAlpha = 0.24;
    ctx.drawImage(mask.canvas, -100, -100, 200, 200);
    ctx.globalAlpha = 1;
  }

  _draw(spider) {
    const cycle = spider.distance / spider.stride;
    const phase = cycle * Math.PI * 2;
    const p = this._at(spider.path, spider.distance);
    const sway = Math.sin(phase) * spider.unit * 0.94;
    p.x -= p.sin * sway;
    p.y += p.cos * sway;
    spider.position = p;
    const angle = Math.atan2(p.sin, p.cos) + 0.018 * Math.sin(phase);
    p.sin = Math.sin(angle);
    p.cos = Math.cos(angle);
    const ctx = spider.ctx;
    const scale = spider.canvas.width / 200;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 200, 200);
    ctx.translate(100, 100);
    // Hip, elevated knee, resting toe, and phase per pair, facing right.
    const layout = [
      [15, 5, 31, 34, 66, 26, 0.01],
      [11, 8, 12, 40, 36, 58, 0.54],
      [5, 8, -7, 37, -28, 53, 0.065],
      [1, 6, -26, 30, -62, 27, 0.525]
    ];
    const legs = [];
    for (const leg of layout) {
      for (const side of [-1, 1]) legs.push(this._leg(spider, p, leg, side, cycle));
    }
    this._shadow(ctx, legs, p);
    for (const { joints } of legs) {
      for (let i = 4; i >= 0; i--) {
        this.coat.drawSegment(ctx, i, joints[i], joints[i+1], 1);
      }
    }
    this.coat.drawBody(ctx, phase, this.time);
    const style = spider.element.style;
    style.setProperty('transform', 'translate3d(' + (p.x - spider.size / 2) + 'px,' +
      (p.y - spider.size / 2) + 'px,0) rotate(' + angle + 'rad)', 'important');
    style.setProperty('visibility', 'visible', 'important');
  }

  update(delta, now) {
    this.time += delta;
    for (const spider of this.spiders) {
      if (this.time < spider.delay) continue;
      this._advance(spider, delta);
      if (spider.giant && this.introTime >= SpiderRenderer.INTRO_DURATION) {
        spider.element.remove();
        this.spiders = [];
        this._startCrawlers();
        return;
      }
      const interval = spider.pause > 0 ? 80 : 15;
      if (now - spider.lastDraw < interval) continue;
      spider.lastDraw = now;
      this._draw(spider);
    }
  }

  cleanArea(x, y, radius) {
    for (let i = this.spiders.length - 1; i >= 0; i--) {
      const spider = this.spiders[i];
      const p = spider.position;
      if (!p || Math.hypot(p.x - x, p.y - y) > radius + spider.size * 0.29) continue;
      if (spider.giant) this.introTime = SpiderRenderer.INTRO_DURATION;
      this.spiders.splice(i, 1);
      const fade = spider.canvas.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 180, fill: 'forwards'
      });
      this.fading.add(spider.element);
      fade.onfinish = () => {
        this.fading.delete(spider.element);
        spider.element.remove();
      };
    }
  }

  cleanAll() {
    for (const spider of this.spiders) spider.element.remove();
    for (const element of this.fading) element.remove();
    this.fading.clear();
    this.spiders = [];
    this.introTime = SpiderRenderer.INTRO_DURATION;
  }

  isAllCleaned() {
    return !this.spiders.length;
  }

  destroy() {
    this.motion.removeEventListener('change', this.onMotionChange);
    this.cleanAll();
  }
}

window.__spiderSpiderRenderer = SpiderRenderer;
