// Sitio público: lee data/site.json (lo escribe el panel al publicar) y dibuja paquetes, tabla, galería y contacto.
// Si no carga, usa el respaldo que viene dentro de index.html.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => 'Q.' + Number(n || 0).toLocaleString('en-US');
const precio = (n) => 'Q' + Number(n || 0).toLocaleString('en-US');

// Luces de cada paquete: [principal, secundaria]
const LUCES = [['#22e4ff', '#8f7bff'], ['#ff5fb4', '#7a5cff'], ['#ffc53d', '#ff4d6d'], ['#5dffa8', '#22b8ff'], ['#b18cff', '#ff5fb4']];
const LUZ_VIP = ['#ff4fa3', '#22e4ff'];
const luces = (p, i) => (p.destacado === 'vip' ? LUZ_VIP : LUCES[i % LUCES.length]);

const E = { paquetes: [], sel: 0, wa: '50240564500', escena: null, enPortada: true };

const partir = (it) => { const m = /^\s*(\d+)\s+(.+)$/.exec(it); return m ? [m[1], m[2]] : ['', it]; };
const enlace = (p) => `https://wa.me/${E.wa}?text=${encodeURIComponent(p.wa || `Hola! Me interesa el Paquete ${p.nombre} de ${money(p.precio)}`)}`;

function elegir(i, foco) {
  E.sel = i; const p = E.paquetes[i]; if (!p) return;
  [...$('tabs').children].forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; if (n === i && foco) b.focus(); });
  $('ficha').setAttribute('aria-labelledby', 'tab-' + i);
  $('ficha').innerHTML = `<p class="ficha-precio">${precio(p.precio)}</p>
    ${p.destacado === 'popular' ? '<p class="ficha-marca">Más popular</p>' : ''}
    <ul>${(p.items || []).map((it) => { const [n, t] = partir(it); return `<li><b>${n || '✓'}</b><span>${esc(t)}</span></li>`; }).join('')}</ul>
    <a class="btn btn-luz" href="${enlace(p)}" target="_blank" rel="noopener">Solicitar ${esc(p.nombre)} por WhatsApp</a>
    <p class="ficha-nota">El escenario en 3D es una vista ilustrativa del montaje.</p>`;
  document.querySelectorAll('#tabla [data-c]').forEach((c) => c.classList.toggle('sel', +c.dataset.c === i));
  const s = $('paquete'); if (s && s.options[i + 1]) s.selectedIndex = i + 1;
  montar();
}

// En la portada se luce el paquete más completo; al bajar, el elegido.
function montar() {
  const i = E.enPortada ? E.paquetes.reduce((m, p, n) => (p.precio > E.paquetes[m].precio ? n : m), 0) : E.sel;
  const p = E.paquetes[i]; if (!p) return;
  const c = luces(p, i);
  document.documentElement.style.setProperty('--luz', c[0]); document.documentElement.style.setProperty('--luz2', c[1]);
  E.escena?.api.montar(E.escena.leerEquipo(p.items), c);
}

// Tabla: junta los artículos iguales aunque cambie la cantidad
function tabla() {
  const filas = new Map();
  E.paquetes.forEach((p, c) => (p.items || []).forEach((it) => {
    const [n, t] = partir(it); const k = t.toLowerCase().trim();
    if (!filas.has(k)) filas.set(k, { t: t.charAt(0).toUpperCase() + t.slice(1), v: [] });
    filas.get(k).v[c] = n || '✓';
  }));
  const N = E.paquetes.length, col = (f) => Array.from({ length: N }, (_, c) => f(c)).join('');
  // lo que llevan todos va al final: arriba queda lo que hace la diferencia
  const orden = [...filas.values()].sort((a, b) => (a.v.filter(Boolean).length === N) - (b.v.filter(Boolean).length === N));
  $('tabla').innerHTML = `<thead><tr><th scope="col">Equipo y servicio</th>${E.paquetes.map((p, c) => `<th scope="col" data-c="${c}"><button type="button" data-ir="${c}" title="Ver ${esc(p.nombre)} montado">${p.destacado === 'popular' ? '<span class="t-pop">Más popular</span>' : ''}<span class="t-n">${esc(p.nombre)}</span><span class="t-p">${precio(p.precio)}</span></button></th>`).join('')}</tr></thead>
    <tbody>${orden.map((f) => `<tr><th scope="row">${esc(f.t)}</th>${col((c) => (f.v[c] ? `<td data-c="${c}">${esc(f.v[c])}</td>` : `<td data-c="${c}" class="no"><span aria-label="No incluye">–</span></td>`))}</tr>`).join('')}</tbody>`;
}

