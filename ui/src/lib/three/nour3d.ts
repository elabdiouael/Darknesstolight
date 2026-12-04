// Helpers 3D partagés: najma Rub el Hizb, environment l-reflets dyal dhab, particules li kayl3bou (twinkle)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/** Najma dyal 8 branches m-extrudée (b t9ba f l-west) */
export const createRubElHizbGeometry = (outer = 3.2, inner = 2.35, hole = 1.25, depth = 0.22) => {
  const shape = new THREE.Shape();
  const points = 16;
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2 + Math.PI / 8;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  if (hole > 0) {
    const h = new THREE.Path();
    h.absarc(0, 0, hole, 0, Math.PI * 2, true);
    shape.holes.push(h);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: depth * 0.36, bevelSize: 0.06, bevelSegments: 4, curveSegments: 64,
  });
  geo.center();
  return geo;
};

/** Environment map (studio) bach l-metal dhahabi y3ks d-dow b7al l-7a9i9i */
export const applyStudioEnvironment = (renderer: THREE.WebGLRenderer, scene: THREE.Scene) => {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  pmrem.dispose();
  return env;
};

// MeshStandard f blast MeshPhysical + clearcoat: nefs l-chkel ta9riban, w 9ell mn nos l-7sab f kol pixel
export const goldMaterial = (opacity = 1) =>
  new THREE.MeshStandardMaterial({
    color: 0xdcb44c,
    metalness: 1,
    roughness: 0.2,
    emissive: 0x2a1c02,
    emissiveIntensity: 0.7,
    envMapIntensity: 1.5,
    transparent: opacity < 1,
    opacity,
  });

