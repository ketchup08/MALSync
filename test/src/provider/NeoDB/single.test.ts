import { expect } from 'chai';
import { Single } from '../../../../src/_provider/NeoDB/single';
import { UserList } from '../../../../src/_provider/NeoDB/list';
import { search } from '../../../../src/_provider/NeoDB/search';
import { generalSingleTests } from '../generalSingleTests.exclude';
import { setConAndUtils, createProviderApi, createFixtureXhr } from '../../utils/singleNetworkStub';

const narutoUuid = '2Ld8MQpaXzZaZh3aw6AYvK';
const tayoUuid = '0nOkMCtSbfkUUVYOqcwFRp';

const naruto = {
  uuid: narutoUuid,
  url: `/tv/season/${narutoUuid}`,
  api_url: `/api/tv/season/${narutoUuid}`,
  category: 'tv',
  type: 'TVSeason',
  title: 'ナルト',
  display_title: 'Naruto',
  orig_title: 'ナルト',
  cover_image_url: `https://neodb.social/m/item/tmdb_tvseason/${narutoUuid}.jpg`,
  rating: 8.1,
  rating_count: 42,
  year: 2002,
  release_date: '2002-10-03',
  season_number: 1,
  episode_count: 220,
  parent_uuid: '4TW2vbZK7pjaUmKMQvMhs0',
};

const tayo = {
  uuid: tayoUuid,
  url: `/tv/season/${tayoUuid}`,
  api_url: `/api/tv/season/${tayoUuid}`,
  category: 'tv',
  type: 'TVSeason',
  title: 'Tayo the Little Bus Season 4',
  display_title: 'Tayo the Little Bus Season 4',
  cover_image_url: `https://neodb.social/m/item/tmdb_tvseason/${tayoUuid}.jpg`,
  rating: null,
  rating_count: 0,
  year: 2016,
  release_date: '2016-08-31',
  season_number: 4,
  episode_count: 26,
  parent_uuid: null,
};

const narutoMark = {
  shelf_type: 'progress',
  visibility: 2,
  item: naruto,
  created_time: '2024-01-01T00:00:00Z',
  comment_text: 'Believe it',
  rating_grade: 8,
  tags: ['shonen'],
};

const emptyShelf = { data: [], pages: 0, count: 0 };

const fixtures = [
  { url: new RegExp(`/api/tv/season/${narutoUuid}$`), response: naruto },
  { url: new RegExp(`/api/tv/season/${tayoUuid}$`), response: tayo },
  { url: new RegExp(`/api/me/shelf/item/${narutoUuid}$`), response: narutoMark },
  {
    url: new RegExp(`/api/me/shelf/item/${narutoUuid}/progress$`),
    response: { type: 'episode', value: '12' },
  },
  {
    url: new RegExp(`/api/me/shelf/item/${tayoUuid}$`),
    status: 404,
    response: { message: 'Mark not found' },
  },
  {
    url: /\/api\/me\/shelf\/progress\?category=tv&page=1&page_size=50$/,
    response: { data: [narutoMark], pages: 1, count: 1 },
  },
  { url: /\/api\/me\/shelf\/complete\?category=tv&page=1&page_size=50$/, response: emptyShelf },
  { url: /\/api\/me\/shelf\/wishlist\?category=tv&page=1&page_size=50$/, response: emptyShelf },
  { url: /\/api\/me\/shelf\/dropped\?category=tv&page=1&page_size=50$/, response: emptyShelf },
  {
    url: /\/api\/catalog\/search\?query=Naruto&category=tv&page=1$/,
    response: {
      data: [
        { ...naruto, uuid: '4TW2vbZK7pjaUmKMQvMhs0', type: 'TVShow', episode_count: null },
        naruto,
      ],
      pages: 1,
      count: 2,
    },
  },
  {
    method: 'POST',
    url: 'https://graphql.anilist.co',
    body: /"idMal":20\b/,
    response: {
      data: {
        Media: {
          title: { romaji: 'Naruto', english: 'Naruto', native: 'ナルト' },
          startDate: { year: 2002 },
        },
      },
    },
  },
  {
    method: 'POST',
    url: 'https://graphql.anilist.co',
    body: /"idMal":999999999\b/,
    status: 404,
    response: { errors: [{ message: 'Not Found.', status: 404 }], data: { Media: null } },
  },
  { method: 'POST', url: new RegExp(`/api/me/shelf/item/${narutoUuid}$`), response: { message: 'OK' } },
  {
    method: 'POST',
    url: new RegExp(`/api/me/shelf/item/${narutoUuid}/progress$`),
    response: { message: 'OK' },
  },
];

