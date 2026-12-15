import { searchInterface } from '../definitions';
import { buildProviderUrl } from '../../utils/slugs';
import { rating, searchSeasons } from './helper';

export const search: searchInterface = async function (
  keyword,
  type: 'anime' | 'manga',
  options = {},
  sync = false,
) {
  if (type !== 'anime') return [];

  const json = await searchSeasons(keyword);

  return json.map(item => ({
    id: item.uuid as unknown as number,
    name: item.display_title || item.title,
    altNames: [],
    url: buildProviderUrl('NEODB', 'anime', item.uuid),
    malUrl: () => Promise.resolve(null),
    image: item.cover_image_url || '',
    imageLarge: item.cover_image_url || '',
    media_type: 'TV',
    isNovel: false,
    score: rating(item),
    year: item.year ? String(item.year) : '',
    totalEp: item.episode_count || 0,
  }));
};
