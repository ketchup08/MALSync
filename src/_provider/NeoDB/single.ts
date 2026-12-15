import { SingleAbstract } from '../singleAbstract';
import { buildProviderUrl, urlToSlug } from '../../utils/slugs';
import { NotAutenticatedError, NotFoundError, UrlNotSupportedError } from '../Errors';
import * as definitions from '../definitions';
import {
  authenticationUrl,
  call,
  getSeason,
  logger,
  NeoDBItem,
  NeoDBMark,
  NeoDBProgress,
  rating,
  shelfToState,
  ShelfType,
  stateToShelf,
  urls,
  uuidFromExternalId,
} from './helper';

type NeoDBEntry = {
  shelf_type: ShelfType;
  visibility: 0 | 1 | 2;
  comment_text: string | null;
  rating_grade: number | null;
  tags: string[];
  episode: number;
};

export class Single extends SingleAbstract {
  constructor(protected url: string) {
    super(url);
    this.logger = logger();
    return this;
  }

  shortName = 'NeoDB';

  authenticationUrl = authenticationUrl;

  protected rewatchingSupport = false;

  protected datesSupport = false;

  private item: NeoDBItem = null as unknown as NeoDBItem;

  private entry: NeoDBEntry = null as unknown as NeoDBEntry;

  private originalEpisode = 0;

  protected handleUrl(url) {
    const { path } = urlToSlug(url);
    if (path?.provider === 'NEODB') {
      this.type = 'anime';
      this.ids.neodb = path.id;
      return;
    }
    if (path?.provider === 'MAL' || path?.provider === 'ANILIST') {
      this.type = path.type;
      if (this.type !== 'anime') {
        throw new UrlNotSupportedError('NeoDB has no manga support');
      }
      if (path.provider === 'MAL') {
        this.ids.mal = Number(path.id);
      } else {
        this.ids.ani = Number(path.id);
      }
      return;
    }
    throw new UrlNotSupportedError(url);
  }

  getCacheKey() {
    return this.getKey(['NEODB']);
  }

  getPageId() {
    return this.ids.neodb;
  }

  _getStatus() {
    return shelfToState(this.entry.shelf_type);
  }

  _setStatus(status) {
    this.entry.shelf_type = stateToShelf(status)!;
  }

  _getStartDate(): never {
    throw new Error('NeoDB does not support Start Date');
  }

  _setStartDate(startDate) {
    throw new Error('NeoDB does not support Start Date');
  }

  _getFinishDate(): never {
    throw new Error('NeoDB does not support Finish Date');
  }

  _setFinishDate(finishDate) {
    throw new Error('NeoDB does not support Finish Date');
  }

  _getRewatchCount(): never {
    throw new Error('NeoDB does not support Rewatch Count');
  }

  _setRewatchCount(rewatchCount) {
    throw new Error('NeoDB does not support Rewatch Count');
  }

  _getScore() {
    return this.entry.rating_grade || 0;
  }

  _setScore(score) {
    this.entry.rating_grade = parseInt(`${score}`) || 0;
  }

  _getAbsoluteScore() {
    return this._getScore() * 10;
  }

  _setAbsoluteScore(score) {
    this._setScore(Math.round(Number(score) / 10));
  }

  _getEpisode() {
    return this.entry.episode || 0;
  }

  _setEpisode(episode) {
    this.entry.episode = parseInt(`${episode}`) || 0;
  }

  _getVolume() {
    return 0;
  }

  _setVolume(volume) {
    this.logger.error('You cant set Volumes for animes');
  }

  supportsTags = false;

  _getTags() {
    return '';
  }

  _setTags(tags) {
    this.logger.error('NeoDB does not support tags');
  }

  _getTitle() {
    return this.item.display_title || this.item.title;
  }

  _getTotalEpisodes() {
    return this.item.episode_count || 0;
  }

  _getTotalVolumes() {
    return 0;
  }

  _getDisplayUrl() {
    return buildProviderUrl('NEODB', 'anime', this.ids.neodb);
  }

  _getImage() {
    return this.item.cover_image_url || '';
  }

  _getRating() {
    return Promise.resolve(rating(this.item));
  }

  async _update() {
    this._authenticated = true;

    if (!this.ids.neodb) {
      if (!Number.isNaN(this.ids.mal)) {
        this.ids.neodb = await uuidFromExternalId({ mal: this.ids.mal });
      } else if (!Number.isNaN(this.ids.ani)) {
        this.ids.neodb = await uuidFromExternalId({ anilist: this.ids.ani });
      } else {
        throw new UrlNotSupportedError(this.url);
      }
    }

    this.item = await getSeason(this.ids.neodb);

    let mark: NeoDBMark | null = null;
    let progress: NeoDBProgress | null = null;
    try {
      mark = await this.optional(call(urls.mark(this.ids.neodb)));
      if (mark) progress = await this.optional(call(urls.progress(this.ids.neodb)));
    } catch (e) {
      if (e instanceof NotAutenticatedError) {
        this._authenticated = false;
        this.logger.m('Api').info(e.message);
      } else {
        throw e;
      }
    }

    this.logger.log('[SINGLE]', 'Data', this.item, mark, progress);

    this._onList = Boolean(mark);
    this.originalEpisode =
      progress && progress.type === 'episode' ? parseInt(`${progress.value}`) || 0 : 0;

    this.entry = {
      shelf_type: mark?.shelf_type || 'wishlist',
      visibility: mark ? mark.visibility : 1,
      comment_text: mark?.comment_text ?? null,
      rating_grade: mark?.rating_grade ?? null,
      tags: mark?.tags || [],
      episode: this.originalEpisode,
    };

    if (!this._authenticated) throw new NotAutenticatedError('Not Authenticated');
  }

  private async optional<T>(request: Promise<T>): Promise<T | null> {
    try {
      return await request;
    } catch (e) {
      if (e instanceof NotFoundError) return null;
      throw e;
    }
  }

  async _sync() {
    const res = await call(
      urls.mark(this.ids.neodb),
      {
        shelf_type: this.entry.shelf_type,
        visibility: this.entry.visibility,
        comment_text: this.entry.comment_text || '',
        rating_grade: this.entry.rating_grade || 0,
        tags: this.entry.tags || [],
        post_to_fediverse: false,
      },
      'POST',
    );

    if (this.entry.episode) {
      await call(
        urls.progress(this.ids.neodb),
        { type: 'episode', value: String(this.entry.episode) },
        'POST',
      );
    } else if (this.originalEpisode) {
      await call(urls.progress(this.ids.neodb), undefined, 'DELETE');
    }
    this.originalEpisode = this.entry.episode;

    return res;
  }

  async _delete() {
    return call(urls.mark(this.ids.neodb), undefined, 'DELETE');
  }
}
