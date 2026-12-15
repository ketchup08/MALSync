import { neodbOauth } from '../neodb/oauth';

api.settings.init().then(() => {
  neodbOauth();
});
