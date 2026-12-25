// Oddpane tilt helper. Gravity in screen axes: x right, y down, z into the screen (length 1).
// shake = movement without gravity in m/s2, rate = turning speed in degrees per second.
const Tilt = {
  x: 0, y: 0, z: 1, shake: 0, rate: 0, live: false, on: false, t: 0,
  async start() {
    this.awake();
    if (!this.on) {
      const ask = [self.DeviceMotionEvent, self.DeviceOrientationEvent].filter(E => E && E.requestPermission).map(E => E.requestPermission());
      try { if (!(await Promise.all(ask)).every(r => r === 'granted')) return 'denied'; } catch (e) { return 'denied'; }
      addEventListener('deviceorientation', e => this.turn(e));
      addEventListener('devicemotion', e => this.move(e));
      document.addEventListener('visibilitychange', () => document.hidden || this.awake());
      this.on = true; this.awake();
    }
    for (let i = 0; i < 15 && !this.live; i++) await new Promise(r => setTimeout(r, 100));
    return this.live ? 'ok' : 'none';
  },
  async awake() { try { if (!this.lock || this.lock.released) this.lock = await navigator.wakeLock.request('screen'); } catch (e) { } },
  turn(e) {
    if (e.beta === null || e.gamma === null) return;
    const r = Math.PI / 180, b = e.beta * r, g = e.gamma * r, X = Math.cos(b) * Math.sin(g), Y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
    const a = ((screen.orientation && screen.orientation.angle) || self.orientation || 0) * r, x = X * Math.cos(a) + Y * Math.sin(a), y = Y * Math.cos(a) - X * Math.sin(a);
    const now = performance.now(), dt = (now - this.t) / 1000;
    if (this.live && dt > .004) {
      const d = Math.hypot(x - this.x, y - this.y, z - this.z) / r / dt;
      this.rate += (d - this.rate) * Math.min(1, dt * 12);
    }
    if (!this.live || dt > .004) { this.t = now; this.x = x; this.y = y; this.z = z; }
    this.live = true;
  },
  move(e) {
    const a = e.acceleration, g = e.accelerationIncludingGravity;
    let m = 0;
    if (a && a.x !== null) m = Math.hypot(a.x, a.y, a.z); else if (g && g.x !== null) m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81); else return;
    this.shake += (m - this.shake) * (m > this.shake ? .5 : .12);
  }
};
