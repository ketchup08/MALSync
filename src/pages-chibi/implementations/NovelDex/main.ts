import { PageInterface } from '../../pageInterface';

export const NovelDex: PageInterface = {
  name: 'NovelDex',
  domain: 'https://noveldex.io',
  languages: ['English'],
  type: 'manga',
  urls: {
    match: ['*://noveldex.io/series/comic/*'],
  },
  search: 'https://noveldex.io/search?q={searchtermPlus}',
  sync: {
    isSyncPage($c) {
      return $c
        .and($c.url().urlPart(6).equals('chapter').run(), $c.url().urlPart(7).boolean().run())
        .run();
    },
    getTitle($c) {
      return $c
        .querySelector('h1')
        .text()
        .replaceAll('\n', ' ')
        .replaceRegex('\\s+', ' ')
        .trim()
        .run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(5).trim().run();
    },
    getOverviewUrl($c) {
      return $c
        .querySelector('a[href*="/series/comic/"]:not([href*="/chapter/"])')
        .getAttribute('href')
        .ifNotReturn()
        .urlAbsolute()
        .run();
    },
    getEpisode($c) {
      return $c.url().urlPart(7).number().run();
    },
    readerConfig: [
      {
        current: $c =>
          $c
            .querySelector('[aria-label="Reading position"] span.sr-only')
            .text()
            .regex('Page (\\d+) of (\\d+)', 1)
            .number()
            .run(),
        total: $c =>
          $c
            .querySelector('[aria-label="Reading position"] span.sr-only')
            .text()
            .regex('Page (\\d+) of (\\d+)', 2)
            .number()
            .run(),
      },
    ],
  },
  overview: {
    isOverviewPage($c) {
      return $c
        .and(
          $c.url().urlPart(3).equals('series').run(),
          $c.url().urlPart(4).equals('comic').run(),
          $c.url().urlPart(5).boolean().run(),
          $c.url().urlPart(6).boolean().not().run(),
        )
        .run();
    },
    getTitle($c) {
      return $c
        .querySelector('h1')
        .text()
        .replaceAll('\n', ' ')
        .replaceRegex('\\s+', ' ')
        .trim()
        .run();
    },
    getIdentifier($c) {
      return $c.url().urlPart(5).trim().run();
    },
    getImage($c) {
      return $c
        .querySelector('.cursor-zoom-in img')
        .getAttribute('src')
        .ifNotReturn()
        .setVariable('coverSrc')
        .urlParam('url')
        .ifNotReturn($c.getVariable<string>('coverSrc').urlAbsolute().run())
        .replaceAll('%3A', ':')
        .replaceAll('%2F', '/')
        .urlAbsolute()
        .run();
    },
    uiInjection($c) {
      return $c.querySelector('h1').ifNotReturn().uiAfter().run();
    },
  },
  list: {
    elementsSelector($c) {
      return $c
        .querySelectorAll('a[href*="/chapter/"]')
        .filter($el => $el.text().trim().matches('^Chapter\\s*[\\d.]+').run())
        .run();
    },
    elementUrl($c) {
      return $c.getAttribute('href').urlAbsolute().run();
    },
    elementEp($c) {
      return $c.this('list.elementUrl').urlPart(7).number().run();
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
