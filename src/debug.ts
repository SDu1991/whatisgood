/** Только для разработки: в консоли браузера доступен window.game. В сборку не попадает. */
import * as audio from './game/audio';
import * as render from './game/core/render';
import * as i18n from './i18n';
import * as data from './game/data';
import * as engine from './game/engine';
import * as hero from './game/hero';
import * as state from './game/state';
import * as store from './game/store';
import * as soul from './game/soul';
import * as chapelModel from './game/world/chapel';
import * as homestead from './game/world/homestead';
import * as chapel from './game/story/chapel';
import * as home from './game/story/home';
import * as fair from './game/story/fair';
import * as memory from './game/story/memory';
import * as presence from './game/story/presence';
import * as dog from './game/story/dog';
import * as animals from './game/story/animals';
import * as confession from './game/story/confession';
import * as day from './game/story/day';
import * as encounters from './game/story/encounters';
import * as endings from './game/story/endings';
import * as followers from './game/story/followers';
import * as people from './game/story/people';
import * as places from './game/story/places';
import * as villagersModule from './game/story/villagers';
import * as spots from './game/story/spots';
import * as quests from './game/story/quests';
import * as talk from './game/talk';
import * as target from './game/target';
import * as director from './game/scene/director';
import * as scenes from './game/scene';
import * as strangers from './game/story/strangers';
import * as layout from './game/world/layout';
import * as grove from './game/core/grove';
import * as lod from './game/core/lod';
import * as post from './game/core/post';
import * as nature from './game/world/nature';
import * as needs from './game/needs';
import * as warm from './game/core/warm';
import * as thin from './game/core/thin';
import * as pace from './game/core/pace';
import * as settings from './game/settings';

Object.assign(window, {
  game: {
    ...settings,
    ...chapelModel,
    ...homestead,
    ...chapel,
    ...home,
    ...fair,
    ...memory,
    ...presence,
    ...audio,
    ...render,
    ...i18n,
    ...data,
    ...engine,
    ...hero,
    ...state,
    ...store,
    ...soul,
    ...dog,
    ...animals,
    ...confession,
    ...day,
    ...encounters,
    ...endings,
    ...followers,
    ...villagersModule,
    ...places,
    ...spots,
    ...people,
    ...quests,
    ...talk,
    ...target,
    ...strangers,
    ...director,
    ...scenes,
    ...layout,
    ...lod,
    ...grove,
    ...post,
    ...nature,
    ...thin,
    ...warm,
    ...needs,
    ...pace,
  },
});
