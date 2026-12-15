import { MetaOverviewAbstract } from '../metaOverviewAbstract';
import { UrlNotSupportedError } from '../Errors';
import { urlToSlug } from '../../utils/slugs';
import { getSeason, rating, uuidFromExternalId } from './helper';

export class MetaOverview extends MetaOverviewAbstract {
  constructor(url) {
    super(url);
    this.logger = this.logger.m('NeoDB');

    const { path } = urlToSlug(url);
    if (path?.provider === 'NEODB') {
      this.neodbId = path.id;
      return this;
    }
    if (path?.provider === 'MAL' || path?.provider === 'ANILIST') {
      if (path.type !== 'anime') throw new UrlNotSupportedError('NeoDB has no manga support');
      if (path.provider === 'MAL') {
        this.malId = Number(path.id);
      } else {
        this.aniId = Number(path.id);
      }
      return this;
    }

    throw new UrlNotSupportedError(url);
  }

  protected readonly type = 'anime';

  private neodbId = '';

  private malId = NaN;

  private aniId = NaN;

  async _init() {
    if (!this.neodbId) {
      this.neodbId = await uuidFromExternalId(
        this.malId ? { mal: this.malId } : { anilist: this.aniId },
      );
    }
    const data = await getSeason(this.neodbId);

    this.logger.log('Data', data);

    this.meta.title = data.display_title || data.title;
    if (data.orig_title && data.orig_title !== this.meta.title) {
      this.meta.alternativeTitle.push(data.orig_title);
    }
    this.meta.image = data.cover_image_url || '';
    this.meta.imageLarge = data.cover_image_url || '';

    const score = rating(data);
    if (score) {
      this.meta.statistics.push({
        title: api.storage.lang('overview_sidebar_Score'),
        body: score,
      });
    }
    if (data.rating_count) {
      this.meta.statistics.push({
        title: api.storage.lang('overview_sidebar_Votes'),
        body: String(data.rating_count),
      });
    }

    if (data.episode_count) {
      this.meta.info.push({
        title: api.storage.lang('overview_sidebar_Episodes'),
        body: [{ text: String(data.episode_count) }],
      });
    }
    if (data.release_date) {
      this.meta.info.push({
        title: api.storage.lang('overview_sidebar_Aired'),
        body: [{ text: data.release_date }],
      });
    }
    if (data.season_number) {
      this.meta.info.push({
        title: api.storage.lang('overview_sidebar_Season'),
        body: [{ text: String(data.season_number) }],
      });
    }
  }
}
