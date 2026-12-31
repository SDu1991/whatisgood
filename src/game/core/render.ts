/** Сцена, камера, свет и мягкое окружение для глянца. */
import * as T from 'three';

export const coarse = matchMedia('(pointer:coarse)').matches;
/** Холст живёт вне React: компонент GameCanvas только вставляет его в страницу. */
export const canvas = document.createElement('canvas');
canvas.setAttribute('aria-label', 'Мир игры');

// Мягкая тональная кривая: краски остаются такими, как задуманы, а яркие места плавно закругляются.
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping(vec3 color){color*=toneMappingExposure;vec3 k=max(color-.68,0.);return min(color,vec3(.68))+.32*(1.-exp(-k/.32));}',
);

export const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
ren.toneMapping = T.CustomToneMapping;
ren.toneMappingExposure = 1;
export const quality = { ratio: Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75) };
ren.setPixelRatio(quality.ratio);

export const sc = new T.Scene();
export const cam = new T.PerspectiveCamera(58, 1, 0.15, 700);
export const fog = new T.Fog(0xdcecf0, 60, 290);
sc.fog = fog;
export const hemi = new T.HemisphereLight(0xe6f0ff, 0xc9c79a, 1);
export const sun = new T.DirectionalLight(0xfff0d0, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 10, far: 260 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 3;
export const glow = new T.PointLight(0xffdc9a, 0, 26, 1.3);
sc.add(hemi, sun, sun.target, glow);

// Светлая комната с двумя мягкими лампами: по ней краска блестит, но не выглядит металлом.
{
  const room = new T.Scene();
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader:
      'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);
 vec3 c=mix(vec3(1.,.95,.86),vec3(.74,.87,1.),smoothstep(0.,.75,d.y));c=mix(c,vec3(.72,.76,.6),smoothstep(.02,-.5,d.y));
 c+=vec3(1.,.97,.9)*(smoothstep(.9,.985,dot(d,normalize(vec3(.6,.7,.35))))*5.+smoothstep(.86,.97,dot(d,normalize(vec3(-.7,.45,-.5))))*2.2);
 gl_FragColor=vec4(c,1.);}`,
  });
  room.add(new T.Mesh(new T.SphereGeometry(10, 32, 24), m));
  const g = new T.PMREMGenerator(ren);
  sc.environment = g.fromScene(room, 0.03).texture;
  g.dispose();
}
