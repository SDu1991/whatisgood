/** Земля и вода. */
import * as T from 'three';
import { h2, lerp, ns, PI, ss } from '../core/math';
import { paint } from '../core/paint';
import { sc } from '../core/render';
import { normals, V3 } from '../core/shapes';
import { CL, HALF, hAt, HG, N, roadD, WY } from './layout';

const MS = 1040;
/** Карта земли: текстура рельефа, миникарта и большая карта. */
export const mapC = document.createElement('canvas');
mapC.width = mapC.height = MS;
{
  const x = mapC.getContext('2d')!,
    im = x.createImageData(MS, MS),
    d = im.data;
  for (let j = 0; j < MS; j++)
    for (let i = 0; i < MS; i++) {
      const X = (i + 0.5) / 2 - HALF,
        Z = (j + 0.5) / 2 - HALF,
        k = (j * MS + i) * 4,
        h = hAt(X, Z),
        n = 0.94 + ns(X * 0.1, Z * 0.1) * 0.1 + h2(i, j) * 0.025;
      const ml = ns(X * 0.022 + 9, Z * 0.022);
      let c = [lerp(150, 172, ml), lerp(196, 206, ml), lerp(116, 122, ml)];
      const mx = (b: number[], t: number) => {
        for (let q = 0; q < 3; q++) c[q] = lerp(c[q], b[q], t);
      };
      mx([122, 170, 112], ss(-52, -72, X + ns(X * 0.04, Z * 0.04) * 18) * ss(-162, -140, Z + ns(X * 0.05, 3) * 14));
      mx([196, 190, 188], ss(12, 26, h) * ss(-84, -104, Z));
      if (Z < -196 && Math.abs(X) < 18 && h > 40) c = [174, 214, 130];
      if (X > 44 && X < 84 && Z > 14 && Z < 62) {
        const f = ss(0, 2, Math.min(X - 44, 84 - X, Z - 14, 62 - Z) + ns(X * 0.4, Z * 0.4) * 1.5 - 0.7),
          s = 0.96 + 0.04 * Math.sin(Z * 2.6);
        mx([216 * s, 184 * s, 130 * s], f);
      }
      c = c.map((v) => v * n);
      const p = roadD(X, Z) + (ns(X * 0.45, Z * 0.45) - 0.5) * 1.5,
        sq = Math.min(Math.hypot(X, Z) - 12, Math.hypot(X - 150, Z + 5) - 11) + (ns(X * 0.3, Z * 0.3) - 0.5) * 4,
        t = 1 - ss(-0.7, 1.1, Math.min(p, sq));
      if (t > 0) {
        const e = 0.96 + ns(X * 0.8, Z * 0.8) * 0.06 + h2(i, j + 7) * 0.02;
        mx(
          (X > 140 && Z < -35 ? [246, 220, 162] : [232, 210, 170]).map((v) => v * e),
          t,
        );
      }
      if (h < 0.1 && Z > -150) {
        const w = ss(-0.9, -2.2, h);
        mx([lerp(242, 130, w), lerp(224, 184, w), lerp(180, 180, w)], Math.min(1, ss(0.1, -1.6, h) * 2.2));
      }
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
      d[k + 3] = 255;
    }
  x.putImageData(im, 0, 0);
}
{
  const p = new Float32Array((N + 1) * (N + 1) * 3),
    u = new Float32Array((N + 1) * (N + 1) * 2),
    ix: number[] = [];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i;
      p.set([i * CL - HALF, HG[k], j * CL - HALF], k * 3);
      u.set([i / N, 1 - j / N], k * 2);
      if (i < N && j < N) ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  const A = new T.BufferAttribute(p, 3),
    U = new T.BufferAttribute(u, 2),
    Q = new T.BufferAttribute(normals(p, ix), 3),
    tx = new T.CanvasTexture(mapC),
    S = 45;
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 8;
  const gm = paint({ vertexColors: false, map: tx, roughness: 0.92, rim: 0, em: 0.8 });
  for (let J = 0; J < N; J += S)
    for (let I_ = 0; I_ < N; I_ += S) {
      const g = new T.BufferGeometry(),
        q: number[] = [];
      g.setAttribute('position', A);
      g.setAttribute('uv', U);
      g.setAttribute('normal', Q);
      let lo = 99,
        hi = -99;
      for (let j = J; j < J + S; j++)
        for (let i = I_; i < I_ + S; i++) {
          const k = j * (N + 1) + i;
          q.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
          lo = Math.min(lo, HG[k]);
          hi = Math.max(hi, HG[k]);
        }
      g.setIndex(q);
      const w = S * CL;
      g.boundingSphere = new T.Sphere(
        V3((I_ + S / 2) * CL - HALF, (lo + hi) / 2, (J + S / 2) * CL - HALF),
        Math.hypot(w * 0.71, (hi - lo) / 2) + 2,
      );
      const m = new T.Mesh(g, gm);
      m.receiveShadow = true;
      sc.add(m);
    }
}
const waterM = paint({
  vertexColors: false,
  color: 0x8fd4dc,
  transparent: true,
  opacity: 0.84,
  roughness: 0.16,
  rim: 0.8,
  em: 0.9,
  key: 'water',
  patch: (s) => {
    s.vertexShader =
      'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader =
      'varying vec3 vP;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat w=sin(vP.x*.7+uT*.8+sin(vP.z*.6)*1.5)+sin(vP.z*1.1-uT+sin(vP.x*.5)*2.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,1.),smoothstep(1.35,1.95,w)*.45);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(cos(vP.x*.9+uT+sin(vP.z*.7)*1.6)*.05,0.,cos(vP.z*1.2-uT*1.1+vP.x*.4)*.05,0.)).xyz);',
        );
  },
});
export const water = new T.Mesh(new T.PlaneGeometry(520, 520, 2, 2).rotateX(-PI / 2), waterM);
water.position.y = WY;
water.receiveShadow = true;
sc.add(water);
