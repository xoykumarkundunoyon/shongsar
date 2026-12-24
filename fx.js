// লগইন পেজের স্নোফ্লেক ও ম্যাপেল পাতা
window.fx = (() => {
  const canvas = document.getElementById('fxCanvas'), ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let particles = [], frame = 0;
  let saved = null;
  try { saved = localStorage.getItem('fx'); } catch (e) {}
  const api = { mode: saved || 'snow', start, set };
  function set(mode) {
    api.mode = mode;
    try { localStorage.setItem('fx', mode); } catch (e) {}
    document.querySelectorAll('[data-fx]').forEach(b => b.classList.toggle('active', b.dataset.fx === mode));
  }
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  function drawSnowflake(x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.82)';
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.58);
        ctx.lineTo(-r * 0.25, -r * 0.82);
        ctx.moveTo(0, -r * 0.58);
        ctx.lineTo(r * 0.25, -r * 0.82);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawMapleLeaf(x, y, s, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(194, 78, 46, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.28, -s * 0.35);
      ctx.lineTo(s * 0.92, -s * 0.35);
      ctx.lineTo(s * 0.45, s * 0.12);
      ctx.lineTo(s * 0.65, s * 0.65);
      ctx.lineTo(0, s * 0.42);
      ctx.lineTo(-s * 0.65, s * 0.65);
      ctx.lineTo(-s * 0.45, s * 0.12);
      ctx.lineTo(-s * 0.92, -s * 0.35);
      ctx.lineTo(-s * 0.28, -s * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!still && api.mode !== 'off') for (const p of particles) {
      if (api.mode !== 'both' && api.mode !== p.kind) continue;
      p.y += p.vy; p.phase += 0.018; p.x += Math.sin(p.phase) * 0.55; p.rot += p.vrot;
      if (p.y > canvas.height + 24) { p.y = -24; p.x = Math.random() * canvas.width; }
      if (p.kind === 'snow') drawSnowflake(p.x, p.y, p.size * 0.85, p.rot);
      else drawMapleLeaf(p.x, p.y, p.size * 0.78, p.rot);
    }
    frame = requestAnimationFrame(step);
  }
  function start() {
    canvas.hidden = false; if (frame) return; resize();
    particles = Array.from({length: 48}, (_, i) => ({kind: i % 2 ? 'maple' : 'snow', x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: 6 + Math.random() * 9, vy: 0.45 + Math.random() * 0.85, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 0.03, phase: Math.random() * 6.28}));
    step();
  }
  addEventListener('resize', resize);
  return api;
})();