setGlobals();
function setGlobals() {
  setConAndUtils();
  global.api = createProviderApi({
    tokenKey: 'neodbToken',
    xhr: createFixtureXhr(fixtures),
    unauthorizedResponse: { status: 401, response: { message: 'Unauthorized' } },
  });

  global.testData = {
    urlTest: [
      { url: `https://neodb.social/tv/season/${narutoUuid}`, error: false, type: 'anime' },
      { url: 'https://myanimelist.net/anime/20/Naruto', error: false, type: 'anime' },
      { url: 'https://anilist.co/anime/20/Naruto', error: false, type: 'anime' },
      { url: 'https://neodb.social/tv/4TW2vbZK7pjaUmKMQvMhs0', error: true, type: 'anime' },
      { url: 'https://myanimelist.net/manga/2/Berserk', error: true, type: 'manga' },
      { url: 'https://anilist.co/manga/30002/Berserk', error: true, type: 'manga' },
      { url: 'https://simkl.com/anime/38636/one-piece', error: true, type: 'anime' },
    ],
    apiTest: {
      defaultUrl: {
        url: `https://neodb.social/tv/season/${narutoUuid}`,
        displayUrl: `https://neodb.social/tv/season/${narutoUuid}`,
        malUrl: null,
        title: 'Naruto',
        eps: 220,
        vol: 0,
        image: `https://neodb.social/m/item/tmdb_tvseason/${narutoUuid}.jpg`,
        rating: '8.1',
        cacheKey: `neodb:${narutoUuid}`,
      },
      notOnListUrl: {
        url: `https://neodb.social/tv/season/${tayoUuid}`,
        displayUrl: `https://neodb.social/tv/season/${tayoUuid}`,
        malUrl: null,
        title: 'Tayo the Little Bus Season 4',
        eps: 26,
        vol: 0,
      },
      malUrl: {
        url: 'https://myanimelist.net/anime/20/Naruto',
        displayUrl: `https://neodb.social/tv/season/${narutoUuid}`,
        malUrl: 'https://myanimelist.net/anime/20',
        title: 'Naruto',
        eps: 220,
        vol: 0,
      },
      nonExistingMAL: {
        url: 'https://myanimelist.net/anime/999999999/Nonexistent',
      },
    },
  };
}

function recordRequests() {
  const sent: any[] = [];
  const inner = global.api.request.xhr;
  global.api.request.xhr = (method, conf) => {
    sent.push({ method, url: conf.url, data: conf.data ? JSON.parse(conf.data) : undefined });
    return inner(method, conf);
  };
  return sent;
}

describe('NeoDB Single', function () {
  before(function () {
    setGlobals();
  });

  generalSingleTests(Single, setGlobals);

  describe('List', function () {
    it('asks the api for one shelf and maps the mark', async function () {
      const list = new UserList(1, 'anime');
      const items = await list.getPart();

      expect(items.length).equal(1);
      expect(items[0].title).equal('Naruto');
      expect(items[0].status).equal(1);
      expect(items[0].watchedEp).equal(12);
      expect(items[0].totalEp).equal(220);
      expect(items[0].score).equal(8);
      expect(items[0].cacheKey).equal(`neodb:${narutoUuid}`);
      expect(items[0].image).equal(naruto.cover_image_url);
      expect(items[0].url).equal(`https://neodb.social/tv/season/${narutoUuid}`);
      expect(list.isDone()).equal(true);
    });

    it('walks every shelf for the complete list', async function () {
      const list = new UserList(7, 'anime');
      const sent = recordRequests();
      let count = 0;
      while (!list.isDone()) {
        // eslint-disable-next-line no-await-in-loop
        count += (await list.getPart()).length;
      }
      expect(count).equal(1);
      const shelves = sent
        .map(req => req.url.match(/\/me\/shelf\/(\w+)\?/))
        .filter(Boolean)
        .map(match => match[1]);
      expect(shelves).deep.equal(['progress', 'complete', 'wishlist', 'dropped']);
    });
  });

  describe('Search', function () {
    it('only returns tv seasons', async function () {
      const results = await search('Naruto', 'anime');
      expect(results.length).equal(1);
      expect(results[0].name).equal('Naruto');
      expect(results[0].url).equal(`https://neodb.social/tv/season/${narutoUuid}`);
      expect(results[0].totalEp).equal(220);
      expect(results[0].year).equal('2002');
      expect(await search('Berserk', 'manga')).deep.equal([]);
    });
  });

  describe('Sync', function () {
    it('maps the shelf and progress', async function () {
      const single = new Single(`https://neodb.social/tv/season/${narutoUuid}`);
      await single.update();
      expect(single.getStatus()).equal(1); // progress
      expect(single.getEpisode()).equal(12);
      expect(single.getScore()).equal(8);

      single.setStatus(23); // Rewatching is not supported and collapses to Watching
      single.setEpisode(13);
      expect(single.getStatus()).equal(1);
      expect(single.getEpisode()).equal(13);

      const sent = recordRequests();
      await (single as any)._sync();

      expect(sent.length).equal(2);
      expect(sent[0].method).equal('POST');
      expect(sent[0].url).equal(`https://neodb.social/api/me/shelf/item/${narutoUuid}`);
      expect(sent[0].data).deep.equal({
        shelf_type: 'progress',
        visibility: 2,
        comment_text: 'Believe it',
        rating_grade: 8,
        tags: ['shonen'],
        post_to_fediverse: false,
      });
      expect(sent[1].method).equal('POST');
      expect(sent[1].url).equal(`https://neodb.social/api/me/shelf/item/${narutoUuid}/progress`);
      expect(sent[1].data).deep.equal({ type: 'episode', value: '13' });
    });

    it('maps on hold to the progress shelf', async function () {
      const single = new Single(`https://neodb.social/tv/season/${narutoUuid}`);
      await single.update();
      single.setStatus(3);
      expect(single.getStatus()).equal(1);
    });

    it('keeps the episode progress when completing and writes the score', async function () {
      const single = new Single(`https://neodb.social/tv/season/${narutoUuid}`);
      await single.update();
      single.setStatus(2);
      single.setEpisode(220);
      single.setScore(10);
      expect(single.getAbsoluteScore()).equal(100);

      const sent = recordRequests();
      await (single as any)._sync();

      expect(sent[0].data.shelf_type).equal('complete');
      expect(sent[0].data.rating_grade).equal(10);
      expect(sent[1].data).deep.equal({ type: 'episode', value: '220' });
    });

    it('defaults new marks to visibility 1', async function () {
      const single = new Single(`https://neodb.social/tv/season/${tayoUuid}`);
      await single.update();
      expect(single.isOnList()).equal(false);
      expect((single as any)._getStatus()).equal(6); // wishlist
      expect((single as any).entry.visibility).equal(1);
    });
  });
});
