const sourceOrigin = 'https://vedabase.io';
const numericPage = '[1-9]\\d{0,2}(?:-[1-9]\\d{0,2})?';
const prosePage = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const paths = {
  sb: new RegExp('^(?:[1-9]|1[0-2])/(?:[1-9]\\d{0,2}/(?:'+numericPage+'/)?)?$'),
  bg: new RegExp('^(?:'+prosePage+'|[1-9]\\d?(?:/'+numericPage+')?'+')/$'),
  cc: new RegExp('^(?:adi|madhya|antya)/(?:'+prosePage+'|[1-9]\\d{0,2}(?:/'+numericPage+')?)/$'),
  kb: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$'),
  nod: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$'),
  iso: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$')
};


export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const match = /^\/api\/(sb|bg|cc|kb|nod|iso)\/(.+)$/.exec(url.pathname);
    if (!match || !paths[match[1]].test(match[2]) || request.method !== 'GET') return new Response('Not found', { status: 404 });

    const cacheKey = new Request(url.origin + url.pathname);
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;

    try {
      const source = await fetch(sourceOrigin + '/en/library/' + match[1] + '/' + match[2], {
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
        headers: { Accept: 'text/html', 'Accept-Language': 'en' }
      });
      if (source.status === 404) return new Response('Source page missing', { status: 404 });
      if (!source.ok) return new Response('Vedabase is temporarily unavailable', { status: 502, headers: { 'X-Source-Status': String(source.status) } });
      const main = (await source.text()).match(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/i)?.[0];
      if (!main) return new Response('Vedabase reading content missing', { status: 502 });
      const response = new Response(main, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=86400, s-maxage=2592000'
        }
      });
      context.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
      return response;
    } catch (error) {
      console.error('Vedabase request failed:', error.message);
      return new Response('Vedabase is temporarily unavailable', { status: 502, headers: { 'X-Source-Error': error.name } });
    }
  }
};
