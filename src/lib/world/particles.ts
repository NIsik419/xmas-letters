import * as THREE from "three";

/**
 * 크기·투명도·색이 입자마다 다른 점 묶음(연기, 불꽃놀이, 반짝임 공용).
 * 셰이더 하나로 그려 드로우콜 1개. 입자 생성·갱신은 CPU에서 간단히 합니다.
 */
export class Particles {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private alpha: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private grow: Float32Array;
  private next = 0;
  /** 0이면 그 칸은 비어 있음 */
  readonly capacity: number;
  gravity = 0;
  drag = 0;
  private geo: THREE.BufferGeometry;
  private mat: THREE.ShaderMaterial;

  constructor(capacity: number, map: THREE.Texture, opts: { additive?: boolean; fog?: boolean } = {}) {
    this.capacity = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.grow = new Float32Array(capacity);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("psize", new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("palpha", new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: map },
        scale: { value: 400 },
        fogColor: { value: new THREE.Color("#1b2448") },
        fogDensity: { value: opts.fog === false ? 0 : 0.012 },
      },
      vertexShader: /* glsl */ `
        attribute float psize; attribute float palpha; attribute vec3 color;
        uniform float scale;
        varying float vA; varying vec3 vC; varying float vDepth;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = psize * scale / max(0.1, -mv.z);
          vA = palpha; vC = color; vDepth = -mv.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform vec3 fogColor; uniform float fogDensity;
        varying float vA; varying vec3 vC; varying float vDepth;
        void main(){
          vec4 t = texture2D(map, gl_PointCoord);
          float f = 1.0 - exp(-fogDensity*fogDensity*vDepth*vDepth);
          gl_FragColor = vec4(mix(vC, fogColor, f*0.8), t.a * vA);
          if (gl_FragColor.a < 0.01) discard;
        }`,
      transparent: true,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
  }

  setScale(px: number) {
    this.mat.uniforms.scale.value = px;
  }

  emit(p: THREE.Vector3, v: THREE.Vector3, color: THREE.Color, size: number, life: number, grow = 0) {
    const i = this.next;
    this.next = (this.next + 1) % this.capacity;
    this.pos.set([p.x, p.y, p.z], i * 3);
    this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set([color.r, color.g, color.b], i * 3);
    this.size[i] = size;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.grow[i] = grow;
  }

  /** fade: 수명 비율(0~1)을 받아 투명도를 돌려주는 함수 */
  update(dt: number, fade: (k: number) => number) {
    const damp = Math.exp(-this.drag * dt);
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const k = 1 - Math.max(0, this.life[i]) / this.maxLife[i];
      const j = i * 3;
      this.vel[j + 1] -= this.gravity * dt;
      this.vel[j] *= damp;
      this.vel[j + 1] *= damp;
      this.vel[j + 2] *= damp;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      this.alpha[i] = this.life[i] > 0 ? fade(k) : 0;
    }
    for (const n of ["position", "color", "psize", "palpha"]) (this.geo.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
