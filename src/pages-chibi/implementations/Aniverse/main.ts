import type { ChibiGenerator } from '../../../chibiScript/ChibiGenerator';
import { PageInterface } from '../../pageInterface';

// External "Liens externes" links, used to fill in the MAL/AniList URLs.
function getProviderLinks($c: ChibiGenerator<unknown>) {
  return $c.providerUrlUtility({
    malUrl: $c
      .querySelector("a[href*='myanimelist.net/anime/']")
      .getAttribute('href')
      .ifNotReturn()
      .run(),
    anilistUrl: $c
      .querySelector("a[href*='anilist.co/anime/']")
      .getAttribute('href')
      .ifNotReturn()
      .run(),
  });
}

export const Aniverse: PageInterface = {
  name: 'Aniverse',
  domain: 'https://aniverse.fr',
  languages: ['French'],
  type: 'anime',
  urls: {
    match: ['*://aniverse.fr/*'],
  },
  search: 'https://aniverse.fr/search?q={searchtermPlus}',
  sync: {
    isSyncPage($c) {
      return $c
        .and(
          $c.url().urlPart(3).equals('watch').run(),
          $c.url().urlPart(4).boolean().run(),
          $c.querySelector("h1 a[href*='/anime/']").boolean().run(),
        )
        .run();
    },
    getTitle($c) {
      return $c
        .coalesce(
          $c.fn($c.querySelector("h1 a[href*='/anime/']").ifNotReturn().text().trim().run()).run(),
          $c
            .fn(
              $c
                .querySelector('h1')
                .ifNotReturn()
                .text()
                .replaceRegex('\\s*[–-]\\s*Épisode\\s+\\d+.*$', '')
                .trim()
                .run(),
            )
            .run(),
        )
        .run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(4).run();
    },
    getOverviewUrl($c) {
      return $c
        .fn(
          $c
            .querySelector("h1 a[href*='/anime/']")
            .ifNotReturn()
            .getAttribute('href')
            .urlAbsolute()
            .run(),
        )
        .run();
    },
    getEpisode($c) {
      return $c.url().urlParam('ep').number().ifNotReturn($c.number(1).run()).run();
    },
    getMalUrl($c) {
      return $c.exec(getProviderLinks).run();
    },
  },
  overview: {
    isOverviewPage($c) {
      return $c
        .and($c.url().urlPart(3).equals('anime').run(), $c.url().urlPart(4).boolean().run())
        .run();
    },
    getTitle($c) {
      return $c.querySelector('h1').ifNotReturn().text().trim().run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(4).run();
    },
    uiInjection($c) {
      return $c.querySelector('h1').ifNotReturn().uiAfter().run();
    },
    getImage($c) {
      return $c
        .querySelector('meta[property="og:image"]')
        .ifNotReturn()
        .getAttribute('content')
        .ifNotReturn(undefined)
        .run();
    },
    getMalUrl($c) {
      return $c.exec(getProviderLinks).run();
    },
  },
  list: {
    elementsSelector($c) {
      return $c.querySelectorAll("a[href*='/watch/']").run();
    },
    elementUrl($c) {
      return $c.getAttribute('href').urlAbsolute().run();
    },
    elementEp($c) {
      return $c.this('list.elementUrl').urlParam('ep').number().run();
    },
  },
  lifecycle: {
    setup($c) {
      return $c.addStyle(require('./style.less?raw').toString()).run();
    },
    ready($c) {
      return $c.detectURLChanges($c.trigger().run()).domReady().trigger().run();
    },
  },
};
