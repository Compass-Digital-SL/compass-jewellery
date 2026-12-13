// Bezelwright 3D: one ring made macro-close on black velvet.
// Bundled with three.js into assets/js/scene.min.js (see README "Rebuild the 3D bundle").
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const RING_R = 1;
const BAND_W = 0.36;
const BAND_H = 0.17;
const FLOOR_Y = -(RING_R + BAND_H / 2);
const HEAD_Y = RING_R + BAND_H / 2;
const T_SEG = 180;
const P_SEG = 28;
const GRAINS = 200;

// Camera keys per chapter: [position, target]
const CAMS = [
  [[0.0, 0.35, 5.6], [0, 0.18, 0]],     // 0 the finished ring
  [[0.7, -0.25, 2.7], [0, -0.95, 0]],   // 1 grain melts
  [[-1.4, 0.45, 4.3], [0, 0.0, 0]],     // 2 cast
  [[0.35, 1.75, 2.1], [0, 1.18, 0]],    // 3 set
  [[2.5, 0.25, 2.7], [0, 0.05, 0]],     // 4 polish
  [[0.0, 2.7, 4.7], [0, -0.75, 0]],     // 5 light
];

// Band built ring-segment by ring-segment so drawRange reveals it as an arc being cast.
function bandGeometry() {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= T_SEG; i++) {
    const th = -Math.PI / 2 + (i / T_SEG) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    for (let j = 0; j <= P_SEG; j++) {
      const a = (j / P_SEG) * Math.PI * 2;
      const ca = Math.cos(a);
      // comfort fit: rounded outside, flatter inside
      const dr = ca > 0 ? (BAND_H / 2) * Math.pow(ca, 0.8) : (BAND_H / 2) * 0.55 * -Math.pow(-ca, 0.6);
      const dz = (BAND_W / 2) * Math.sin(a);
      const r = RING_R + dr;
      pos.push(r * c, r * s, dz);
    }
  }
  for (let i = 0; i < T_SEG; i++) {
    for (let j = 0; j < P_SEG; j++) {
      const a = i * (P_SEG + 1) + j;
      const b = (i + 1) * (P_SEG + 1) + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Round brilliant, faceted by a 16-sided lathe with flat shading.
function stoneGeometry() {
  const pts = [
    new THREE.Vector2(0.0001, -0.34),
    new THREE.Vector2(0.12, -0.2),
    new THREE.Vector2(0.27, -0.03),
    new THREE.Vector2(0.27, 0.0),
    new THREE.Vector2(0.21, 0.09),
    new THREE.Vector2(0.14, 0.13),
    new THREE.Vector2(0.0001, 0.13),
  ];
  const g = new THREE.LatheGeometry(pts, 16);
  return g.toNonIndexed();
}

const CAUSTIC_VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const CAUSTIC_FRAG = `
uniform float uI; uniform float uTime;
varying vec2 vUv;
vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
void main(){
  vec2 p = vUv - 0.5; float r = length(p); float a = atan(p.y, p.x);
  float rays = pow(abs(sin(a*7.0 + sin(a*3.0 + uTime*0.15)*1.3)), 22.0)
             + 0.8*pow(abs(sin(a*11.0 + 1.7 + uTime*0.05)), 40.0)
             + 0.5*pow(abs(sin(a*5.0 - 0.6)), 60.0);
  float band = smoothstep(0.035, 0.11, r) * smoothstep(0.5, 0.16, r);
  vec3 col = hue(fract(r*2.4 + a*0.08)) * rays * band;
  float core = exp(-r*r*520.0) * 0.7;
  gl_FragColor = vec4((col*1.6 + vec3(core)) * uI, 1.0);
}`;

export function createRing(canvas, opts = {}) {
  const small = opts.small === true;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x0a0a0c, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0c);
  scene.fog = new THREE.Fog(0x0a0a0c, 6, 13);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

  // light
  scene.add(new THREE.AmbientLight(0xdfe4ea, 0.08));
  const key = new THREE.DirectionalLight(0xf2f5f8, 1.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d0da, 1.1);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const sweep = new THREE.PointLight(0xffffff, 0, 6, 1.6);
  scene.add(sweep);
  const beam = new THREE.SpotLight(0xffffff, 0, 12, 0.16, 0.5, 1.2);
  beam.position.set(1.4, 6.0, 1.0);
  beam.target.position.set(0, HEAD_Y, 0);
  scene.add(beam, beam.target);

  // velvet
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 72),
    new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, roughness: 0.96, metalness: 0, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0x4a4e57) })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  scene.add(floor);

  const caustic = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.ShaderMaterial({
      uniforms: { uI: { value: 0 }, uTime: { value: 0 } },
      vertexShader: CAUSTIC_VERT, fragmentShader: CAUSTIC_FRAG,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  caustic.rotation.x = -Math.PI / 2;
  caustic.position.set(0.5, FLOOR_Y + 0.003, 0.9);
  scene.add(caustic);

  // the ring
  const ring = new THREE.Group();
  scene.add(ring);
  const metal = new THREE.MeshPhysicalMaterial({
    color: 0xe4e8ee, metalness: 1, roughness: 0.05, clearcoat: 0.4, clearcoatRoughness: 0.08,
    emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, side: THREE.DoubleSide,
  });
  const bandGeo = bandGeometry();
  const band = new THREE.Mesh(bandGeo, metal);
  ring.add(band);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.1, 32), metal);
  head.position.y = HEAD_Y + 0.04;
  ring.add(head);

  const prongGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.36, 12);
  prongGeo.translate(0, 0.18, 0);
  const prongs = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(prongGeo, metal);
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    p.position.set(Math.cos(a) * 0.17, HEAD_Y + 0.06, Math.sin(a) * 0.17);
    p.userData.axis = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    ring.add(p);
    prongs.push(p);
  }

  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.6,
    ior: 2.417, dispersion: 6, specularIntensity: 1, envMapIntensity: 2.4, flatShading: true,
  });
  const stone = new THREE.Mesh(stoneGeometry(), stoneMat);
  stone.scale.setScalar(0.92);
  ring.add(stone);
  const STONE_SET_Y = HEAD_Y + 0.42;

  // sparkle points around the stone
  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.width = sparkCanvas.height = 64;
  const sx = sparkCanvas.getContext('2d');
  const grd = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.2, 'rgba(255,255,255,0.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  sx.fillStyle = grd; sx.fillRect(0, 0, 64, 64);
  sx.fillStyle = 'rgba(255,255,255,0.9)';
  sx.fillRect(31, 2, 2, 60); sx.fillRect(2, 31, 60, 2);
  const sparkTex = new THREE.CanvasTexture(sparkCanvas);
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = [];
  for (let i = 0; i < 9; i++) {
    const a = Math.random() * Math.PI * 2;
    sparkPos.push(Math.cos(a) * 0.2 * Math.random(), 0.02 + Math.random() * 0.12, Math.sin(a) * 0.2 * Math.random());
  }
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ map: sparkTex, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  stone.add(sparks);

  // beam cone
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.5, 6, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  cone.position.set(0.7, HEAD_Y + 3.0, 0.5);
  cone.lookAt(0, HEAD_Y, 0);
  cone.rotateX(Math.PI / 2);
  scene.add(cone);

  // grain and the molten bead
  const grainMat = new THREE.MeshStandardMaterial({ color: 0xd7dce3, metalness: 1, roughness: 0.32, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0 });
  const grains = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), grainMat, GRAINS);
  const heap = [];
  for (let i = 0; i < GRAINS; i++) {
    const r = Math.sqrt(Math.random()) * 0.62;
    const a = Math.random() * Math.PI * 2;
    const h = (0.62 - r) * 0.35 * Math.random();
    heap.push(new THREE.Vector3(Math.cos(a) * r, FLOOR_Y + 0.045 + h, Math.sin(a) * r));
  }
  scene.add(grains);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({
    color: 0xe8ecf1, metalness: 1, roughness: 0.12, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1,
  }));
  scene.add(bead);

  const dummy = new THREE.Object3D();
  const camPos = new THREE.Vector3();
  const camTgt = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();

  let progress = 0;
  let pointerX = 0, pointerY = 0, px = 0, py = 0;
  let spin = 0, dragSpin = 0, turning = true;
  let running = false, raf = 0, last = 0, time = 0;

  function camAt(k, s) {
    const [p, t] = CAMS[k];
    tmpA.set(p[0], p[1], p[2]);
    tmpB.set(t[0], t[1], t[2]);
    // slow dolly toward the subject inside a chapter
    tmpA.lerp(tmpB, 0.14 * s);
    return [tmpA, tmpB];
  }

  function apply(dt) {
    const c = clamp(progress, 0, 5.999);
    let k = Math.floor(c);
    let u = c - k;
    // the iris photo covers the canvas from about u 0.7; the next state starts under it
    if (u >= 0.74 && k < 5) { k += 1; u = 0; }
    const s = smooth(0.0, 0.55, u);

    const showBand = k === 0 || k >= 2;
    band.visible = showBand;
    const draw = k === 2 ? Math.max(1, Math.round(s * T_SEG)) : T_SEG;
    bandGeo.setDrawRange(0, draw * P_SEG * 6);

    const heat = k === 2 ? lerp(1.4, 0.05, smooth(0.15, 1, s)) : 0;
    metal.emissiveIntensity = heat;
    metal.roughness = k <= 1 ? 0.05 : k <= 3 ? 0.55 : k === 4 ? lerp(0.55, 0.035, s) : 0.035;
    metal.clearcoat = metal.roughness < 0.2 ? 0.5 : 0.0;

    const headOn = k === 0 || k >= 3;
    head.visible = headOn;
    const rise = k === 3 ? smooth(0, 0.5, s) : headOn ? 1 : 0;
    const close = k === 3 ? smooth(0.6, 1, s) : headOn ? 1 : 0;
    prongs.forEach((p) => {
      p.visible = headOn && rise > 0.01;
      p.scale.set(1, Math.max(0.001, rise), 1);
      const lean = lerp(0.32, -0.08, close);
      p.rotation.set(0, 0, 0);
      p.rotateOnAxis(p.userData.axis, -lean);
    });

    stone.visible = headOn;
    const drop = k === 3 ? smooth(0.25, 0.85, s) : 1;
    stone.position.y = lerp(STONE_SET_Y + 1.2, STONE_SET_Y, drop);
    stone.rotation.y = (1 - drop) * 2.2 + time * 0.15;
    sparkMat.opacity = k >= 4 ? (k === 5 ? 0.9 : 0.55) * (0.6 + 0.4 * Math.sin(time * 3.1)) : k === 0 ? 0.45 : 0;

    // grain
    const melt = k === 1 ? s : 0;
    grains.visible = k === 1;
    grainMat.emissiveIntensity = k === 1 ? smooth(0, 0.4, u) * 1.6 : 0;
    if (grains.visible) {
      for (let i = 0; i < GRAINS; i++) {
        const h = heap[i];
        const m = smooth((i % 17) / 40, 0.6 + (i % 13) / 40, melt);
        dummy.position.set(lerp(h.x, 0, m), lerp(h.y, FLOOR_Y + 0.3, m), lerp(h.z, 0, m));
        dummy.scale.setScalar(Math.max(0.001, 1 - m));
        dummy.updateMatrix();
        grains.setMatrixAt(i, dummy.matrix);
      }
      grains.instanceMatrix.needsUpdate = true;
    }
    let beadScale = 0;
    if (k === 1) beadScale = smooth(0.15, 1, melt) * 0.3;
    if (k === 2) beadScale = (1 - smooth(0, 0.7, s)) * 0.3;
    bead.visible = beadScale > 0.002;
    bead.scale.setScalar(Math.max(0.001, beadScale));
    bead.position.set(0, k === 2 ? lerp(FLOOR_Y + 0.3, FLOOR_Y + 0.12, s) : FLOOR_Y + 0.3, 0);
    bead.material.emissiveIntensity = 1.2 + Math.sin(time * 4) * 0.15;

    // polish sweep
    sweep.intensity = k === 4 ? Math.sin(s * Math.PI) * 6 : 0;
    sweep.position.set(lerp(-2.5, 2.5, s), 0.6, 1.6);

    // light breaks into colour
    const light = k === 5 ? smooth(0.0, 0.7, u) : 0;
    beam.intensity = light * 70;
    cone.material.opacity = light * 0.05;
    caustic.material.uniforms.uI.value = k === 5 ? light : k === 0 ? 0.22 : 0;
    caustic.material.uniforms.uTime.value = time;
    scene.environmentIntensity = k === 5 ? lerp(0.85, 0.5, light) : 0.85;

    // ring turn: slow by itself in the finished states, plus drag
    const autoTurn = (k === 0 || k === 4 || k === 5) ? 0.18 : 0.04;
    if (turning) spin += dt * autoTurn;
    spin += dragSpin;
    dragSpin *= 0.9;
    ring.rotation.y = spin + (k === 4 ? s * 0.8 : 0);

    // camera
    const [p0, t0] = camAt(k, s);
    camPos.copy(p0); camTgt.copy(t0);
    px += (pointerX - px) * 0.06;
    py += (pointerY - py) * 0.06;
    camera.position.set(camPos.x + px * 0.25, camPos.y - py * 0.15, camPos.z);
    camera.lookAt(camTgt);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    time += dt;
    apply(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the ring framed on tall phone screens
    camera.fov = w / h < 0.8 ? 42 : 30;
    camera.updateProjectionMatrix();
  }

  resize();
  apply(0);
  renderer.render(scene, camera);

  return {
    setProgress(c) { progress = c; },
    setPointer(x, y) { pointerX = x; pointerY = y; },
    dragBy(dx) { dragSpin += dx * 0.004; },
    setTurning(on) { turning = !!on; },
    start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    resize,
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      renderer.dispose();
      envTex.dispose();
      pmrem.dispose();
    },
  };
}
