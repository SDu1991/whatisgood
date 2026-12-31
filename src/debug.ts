/** Только для разработки: в консоли браузера доступен window.game. В сборку не попадает. */
import * as audio from './game/audio';
import * as render from './game/core/render';
import * as data from './game/data';
import * as engine from './game/engine';
import * as hero from './game/hero';
import * as state from './game/state';
import * as store from './game/store';
import * as soul from './game/soul';
import * as animals from './game/story/animals';
import * as confession from './game/story/confession';
import * as day from './game/story/day';
import * as encounters from './game/story/encounters';
import * as endings from './game/story/endings';
import * as followers from './game/story/followers';
import * as people from './game/story/people';
import * as places from './game/story/places';
import * as quests from './game/story/quests';
import * as talk from './game/talk';
import * as target from './game/target';
import * as layout from './game/world/layout';

Object.assign(window, {
  game: {
    ...audio,
    ...render,
    ...data,
    ...engine,
    ...hero,
    ...state,
    ...store,
    ...soul,
    ...animals,
    ...confession,
    ...day,
    ...encounters,
    ...endings,
    ...followers,
    ...people,
    ...places,
    ...quests,
    ...talk,
    ...target,
    ...layout,
  },
});
