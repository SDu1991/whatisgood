/** Сердце игры: камера, кадр, старт и пауза. */
import { needsTick } from './needs';
import * as T from 'three';
import { ambience, SFX, wakeAudio } from './audio';
import { lerp } from './core/math';
import { uHero } from './core/foliage';
import { lodTick } from './core/lod';
import { uT } from './core/paint';
import { cam, canvas, coarse, quality, ren } from './core/render';
import { keepPace, pace, settle } from './core/pace';
import { useSettings } from './settings';
import { paintFrame } from './core/post';
import { shadowsAnew } from './core/shadow';
import { thinTick } from './core/thin';
import { prime, warmTick } from './core/warm';
import { effectsTick } from './effects';
import { buildHero, callDonkey, hideHero, input, moveHero, poseHero, view } from './hero';
import { light } from './light';
import { drawMini, live } from './minimap';
import { g, load, P, RT, S, save } from './state';
import { hud, setUi, toast, ui } from './store';
import { animalsTick } from './story/animals';
import { newDay, refresh } from './story/day';
import { dogTick } from './story/dog';
import { planStrangers } from './story/strangers';
import { dropStage, stageTarget, stageTick } from './scene/director';
import { fairTick } from './story/fair';
import { ravenTick, robbery } from './story/encounters';
import { followers } from './story/followers';
import { quest } from './story/quests';
import { villagersTick } from './story/villagers';
import { closePanel, say } from './talk';
import { findTarget, type Target } from './target';
import { bell, hallView, sails } from './world/buildings';
import { gy, hAt, inNave, solid, STAGE_X, WY, zoneOf } from './world/layout';
import { groundTick } from './world/ground';
import { grassAt } from './world/nature';
import { sky, skyU } from './world/sky';
import { tr } from '../i18n';

let target: Target | null = null;
export function act() {
  if (P.lock || !target) return;
  wakeAudio();
  if (P.ride) callDonkey();
  target.act();
}

/** Курсор у края окна: камера поворачивается дальше сама. */
const spin = (dt: number) => {
  if (P.lock || !view.drift) return;
  view.yaw -= view.drift * dt;
  view.hold = 12;
};

let dist = 0;
let dip = 0;
let swing = 0;
function camera(dt: number) {
  const inside = inNave(P.x, P.z);
  // ниже этого камера не опускается: дальше она поднимает взгляд к небу, стоя у героя за плечом
  const low = inside ? 0.16 : 0.06;
  const pitch = Math.min(Math.max(view.pitch, low), inside ? 1.15 : 1.2);
  const lift = Math.max(0, low - view.pitch);
  const near = 1 - 0.45 * Math.min(1, lift);
  const want = (inside ? Math.min(view.zoom, 7.5) : P.ride ? view.zoom + 1.5 : view.zoom) * near;
  const ty = P.y + 1.45 + (P.ride ? 0.7 : 0);
  // внутри истории во время разговора смотрим сбоку, чтобы видеть обоих
  swing = lerp(swing, RT.stage && ui().dialog ? 0.7 : 0, Math.min(1, dt * 3));
  const fx = Math.sin(view.yaw + swing) * Math.cos(pitch);
  const fz = Math.cos(view.yaw + swing) * Math.cos(pitch);
  const fy = Math.sin(pitch);
  let d = want;
  // стена за спиной: подойти ближе
  if (!inside)
    for (let k = 1; k <= 10; k++) {
      const r = (want * k) / 10;
      if (solid(P.x - fx * r, ty + fy * r, P.z - fz * r)) {
        d = Math.max(1.6, r - want / 10);
        break;
      }
    }
  dist = dist ? lerp(dist, d, d < dist ? 0.5 : Math.min(1, dt * 4)) : d;
  dip = lerp(dip, ui().dialog ? dist * 0.2 : 0, Math.min(1, dt * 5));
  const x = P.x - fx * dist;
  const z = P.z - fz * dist;
  // под сводом камера не поднимается выше карниза, и потолок остаётся на месте
  const wet = P.swim > 0 || hAt(x, z) < WY;
  const y = Math.max(ty + fy * dist - lift * 0.5, (P.swim > 0 ? hAt(x, z) : gy(x, z)) + 0.4, wet ? WY + 0.5 : -99);
  cam.position.set(x, inside ? Math.min(y, P.y + 6.5) : y, z);
  cam.lookAt(P.x, ty - dip, P.z);
  if (lift) cam.rotateX(lift);
  hallView(inside, cam.position, skyU.n.value > 0.5 ? 0 : 1 - skyU.n.value);
}

