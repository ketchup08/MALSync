import {
  NotAutenticatedError,
  NotFoundError,
  parseJson,
  ServerOfflineError,
  TokenExpiredError,
  UnexpectedResponseError,
} from '../Errors';
import { status } from '../definitions';
import { Cache } from '../../utils/Cache';

export const apiDomain = 'https://neodb.social/api';

export const authenticationUrl = 'https://malsync.moe/neodb/oauth';

let loggerInstance;

export function logger() {
  if (!loggerInstance) loggerInstance = con.m('NeoDB', '#63c56f');
  return loggerInstance;
}

export type NeoDBItem = {
  uuid: string;
  type?: string;
  url?: string;
  api_url?: string;
  category: string;
  title: string;
  display_title: string | null;
  orig_title?: string | null;
  cover_image_url: string | null;
  rating: number | null;
  rating_count: number | null;
  year: number | null;
  release_date?: string | null;
  season_number?: number | null;
  episode_count?: number | null;
  parent_uuid?: string | null;
};

export type NeoDBSearchResult = {
  data: NeoDBItem[];
  pages: number;
  count: number;
};

export type ShelfType = 'wishlist' | 'progress' | 'complete' | 'dropped';

export type ProgressType = 'episode';

export type NeoDBProgress = {
  type: ProgressType | string;
  value: string | null;
};

export type NeoDBMark = {
  shelf_type: ShelfType;
  visibility: 0 | 1 | 2;
  item: NeoDBItem;
  created_time: string | null;
  comment_text: string | null;
  rating_grade: number | null;
  tags: string[];
};

export type NeoDBPagedMarks = {
  data: NeoDBMark[];
  pages: number;
  count: number;
};

export type NeoDBUser = {
  username: string;
  url: string;
  display_name: string | null;
  avatar: string | null;
};

export const allShelves: ShelfType[] = ['progress', 'complete', 'wishlist', 'dropped'];

export function shelfToState(input: ShelfType): status {
  switch (input) {
    case 'progress':
      return status.Watching;
    case 'complete':
      return status.Completed;
    case 'dropped':
      return status.Dropped;
    case 'wishlist':
      return status.PlanToWatch;
    default:
      throw new Error(`Unhandled NeoDB shelf: ${input}`);
  }
}

export function stateToShelf(input: status): ShelfType {
  switch (input) {
    case status.Watching:
    case status.Rewatching:
    case status.Onhold:
      return 'progress';
    case status.Completed:
      return 'complete';
    case status.Dropped:
      return 'dropped';
    case status.PlanToWatch:
    case status.Considering:
      return 'wishlist';
    case status.All:
      return null as unknown as ShelfType;
    default:
      throw new Error(`Unhandled NeoDB status: ${input}`);
  }
}

export const urls = {
  me() {
    return `${apiDomain}/me`;
  },
  tvSeason(uuid: string) {
    return `${apiDomain}/tv/season/${uuid}`;
  },
  search(query: string, page = 1) {
    const data = { query, category: 'tv', page };
    return `${apiDomain}/catalog/search?${new URLSearchParams(Object.entries(data) as any)}`;
  },
  shelf(type: ShelfType, page = 1, pageSize = 50) {
    const data = { category: 'tv', page, page_size: pageSize };
    return `${apiDomain}/me/shelf/${type}?${new URLSearchParams(Object.entries(data) as any)}`;
  },
  mark(uuid: string) {
    return `${apiDomain}/me/shelf/item/${uuid}`;
  },
  progress(uuid: string) {
    return `${apiDomain}/me/shelf/item/${uuid}/progress`;
  },
};

/**
 * Authenticated endpoints
 */
export async function call(
  url: string,
  sData: any = undefined,
  method: 'GET' | 'POST' | 'DELETE' = 'GET',
) {
  logger().m('api').log(method, url, sData);

  return api.request
    .xhr(method, {
      url,
      headers: {
        Authorization: `Bearer ${api.settings.get('neodbToken')}`,
        'Content-Type': 'application/json',
      },
      data: sData ? JSON.stringify(sData) : undefined,
    })
    .then(response => handleResponse(response))
    .catch(err => {
      // NeoDB has no refresh token grant, the user has to authenticate again
      if (err instanceof TokenExpiredError) {
        throw new NotAutenticatedError('user_token_failed');
      }
      throw err;
    });
}

/**
 * Public endpoints
 */
