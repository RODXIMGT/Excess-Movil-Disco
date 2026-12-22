// Escenario 3D: monta el equipo de cada paquete a partir del texto que se escribe en el panel.
// "4 Bocinas JBL" -> 4 bocinas, "2 Mini cabezas móviles" -> 2 cabezas móviles, etc.
import * as T from './assets/three.module.min.js';

// ───────── Texto del panel → equipo ─────────
const limpio = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function leerEquipo(items) {
  const e = { bocinas: 0, subs: 0, pares: 0, cabezas: 0, cristal: 0, tv: 0, truss: 0, stand: 0, humo: 0, mic: 0 };
  for (const it of items || []) {
    const t = limpio(it);
    const m = /^\s*(\d+)/.exec(t);
    const n = m ? +m[1] : 1;
    if (/hora/.test(t)) continue;
    if (/\bsub/.test(t)) e.subs += n;
    else if (/bocina|parlante/.test(t)) e.bocinas += n;
    else if (/cabeza|robot/.test(t)) e.cabezas += n;
    else if (/cristal|\bball\b|bola/.test(t)) e.cristal += n;
    else if (/trus/.test(t)) e.truss = 1;
    else if (/stand|tripode/.test(t)) e.stand = 1;
    else if (/lampara|\bluz\b|luces|\bpar\b/.test(t)) e.pares += n;
    else if (/\btv\b|pantalla|televis/.test(t)) e.tv += n;
    else if (/humo|niebla/.test(t)) e.humo = 1;
    else if (/microfono/.test(t)) e.mic += n;
  }
  e.bocinas = Math.min(e.bocinas, 12); e.subs = Math.min(e.subs, 6); e.pares = Math.min(e.pares, 14);
  e.cabezas = Math.min(e.cabezas, 8); e.cristal = Math.min(e.cristal, 4); e.tv = Math.min(e.tv, 3); e.mic = Math.min(e.mic, 2);
  return e;
}

const MAXP = 10; // manchas de luz en el piso