/** Particules b shader: kol wa7da kat-twinkli b phase dyalha */
export const createNourParticles = (count: number, spread: [number, number, number], opacity = 0.9, size = 70) => {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const scale = new Float32Array(count);
  const phase = new Float32Array(count);
  const speed = new Float32Array(count);
  const palette = [new THREE.Color(0xecd08a), new THREE.Color(0xfff4d6), new THREE.Color(0x6fb6ff), new THREE.Color(0xd4af37)];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2] - 2;
    const r = Math.random();
    const c = palette[r < 0.45 ? 0 : r < 0.65 ? 1 : r < 0.85 ? 3 : 2];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    scale[i] = 0.4 + Math.random() * 1.2;
    phase[i] = Math.random() * Math.PI * 2;
    speed[i] = 0.24 + Math.random() * 0.72; // unités / seconde
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
  // L-7araka kamla f GPU -> l-bounding sphere l-asliya ma b9atch s7i7a
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);

  // Kolchi f l-vertex shader (tlou3, souris, mouja): 0 khdma f CPU w 0 upload dyal buffers f kol frame
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: size },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      uOpacity: { value: opacity },
      uRise: { value: 0 },                       // masafa dyal t-tlou3 (kat-tzad m3a l-wa9t / scroll)
      uHalfH: { value: spread[1] / 2 },
      uMouse: { value: new THREE.Vector3() },    // blasa dyal souris f l-monde
      uMouseForce: { value: 0 },
      uPulseOrigin: { value: new THREE.Vector3() },
      uPulseT: { value: 1 },                     // 0 -> 1 (1 = ma kayn 7ta mouja)
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aScale;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uSize;
      uniform float uPixelRatio;
      uniform float uRise;
      uniform float uHalfH;
      uniform vec3 uMouse;
      uniform float uMouseForce;
      uniform vec3 uPulseOrigin;
      uniform float uPulseT;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBoost;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uRise * aSpeed + uHalfH, 2.0 * uHalfH) - uHalfH;
        p.x += sin(uTime * 0.5 + aPhase * 3.0) * 0.12 * step(0.0001, uRise);

        // Souris: l-particules kay-hrbou mnha w kay-che3lou
        vec2 d = p.xy - uMouse.xy;
        float near = smoothstep(3.4, 0.0, length(d)) * uMouseForce;
        p.xy += normalize(d + vec2(0.0001)) * near * 1.5;

        // Click: mouja dayra kat-tfrre9
        vec2 pd = p.xy - uPulseOrigin.xy;
        float ring = smoothstep(1.8, 0.0, abs(length(pd) - uPulseT * 16.0)) * (1.0 - uPulseT);
        p.xy += normalize(pd + vec2(0.0001)) * ring * 1.1;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * 1.7 + aPhase);
        vBoost = near + ring;
        gl_PointSize = uSize * aScale * uPixelRatio * (0.65 + 0.6 * tw) * (1.0 + vBoost * 0.9) / -mv.z;
        vColor = aColor;
        vTwinkle = tw;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBoost;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        float core = smoothstep(0.5, 0.0, d);
        // sghira dyal "croix" bach tban b7al najma kat-lme3
        float cross = max(0.0, 1.0 - abs(uv.x) * 14.0) * max(0.0, 1.0 - abs(uv.y) * 2.2)
                    + max(0.0, 1.0 - abs(uv.y) * 14.0) * max(0.0, 1.0 - abs(uv.x) * 2.2);
        float a = pow(core, 1.8) + cross * 0.35 * vTwinkle;
        vec3 c = mix(vColor, vec3(1.0, 0.96, 0.84), min(vBoost, 1.0) * 0.5);
        gl_FragColor = vec4(c, a * min(vTwinkle + vBoost, 1.4) * uOpacity);
      }
    `,
  });

  return { points: new THREE.Points(geo, mat), material: mat, geometry: geo };
};

/**
 * Torus kaml b index m-retteb 7sab d-dawra -> l-arc dyal l-progress kaytbeddel ghir b setDrawRange
 * (bla ma n-3awdou n-bniw l-geometry f kol frame)
 */
export const createArcTorus = (radius: number, tube: number, radialSegments = 16, tubularSegments = 360) => {
  const geo = new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments);
  const idx: number[] = [];
  const row = tubularSegments + 1;
  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = row * j + i - 1, b = row * (j - 1) + i - 1, c = row * (j - 1) + i, d = row * j + i;
      idx.push(a, b, d, b, c, d);
    }
  }
  geo.setIndex(idx);
  const setArc = (fraction: number) => {
    const segs = Math.round(Math.max(0, Math.min(1, fraction)) * tubularSegments);
    geo.setDrawRange(0, segs * radialSegments * 6);
  };
  setArc(0);
  return { geometry: geo, setArc };
};

/** Texture dyal chou3a3 (light ray) — gradient vertical */
export const createRayTexture = () => {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 512;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "rgba(255,240,200,0)");
  grd.addColorStop(0.45, "rgba(255,230,170,0.55)");
  grd.addColorStop(1, "rgba(255,230,170,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 512);
  const side = g.createLinearGradient(0, 0, 64, 0);
  side.addColorStop(0, "rgba(0,0,0,1)");
  side.addColorStop(0.5, "rgba(0,0,0,0)");
  side.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = side;
  g.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export const disposeScene = (scene: THREE.Scene) => {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose?.();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
  });
  scene.environment?.dispose();
};

/* ======================================================================
   Scène 3D enrichie: fawanis (lanternes) dhahabiya, ard b zellige (girih),
   w najmat sghar kay-tiro f l-3om9
   ====================================================================== */

/** Fanous (lanterne) mtamen: zjaj kayd-dwi + cadre dhabi + 9obba + silsila */
export const createLantern = (glowTex: THREE.Texture, hue = 0xffb547) => {
  const group = new THREE.Group();
  const v = (x: number, y: number) => new THREE.Vector2(x, y);

  const glassProfile = [v(0, -0.95), v(0.42, -0.86), v(0.6, -0.42), v(0.63, 0.32), v(0.46, 0.7), v(0, 0.78)];
  const glassGeo = new THREE.LatheGeometry(glassProfile, 8);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({
    color: 0x3a2405, emissive: hue, emissiveIntensity: 1.5, transparent: true, opacity: 0.82, roughness: 0.4, side: THREE.DoubleSide,
  }));
  group.add(glass);

  // Cadre: les arêtes dyal l-octogone (b7al l-7did dyal l-fanous)
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(glassGeo, 10), new THREE.LineBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.9 }));
  frame.scale.setScalar(1.01);
  group.add(frame);

  const metal = goldMaterial();
  const dome = new THREE.Mesh(new THREE.LatheGeometry([v(0, 1.42), v(0.07, 1.3), v(0.16, 1.08), v(0.36, 0.92), v(0.5, 0.8), v(0, 0.78)], 8), metal);
  group.add(dome);
  const base = new THREE.Mesh(new THREE.LatheGeometry([v(0, -1.38), v(0.09, -1.2), v(0.3, -1.04), v(0.45, -0.94), v(0, -0.92)], 8), metal);
  group.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 24), metal);
  ring.position.y = 1.52;
  group.add(ring);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 14, 6), new THREE.MeshBasicMaterial({ color: 0x8a6a1c }));
  chain.position.y = 1.6 + 7;
  group.add(chain);

  // Halo dyal d-dow
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: hue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85,
  }));
  halo.scale.setScalar(4.2);
  group.add(halo);

  return { group, halo, glass };
};

/** Ard b zakharif (girih / khatam) kat-ghber f l-b3id, kat-t7rrek b chwiya */
export const createGirihFloor = (size = 90, opacity = 0.5) => {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uOpacity: { value: opacity }, uColor: { value: new THREE.Color(0xd4af37) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMouseOn: { value: 0 },
      uPulseO: { value: new THREE.Vector2(0.5, 0.5) }, uPulseT: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      uniform vec2 uMouse;
      uniform float uMouseOn;
      uniform vec2 uPulseO;
      uniform float uPulseT;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 46.0 + vec2(0.0, uTime * 0.12);
        vec2 g = abs(fract(p) - 0.5);
        float sq = min(g.x, g.y);
        vec2 r = vec2(p.x + p.y, p.x - p.y) * 0.70710678;
        vec2 g2 = abs(fract(r) - 0.5);
        float dia = min(g2.x, g2.y);
        float star = abs(length(fract(p) - 0.5) - 0.3);
        float line = smoothstep(0.035, 0.0, sq) * 0.55 + smoothstep(0.03, 0.0, dia) * 0.8 + smoothstep(0.02, 0.0, star) * 0.5;
        float fade = smoothstep(0.5, 0.06, distance(vUv, vec2(0.5)));
        float pulse = 0.75 + 0.25 * sin(uTime * 0.6 + vUv.y * 20.0);
        // Souris: z-zellige kay-che3el t7t l-curseur — Click: mouja dyal d-dow
        float spot = smoothstep(0.085, 0.0, distance(vUv, uMouse)) * uMouseOn;
        float wave = smoothstep(0.016, 0.0, abs(distance(vUv, uPulseO) - uPulseT * 0.42)) * (1.0 - uPulseT);
        float lit = spot * 2.4 + wave * 3.2;
        vec3 col = mix(mix(uColor, vec3(0.35, 0.62, 1.0), 0.38), vec3(0.75, 0.90, 1.0), clamp(lit * 0.35, 0.0, 0.7));
        float a = line * fade * pulse * uOpacity * (1.0 + lit) + (spot * 0.05 + wave * 0.1) * fade;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), mat);
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, material: mat };
};

/** Najmat sghar (instanced) kay-tiro w kaydourou f l-3om9 */
export const createStarField = (count: number) => {
  const geo = createRubElHizbGeometry(0.34, 0.25, 0, 0.07);
  const mesh = new THREE.InstancedMesh(geo, goldMaterial(), count);
  const data = Array.from({ length: count }, () => ({
    pos: new THREE.Vector3((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 20, -16 + Math.random() * 18),
    rot: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
    spin: new THREE.Vector3((Math.random() - 0.5) * 0.01, (Math.random() - 0.5) * 0.012, (Math.random() - 0.5) * 0.008),
    speed: 0.003 + Math.random() * 0.006,
    scale: 0.5 + Math.random() * 0.9,
  }));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  // k = dt * 60: nefs s-sor3a f 60Hz / 120Hz / 144Hz
  const update = (k = 1) => {
    data.forEach((d, i) => {
      d.rot.x += d.spin.x * k; d.rot.y += d.spin.y * k; d.rot.z += d.spin.z * k;
      d.pos.y += d.speed * k;
      if (d.pos.y > 11) d.pos.y = -11;
      q.setFromEuler(d.rot);
      s.setScalar(d.scale);
      m.compose(d.pos, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update();
  return { mesh, update };
};

/** Halo (radial gradient) partagé */
export const createGlowTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(255,255,255,0.9)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.35)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/* ======================================================================
   "3alam akhor": nebula m-bakiya (GPU, merra we7da), kawkab b ghilaf jawwi,
   7al9a dyal ta9a
   ====================================================================== */

/**
 * Nebula: fbm b domain-warping kay-t-rendra MERRA WE7DA f texture (render target).
 * Mn ba3d kat-ban ghir ka texture f jouj plans (parallax) -> ta9riban 0 taman f kol frame.
 */
export const createNebula = (renderer: THREE.WebGLRenderer, width = 1024, height = 512) => {
  const target = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false });
  target.texture.wrapS = target.texture.wrapT = THREE.MirroredRepeatWrapping;
  const bake = new THREE.ShaderMaterial({
    uniforms: { uSeed: { value: new THREE.Vector2(Math.random() * 40, Math.random() * 40) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec2 uSeed;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
        return v;
      }
      void main() {
        vec2 p = vUv * vec2(4.0, 2.0) + uSeed;
        vec2 q = vec2(fbm(p + 1.7), fbm(p + vec2(5.2, 1.3)));
        float n = fbm(p + 2.4 * q);
        float m = fbm(p * 1.7 - q * 1.6 + 3.1);
        float v = fbm(p * 0.8 + q + 8.0);
        vec3 col = vec3(0.0);
        // n / m / v f [0,1]: kan-clampiw 9bel l-pow bach 7ta seed ma y-7re9 s-sma
        float cn = clamp(n, 0.0, 1.0), cm = clamp(m, 0.0, 1.0), cv = clamp(v, 0.0, 1.0);
        col += vec3(0.02, 0.20, 0.30) * pow(cn, 3.0) * 0.9;
        col += vec3(0.04, 0.22, 0.75) * pow(cm, 3.0) * 1.25;
        col += vec3(0.02, 0.10, 0.34) * pow(clamp(1.0 - cn, 0.0, 1.0), 2.0) * 0.18;
        col += vec3(0.55, 0.38, 0.12) * pow(clamp(cn * cm * 2.0, 0.0, 1.0), 4.0) * 0.5;
        col += vec3(0.16, 0.14, 0.62) * pow(cv, 4.0) * 0.7;
        // Courbe douce: s-sma kat-b9a ghamqa (l-contenu howa li khasso yban)
        col = col / (1.0 + col * 2.2) * 0.9;
        vec2 g = vUv * vec2(760.0, 380.0);
        float h = hash(floor(g));
        float star = step(0.9962, h) * smoothstep(0.5, 0.05, length(fract(g) - 0.5));
        col += mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.72), fract(h * 91.0)) * star * (0.25 + 0.5 * fract(h * 37.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bake);
  const bakeScene = new THREE.Scene();
  bakeScene.add(quad);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(bakeScene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(prev);
  quad.geometry.dispose();
  bake.dispose();

  /** Plan kay-werri n-nebula (additive) b décalage / échelle / dawra dyalo */
  const layer = (scale: number, opacity: number) => {
    const material = new THREE.ShaderMaterial({
      // transparent: false -> passe opaque, l-wla f t-tartib: l-kawkab w l-portail kay-ghettiwha (9bel kanet kat-trsem fo9hom)
      transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uMap: { value: target.texture }, uOffset: { value: new THREE.Vector2() }, uScale: { value: scale }, uRot: { value: 0 }, uOpacity: { value: opacity } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec2 uOffset; uniform float uScale; uniform float uRot; uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) * uScale;
          float s = sin(uRot), k = cos(uRot);
          vec2 uv = vec2(c.x * k - c.y * s, c.x * s + c.y * k) + 0.5 + uOffset;
          float fade = smoothstep(0.62, 0.2, length(vUv - 0.5));
          gl_FragColor = vec4(texture2D(uMap, uv).rgb * uOpacity * fade, 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(190, 100), material);
    mesh.renderOrder = -100;
    mesh.frustumCulled = false;
    return { mesh, material };
  };

  /**
   * Jouj tabaqat (A b3ida, B 9riba) f passe WE7DA: nefs l-pixels b7al jouj plans dyal `layer()`, walakin l-GPU kay-rsem
   * l-écran kaml merra we7da f blast jouj (f tilifoun l-ghla howa 3adad d-pixels li kat-trsem f kol frame).
   * L-point dyal B kan-l9awh 3la nefs chou3a3 d-camera li dayz mn l-pixel dyal A (fonction affine -> interpolation exacte).
   */
  const dual = (a: NebulaPlane, b: NebulaPlane) => {
    const uniforms = {
      uMap: { value: target.texture },
      uA: { value: new THREE.Vector3(a.x ?? 0, a.y, a.z) }, uB: { value: new THREE.Vector3(b.x ?? 0, b.y, b.z) },
      uSize: { value: new THREE.Vector2(190, 100) },
      uOffA: { value: new THREE.Vector2() }, uOffB: { value: new THREE.Vector2() },
      uScaleA: { value: a.scale }, uScaleB: { value: b.scale },
      uRotA: { value: new THREE.Vector2(0, 1) }, uRotB: { value: new THREE.Vector2(0, 1) }, // (sin, cos)
      uOpA: { value: a.opacity }, uOpB: { value: b.opacity },
    };
    const material = new THREE.ShaderMaterial({
      transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: /* glsl */ `
        uniform vec3 uA; uniform vec3 uB; uniform vec2 uSize;
        varying vec2 vUvA; varying vec2 vUvB;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vUvA = (wp.xy - uA.xy) / uSize + 0.5;
          vec2 pb = cameraPosition.xy + (wp.xy - cameraPosition.xy) * ((uB.z - cameraPosition.z) / (wp.z - cameraPosition.z));
          vUvB = (pb - uB.xy) / uSize + 0.5;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform vec2 uOffA; uniform vec2 uOffB; uniform float uScaleA; uniform float uScaleB;
        uniform vec2 uRotA; uniform vec2 uRotB; uniform float uOpA; uniform float uOpB;
        varying vec2 vUvA; varying vec2 vUvB;
        vec3 tap(vec2 v, vec2 off, float scale, vec2 sc) {
          vec2 c = (v - 0.5) * scale;
          return texture2D(uMap, vec2(c.x * sc.y - c.y * sc.x, c.x * sc.x + c.y * sc.y) + 0.5 + off).rgb;
        }
        // Barra l-plan l-asli = 0 (b7al 9bel)
        float fade(vec2 v) {
          vec2 inside = step(vec2(0.0), v) * step(v, vec2(1.0));
          return inside.x * inside.y * smoothstep(0.62, 0.2, length(v - 0.5));
        }
        void main() {
          vec3 col = tap(vUvA, uOffA, uScaleA, uRotA) * uOpA * fade(vUvA) + tap(vUvB, uOffB, uScaleB, uRotB) * uOpB * fade(vUvB);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    // Plan kbir 3la l-plan A: kay-ghetti l-écran 7ta f warp / écrans larges (l-fade kay-9ad l-7dod)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(380, 200), material);
    mesh.position.copy(uniforms.uA.value);
    mesh.renderOrder = -100;
    mesh.frustumCulled = false;
    return { mesh, uniforms };
  };
  return { layer, dual, dispose: () => target.dispose() };
};
export interface NebulaPlane { scale: number; opacity: number; x?: number; y: number; z: number }