function clock(dt: number) {
  S.t += dt / 540;
  if (S.t >= 1) {
    S.t -= 1;
    S.day++;
    S.d = {};
    newDay();
    toast('Полночь. Наступил день ' + S.day);
    save();
  }
  if (S.t > 0.76 && !S.d.eve) {
    S.d.eve = 1;
    toast('Стемнело. Можно лечь спать дома, у площади Липовки');
    SFX.bell(1);
  }
  if (S.t > 0.5 && !S.d.noon) {
    S.d.noon = 1;
    SFX.bell(3);
  }
  P.fed = Math.max(0, P.fed - dt);
  P.freeT = Math.max(0, P.freeT - dt);
  needsTick(dt, input.run);
  view.hold -= dt;
}
function fishing(dt: number) {
  const f = RT.fish;
  if (!f) return;
  f.t -= dt;
  if (Math.hypot(P.x, P.z - 143) > 3.4) RT.fish = null;
  else if (f.t < 0) {
    if (f.bite) {
      RT.fish = null;
      toast('Сорвалась. Попробуй ещё');
    } else {
      f.bite = true;
      f.t = 1.7;
      SFX.pick();
      toast('Клюёт!', 'good');
    }
  }
}

const mark = new T.Vector3();
function questMarker() {
  const el = live.marker;
  if (!el) return;
  const task = RT.stage?.task;
  const q = task ? { x: task.x === undefined ? undefined : task.x + STAGE_X, z: task.z } : quest();
  let show = false;
  if (q.x !== undefined && q.z !== undefined && !P.lock) {
    const d = Math.hypot(q.x - P.x, q.z - P.z);
    mark.set(q.x, gy(q.x, q.z) + 2.9, q.z).applyMatrix4(cam.matrixWorldInverse);
    // цель видно и сквозь туман, но не за спиной
    const ahead = mark.z < 0;
    mark.applyMatrix4(cam.projectionMatrix);
    show = ahead && Math.abs(mark.x) < 0.94 && Math.abs(mark.y) < 0.9 && d > 5;
    if (show) {
      el.textContent = Math.round(d) + ' м';
      const x = (mark.x * 0.5 + 0.5) * innerWidth;
      const y = (-mark.y * 0.5 + 0.5) * innerHeight;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  }
  el.style.visibility = show ? 'visible' : 'hidden';
}
const dayPart = (h: number) => (h < 5 || h >= 22 ? 'ночь' : h < 11 ? 'утро' : h < 17 ? 'день' : 'вечер');
function refreshHud() {
  target = P.lock ? null : RT.stage ? stageTarget() : findTarget();
  const prompt = target?.label ?? null;
  const zone = RT.stage ? RT.stage.title : zoneOf(P.x, P.z) + ', ' + dayPart(S.t * 24);
  const now = ui();
  if (now.prompt !== prompt || now.zone !== zone) setUi({ prompt, zone });
  if (!RT.stage) drawMini();
  questMarker();
}

/** Вид на долину под главным меню. */
function menuFrame(dt: number) {
  const a = RT.time * 0.05 + 0.6;
  P.x = P.z = P.y = 0;
  cam.position.set(Math.sin(a) * 8 + 24, 13, Math.cos(a) * 6 + 34);
  // на широком экране меню слева, поэтому костёл держим справа
  cam.lookAt(cam.aspect > 1.2 ? -25 : -2, 7, -34);
  hallView(false, cam.position, 0);
  villagersTick(dt);
  animalsTick(dt);
  dogTick(dt);
  light();
  hideHero();
  grassAt(12, 8);
}
/** Кадр внутри притчи или жизни святого: большой мир в это время стоит. */
function stageFrame(dt: number) {
  view.hold -= dt;
  moveHero(dt);
  poseHero(dt);
  stageTick(dt);
  light();
  spin(dt);
  camera(dt);
  grassAt(P.x, P.z);
  effectsTick(dt);
  ambience(dt);
}
function playFrame(dt: number) {
  if (RT.stage) return stageFrame(dt);
  if (!P.lock) clock(dt);
  moveHero(dt);
  poseHero(dt);
  fairTick(dt);
  villagersTick(dt);
  animalsTick(dt);
  dogTick(dt);
  fishing(dt);
  if (!P.lock) {
    ravenTick(dt);
    robbery();
  }
  light();
  spin(dt);
  camera(dt);
  grassAt(P.x, P.z);
  effectsTick(dt);
  ambience(dt);
}

let last = 0;
let hudIn = 0;
let saveIn = 6;
export function frame(ms: number) {
  const raw = ms - last;
  const dt = Math.max(0.001, Math.min(0.05, raw / 1000 || 0.016));
  last = ms;
  RT.time += dt;
  uT.value = RT.time;
  if (keepPace(raw)) resize();
  if (RT.playing) playFrame(dt);
  else menuFrame(dt);
  sails.rotation.z = RT.time * (RT.rain ? 1.4 : 0.5);
  bell.children.forEach((b, i) => (b.rotation.x = Math.sin(RT.time * 2.4 + i) * 0.07));
  sky.position.copy(cam.position);
  lodTick(false, dt, RT.playing ? uHero.value : undefined);
  thinTick();
  groundTick();
  warmTick(RT.playing ? null : S.pos);
  paintFrame(RT.time);
  if (!RT.playing) return;
  if ((hudIn -= dt) < 0) {
    hudIn = 0.12;
    refreshHud();
  }
  if ((saveIn -= dt) < 0) {
    saveIn = 6;
    save();
  }
}

export function resize() {
  // без проходов после кадра чёткость меняет сам холст
  // на слабой видеокарте и сам холст не больше, чем Full HD
  const area = innerWidth * innerHeight;
  const full = pace.canvas < 1e9 ? Math.min(quality.ratio, Math.sqrt(2.1e6 / area)) : quality.ratio;
  const world = full * pace.scale;
  const sheet = quality.post ? Math.max(world, Math.min(full, Math.sqrt(pace.canvas / area))) : world;
  pace.zoom = world / sheet;
  ren.setPixelRatio(sheet);
  ren.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = innerWidth < innerHeight ? 68 : 58;
  cam.updateProjectionMatrix();
}

// игрок поменял графику: размеры кадра тоже другие
useSettings.subscribe((a, b) => (a.mode !== b.mode || a.look !== b.look) && resize());

let ready = false;
/** Вставить холст в страницу и запустить кадры. */
export function mount(host: HTMLElement) {
  host.append(canvas);
  if (!ready) {
    ready = true;
    load();
    S.lost ??= [];
    refresh();
    hud();
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => (document.hidden ? save() : settle()));
  }
  resize();
  addEventListener('resize', resize);
  let gone = false;
  void prime().then(() => gone || ren.setAnimationLoop(frame));
  return () => {
    gone = true;
    removeEventListener('resize', resize);
    ren.setAnimationLoop(null);
    canvas.remove();
  };
}

