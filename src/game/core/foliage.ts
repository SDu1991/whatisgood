/** Строитель растений: стволы с корой и корнями, ветки, листва на карточках. */
import * as T from 'three';
import { clamp, lerp, PI, ss } from './math';
import { C, paint, type Col } from './paint';
import { V3 } from './shapes';
import { atlas, BARK, CELL, cellUV } from './textures';

/** Где герой: листва и ветки между ним и камерой растворяются. */
export const uHero = { value: V3(0, 1, 0) };
const NOISE = 'fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
/** Растворение точек между камерой и героем. Деревья становятся прозрачными целиком, им нужна только чистая линза. */
const CLEAR = `
 {vec3 hv=(viewMatrix*vec4(uHero,1.)).xyz,pv=-vViewPosition;float ht=dot(pv,hv)/max(dot(hv,hv),.01);
 float q=ht>.96||vFd.z>.5?1.:smoothstep(.55,1.9,length(pv-hv*clamp(ht,0.,1.))+max(0.,ht-.8)*6.);q=min(q,smoothstep(.5,1.6,length(pv)));
 if(q<${NOISE})discard;}`;
/**
 * Смена подробности без скачка: соседние модели проступают друг сквозь друга по одному узору точек.
 * lv: с какого расстояния видна, до какого видна, прозрачность (у деревьев от 1 до 2).
 */
export const FADE = {
  head: 'attribute vec3 lv;varying vec3 vFd;\n',
  vertex: `
 vFd=vec3(1.,0.,0.);
 #ifdef USE_INSTANCING
 {float ld=distance(instanceMatrix[3].xz,cameraPosition.xz);
 vFd=vec3(lv.x>0.?clamp((ld-lv.x)/(lv.x*.12),0.,1.):1.,lv.y>0.?clamp((ld-lv.y)/(lv.y*.12),0.,1.):0.,lv.z);
 if(vFd.x<=0.||vFd.y>=1.)transformed*=0.;}
 #endif`,
  fragment: `
 {float fn=${NOISE};if(fn>=vFd.x||fn<vFd.y)discard;}`,
  /** Сквозь дерево виден герой: остаётся треть плотности. */
  ghost: `\nif(vFd.z>1.){float gk=mix(1.,.3,vFd.z-1.);if(uDots>.5){if(1.-(1.-gk)*1.45<${NOISE})discard;}else diffuseColor.a*=gk;}`,
};
/** Границы видимости каждого вида в общем лесу: от, до, качается ли ветром. */
export const uBand = { value: Array.from({ length: 24 }, () => V3(0, 0, 0)) };
/** Общая модель участка: место растения, вид и лист или кора записаны у каждой вершины. */
const GROVE = `#include <begin_vertex>
 float gw=root.w+.5,gk=floor(gw/4.);int gi=int(gk);float gs=length(modelMatrix[0].xyz);vec3 wo=(modelMatrix*vec4(root.xyz/32767.,1.)).xyz;
 vLeaf=floor(gw-gk*4.)-1.;vTint=dye.a;vWN=normal;vec3 gp=(position-root.xyz/32767.)*gs;vLoc=gp;vColor.rgb=dye.rgb*2.;
 if(uBand[gi].z>.5){float hh=max(0.,gp.y),lf=max(vLeaf,0.);float sw=min(hh*hh*.0016,.3)+lf*.02*min(hh+.4,1.5);
 transformed.x+=(sin(uT*1.1+wo.x*.07+hh*.12)*sw+lf*sin(uT*3.1+gp.z*2.3+wo.x)*.035*min(hh,1.))/gs;
 transformed.z+=(cos(uT*.9+wo.z*.07+hh*.1)*sw*.8+lf*cos(uT*2.7+gp.x*2.1+wo.z)*.03*min(hh,1.))/gs;}
 {float ld=distance(wo.xz,cameraPosition.xz);vec3 lv=uBand[gi];
 vFd=vec3(clamp((ld-lv.x)/(lv.x*.12),0.,1.),clamp((ld-lv.y)/(lv.y*.12),0.,1.),0.);
 if(vFd.x<=0.||vFd.y>=1.)transformed=vec3(0.,-40.,0.);}`;