function pintarPaquetes(lista) {
  E.paquetes = lista;
  $('tabs').innerHTML = lista.map((p, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="ficha">${esc(p.nombre)}</button>`).join('');
  $('paquete').innerHTML = '<option value="">Seleccionar...</option>' + lista.map((p) => `<option>${esc(p.nombre)} — ${money(p.precio)}</option>`).join('') + '<option>Otro / Consultar</option>';
  tabla();
  elegir(Math.max(0, lista.findIndex((p) => p.destacado === 'popular')));
  $('paquete').selectedIndex = 0;
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { E.enPortada = false; elegir([...$('tabs').children].indexOf(b)); } });
$('tabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); elegir((E.sel + d + E.paquetes.length) % E.paquetes.length, true); } });
$('tabla').addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) { E.enPortada = false; elegir(+b.dataset.ir); $('paquetes').scrollIntoView(); } });

function pintarGaleria(fotos) {
  $('gallery-grid').innerHTML = fotos.map((f) => `<button type="button" class="foto"${f.forma ? ` data-forma="${esc(f.forma)}"` : ''}><img src="${esc(f.src)}" alt="${esc(f.alt || 'Montaje de Excess Móvil Disco')}" loading="lazy">${f.alt ? `<span>${esc(f.alt)}</span>` : ''}</button>`).join('');
  medirFotos();
}
// cada foto conserva su proporción real; "Ancha" y "Alta" del panel la cambian
function medirFotos() {
  document.querySelectorAll('.foto').forEach((b) => {
    const img = b.querySelector('img'), forma = b.dataset.forma;
    const f = () => { if (img.naturalWidth) b.style.setProperty('--r', forma === 'wide' ? 2 : forma === 'tall' ? 0.75 : (img.naturalWidth / img.naturalHeight).toFixed(4)); };
    b.style.setProperty('--r', forma === 'wide' ? 2 : forma === 'tall' ? 0.75 : 1.3333);
    if (img.complete) f(); else img.addEventListener('load', f, { once: true });
    img.addEventListener('error', () => b.remove(), { once: true });
  });
}

function aplicar(J) {
  const s = J.sitio || {};
  E.wa = (s.whatsapp || '50240564500').replace(/\D/g, ''); window.WA_NUMBER = E.wa;
  document.querySelectorAll('a[href^="https://wa.me/50240564500"]').forEach((a) => { a.href = a.href.replace('50240564500', E.wa); });
  if (s.whatsapp) { const l = E.wa.replace(/^502(?=\d{8}$)/, '').replace(/^(\d{4})(\d{4})$/, '$1-$2'); $('tel').textContent = l; $('tel').href = 'tel:+' + E.wa; document.querySelectorAll('.tel-txt').forEach((x) => { x.textContent = l; }); }
  if (s.descPaquetes !== undefined) $('paquetes-desc').textContent = s.descPaquetes;
  if (s.notaZona !== undefined) $('paquetes-zona').textContent = s.notaZona;
  if (s.notaGaleria !== undefined) $('gallery-hint').textContent = s.notaGaleria;
  const paquetes = (J.paquetes || []).filter((p) => p.activo !== false);
  const fotos = (J.galeria || []).filter((f) => f.activo !== false && f.src);
  if (paquetes.length) pintarPaquetes(paquetes);
  if (fotos.length) pintarGaleria(fotos); else medirFotos();
}

async function escenario() {
  const show = $('show'), c = $('escenario');
  try {
    const { crearEscenario, leerEquipo } = await import('./escenario.js');
    await document.fonts?.load('800 40px Anybody').catch(() => {});
    const api = crearEscenario(c, { reducido: matchMedia('(prefers-reduced-motion: reduce)').matches });
    E.escena = { api, leerEquipo }; window.__escena = api;
    api.ritmo((t) => window.Musica.ritmo(t));
    const mover = () => {
      const p = Math.min(1, Math.max(0, (scrollY - innerHeight * .1) / (innerHeight * .75))); api.progreso(p);
      const port = p < .45; if (port !== E.enPortada) { E.enPortada = port; montar(); }
    };
    addEventListener('scroll', mover, { passive: true }); addEventListener('resize', mover); mover(); montar();
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') api.puntero(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    let visto = true; const act = () => api.activar(visto && !document.hidden);
    new IntersectionObserver((x) => { visto = x[0].isIntersecting; act(); }).observe(show);
    document.addEventListener('visibilitychange', act);
    c.addEventListener('webglcontextlost', () => document.documentElement.classList.add('sin3d'));
    c.parentElement.classList.add('listo');
  } catch (e) { console.warn('Sin 3D en este equipo, se usa la foto.', e); document.documentElement.classList.add('sin3d'); }
}

(async () => {
  let J;
  try { const r = await fetch('data/site.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); J = await r.json(); if (!J.paquetes?.length) throw new Error('vacío'); }
  catch (e) { console.warn('Se usa el contenido de respaldo.', e); J = { ...JSON.parse($('respaldo').textContent), galeria: J?.galeria }; }
  aplicar(J);
  escenario();
})();
