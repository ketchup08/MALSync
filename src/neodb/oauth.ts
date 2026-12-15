const clientId = __MAL_SYNC_KEYS__.neodb.id;
const clientSecret = __MAL_SYNC_KEYS__.neodb.secret;
const redirectUri = 'https://malsync.moe/neodb/oauth';
const stateStorageKey = 'neodb_oauth_state';

export function neodbOauth() {
  $(document).ready(async function () {
    if (window.location.href.includes('code=') || window.location.href.includes('error=')) {
      try {
        if (window.location.href.includes('error=')) {
          const error = utils.urlParam(window.location.href, 'error_description') as string;
          throw error ? decodeURIComponent(error).replace(/\+/g, ' ') : 'Authentication error';
        }
        await getAccessToken();
      } catch (e) {
        console.error(e);
        $('.card-text').first().text(`Error: ${e}`);
        $('body').removeClass();
        $('body').addClass('noExtension');
      }
      return;
    }
    generateUrl();
  });
}

function generateUrl() {
  const state = generateState();
  sessionStorage.setItem(stateStorageKey, state);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'read write',
    state,
  });
  const url = `https://neodb.social/oauth/authorize?${params.toString()}`;
  $('.card-text.succ').prepend(
    j.html(`<a class="btn btn-outline-light" href="${url}">Start Authentication</a>`),
  );
  $('body').removeClass();
  $('body').addClass('success');
}

function generateState() {
  const array = new Uint8Array(36);
  crypto.getRandomValues(array);
  let binary = '';
  // eslint-disable-next-line no-restricted-syntax
  for (const byte of array) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

async function getAccessToken() {
  const code = utils.urlParam(window.location.href, 'code');
  const returnedState = utils.urlParam(window.location.href, 'state');
  const expectedState = sessionStorage.getItem(stateStorageKey);
  window.history.replaceState('', '', '/neodb/oauth');

  if (!code) throw 'Url wrong';
  // Fail closed, a replayed or forged redirect must not be exchanged
  if (!expectedState || expectedState !== returnedState) throw 'State mismatch';
  sessionStorage.removeItem(stateStorageKey);

  return api.request
    .xhr('POST', {
      url: 'https://neodb.social/oauth/token',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      data: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    })
    .then(res => JSON.parse(res.responseText))
    .then(json => {
      if (json && json.access_token) {
        api.settings.set('neodbToken', json.access_token);
        $('.card-text.succ').prepend(j.html(api.storage.lang('anilistClass_authentication')));
        $('body').removeClass();
        $('body').addClass('success');
        return;
      }
      if (json && json.error) throw json.error_description || json.error;
      throw 'Something went wrong';
    });
}