const plant = (key: string, still = false, grove = false) =>
  paint({
    map: atlas,
    alphaTest: 0.4,
    alphaToCoverage: true,
    side: T.DoubleSide,
    roughness: 0.82,
    rim: 0,
    em: 0.35,
    soft: true,
    key,
    uniforms: { uHero, uBand },
    patch: (s) => {
      s.vertexShader =
        (grove
          ? 'attribute vec4 root,dye;uniform vec3 uBand[24];varying vec3 vFd;\n'
          : FADE.head + 'attribute float leaf;') +
        'varying float vLeaf,vTint;varying vec3 vLoc,vWN;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          grove
            ? GROVE
            : `#include <begin_vertex>
 vLeaf=leaf;vLoc=position;vTint=.5;vWN=normal;
 #ifdef USE_INSTANCING
 vec3 wo=instanceMatrix[3].xyz;vTint=fract(sin(dot(wo.xz,vec2(12.98,78.23)))*43758.5);vWN=mat3(instanceMatrix)*normal;
 ${
   still
     ? ''
     : `float hh=max(0.,position.y);float sw=min(hh*hh*.0016,.3)+leaf*.02*min(hh+.4,1.5);
 transformed.x+=sin(uT*1.1+wo.x*.07+hh*.12)*sw+leaf*sin(uT*3.1+position.z*2.3+wo.x)*.035*min(hh,1.);
 transformed.z+=cos(uT*.9+wo.z*.07+hh*.1)*sw*.8+leaf*cos(uT*2.7+position.x*2.1+wo.z)*.03*min(hh,1.);`
 }
 #endif` + FADE.vertex,
        );
      s.fragmentShader =
        'varying float vLeaf,vTint;varying vec3 vLoc,vWN,vFd;uniform vec3 uHero;\n' +
        s.fragmentShader
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + FADE.fragment + CLEAR)
          .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>' + FADE.ghost)
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
 float mip=max(0.,.5*log2(max(dot(dFdx(vMapUv),dFdx(vMapUv)),dot(dFdy(vMapUv),dFdy(vMapUv)))*4194304.));
 if(vLeaf>.5){diffuseColor.a=clamp(diffuseColor.a*(1.+mip*.16),0.,1.);
  diffuseColor.rgb*=mix(vec3(.84,.9,.86),vec3(1.2,1.08,.84),vTint);}`,
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 if(vLeaf<.5&&vLeaf>-.5){float mn=sin(vLoc.x*9.+vLoc.y*5.)*sin(vLoc.z*8.-vLoc.y*4.)*.22+sin(vLoc.y*23.+vLoc.x*17.)*sin(vLoc.z*21.)*.12;
  float ms=smoothstep(.48,.8,mn+.62*exp(-max(0.,vLoc.y-.1)*.75)+.24*vWN.z+.3*max(0.,vWN.y)+(vTint-.5)*.3);
  float lm=dot(diffuseColor.rgb,vec3(.34));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.145,.045)*(.5+lm*2.6),ms*.78);}`,
          )
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
 if(vLeaf>.5)normal=normalize(vNormal);
 else if(vLeaf>-.5){float bh=dot(diffuseColor.rgb,vec3(.5))*.16;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
  float fd=dot(sx,r1);vec3 gd=sign(fd)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(fd)*normal-gd*smoothstep(26.,5.,length(vViewPosition)));}`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
 if(vLeaf>.5){vec3 sd=normalize((viewMatrix*vec4(uSun,0.)).xyz),vd=normalize(vViewPosition);
  float tr=pow(saturate(dot(vd,-sd)*.5+.5),3.)*.75+saturate(-dot(normal,sd))*.3;
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,1.05,.45)*uSunC*tr*.34;}`,
          );
    },
  });
/** Листва качается, лежачее и пни стоят. */
export const leafM = plant('leaf');
export const stillM = plant('still', true);
/** Дальний лес, склеенный по участкам (grove.ts). */
export const groveM = plant('grove', false, true);

type P3 = [number, number, number];
interface Limb {
  /** Сторон у ствола. */
  n?: number;
  bark?: number;
  tint?: number;
  /** Расширение у корней: сила и число лап. */
  flare?: [number, number];
  /** Закрыть конец спилом. */
  cut?: boolean;
  ao?: [number, number];
}
const _a = V3(0, 0, 0),
  _b = V3(0, 0, 0);