/* ---- Couleur "pré-tonemappée": ACES Filmic + sRGB (nefs l-code dyal three r187), m-7soba merra f CPU ----
   Sprites / chou3a3 kbar (additifs, texture bayda): l-loun dyalhom tabt -> l-GPU ma y-3awdch y-7sbo f kol pixel. */
const RRT = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const OETF = (v: number) => (v <= 0.0031308 ? v * 12.92 : Math.pow(v, 0.41666) * 1.055 - 0.055);
const sat = (v: number) => Math.min(1, Math.max(0, v));
/** rgb linéaire -> rgb f l-écran (sRGB), b7al tonemapping_fragment + colorspace_fragment */
export const toneMapToOutput = (r: number, g: number, b: number, exposure: number): [number, number, number] => {
  const k = exposure / 0.6;
  r *= k; g *= k; b *= k;
  const ir = RRT(0.59719 * r + 0.35458 * g + 0.04823 * b);
  const ig = RRT(0.076 * r + 0.90834 * g + 0.01566 * b);
  const ib = RRT(0.0284 * r + 0.13383 * g + 0.83777 * b);
  return [
    OETF(sat(1.60475 * ir - 0.53108 * ig - 0.07367 * ib)),
    OETF(sat(-0.10208 * ir + 1.10813 * ig - 0.00605 * ib)),
    OETF(sat(-0.00327 * ir - 0.07276 * ig + 1.07602 * ib)),
  ];
};
const outputColor = (renderer: THREE.WebGLRenderer, color: THREE.ColorRepresentation) => {
  const c = new THREE.Color(color); // linéaire (ColorManagement)
  if (renderer.toneMapping !== THREE.ACESFilmicToneMapping) return new THREE.Vector3(OETF(c.r), OETF(c.g), OETF(c.b));
  return new THREE.Vector3(...toneMapToOutput(c.r, c.g, c.b, renderer.toneMappingExposure));
};

