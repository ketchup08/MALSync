import { ListAbstract, listElement } from '../listAbstract';
import { NotAutenticatedError, NotFoundError } from '../Errors';
import { buildProviderUrl } from '../../utils/slugs';
import { status } from '../definitions';
import {
  allShelves,
  authenticationUrl,
  call,
  getCachedSeason,
  NeoDBMark,
  NeoDBPagedMarks,
  NeoDBProgress,
  NeoDBUser,
  shelfToState,
  ShelfType,
  stateToShelf,
  urls,
} from './helper';

export class UserList extends ListAbstract {
  name = 'NeoDB';

  authenticationUrl = authenticationUrl;

  supportsTags = false;

  private page = 1;

  private shelfIndex = 0;

  async getUserObject() {
    const json = (await call(urls.me())) as NeoDBUser | null;
    if (!json || !json.username) throw new NotAutenticatedError('Not Authenticated');
    return {
      username: json.display_name || json.username,
      picture: json.avatar || '',
      href: new URL(json.url || `/users/${json.username}/`, 'https://neodb.social').href,
    };
  }

  deauth() {
    return api.settings.set('neodbToken', '');
  }

  _getSortingOptions() {
    return [];
  }

  private shelves(): ShelfType[] {
    if (this.status === status.All) return allShelves;
    return [stateToShelf(this.status)];
  }

  async getPart() {
    if (this.listType !== 'anime') {
      throw new Error('NeoDB only supports anime');
    }

    const shelves = this.shelves();
    const shelf = shelves[this.shelfIndex];

    const json: NeoDBPagedMarks | null = await call(urls.shelf(shelf, this.page));
    const data = json?.data || [];

    this.page++;
    if (!data.length || this.page > (json?.pages || 0)) {
      this.page = 1;
      this.shelfIndex++;
      if (this.shelfIndex >= shelves.length) this.done = true;
    }

    return this.prepareData(data);
  }

  private async watchedEpisodes(mark: NeoDBMark, totalEp: number): Promise<number> {
    if (mark.shelf_type === 'complete') return totalEp;
    if (mark.shelf_type !== 'progress' && mark.shelf_type !== 'dropped') return 0;
    try {
      const progress: NeoDBProgress | null = await call(urls.progress(mark.item.uuid));
      if (!progress || progress.type !== 'episode') return 0;
      return parseInt(`${progress.value}`) || 0;
    } catch (e) {
      if (e instanceof NotFoundError) return 0;
      throw e;
    }
  }

  public async prepareData(data: NeoDBMark[]): Promise<listElement[]> {
    return Promise.all(
      data.map(async el => {
        const season = await getCachedSeason(el.item.uuid).catch(() => el.item);
        const totalEp = season.episode_count || 0;
        const image = el.item.cover_image_url || season.cover_image_url || '';
        return this.fn({
          uid: el.item.uuid,
          malId: null,
          apiCacheKey: `neodb:${el.item.uuid}`,
          cacheKey: `neodb:${el.item.uuid}`,
          type: 'anime',
          title: el.item.display_title || el.item.title,
          url: buildProviderUrl('NEODB', 'anime', el.item.uuid),
          score: el.rating_grade || 0,
          watchedEp: await this.watchedEpisodes(el, totalEp),
          totalEp,
          status: shelfToState(el.shelf_type),
          startDate: null,
          finishDate: null,
          rewatchCount: 0,
          image,
          imageLarge: image,
          tags: '',
        });
      }),
    );
  }
}