export class Plant {
  p: number[] = [];
  n: number[] = [];
  u: number[] = [];
  c: number[] = [];
  l: number[] = [];
  i: number[] = [];
  /** Повернуть или сдвинуть всё, что добавят дальше. */
  m: T.Matrix4 | null = null;
  private v(p: T.Vector3, n: T.Vector3, u: number, v: number, r: number, g: number, b: number, leaf: number) {
    if (this.m) {
      p = p.clone().applyMatrix4(this.m);
      n = n.clone().transformDirection(this.m);
    }
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.u.push(u, v);
    this.c.push(r, g, b);
    this.l.push(leaf);
    return this.p.length / 3 - 1;
  }
  /** Ствол или ветка по точкам с радиусами. */
  limb(pts: P3[], rad: number[], { n = 8, bark = BARK.oak, tint = 1, flare, cut, ao = [1, 1] }: Limb = {}) {
    const M = pts.length,
      q = pts.map((p) => V3(...p)),
      u0 = bark * 0.125 + 0.002,
      uw = 0.121,
      side = V3(0, 0, 0),
      up = V3(0, 0, 0);
    let len = 0;
    const base = this.p.length / 3;
    for (let a = 0; a < M; a++) {
      const t = _a
        .copy(q[Math.min(M - 1, a + 1)])
        .sub(q[Math.max(0, a - 1)])
        .normalize();
      if (!a) {
        side.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0);
        side.cross(t).normalize();
      } else {
        len += q[a].distanceTo(q[a - 1]);
        side.addScaledVector(t, -side.dot(t)).normalize();
      }
      up.crossVectors(t, side);
      const k = lerp(ao[0], ao[1], a / (M - 1)) * tint;
      for (let s = 0; s <= n; s++) {
        const f = (s / n) * 2 * PI;
        let r = rad[a];
        if (flare) {
          const e = Math.exp(-Math.max(0, q[a].y) * 2.6);
          r *= 1 + flare[0] * e * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(f * flare[1] + 1), 1.6));
        }
        const d = _b.set(0, 0, 0).addScaledVector(side, Math.cos(f)).addScaledVector(up, Math.sin(f)).clone();
        // кора идёт зеркально, чтобы не было шва
        this.v(q[a].clone().addScaledVector(d, r), d, u0 + uw * (s / n), len * 0.17 + pts[0][0] * 0.13, k, k, k, 0);
      }
      if (a)
        for (let s = 0; s < n; s++) {
          const o = base + (a - 1) * (n + 1) + s;
          this.i.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
        }
    }
    if (cut)
      this.disc(
        q[M - 1],
        _a
          .copy(q[M - 1])
          .sub(q[M - 2])
          .normalize()
          .clone(),
        rad[M - 1],
        n,
      );
    return this;
  }
  /** Спил с кольцами. */
  disc(c: T.Vector3, nrm: T.Vector3, r: number, n = 12) {
    const s = V3(Math.abs(nrm.y) > 0.9 ? 1 : 0, Math.abs(nrm.y) > 0.9 ? 0 : 1, 0)
        .cross(nrm)
        .normalize(),
      t = V3(0, 0, 0).crossVectors(nrm, s),
      [u, , , v] = cellUV(CELL.misc),
      cu = u + 0.0585,
      cv = v - 0.0585,
      o = this.v(c, nrm, cu, cv, 1, 1, 1, -1);
    for (let k = 0; k <= n; k++) {
      const f = (k / n) * 2 * PI;
      this.v(
        c
          .clone()
          .addScaledVector(s, Math.cos(f) * r)
          .addScaledVector(t, Math.sin(f) * r),
        nrm,
        cu + Math.cos(f) * 0.0565,
        cv + Math.sin(f) * 0.0565,
        1,
        1,
        1,
        -1,
      );
      if (k) this.i.push(o, o + k, o + k + 1);
    }
    return this;
  }
  /**
   * Карточка листвы: основание, направление роста, ширина и длина.
   * heart: середина кроны, от неё считаются нормали и тень внутри.
   */
  card(
    at: T.Vector3,
    dir: T.Vector3,
    w: number,
    h: number,
    cell: number,
    o: {
      roll?: number;
      sub?: number;
      seg?: number;
      droop?: number;
      heart?: number[];
      k?: number;
      tint?: T.Color;
      flat?: number;
    } = {},
  ) {
    const { roll = 0, sub = -1, seg = 1, droop = 0, heart, k = 1, tint, flat = 0 } = o,
      d = dir.clone().normalize(),
      s = V3(Math.abs(d.y) > 0.95 ? 1 : 0, Math.abs(d.y) > 0.95 ? 0 : 1, 0)
        .cross(d)
        .normalize()
        .applyAxisAngle(d, roll),
      f = V3(0, 0, 0).crossVectors(s, d),
      [u0, v0, u1, v1] = cellUV(cell, sub),
      r = tint?.r ?? 1,
      g = tint?.g ?? 1,
      b = tint?.b ?? 1,
      base = this.p.length / 3,
      q = V3(0, 0, 0),
      nn = V3(0, 0, 0);
    for (let j = 0; j <= seg; j++) {
      const t = j / seg;
      for (const e of [-1, 1]) {
        q.copy(at)
          .addScaledVector(d, h * t)
          .addScaledVector(s, (e * w) / 2);
        q.y -= droop * t * t * h;
        let a = k;
        if (heart) {
          const [X, Y, Z, R] = heart;
          nn.set(q.x - X, (q.y - Y) * 0.9 + R * 0.28, q.z - Z);
          const D = nn.length() / R;
          nn.normalize();
          a *= lerp(0.42, 1.06, ss(0.25, 1, D)) * lerp(0.72, 1.06, ss(-0.9, 0.8, (q.y - Y) / R));
        } else
          nn.copy(f)
            .lerp(_b.set(0, 1, 0), 0.72 + flat * 0.28)
            .normalize();
        this.v(q, nn, e < 0 ? u0 : u1, lerp(v0, v1, t), a * r, a * g, a * b, 1);
      }
      if (j) {
        const c = base + (j - 1) * 2;
        this.i.push(c, c + 1, c + 2, c + 1, c + 3, c + 2);
      }
    }
    return this;
  }
  /** Раскрашенная мелочь: ягоды, грибы, яблоки. */
  bead(x: number, y: number, z: number, rx: number, ry: number, col: Col, n = 7, top = 1) {
    const c = C(col),
      [, v0, u1] = cellUV(CELL.misc),
      u = u1 - 0.055,
      v = v0 + 0.18,
      base = this.p.length / 3,
      M = Math.max(3, n >> 1);
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= n; i++) {
        const a = (j / M) * PI * top,
          f = (i / n) * 2 * PI,
          d = V3(Math.sin(a) * Math.cos(f), Math.cos(a), Math.sin(a) * Math.sin(f)),
          k = 0.72 + 0.28 * (d.y * 0.5 + 0.5);
        this.v(V3(x + d.x * rx, y + d.y * ry, z + d.z * rx), d, u, v, c.r * k, c.g * k, c.b * k, -1);
        if (j && i) {
          const o = base + (j - 1) * (n + 1) + i - 1;
          this.i.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
        }
      }
    return this;
  }
  /** Корни, расходящиеся по земле. */
  roots(r: number, count: number, R: () => number, bark: number, reach = 1, n = 6) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * 2 * PI + R() * 0.7,
        L = (1.1 + R() * 1.2) * reach,
        b = a + (R() - 0.5) * 0.9,
        X = Math.cos(a),
        Z = Math.sin(a);
      this.limb(
        [
          [X * r * 0.5, 0.34 * reach, Z * r * 0.5],
          [X * r * 1.5, 0.12, Z * r * 1.5],
          [X * r * 1.5 + Math.cos(b) * L * 0.45, 0.05 + R() * 0.05, Z * r * 1.5 + Math.sin(b) * L * 0.45],
          [X * r * 1.5 + Math.cos(b) * L, -0.14, Z * r * 1.5 + Math.sin(b) * L],
        ],
        [r * 0.46, r * 0.34, r * 0.22, r * 0.06],
        { n, bark, tint: 0.9 },
      );
    }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('leaf', new T.Float32BufferAttribute(this.l, 1));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