export function crearEscenario(canvas, { reducido = false } = {}) {
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.autoClear = false;
  R.setClearColor(0, 0);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
  const mundo = new T.Group(); scene.add(mundo);

  // ───────── luces reales (pocas, sin sombras) ─────────
  scene.add(new T.HemisphereLight(0x9aa4ff, 0x1c1030, 1.15));
  const frente = new T.DirectionalLight(0xffffff, 1.7); frente.position.set(-3, 5, 9); scene.add(frente);
  const col = [0, 1, 2].map((i) => { const l = new T.PointLight(0xffffff, 30, 14, 1.6); l.position.set([-2.4, 2.4, 0][i], 2.4, [1.3, 1.3, -1.6][i]); scene.add(l); return l; });

  // ───────── texturas dibujadas ─────────
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const rejilla = (sub) => lienzo(256, sub ? 256 : 420, (x, w, h) => {
    x.fillStyle = '#17171c'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#0a0a0d'; x.fillRect(10, 10, w - 20, h - 20);
    const cono = (cx, cy, r) => { const g = x.createRadialGradient(cx, cy, r * .1, cx, cy, r); g.addColorStop(0, '#34343c'); g.addColorStop(.3, '#0c0c10'); g.addColorStop(.82, '#24242b'); g.addColorStop(.86, '#4a4a55'); g.addColorStop(1, '#0a0a0d'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
    if (sub) cono(w / 2, h / 2, 104);
    else { cono(w / 2, h * .68, 100); x.fillStyle = '#22222a'; x.beginPath(); x.roundRect(48, 40, w - 96, 96, 12); x.fill(); x.fillStyle = '#050507'; x.beginPath(); x.roundRect(76, 60, w - 152, 56, 8); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,.5)'; for (let j = 12; j < h - 12; j += 6) for (let i = 12 + (j / 6 % 2) * 3; i < w - 12; i += 6) x.fillRect(i, j, 3, 3);
    x.fillStyle = '#ff5a1f'; x.fillRect(w / 2 - 11, h - 30, 22, 12);
  });
  const texB = rejilla(false), texS = rejilla(true);
  const texBrillo = lienzo(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.14, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

  // Pantalla: el nombre moviéndose
  const cTv = document.createElement('canvas'); cTv.width = 512; cTv.height = 288;
  const xTv = cTv.getContext('2d'); const texTv = new T.CanvasTexture(cTv); texTv.colorSpace = T.SRGBColorSpace;
  function pintarTv(t, a, b, golpe) {
    const x = xTv, w = 512, h = 288;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b0322'); g.addColorStop(1, '#1a0530'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 32; i++) { const al = 18 + 90 * Math.abs(Math.sin(i * 1.7 + t * 3.1) * Math.sin(i * .6 - t * 1.7)) * (.5 + golpe * .7); x.fillStyle = i % 2 ? a : b; x.globalAlpha = .55; x.fillRect(i * 16 + 2, h - al, 11, al); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 104px Anybody, Arial Black, sans-serif'; x.fillText('EXCESS', w / 2, 108, 470);
    x.font = '700 44px Anybody, Arial Black, sans-serif'; x.fillStyle = a; x.fillText('MÓVIL DISCO', w / 2, 184, 420);
    texTv.needsUpdate = true;
  }

  // ───────── materiales y piezas ─────────
  const M = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const negro = M(0x1b1b22, .7), metal = M(0xc9ccd6, .32, .75), tela = M(0x15131c, .95), oscuro = M(0x0c0c10, .5, .3);
  const mB = new T.MeshStandardMaterial({ map: texB, roughness: .65 }), mS = new T.MeshStandardMaterial({ map: texS, roughness: .65 });
  const mTv = new T.MeshBasicMaterial({ map: texTv });
  const caja = new T.BoxGeometry(1, 1, 1), tubo = new T.CylinderGeometry(1, 1, 1, 10), cil = new T.CylinderGeometry(1, 1, 1, 24), esf = new T.SphereGeometry(1, 24, 16);
  const mk = (g, m, s, p, r) => { const o = new T.Mesh(g, m); o.scale.set(...s); o.position.set(...p); if (r) o.rotation.set(...r); return o; };
  const barra = (a, b, r, m = metal) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A); const o = new T.Mesh(tubo, m); o.scale.set(r, d.length(), r); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; };
  const grupo = (...h) => { const g = new T.Group(); g.add(...h.flat()); return g; };

  const B = { w: .56, h: .92, d: .5 }, SB = { w: .72, h: .64, d: .66 };
  const bocina = () => { const cono = mk(caja, mB, [B.w, B.h, .02], [0, 0, B.d / 2 + .01]); const g = grupo(mk(caja, negro, [B.w, B.h, B.d], [0, 0, 0]), cono); g.userData.cono = cono; return g; };
  const sub = () => { const cono = mk(caja, mS, [SB.w, SB.h, .02], [0, 0, SB.d / 2 + .01]); const g = grupo(mk(caja, negro, [SB.w, SB.h, SB.d], [0, 0, 0]), cono); g.userData.cono = cono; return g; };
  const tripode = (h) => grupo(barra([0, 0, 0], [0, h, 0], .025, oscuro), [0, 1, 2].map((i) => barra([Math.sin(i * 2.1) * .42, 0, Math.cos(i * 2.1) * .42], [0, .55, 0], .016, oscuro)));

  // Tarima de luces tipo truss
  function cercha(a, b) {
    const g = new T.Group(), A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(), k = .13, n = Math.round(L / .3);
    const esq = [[-k, -k], [k, -k], [k, k], [-k, k]], P = (e, y) => [esq[e][0], y, esq[e][1]];
    esq.forEach((_, e) => g.add(barra(P(e, 0), P(e, L), .022)));
    for (let i = 0; i < n; i++) for (let e = 0; e < 4; e++) g.add(barra(P(e, i * L / n), P((e + 1) % 4, (i + 1) * L / n), .011));
    g.position.copy(A); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize());
    // una sola malla: menos trabajo para el teléfono
    g.updateMatrixWorld(true);
    return g;
  }
  function unir(g) { // fusiona barras estáticas en una InstancedMesh
    g.updateMatrixWorld(true); const ms = []; g.traverse((o) => { if (o.isMesh) ms.push(o.matrixWorld.clone()); });
    const im = new T.InstancedMesh(tubo, metal, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; return im;
  }
  const ANCHO = 2.3, ALTO = 3.45, BAJO = 2.95;
  const truss = unir(grupo(cercha([-ANCHO, 0, -.35], [-ANCHO, ALTO, -.35]), cercha([ANCHO, 0, -.35], [ANCHO, ALTO, -.35]), cercha([-ANCHO - .13, ALTO, -.35], [ANCHO + .13, ALTO, -.35])));
  const stand = grupo(tripode(BAJO), tripode(BAJO), barra([-2.05, BAJO, 0], [2.05, BAJO, 0], .03, metal)); stand.children[0].position.x = -1.85; stand.children[1].position.x = 1.85; stand.position.z = -.35;

  // Haz de luz
  const hazGeo = new T.CylinderGeometry(.06, 1, 1, 40, 1, true); hazGeo.translate(0, -.5, 0);
  const hazMat = (c) => new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(c) }, f: { value: 1 }, t: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying float y;varying vec3 n,v,w;void main(){y=-position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 c;uniform float f,t;varying float y;varying vec3 n,v,w;void main(){float e=abs(dot(normalize(n),normalize(v)));e=pow(e,2.2);float h=.78+.22*sin(w.x*2.3+t*.5+sin(w.y*3.1-t*.4)*1.4);float a=e*pow(1.-y,1.5)*h*f;gl_FragColor=vec4(c*a,a*.35);}',
  });
  const brillo = (s) => { const m = new T.SpriteMaterial({ map: texBrillo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); const o = new T.Sprite(m); o.scale.setScalar(s); return o; };

  const par = () => {
    const lente = mk(cil, new T.MeshBasicMaterial(), [.085, .012, .085], [0, -.1, 0]);
    const haz = new T.Mesh(hazGeo, hazMat(0xffffff)); haz.scale.set(.85, 4.6, .85); haz.position.y = -.1;
    const b = brillo(.8); b.position.y = -.14;
    const cab = grupo(mk(cil, oscuro, [.11, .19, .11], [0, 0, 0]), lente, haz, b);
    return Object.assign(grupo(cab, mk(caja, oscuro, [.03, .16, .03], [0, .13, 0])), { userData: { cab, lente, haz, b } });
  };
  const cabeza = () => {
    const lente = mk(cil, new T.MeshBasicMaterial(), [.09, .012, .09], [0, -.19, 0]);
    const haz = new T.Mesh(hazGeo, hazMat(0xffffff)); haz.scale.set(.42, 6.4, .42); haz.position.y = -.19;
    const b = brillo(1.25); b.position.y = -.22;
    const cab = grupo(mk(cil, oscuro, [.12, .3, .12], [0, -.03, 0]), lente, haz, b); cab.position.y = -.26;
    return Object.assign(grupo(mk(caja, oscuro, [.26, .1, .22], [0, 0, 0]), mk(caja, oscuro, [.035, .3, .08], [-.15, -.17, 0]), mk(caja, oscuro, [.035, .3, .08], [.15, -.17, 0]), cab), { userData: { cab, lente, haz, b } });
  };
  const rayoGeo = (() => { const p = [], N = 26; for (let i = 0; i < N; i++) { const a = i * 2.4, y = -.15 - .8 * ((i + .5) / N), r = Math.sqrt(1 - y * y); const d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), s = new T.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(.02); const e = d.clone().multiplyScalar(2.1); p.push(0, 0, 0, e.x + s.x, e.y, e.z + s.z, e.x - s.x, e.y, e.z - s.z); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; })();
  const cristal = () => {
    const bola = mk(esf, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .15, emissive: 0xffffff, emissiveIntensity: .7, flatShading: true }), [.16, .16, .16], [0, -.2, 0]);
    const rayos = new T.Mesh(rayoGeo, new T.ShaderMaterial({ uniforms: { c: { value: new T.Color() }, f: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, vertexShader: 'varying float d;void main(){d=length(position)/2.1;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float f;varying float d;void main(){float a=pow(1.-d,1.6)*.5*f;gl_FragColor=vec4(c*a,a*.3);}' }));
    rayos.position.y = -.2; const b = brillo(1.1); b.position.y = -.2;
    return Object.assign(grupo(mk(cil, oscuro, [.12, .1, .12], [0, -.02, 0]), bola, rayos, b), { userData: { bola, rayos, b } });
  };
  const tv = () => grupo(mk(caja, oscuro, [1.36, .8, .06], [0, 0, 0]), mk(new T.PlaneGeometry(1, 1), mTv, [1.3, .73, 1], [0, 0, .035]), mk(caja, oscuro, [.05, .4, .05], [0, .5, -.03]));
  const micro = () => grupo(barra([0, 0, 0], [0, 1.45, 0], .014, oscuro), mk(cil, oscuro, [.17, .03, .17], [0, .015, 0]), mk(esf, metal, [.05, .06, .05], [0, 1.52, 0]));

  // Mesa del DJ (siempre va)
  const mesa = grupo(mk(caja, tela, [3, .98, .85], [0, .49, 0]), mk(caja, M(0x08080b, .8), [3.06, .03, .9], [0, .99, 0]),
    mk(caja, oscuro, [.95, .07, .42], [-.35, 1.04, 0]), mk(cil, metal, [.14, .02, .14], [-.63, 1.085, 0]), mk(cil, metal, [.14, .02, .14], [-.07, 1.085, 0]),
    mk(caja, oscuro, [.46, .015, .3], [.65, 1.02, 0]), mk(caja, oscuro, [.46, .3, .015], [.65, 1.17, .16], [.25, 0, 0]));
  mundo.add(mesa);
  // pliegues de la tela
  for (let i = 0; i < 22; i++) mesa.add(mk(cil, tela, [.055, .96, .012], [-1.47 + i * .14, .48, .425]));

  // ───────── reserva de piezas con entrada y salida animada ─────────
  const pool = {}; const hechas = { bocinas: bocina, subs: sub, pares: par, cabezas: cabeza, cristal, tv, mic: micro, truss: () => truss, stand: () => stand, tri: () => tripode(1.18) };
  const pieza = (k, i) => { pool[k] ??= []; if (!pool[k][i]) { const o = hechas[k](); const g = new T.Group(); g.add(o); g.userData = { o, v: 0, meta: 0, pos: new T.Vector3(), desde: 0, ret: 0 }; g.visible = false; mundo.add(g); pool[k][i] = g; } return pool[k][i]; };
  function poner(k, i, x, y, z, desde, ret) { const g = pieza(k, i), u = g.userData; if (u.v < .01) { u.pos.set(x, y, z); } u.dest = [x, y, z]; u.meta = 1; u.desde = desde; u.ret = ret; }

  let eq = leerEquipo([]), pal = ['#22e4ff', '#4b5dff'];
  const cA = new T.Color(pal[0]), cB = new T.Color(pal[1]), dA = cA.clone(), dB = cB.clone();
  function montar(e, colores) {
    eq = e; pal = colores; dA.set(pal[0]); dB.set(pal[1]);
    Object.values(pool).flat().forEach((g) => { g.userData.meta = 0; });
    const xs = [-3.05, 3.05, -3.9, 3.9, -4.75, 4.75];
    let r = 0;
    if (e.truss) poner('truss', 0, 0, 0, 0, 3, 0); else if (e.stand || e.pares + e.cabezas + e.cristal > 0) poner('stand', 0, 0, 0, 0, 3, 0);
    // subs: uno solo va al centro frente a la mesa; varios, debajo de las bocinas
    const base = {};
    for (let i = 0; i < e.subs; i++) { if (e.subs === 1) poner('subs', i, 0, SB.h / 2, .95, -1, .1); else { poner('subs', i, xs[i], SB.h / 2, 0, -1, .06 * i); base[i] = SB.h; } }
    // hasta 2 bocinas van en trípode; más de 2 se apilan desde el piso, como se hace en un montaje real
    const cols = Math.min(4, Math.max(2, e.subs > 1 ? e.subs : 2, e.bocinas > 4 ? 4 : 2)), pieBase = e.bocinas > 2 ? 0 : 1.18;
    for (let i = 0; i < e.bocinas; i++) { const c = i % cols, p = Math.floor(i / cols); const pie = base[c] ?? pieBase; if (!base[c] && pieBase && p === 0) poner('tri', c, xs[c], 0, 0, -1, .06 * i); poner('bocinas', i, xs[c], pie + B.h / 2 + p * (B.h + .02), 0, 2.5, .1 + .07 * i); }
    // luces colgadas
    const y = e.truss ? ALTO - .2 : BAJO - .12, W = e.truss ? 1.98 : 1.85, z = e.truss ? -.18 : -.35;
    const rep = (n, w) => Array.from({ length: n }, (_, i) => n === 1 ? 0 : -w + 2 * w * i / (n - 1));
    const hueco = e.tv ? .8 : 0, abre = (x) => hueco && !e.truss ? Math.sign(x || 1) * (hueco + Math.abs(x) * (W - hueco) / W) : x;
    rep(e.pares, W).forEach((x, i) => poner('pares', i, abre(x), y, z + (e.truss ? .16 : 0), 2, .25 + .04 * i));
    const xc = e.cabezas <= 2 ? rep(e.cabezas, W * .56) : rep(e.cabezas, W * .86);
    xc.forEach((x, i) => poner('cabezas', i, abre(x), y - .02 + (e.truss ? 0 : .3), z - (e.truss ? .16 : 0), 2, .35 + .06 * i));
    rep(e.cristal, e.cristal === 2 ? 1.05 : W * .7).forEach((x, i) => poner('cristal', i, e.truss ? x : Math.sign(x || 1) * 1.02, y - .12, z + .22, 2, .45 + .06 * i));
    rep(e.tv, 1.5).forEach((x, i) => poner('tv', i, x, e.truss ? 2.62 : 2.34, -.28, 2, .5));
    for (let i = 0; i < e.mic; i++) poner('mic', i, 1.9 - i * 3.8, 0, 1, -2, .3);
    pedir();
  }

  // ───────── piso con las manchas de luz ─────────
  const uP = { n: { value: 0 }, p: { value: Array.from({ length: MAXP }, () => new T.Vector4()) }, k: { value: Array.from({ length: MAXP }, () => new T.Vector3()) }, t: { value: 0 }, cr: { value: 0 }, a: { value: cA }, b: { value: cB }, g: { value: 0 } };
  const piso = new T.Mesh(new T.PlaneGeometry(46, 30), new T.ShaderMaterial({
    uniforms: uP, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 w;void main(){vec4 m=modelMatrix*vec4(position,1.);w=m.xz;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: `varying vec2 w;uniform vec4 p[${MAXP}];uniform vec3 k[${MAXP}];uniform float t,cr,g;uniform vec3 a,b;
    float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
    void main(){
      float d=length(w*vec2(.62,.8)-vec2(0.,.8));
      float borde=1.-smoothstep(3.2,8.2,d);
      vec3 c=vec3(.018,.012,.034);
      c+=(a*exp(-pow(length(w-vec2(-1.8,1.4))*.36,2.))+b*exp(-pow(length(w-vec2(1.8,1.4))*.36,2.)))*(.10+.05*g);
      for(int i=0;i<${MAXP};i++){vec2 q=w-p[i].xy;float r=p[i].z;float s=1.-smoothstep(r*.35,r,length(q*vec2(1.,.8)));c+=k[i]*s*p[i].w;}
      if(cr>.01){vec2 q=w-vec2(0.,.3);float an=atan(q.y,q.x)+t*.22,ra=length(q);float fi=floor(ra*2.6);float seg=8.+fi*5.;float ce=floor(an/6.2832*seg);vec2 u=vec2(fract(an/6.2832*seg)-.5,fract(ra*2.6)-.5);float pt=1.-smoothstep(.12,.3,length(u*vec2(1.,1.25)));float az=h(vec2(ce,fi));c+=mix(mix(a,b,step(.4,az)),vec3(1.,.85,.35),step(.75,az))*pt*step(.3,h(vec2(ce+3.,fi)))*exp(-ra*.26)*.75*cr;}
      vec2 j=abs(fract(w/1.22)-.5);float l=smoothstep(.488,.498,max(j.x,j.y));c*=1.-l*.45;c+=l*.012;
      c+=(h(gl_FragCoord.xy*.71+fract(t))-.5)/170.;gl_FragColor=vec4(max(c,0.)*borde,.80*borde);
    }`,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
  }));
  piso.rotation.x = -Math.PI / 2; scene.add(piso); piso.renderOrder = -1;

  // ───────── cámara: portada (p=0) ↔ paquetes (p=1) ─────────
  let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 1.75), prog = 0, mx = 0, my = 0, smx = 0, smy = 0, ext = 4.4;
  function medir() { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; pedir(); }
  const mezcla = (a, b, k) => a + (b - a) * k;
  function camara() {
    const s = prog * prog * (3 - 2 * prog), as = W / H, movil = W <= 1000;
    const an = movil ? 1 : mezcla(1, .66, s);                   // ancho útil para el escenario
    const vis = movil ? mezcla(7.6, ext * 2.05, s) : mezcla(12.4, ext * 2.12, s);
    const tan = Math.tan(cam.fov * Math.PI / 360);
    const alt = movil ? 5.2 : mezcla(6.6, 5.6, s);
    const dist = Math.max(vis / an / (2 * tan * as), alt / (2 * tan) / (movil ? mezcla(.8, .5, s) : 1));
    const giro = (reducido ? 0 : Math.sin(tVis * .12) * .1) + smx * .16 + (movil ? 0 : mezcla(0, -.12, s));
    const yMira = 1.55, el = mezcla(.085, .12, s) - smy * .04;
    cam.position.set(Math.sin(giro) * dist, yMira + Math.sin(el) * dist, Math.cos(giro) * dist);
    cam.lookAt(0, yMira, 0);
    const ox = movil ? 0 : -mezcla(0, .19, s) * W, oy = movil ? mezcla(.05, .23, s) * H : mezcla(-.09, -.01, s) * H;
    cam.setViewOffset(W, H, ox, oy, W, H);
    cam.updateProjectionMatrix();
  }

  // ───────── animación ─────────
  let tVis = 0, ritmo = () => ({ golpe: 0, fase: 0, energia: .5 }), activo = true, raf = 0, prev = 0, tvT = 0, lentos = 0, cuadros = 0;
  const v = new T.Vector3(), dir = new T.Vector3(), q = new T.Quaternion(), tmp = new T.Color(), abajo = new T.Vector3(0, -1, 0);
  const tinte = (i) => tmp.copy(i % 2 ? cB : cA);
  function paso(dt) {
    const { golpe, fase, energia } = ritmo(tVis);
    cA.lerp(dA, Math.min(1, dt * 4)); cB.lerp(dB, Math.min(1, dt * 4));
    let mov = 0; const mx2 = [...(pool.bocinas || []), ...(pool.subs || [])].reduce((m, g) => (g.userData.meta && g.userData.dest ? Math.max(m, Math.abs(g.userData.dest[0]) + .4) : m), 2.6); if (Math.abs(mx2 - ext) > .004) mov = 1; ext += (mx2 - ext) * Math.min(1, dt * 3);
    for (const g of Object.values(pool).flat()) {
      const u = g.userData; if (!u.meta && u.v <= 0) { g.visible = false; continue; }
      if (u.meta && u.ret > 0) { u.ret -= dt; g.visible = u.v > .01; if (!g.visible) { mov = 1; continue; } }
      const sig = u.meta ? Math.min(1, u.v + dt * 1.9) : Math.max(0, u.v - dt * 3.4); if (sig !== u.v) mov = 1; u.v = sig;
      if (u.dest) { const k = Math.min(1, dt * 6); u.pos.x += (u.dest[0] - u.pos.x) * k; u.pos.y += (u.dest[1] - u.pos.y) * k; u.pos.z += (u.dest[2] - u.pos.z) * k; if (Math.abs(u.dest[0] - u.pos.x) + Math.abs(u.dest[1] - u.pos.y) > .004) mov = 1; }
      const e = 1 - Math.pow(1 - u.v, 3); g.visible = u.v > .01;
      g.position.set(u.pos.x, u.pos.y + (1 - e) * u.desde * (u.desde < 0 ? 0 : 1), u.pos.z); g.scale.setScalar(u.desde < 0 ? Math.max(.001, e) : .6 + .4 * e);
    }
    let n = 0; const luzP = (x, z, r, i, c) => { if (n >= MAXP) return; uP.p.value[n].set(x, z, r, i); uP.k.value[n].set(c.r, c.g, c.b); n++; };
    const fz = (eq.humo ? 1.35 : 1) * (.62 + .38 * energia);
    (pool.cabezas || []).forEach((g, i) => { if (!g.visible) return; const u = g.userData.o.userData, s = i % 2 ? -1 : 1, lado = Math.sign(g.position.x || 1);
      u.cab.rotation.set(-.62 + .34 * Math.sin(tVis * .8 + i * 1.3), 0, lado * .12 + .5 * Math.sin(tVis * .55 * s + i * 1.9)); const c = tinte(i + (Math.floor(fase / 8) % 2)).clone();
      const f = g.userData.v * fz * (1 + golpe * .35); u.haz.material.uniforms.c.value.copy(c); u.haz.material.uniforms.f.value = .8 * f; u.haz.material.uniforms.t.value = tVis; u.lente.material.color.copy(c).lerp(tmp.set(0xffffff), .7); u.b.material.color.copy(c).multiplyScalar(.95 * f);
      u.cab.getWorldQuaternion(q); u.cab.getWorldPosition(v); dir.copy(abajo).applyQuaternion(q); const l = v.y / -dir.y; if (l > 0 && l < 14) luzP(v.x + dir.x * l, v.z + dir.z * l, .5 + l * .06, .75 * f, c); });
    (pool.pares || []).forEach((g, i) => { if (!g.visible) return; const u = g.userData.o.userData, N = eq.pares || 1; u.cab.rotation.set(-.5, 0, (i - (N - 1) / 2) * .055);
      const on = .45 + .55 * Math.pow(.5 + .5 * Math.cos((fase * .5 - i / Math.max(2, N / 2)) * Math.PI * 2 / 2), 2); const c = tinte(i).clone(); const f = g.userData.v * fz * on;
      u.haz.material.uniforms.c.value.copy(c); u.haz.material.uniforms.f.value = .5 * f; u.haz.material.uniforms.t.value = tVis; u.lente.material.color.copy(c).lerp(tmp.set(0xffffff), .55 * on); u.b.material.color.copy(c).multiplyScalar(.8 * f);
      if (i % Math.ceil(N / 5) === 0) luzP(g.position.x * 1.25, 1.75, 1.35, .22 * f, c); });
    while (n < MAXP) { uP.p.value[n].set(0, 0, 1, 0); n++; }
    let cr = 0; (pool.cristal || []).forEach((g, i) => { if (!g.visible) return; const u = g.userData.o.userData; u.bola.rotation.y = tVis * .9; u.rayos.rotation.y = tVis * .35 * (i % 2 ? -1 : 1); const c = tinte(i).clone(); const f = g.userData.v * fz; u.rayos.material.uniforms.c.value.copy(c); u.rayos.material.uniforms.f.value = f; u.bola.material.emissive.copy(c); u.b.material.color.copy(c).multiplyScalar(.5 * f); cr = Math.max(cr, g.userData.v); });
    [...(pool.bocinas || []), ...(pool.subs || [])].forEach((g) => { const c = g.userData.o.userData.cono; if (c) c.position.z = c.scale.x > .6 ? SB.d / 2 + .01 + golpe * .02 : B.d / 2 + .01 + golpe * .012; });
    uP.t.value = tVis; uP.cr.value = cr * fz; uP.g.value = golpe;
    const hay = Math.min(1, (eq.pares + eq.cabezas * 2) / 8 + .35);
    col[0].color.copy(cA); col[1].color.copy(cB); col[2].color.copy(cB); col.forEach((l) => { l.intensity = 40 * hay * (.8 + golpe * .35); });
    if (eq.tv && (tVis - tvT > .066 || tvT > tVis || reducido)) { tvT = tVis; pintarTv(tVis, '#' + cA.getHexString(), '#' + cB.getHexString(), golpe); }
    smx += (mx - smx) * Math.min(1, dt * 3); smy += (my - smy) * Math.min(1, dt * 3);
    return mov;
  }
  function dibujar() {
    camara(); R.clear();
    mundo.scale.y = -1; piso.visible = false; R.render(scene, cam);          // reflejo
    mundo.scale.y = 1; piso.visible = true; R.clearDepth(); R.render(scene, cam);
  }
  function cuadro(ms) {
    raf = 0; if (!activo) return;
    const real = (ms - (prev || ms - 16)) / 1000, dt = Math.min(.05, Math.max(0, real)); prev = ms;
    if (!reducido) tVis += dt;
    const mov = paso(dt); dibujar();
    // si el equipo es lento, baja resolución antes de trabarse
    cuadros++; if (real > .03 && real < .5) lentos++; if (cuadros === 50) { if (lentos > 25 && dpr > .8) { dpr = Math.max(.8, dpr * .78); medir(); } cuadros = lentos = 0; }
    if (!reducido || mov) pedir();
  }
  function pedir() { if (!raf && activo) raf = requestAnimationFrame(cuadro); }

  addEventListener('resize', medir); medir();
  return {
    montar, medir,
    progreso(p) { if (p !== prog) { prog = p; pedir(); } },
    puntero(x, y) { if (!reducido) { mx = x; my = y; } },
    ritmo(f) { ritmo = f; },
    activar(a) { activo = a; if (a) { prev = 0; pedir(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    // cuadro fijo para pruebas e imagen de vista previa
    fijar(t) { activo = false; for (let i = 0; i < 90; i++) paso(.05); tVis = t; paso(.0001); dibujar(); },
  };
}
