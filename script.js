// EXCESS MÓVIL DISCO: navegación, formulario, visor de fotos y música.

// ── Barra superior ──
(() => {
  const nav = document.getElementById('nav');
  const f = () => nav.classList.toggle('solida', scrollY > innerHeight * 0.55);
  addEventListener('scroll', f, { passive: true }); f();
  const d = new Date(), z = (n) => String(n).padStart(2, '0');
  document.getElementById('fecha').min = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
})();

// ── Formulario → WhatsApp ──
function enviarFormulario(e) {
  e.preventDefault();

  const nombre  = document.getElementById('nombre').value.trim();
  const tel     = document.getElementById('telefono').value.trim();
  const fecha   = document.getElementById('fecha').value;
  const zona    = document.getElementById('zona').value;
  const paquete = document.getElementById('paquete').value;
  const mensaje = document.getElementById('mensaje').value.trim();

  const texto = `¡Hola! Me interesa contratar Excess Móvil Disco 🎵

👤 *Nombre:* ${nombre}
📱 *Teléfono:* ${tel}
📅 *Fecha del evento:* ${fecha || 'Por definir'}
📍 *Zona:* ${zona}
🎧 *Paquete:* ${paquete || 'Por consultar'}
💬 *Mensaje:* ${mensaje || 'Sin mensaje adicional'}`;

  const url = `https://wa.me/${window.WA_NUMBER || '50240564500'}?text=${encodeURIComponent(texto)}`;
  window.open(url, '_blank');
}

// ── Visor de fotos ──
(() => {
  const v = document.getElementById('visor'), img = document.getElementById('visor-img'), txt = document.getElementById('visor-txt'), g = document.getElementById('gallery-grid');
  let n = 0;
  const ver = (i) => { const f = [...g.querySelectorAll('.foto')]; n = (i + f.length) % f.length; const o = f[n].querySelector('img'); img.src = o.src; img.alt = o.alt; txt.textContent = f[n].querySelector('span')?.textContent || ''; };
  g.addEventListener('click', (e) => { const b = e.target.closest('.foto'); if (b) { ver([...g.querySelectorAll('.foto')].indexOf(b)); v.showModal(); } });
  v.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== 'x') return ver(n + +b.dataset.v); if (b || e.target === v) v.close(); });
  v.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ver(n + 1); if (e.key === 'ArrowLeft') ver(n - 1); });
})();