export async function publicCall(url: string) {
  logger().m('api').log('GET', url);

  return api.request.xhr('GET', { url }).then(response => handleResponse(response, false));
}

function handleResponse(response, authenticated = true) {
  if ((response.status > 499 && response.status < 600) || response.status === 0) {
    throw new ServerOfflineError(`Server Offline status: ${response.status}`);
  }

  if (response.status === 204 || !response.responseText) return null;

  const res = parseJson(response.responseText);
  const message = res?.message || res?.detail || res?.error_description || res?.error;

  switch (response.status) {
    case 401:
    case 403:
      if (!authenticated) throw new UnexpectedResponseError(message || 'Unauthorized');
      throw new TokenExpiredError(message || 'Unauthorized');
    case 404:
      throw new NotFoundError(message || 'Not Found');
    default:
      if (response.status < 200 || response.status >= 300) {
        throw new Error(message ? `${message} (${response.status})` : `Status ${response.status}`);
      }
  }

  return res;
}

export function rating(item: { rating?: number | null }): string {
  if (!item.rating) return '';
  return Number(item.rating).toFixed(1);
}

export function normalizeTitle(title: string | null | undefined): string {
  return (title || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

export async function searchSeasons(query: string, page = 1): Promise<NeoDBItem[]> {
  const json: NeoDBSearchResult | null = await publicCall(urls.search(query, page));
  return (json?.data || []).filter(item => item.type === 'TVSeason');
}

export async function getSeason(uuid: string): Promise<NeoDBItem> {
  const season: NeoDBItem | null = await publicCall(urls.tvSeason(uuid));
  if (!season) throw new NotFoundError('Season not found');
  return season;
}

export async function getCachedSeason(uuid: string): Promise<NeoDBItem> {
  const cacheObj = new Cache<NeoDBItem>(`neodb/season/${uuid}`, 24 * 60 * 60 * 1000);
  if (await cacheObj.hasValue()) {
    const cached = await cacheObj.getValue();
    if (cached) return cached;
  }
  const season = await getSeason(uuid);
  await cacheObj.setValue(season);
  return season;
}

/**
 * NeoDB has no MAL/AniList mapping, so the season is resolved by title search
 */
export async function uuidFromExternalId(ids: { mal?: number; anilist?: number }) {
  const key = ids.mal ? `mal:${ids.mal}` : `anilist:${ids.anilist}`;
  const cacheObj = new Cache<string>(`neodbMalMap/${key}`, 24 * 60 * 60 * 1000);
  if (await cacheObj.hasValue()) {
    const cached = await cacheObj.getValue();
    if (cached) return cached;
  }

  const titles = await anilistTitles(ids);
  logger().log('Resolve', key, titles);

  let fallback: NeoDBItem | null = null;
  // eslint-disable-next-line no-restricted-syntax
  for (const title of titles) {
    // eslint-disable-next-line no-await-in-loop
    const seasons = await searchSeasons(title);
    if (!fallback && seasons.length) [fallback] = seasons;
    const normalized = normalizeTitle(title);
    const match = seasons.find(
      season =>
        normalizeTitle(season.display_title) === normalized ||
        normalizeTitle(season.title) === normalized,
    );
    if (match) {
      await cacheObj.setValue(match.uuid);
      return match.uuid;
    }
  }

  if (!fallback) throw new NotFoundError('Anime not found');
  await cacheObj.setValue(fallback.uuid);
  return fallback.uuid;
}

async function anilistTitles(ids: { mal?: number; anilist?: number }): Promise<string[]> {
  const query = `
  query ($id: Int, $idMal: Int) {
    Media(id: $id, idMal: $idMal, type: ANIME) {
      title {
        romaji
        english
        native
      }
      startDate {
        year
      }
    }
  }
  `;
  const variables = ids.mal ? { idMal: ids.mal } : { id: ids.anilist };

  const response = await api.request.xhr('POST', {
    url: 'https://graphql.anilist.co',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    data: JSON.stringify({ query, variables }),
  });

  if ((response.status > 499 && response.status < 600) || response.status === 0) {
    throw new ServerOfflineError(`Server Offline status: ${response.status}`);
  }

  const res = parseJson(response.responseText);
  const media = res?.data?.Media;
  if (!media) throw new NotFoundError('Anime not found');

  const titles = [media.title?.romaji, media.title?.english, media.title?.native].filter(
    Boolean,
  ) as string[];
  return titles.filter((title, index) => titles.indexOf(title) === index);
}