export function start(name: string) {
  wakeAudio();
  const fresh = !S.on;
  if (!RT.playing) {
    dropStage();
    if (fresh) {
      S.name = name.trim() || tr(g('Марк', 'Вера'));
      S.on = 1;
      S.t = 0.3;
      Object.assign(P, { x: -14, z: 15, yaw: 2.2, ride: false, carry: null });
      newDay();
      RT.rain = 0;
    } else {
      refresh();
      if (!S.d.str) planStrangers();
      if (S.pos) [P.x, P.z, P.yaw] = S.pos;
    }
    P.y = gy(P.x, P.z);
    view.yaw = P.yaw;
    buildHero();
    followers.length = 0;
    RT.playing = true;
    shadowsAnew();
    settle(2);
  }
  P.lock = false;
  setUi({ screen: 'play' });
  hud();
  if (fresh)
    say(
      'Утро в Липовке',
      S.name +
        ', тебе достался от дедушки дом у площади, пять монет и пустой мешок.\n\nВ мешок сами собой ложатся камни, когда поступаешь плохо. А когда хорошо, вокруг становится светлее. Больше никто ничего объяснять не будет: выбирать тебе.',
      [
        [
          'Выйти на площадь',
          () =>
            toast(
              coarse
                ? 'Левый круг: ходить. Проведи пальцем: осмотреться'
                : useSettings.getState().free
                  ? 'WASD ходить, мышь: осмотреться, E или щелчок: действие'
                  : 'WASD ходить, мышь с зажатой кнопкой: осмотреться, E: действие',
            ),
        ],
      ],
    );
}
export function pause() {
  save();
  closePanel();
  P.lock = true;
  setUi({ screen: 'menu' });
}
