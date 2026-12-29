import type { ChibiGenerator, ChibiJson } from '../../../chibiScript/ChibiGenerator';
import { PageInterface } from '../../pageInterface';

/**
 * kotoplay.to still serves the old frontend (h1.at-wtitle, img.d-poster, .ph-count, .at-whead),
 * while aniyan.to uses the new one (#series-title, #series-poster, #episode-count,
 * #series-copy .series-head). Both share the same URL structure, so pick the DOM
 * implementation by which frontend is present instead of by domain.
 */
function isOldFrontend($c: ChibiGenerator<unknown>) {
  return $c.querySelector('h1.at-wtitle').boolean().run();
}

function route<T>(
  $c: ChibiGenerator<unknown>,
  oldFrontend: ($c: ChibiGenerator<unknown>) => ChibiJson<T>,
  newFrontend: ($c: ChibiGenerator<unknown>) => ChibiJson<T>,
) {
  return $c.if(isOldFrontend($c), oldFrontend($c), newFrontend($c)).run();
}

const oldTitle = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('h1.at-wtitle').getBaseText().trim().run();
const newTitle = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('#series-title').text().trim().run();

const oldImage = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('img.d-poster').getAttribute('src').ifNotReturn().run();
const newImage = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('img#series-poster').getAttribute('src').ifNotReturn().run();

const oldEpisodeCount = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('#at-eppanel .ph-count').text().replaceRegex('[^0-9]', '').number().run();
const newEpisodeCount = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('#episode-count').text().replaceRegex('[^0-9]', '').number().run();

const oldMalUrl = ($c: ChibiGenerator<unknown>) =>
  $c
    .querySelector('a.at-chip[href*="myanimelist.net/anime/"]')
    .ifNotReturn()
    .getAttribute('href')
    .ifNotReturn()
    .run();
const newMalUrl = ($c: ChibiGenerator<unknown>) =>
  $c
    .querySelector('#watch-series a[href*="myanimelist.net/anime/"]')
    .ifNotReturn()
    .getAttribute('href')
    .ifNotReturn()
    .run();

const oldUiInjection = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('.at-whead').uiAfter().run();
const newUiInjection = ($c: ChibiGenerator<unknown>) =>
  $c.querySelector('#series-copy .series-head').uiAfter().run();

const oldSyncIsReady = ($c: ChibiGenerator<unknown>) =>
  $c
    .waitUntilTrue(
      $c
        .and(
          $c.querySelector('h1.at-wtitle').boolean().run(),
          $c
            .querySelector('.at-whead')
            .getAttribute('data-slug')
            .equals($c.url().urlPart(4).run())
            .run(),
        )
        .run(),
    )
    .trigger()
    .run();

const newSyncIsReady = ($c: ChibiGenerator<unknown>) =>
  $c
    .waitUntilTrue(
      $c
        .and(
          $c.querySelector('#series-title').text().trim().boolean().run(),
          $c
            .querySelector('#series-page-link')
            .getAttribute('href')
            .ifNotReturn()
            .urlAbsolute()
            .urlPart(4)
            .equals($c.url().urlPart(4).run())
            .run(),
        )
        .run(),
    )
    .trigger()
    .run();

export const kotoplay: PageInterface = {
  name: 'AniKoto',
  domain: 'https://kotoplay.to',
  languages: ['English'],
  type: 'anime',
  urls: {
    match: ['*://*.kotoplay.to/*', '*://*.aniyan.to/*'],
  },
  search: 'https://aniyan.to/search?keyword={searchtermPlus}',
  sync: {
    isSyncPage($c) {
      return $c
        .and($c.url().urlPart(3).equals('watch').run(), $c.url().urlPart(5).boolean().run())
        .run();
    },
    getTitle($c) {
      return route($c, oldTitle, newTitle);
    },
    getIdentifier($c) {
      return $c.url().urlPart(4).run();
    },
    getOverviewUrl($c) {
      return $c.url().split('/').slice(0, 5).join('/').run();
    },
    getEpisode($c) {
      return $c.url().urlPart(5).number().run();
    },
    getImage($c) {
      return route($c, oldImage, newImage);
    },
    uiInjection($c) {
      return route($c, oldUiInjection, newUiInjection);
    },
    nextEpUrl($c) {
      return $c
        .if(
          $c
            .url()
            .urlPart(5)
            .number()
            .lessThan(route($c, oldEpisodeCount, newEpisodeCount))
            .run(),
          $c
            .url()
            .split('/')
            .slice(0, 5)
            .join('/')
            .concat('/')
            .concat($c.url().urlPart(5).number().calculate('+', 1).string().run())
            .run(),
          $c.boolean(false).run(),
        )
        .run();
    },
    getMalUrl($c) {
      return route($c, oldMalUrl, newMalUrl);
    },
  },
  list: {
    elementsSelector($c) {
      return $c.querySelectorAll('#at-eppanel a[data-ep]').run();
    },
    elementUrl($c) {
      return $c.getAttribute('href').ifNotReturn().urlAbsolute().run();
    },
    elementEp($c) {
      return $c.getAttribute('data-ep').number().run();
    },
  },
  lifecycle: {
    setup($c) {
      return $c.addStyle(require('./kotoplay.less?raw').toString()).run();
    },
    ready($c) {
      return $c.domReady().detectURLChanges($c.trigger().run()).trigger().run();
    },
    syncIsReady($c) {
      return route($c, oldSyncIsReady, newSyncIsReady);
    },
  },
};