/** Плавный изогнутый ствол: высота, наклон, радиусы снизу и сверху. */
export function trunk(h: number, bend: number, a: number, b: number, R: () => number, m = 9, y0 = -0.5) {
  const pts: P3[] = [],
    rad: number[] = [],
    p = R() * 6,
    q = R() * 6;
  for (let i = 0; i <= m; i++) {
    // внизу кольца чаще: там расширение к корням
    const t = Math.pow(i / m, 1.25),
      y = lerp(y0, h, t);
    pts.push([
      Math.sin(t * 3.1 + p) * bend * t + Math.sin(t * 7 + q) * bend * 0.25 * t,
      y,
      Math.cos(t * 2.7 + q) * bend * t + Math.cos(t * 6 + p) * bend * 0.25 * t,
    ]);
    rad.push(lerp(a, b, Math.pow(clamp(t, 0, 1), 0.85)));
  }
  const at = (y: number): P3 => {
    let i = 0;
    while (i < m - 1 && pts[i + 1][1] < y) i++;
    const t = clamp((y - pts[i][1]) / (pts[i + 1][1] - pts[i][1]), 0, 1);
    return [lerp(pts[i][0], pts[i + 1][0], t), y, lerp(pts[i][2], pts[i + 1][2], t)];
  };
  return { pts, rad, at };
}