const FOG_VERTEX = /* glsl */ `#include <fog_pars_vertex>`;
const FOG_FRAGMENT_PARS = /* glsl */ `#include <fog_pars_fragment>`;

/**
 * Sprite additif (halo / glow) b nefs l-pixels dyal SpriteMaterial({ map: glow abyad, color, AdditiveBlending }):
 * l-loun (ACES + sRGB) m-7sob merra -> f kol pixel ghir texture + darb. Opacité: `uniforms.uOpacity`.
 */
export const createGlowSprite = (
  renderer: THREE.WebGLRenderer, map: THREE.Texture, color: THREE.ColorRepresentation, opacity: number,
  { fog = true, depthTest = true }: { fog?: boolean; depthTest?: boolean } = {},
) => {
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    map: { value: map }, uColor: { value: outputColor(renderer, color) }, uOpacity: { value: opacity },
  };
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest, blending: THREE.AdditiveBlending, fog, toneMapped: false, uniforms,
    vertexShader: /* glsl */ `
      ${FOG_VERTEX}
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Billboard b7al l-vertex shader dyal Sprite (center 0.5, rotation 0, sizeAttenuation)
        vec4 mvPosition = modelViewMatrix[3];
        mvPosition.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv;
      ${FOG_FRAGMENT_PARS}
      void main() {
        gl_FragColor = vec4(uColor, uOpacity * texture2D(map, vUv).a);
        #include <fog_fragment>
      }
    `,
  });
  return { sprite: new THREE.Sprite(material as unknown as THREE.SpriteMaterial), uniforms };
};