// ── Música: un beat propio hecho con WebAudio (sin archivos ni derechos de terceros) ──
window.Musica = (() => {
  const BPM = 122, S16 = 60 / BPM / 4;
  let cx = null, sal, on = false, reloj, prox = 0, paso = 0, inicio = 0;
  const RAIZ = [45, 45, 41, 43], hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function motor(ctx) {
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
    const out = ctx.createGain(); out.gain.value = .55; out.connect(comp);
    const bomba = ctx.createGain(); bomba.connect(out); // baja y acordes respiran con el bombo
    const eco = ctx.createDelay(1), re = ctx.createGain(), fe = ctx.createBiquadFilter(); eco.delayTime.value = S16 * 3; re.gain.value = .38; fe.type = 'highpass'; fe.frequency.value = 500; eco.connect(fe).connect(re).connect(eco); re.connect(bomba);
    const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const env = (t, a, dur, dst) => { const g = ctx.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); g.connect(dst); return g; };
    const osc = (t, tipo, f, dur, dst) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(dst); o.start(t); o.stop(t + dur); return o; };
    const golpeRuido = (t, a, dur, f, tipo) => { const s = ctx.createBufferSource(); s.buffer = ruido; const q = ctx.createBiquadFilter(); q.type = tipo; q.frequency.value = f; s.connect(q).connect(env(t, a, dur, out)); s.start(t, Math.random() * .5, dur); };
    return {
      out,
      nota(p, t) {
        const s = p % 16, comp4 = Math.floor(p / 16), r = RAIZ[comp4 % 4], menor = r !== 41 && r !== 43;
        if (s % 4 === 0) { const o = osc(t, 'sine', 150, .34, env(t, 1, .32, out)); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + .1); bomba.gain.cancelScheduledValues(t); bomba.gain.setValueAtTime(.22, t); bomba.gain.linearRampToValueAtTime(1, t + S16 * 3); }
        if (s % 4 === 2) golpeRuido(t, .28, .11, 8000, 'highpass'); else golpeRuido(t, .07, .035, 9500, 'highpass');
        if (s === 4 || s === 12) golpeRuido(t, .42, .16, 1700, 'bandpass');
        if (s % 4 !== 0) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(160, t + .14); f.Q.value = 6; f.connect(bomba); osc(t, 'sawtooth', hz(r - 12 + (s % 4 === 3 ? 12 : 0)), .17, env(t, .34, .16, f)); }
        if ([0, 3, 6, 11, 14].includes(s) && comp4 % 8 > 1) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500 + 900 * Math.sin(p / 40); f.connect(bomba); f.connect(eco); [0, menor ? 3 : 4, 7, menor ? 10 : 11].forEach((k, i) => osc(t, 'sawtooth', hz(r + 12 + k) * (1 + (i - 1.5) * .002), .24, env(t, .085, .22, f))); }
      },
    };
  }
  function bucle() { while (prox < cx.currentTime + .14) { sal.nota(paso, prox); prox += S16; paso++; } }
  return {
    motor, S16, BPM,
    activa: () => on,
    alternar() {
      if (!cx) { cx = new (window.AudioContext || window.webkitAudioContext)(); }
      on = !on;
      if (on) { sal = motor(cx); cx.resume(); paso = 0; prox = inicio = cx.currentTime + .08; reloj = setInterval(bucle, 35); bucle(); }
      else { clearInterval(reloj); const o = sal.out; o.gain.setTargetAtTime(0, cx.currentTime, .06); setTimeout(() => o.disconnect(), 500); }
      return on;
    },
    // fase en negras; golpe = 1 en el bombo y cae
    ritmo(t) {
      const f = on ? Math.max(0, (cx.currentTime - inicio) * BPM / 60) : t * 1.3;
      return { fase: f, golpe: Math.exp(-5 * (f % 1)) * (on ? 1 : .22), energia: on ? 1 : .62 };
    },
  };
})();
(() => {
  const b = document.getElementById('sonido'), txt = document.getElementById('sonido-txt'), barras = [...b.querySelectorAll('.eq b')], letras = [...document.querySelectorAll('#gigante i')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ult = 0;
  // las letras de EXCESS se ensanchan como un ecualizador; la suma no cambia, así la palabra no se mueve de su lugar
  function letrasEq(ms) {
    if (!Musica.activa()) { letras.forEach((l) => l.style.removeProperty('--w')); barras.forEach((x) => x.style.removeProperty('--e')); return; }
    requestAnimationFrame(letrasEq);
    if (ms - ult < 32) return; ult = ms;
    const { fase, golpe } = Musica.ritmo(0);
    barras.forEach((x, i) => x.style.setProperty('--e', (.2 + .8 * Math.abs(Math.sin(fase * 1.7 + i * 1.9)) * (.45 + .55 * golpe)).toFixed(2)));
    if (quieto || scrollY > innerHeight * .8) return;
    const w = letras.map((_, i) => 1 + .34 * Math.sin(fase * Math.PI / 2 - i * 1.05) * (.35 + .65 * golpe)), s = w.reduce((a, c) => a + c) / w.length;
    letras.forEach((l, i) => l.style.setProperty('--w', ((innerWidth <= 1000 ? 60 : 100) * w[i] / s).toFixed(1) + '%'));
  }
  b.addEventListener('click', () => { const on = Musica.alternar(); b.setAttribute('aria-pressed', on); txt.textContent = on ? 'Quitar música' : 'Poner música'; if (on) requestAnimationFrame(letrasEq); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && Musica.activa()) b.click(); });
})();
