const sourceOrigin = 'https://vedabase.io';
const numericPage = '[1-9]\\d{0,2}(?:-[1-9]\\d{0,2})?';
const prosePage = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const archivePath = /^(?:[\p{L}0-9]+(?:-[\p{L}0-9]+)*\/)?$/u;
const paths = {
  sb: new RegExp('^(?:[1-9]|1[0-2])/(?:[1-9]\\d{0,2}/(?:'+numericPage+'/)?)?$'),
  bg: new RegExp('^(?:'+prosePage+'|[1-9]\\d?(?:/'+numericPage+')?'+')/$'),
  cc: new RegExp('^(?:adi|madhya|antya)/(?:'+prosePage+'|[1-9]\\d{0,2}(?:/'+numericPage+')?)/$'),
  kb: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$'),
  nod: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$'),
  iso: new RegExp('^(?:'+prosePage+'|'+numericPage+')/$'),
  transcripts: archivePath,
  'prabhupada-books': /^(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\/?$/i,
  letters: archivePath
};


export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    const modern = url.pathname === '/studio' || url.pathname === '/studio/';
    const preview = /^\/studio-preview\/?$/.test(url.pathname);
    const classic = /^\/studio-preview\/classic\/?$/.test(url.pathname);
    if (modern || preview || classic) {
      const original = new URL('/', url);
      const page = await env.ASSETS.fetch(new Request(original, request));
      if (!page.ok) return page;
      if (classic) {
        return new HTMLRewriter()
          .on('html', { element(element) {
            element.setAttribute('data-studio-classic', '');
          } })
          .on('#saWelcome .sa-welcome-heading', { element(element) {
            element.append('<p class="sa-welcome-prompt">Expand Śrīla Prabhupāda → Books in the library, then choose a book to see its contents here.</p>', { html:true });
          } })
          .on('head', { element(element) {
            element.prepend('<base href="/"><link rel="stylesheet" href="/studio-next.css?v=37"><script defer src="/studio-next.js?v=38"></script>', { html:true });
          } })
          .on('.topright', { element(element) {
            element.append('<a class="soft sa-layout-switch" href="/studio-preview/" aria-label="Switch to Modern view">Modern view</a>', { html:true });
          } })
          .transform(page);
      }
      const assets = preview
        ? '<link rel="stylesheet" href="/studio-next.css?v=37"><script defer src="/studio-next.js?v=38"></script>'
        : '<link rel="stylesheet" href="/studio-preview.css?v=4"><script defer src="/studio-preview.js?v=4"></script>';
      return new HTMLRewriter()
        .on('html', { element(element) {
          element.setAttribute('data-studio', '');
          if (preview) element.setAttribute('data-studio-locked', '');
        } })
        .on('head', { element(element) {
          element.prepend('<base href="/">' + assets, { html: true });
        } })
        .transform(page);
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const match = /^\/api\/(sb|bg|cc|kb|nod|iso|transcripts|letters|prabhupada-books)\/(.*)$/.exec(url.pathname);
    if (!match || request.method !== 'GET') return new Response('Not found', { status: 404 });
    let path = match[2];
    if (paths[match[1]] === archivePath) {
      try { path = decodeURIComponent(path); }
      catch { return new Response('Not found', { status: 404 }); }
    }
    if (!paths[match[1]].test(path)) return new Response('Not found', { status: 404 });

    const isPrabhupadaBooks = match[1] === 'prabhupada-books';
    const sourceName = isPrabhupadaBooks ? 'Prabhupada Books' : 'Vedabase';
    const upstream = isPrabhupadaBooks
      ? 'https://prabhupadabooks.com/' + match[2]
      : sourceOrigin + '/en/library/' + match[1] + '/' + match[2];
    const archiveIndex = ['transcripts','letters'].includes(match[1]) && !match[2];
    const search = new URLSearchParams();
    if (archiveIndex) {
      const page = url.searchParams.get('page');
      if (page && /^[1-9]\d{0,3}$/.test(page)) search.set('page',page);
    }
    const suffix = search.size ? '?'+search.toString() : '';
    const cacheKey = new Request(url.origin + url.pathname + suffix);
    const cached = await caches.default.match(cacheKey);
    if (cached) return cached;

    try {
      const source = await fetch(upstream + suffix, {
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
        headers: { Accept: 'text/html', 'Accept-Language': 'en' }
      });
      if (source.status === 404) return new Response('Source page missing', { status: 404 });
      if (!source.ok) return new Response(sourceName + ' is temporarily unavailable', { status: 502, headers: { 'X-Source-Status': String(source.status) } });
      const main = (await source.text()).match(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/i)?.[0];
      if (!main) return new Response(sourceName + ' reading content missing', { status: 502 });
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
      console.error(sourceName + ' request failed:', error.message);
      return new Response(sourceName + ' is temporarily unavailable', { status: 502, headers: { 'X-Source-Error': error.name } });
    }
  }
};