/**
 * Texture dyal chou3a3 "pré-tonemappée" (ACES + sRGB dyal kol texel m-7sob merra) l `createRayMaterial`:
 * nefs l-pixels dyal MeshBasicMaterial({ map: rayTex }) bla ACES / sRGB f kol pixel.
 */
export const createToneMappedTexture = (renderer: THREE.WebGLRenderer, source: HTMLCanvasElement) => {
  const { width: w, height: h } = source;
  const src = source.getContext("2d")!.getImageData(0, 0, w, h).data;
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) lut[i] = new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r; // sRGB -> linéaire
  const aces = renderer.toneMapping === THREE.ACESFilmicToneMapping;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = (h - 1 - y) * w * 4; // flipY b7al CanvasTexture
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4, d = row + x * 4;
      const r = lut[src[s]], g = lut[src[s + 1]], b = lut[src[s + 2]];
      const o = aces ? toneMapToOutput(r, g, b, renderer.toneMappingExposure) : [OETF(r), OETF(g), OETF(b)];
      data[d] = Math.round(o[0] * 255); data[d + 1] = Math.round(o[1] * 255); data[d + 2] = Math.round(o[2] * 255);
      data[d + 3] = src[s + 3];
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
};

/** Plan additif (chou3a3) b texture pré-tonemappée: nefs l-pixels dyal MeshBasicMaterial (fog compris). Opacité: `uniforms.uOpacity`. */
export const createRayMaterial = (map: THREE.Texture, opacity: number) => {
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, uOpacity: { value: opacity } };
  const material = new THREE.ShaderMaterial({
    // forceSinglePass: plan wa7ed = wajh wa7ed kay-ban (three kan kay-rsem jouj passes l transparent DoubleSide)
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: true, toneMapped: false, uniforms,
    vertexShader: /* glsl */ `
      ${FOG_VERTEX}
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float uOpacity;
      varying vec2 vUv;
      ${FOG_FRAGMENT_PARS}
      void main() {
        vec4 t = texture2D(map, vUv);
        gl_FragColor = vec4(t.rgb, uOpacity * t.a);
        #include <fog_fragment>
      }
    `,
  });
  return { material, uniforms };
};

