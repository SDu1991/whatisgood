/** Сцена, камера, свет и мягкое окружение для глянца. */
import * as T from 'three';

export const coarse = matchMedia('(pointer:coarse)').matches;
/** Холст живёт вне React: компонент GameCanvas только вставляет его в страницу. */
export const canvas = document.createElement('canvas');
canvas.setAttribute('aria-label', 'Мир игры');

/** Плёночная кривая: глубокие тени, яркое плавно закругляется, краски чуть теплее на свету. */
export const FILM = `vec3 film(vec3 c){c*=.78;float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,1.1));
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float k=dot(c,vec3(.3333));return mix(c*vec3(.985,1.,1.03),c*vec3(1.02,1.,.97),smoothstep(.1,.7,k));}`;
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  FILM + '\nvec3 CustomToneMapping(vec3 color){return film(color*toneMappingExposure);}',
);

/** У края карты тени мягко сходят на нет, а не обрываются. */
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(
  'return mix( 1.0, shadow, shadowIntensity );',
  'vec2 eg=abs(shadowCoord.xy-.5);return mix(1.,shadow,shadowIntensity*smoothstep(.5,.45,max(eg.x,eg.y)));',
);

/** На слабых видеокартах тень берётся одной пробой вместо пяти. */
T.ShaderChunk.shadowmap_pars_fragment =
  '#ifndef LITE\n#define LITE\nuniform float uLite;\n#endif\n' +
  T.ShaderChunk.shadowmap_pars_fragment.replace(
    /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5/,
    (s) => 'if(uLite>.5)shadow=texture(shadowMap,shadowCoord.xyz);else ' + s,
  );

export const ren = new T.WebGLRenderer({ canvas, antialias: coarse, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFShadowMap;
ren.toneMapping = T.CustomToneMapping;
ren.toneMappingExposure = 1;
/** Плотность точек холста и дополнительные проходы. */
export const quality = { ratio: Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75), post: !coarse };
ren.setPixelRatio(quality.ratio);

export const sc = new T.Scene();
export const cam = new T.PerspectiveCamera(58, 1, 0.15, 1200);
export const fog = new T.Fog(0xdcecf0, 60, 290);
sc.fog = fog;
export const hemi = new T.HemisphereLight(0xe6f0ff, 0xc9c79a, 1);
export const sun = new T.DirectionalLight(0xfff0d0, 2);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 260 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.04;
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
