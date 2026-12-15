import { PageInterface } from '../../pageInterface';

export const vivyTV: PageInterface = {
  name: 'vivyTV',
  domain: 'https://vivyv.com',
  languages: ['Chinese'],
  type: 'anime',
  urls: {
    match: ['*://*.vivyv.com/*'],
  },
  sync: {
    isSyncPage($c) {
      return $c
        .and(
          $c.url().urlPart(3).equals('anime').run(),
          $c.url().urlPart(5).matches('^ep\\d+$').run(),
        )
        .run();
    },
    getTitle($c) {
      return $c
        .querySelector('h1')
        .ifNotReturn()
        .text()
        .replaceRegex('第\\d+集', '')
        .replaceRegex('\\s*在线观看\\s*$', '')
        .trim()
        .run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(4).run();
    },
    getOverviewUrl($c) {
      return $c.string('https://vivyv.com/anime/').concat($c.url().urlPart(4).run()).run();
    },
    getEpisode($c) {
      return $c.url().urlPart(5).regex('ep(\\d+)', 1).number().run();
    },
    nextEpUrl($c) {
      return $c
        .querySelector('.ep-drawer-grid .ep-chip-btn.active')
        .ifNotReturn()
        .next()
        .ifNotReturn()
        .getAttribute('title')
        .ifNotReturn()
        .regex('第(\\d+)集', 1)
        .number()
        .string()
        .setVariable('nextEpNum')
        .string('https://vivyv.com/anime/')
        .concat($c.url().urlPart(4).run())
        .concat('/ep')
        .concat($c.getVariable('nextEpNum').run())
        .run();
    },
  },
  overview: {
    isOverviewPage($c) {
      return $c
        .and(
          $c.url().urlPart(3).equals('anime').run(),
          $c.url().urlPart(4).boolean().run(),
          $c.url().urlPart(5).boolean().not().run(),
        )
        .run();
    },
    getTitle($c) {
      return $c
        .querySelector('h1')
        .ifNotReturn()
        .text()
        .replaceRegex('第\\d+集', '')
        .replaceRegex('\\s*在线观看\\s*$', '')
        .trim()
        .run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(4).run();
    },
    getImage($c) {
      return $c.querySelector('img[alt$="动漫封面"]').getAttribute('src').ifNotReturn().run();
    },
    uiInjection($c) {
      return $c.querySelector('h1').uiAfter().run();
    },
  },
  list: {
    elementsSelector($c) {
      return $c.querySelectorAll('.ep-grid-chips .ep-chip-btn').run();
    },
    elementUrl($c) {
      return $c
        .getAttribute('title')
        .ifNotReturn()
        .regex('第(\\d+)集', 1)
        .number()
        .string()
        .setVariable('elementEpNum')
        .string('https://vivyv.com/anime/')
        .concat($c.url().urlPart(4).run())
        .concat('/ep')
        .concat($c.getVariable('elementEpNum').run())
        .run();
    },
    elementEp($c) {
      return $c.getAttribute('title').ifNotReturn().regex('第(\\d+)集', 1).number().run();
    },
  },
  lifecycle: {
    setup($c) {
      return $c.addStyle(require('./style.less?raw').toString()).run();
    },
    ready($c) {
      return $c.detectURLChanges($c.trigger().run()).domReady().trigger().run();
    },
    listChange($c) {
      return $c
        .detectChanges(
          $c.querySelector('.ep-grid-chips .ep-chip-btn').ifNotReturn().getAttribute('title').run(),
          $c.trigger().run(),
        )
        .run();
    },
  },
};