/** Kawkab ghamed b hilal m-dwi w ghilaf jawwi (fresnel) + 7al9a dyal ghobar dhahabi */
export const createPlanet = (radius = 7, glowTex?: THREE.Texture, renderer?: THREE.WebGLRenderer) => {
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    uniforms: { uLight: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uGain: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLight; uniform float uTime; uniform float uGain;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        float ndl = max(dot(vN, uLight), 0.0);
        float fres = pow(1.0 - max(dot(vN, vV), 0.0), 2.6);
        float band = sin(vP.y * 1.5 + sin(vP.x * 0.7 + uTime * 0.03) * 1.3) * 0.5 + 0.5;
        vec3 base = mix(vec3(0.010, 0.045, 0.040), vec3(0.030, 0.130, 0.105), band);
        vec3 col = base * (0.10 + ndl * 0.9) + vec3(0.95, 0.72, 0.30) * pow(ndl, 3.0) * 0.12;
        col += vec3(0.20, 0.55, 1.00) * fres * (0.22 + ndl) * 0.75;
        gl_FragColor = vec4(col * uGain, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 56, 36), material));

  const ringMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uInner: { value: radius * 1.38 }, uOuter: { value: radius * 2.15 }, uOpacity: { value: 0.3 } },
    vertexShader: /* glsl */ `varying vec2 vPos; void main() { vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uInner; uniform float uOuter; uniform float uOpacity;
      varying vec2 vPos;
      void main() {
        float r = (length(vPos) - uInner) / (uOuter - uInner);
        float lanes = 0.30 + 0.70 * fract(sin(floor(r * 42.0) * 91.7) * 43758.5);
        float a = smoothstep(0.0, 0.06, r) * smoothstep(1.0, 0.82, r) * lanes;
        gl_FragColor = vec4(mix(vec3(0.95, 0.80, 0.45), vec3(0.45, 0.90, 0.78), r), a * uOpacity);
      }
    `,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 1.38, radius * 2.15, 128, 1), ringMat);
  ring.rotation.set(-1.25, 0.25, 0);
  group.add(ring);

  if (glowTex) {
    const halo = renderer
      ? createGlowSprite(renderer, glowTex, 0x3f8cff, 0.16, { fog: false }).sprite
      : new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x3f8cff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.16, fog: false }));
    halo.scale.setScalar(radius * 3.4);
    halo.position.z = -radius;
    halo.renderOrder = -5;
    group.add(halo);
  }
  return { group, material, ringMat };
};

/** 7al9a dyal ta9a: noqta dyal dow kat-dour f t-torus b dnab (comète) */
export const createEnergyRing = (radius: number, tube = 0.03, color = 0xecd08a) => {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color(color) }, uSpeed: { value: 0.07 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uOpacity; uniform float uSpeed; uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float h = fract(vUv.x - uTime * uSpeed);
        float h2 = fract(vUv.x - uTime * uSpeed + 0.5);
        float a = pow(h, 7.0) + pow(h2, 9.0) * 0.6 + 0.10;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), pow(h, 24.0)), a * uOpacity);
      }
    `,
  });
  return { mesh: new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 180), material), material };
};
