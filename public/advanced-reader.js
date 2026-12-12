(() => {
  const workspace = document.querySelector('.shell > .main');
  if (!workspace) return;

  const fields = [
    ['devanagari', 'Devanagari'],
    ['bengali', 'Bengali script'],
    ['transliteration', 'Śloka · Roman transliteration'],
    ['synonyms', 'Synonyms · Word for word'],
    ['translation', 'Translation'],
    ['purport', 'Purport'],
  ];
  const storageKey = 'saAdvancedReaderFields';
  let selected = new Set(['translation']);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) selected = new Set(saved);
  } catch {}

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function control(text, action) {
    const button = element('button', 'soft', text);
    button.type = 'button';
    button.addEventListener('click', action);
    return button;
  }

  function context(host) {
    const book = activeBookId;
    if (book === 'noi' && (host.id === 'noiView' || host.querySelector('.scripture-book-overview'))) {
      return { key: 'noi', title: 'The Nectar of Instruction', records: async () => noiData.map((verse, index) => ({
        ...verse, open: () => goVerse(index),
      })) };
    }
    if (book === 'bg' && !bgFrontKey && host.querySelector('.bg-chapter-heading, .sa-bg-overview, .bg-verse-nav')) {
      const chapter = Number(host.querySelector('[data-bg-chapter]')?.dataset.bgChapter) || bgChapter;
      return { key: 'bg/' + chapter, title: 'Chapter ' + chapter + ' — ' + bgChapterTitles[chapter],
        records: async () => bgRecordsForChapter(chapter).map(verse => ({
          ...verse, open: () => goBgReference(verse.reference),
          load: async () => {
            await loadGitaSource(verse.reference, () => gitaSourceVerse(verse));
            return verse;
          },
        })) };
    }
    if (book === 'sb' && importedChapterKey && host.querySelector('.sa-sb-overview, .versecard')) {
      const chapter = importedChapterKey;
      const [canto, number] = chapter.split('.').map(Number);
      const title = importedScriptureCache.sb?.cantos.find(c => c.number === canto)?.chapters.find(c => c.number === number)?.title;
      return { key: 'sb/' + chapter, title: 'Canto ' + canto + ' · Chapter ' + number + (title ? ' — ' + title : ''),
        records: async (wanted) => {
          const verses = await sbLoadChapter(chapter);
          let translations;
          if (wanted.size === 1 && wanted.has('translation')) {
            try {
              const path = chapter.replace('.', '/');
              const doc = await vedabasePage('sb', path);
              translations = new Map([...doc.querySelectorAll('main a[href]')].map(link => [
                link.getAttribute('href'), link.nextElementSibling?.matches('span') ? link.nextElementSibling.textContent.trim() : '',
              ]).filter(([, text]) => text));
            } catch {}
          }
          return verses.map((verse, index) => ({
            ...verse,
            translation: verse.translation || translations?.get('/en/library/sb/' + chapter.replace('.', '/') + '/' + verse.verseLabel + '/'),
            open: () => showImportedVerse(index, chapter),
            load: async () => { await sbLoadVerse(verse); return verse; },
          }));
        },
      };
    }
    if (book === 'cc' && sourceReadingContext && host.querySelector('.source-chapter-verse')) {
      const ctx = sourceReadingContext;
      return { key: 'cc/' + ctx.key, title: ctx.subtitle + ' · ' + ctx.title, records: async () => {
        const records = await loadLocalCcChapter(ctx.key.replace('.', '/'));
        return ctx.pages.map(page => {
          const [transliteration, translation, purport] = records[page.slug.split('/').pop()] || [];
          return { reference: page.title, transliteration, translation, purport: purport ?? '',
            open: () => openVedabaseReading('cc', page.slug, page.title, ctx.pages),
            load: async () => vedabaseVerse(await vedabasePage('cc', page.slug)),
          };
        });
      } };
    }
    if (book === 'iso' && host.querySelector('.scripture-book-overview, [data-source-reference] #importedTranslation, [data-source-reference] .bg-translation, .versecard #importedTranslation')) {
      return { key: 'iso', title: 'Śrī Īśopaniṣad · Mantras', records: async () => {
        const { iso } = await readVedabaseCatalog();
        return iso.filter(page => /^(invocation|\d+)$/.test(page.slug)).map(page => ({
          reference: page.title, open: () => openVedabaseReading('iso', page.slug, page.title, iso),
          load: async () => vedabaseVerse(await vedabasePage('iso', page.slug)),
        }));
      } };
    }
    return null;
  }

  function textFor(verse, field) {
    if (verse[field]) return verse[field];
    const html = verse[field + 'Html'];
    if (!html) return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return [...doc.body.children].map(sbBlockText).filter(Boolean).join('\n\n') || doc.body.textContent;
  }

  function show(host, chapter, toolbar) {
    const panel = element('section', 'sa-advanced-panel');
    const header = element('header', 'sa-advanced-header');
    const options = element('fieldset', 'sa-advanced-fields');
    options.append(element('legend', '', 'Show in each verse'));
    const available = fields.filter(([key]) => chapter.key.startsWith('cc/') ? key !== 'devanagari' : key !== 'bengali');
    const chosen = new Set(available.map(([key]) => key).filter(key => selected.has(key)));
    if (!chosen.size) chosen.add('translation');
    const list = element('div', 'sa-advanced-verses');
    let revision = 0;
    const setViewActive = mode => {
      toolbar.querySelectorAll('[data-view-mode]').forEach(btn => {
        const active = btn.dataset.viewMode === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };
    let parkedCrumb = null;
    let parkedParent = null;
    let parkedNext = null;
    const close = () => {
      revision++;
      panel.remove();
      if (parkedCrumb && parkedParent?.isConnected) {
        parkedParent.insertBefore(parkedCrumb, parkedNext?.isConnected ? parkedNext : null);
      }
      parkedCrumb = null;
      parkedParent = null;
      parkedNext = null;
      host.classList.remove('sa-advanced-active');
      toolbar.setAttribute('aria-expanded', 'false');
      setViewActive('default');
      const trigger = toolbar.querySelector('[data-view-mode="default"]') || host.querySelector('.sa-unified-menu-trigger[aria-label="Shloka actions"]');
      (trigger || toolbar).focus({preventScroll:true});
    };
    toolbar.__saCloseAdvanced = close;

    async function render() {
      const request = ++revision;
      const wanted = new Set(chosen);
      list.replaceChildren();
      const status = element('p', 'sa-advanced-status', wanted.size ? 'Preparing chapter…' : 'Choose at least one section to read.');
      status.setAttribute('role', 'status');
      list.append(status);
      if (!wanted.size) return;
      try {
        const records = await chapter.records(wanted);
        if (request !== revision || !panel.isConnected) return;
        status.remove();
        const cards = records.map(verse => {
          const card = element('article', 'sa-advanced-verse');
          const heading = element('h3', '');
          heading.append(control(verse.reference, () => { close(); verse.open(); }));
          card.append(heading);
          list.append(card);
          return card;
        });
        for (let start = 0; start < records.length; start += 6) {
          if (request !== revision || !panel.isConnected) return;
          await Promise.all(records.slice(start, start + 6).map(async (verse, offset) => {
            const card = cards[start + offset];
            let enriched = verse;
            let failed = false;
            if (verse.load && [...wanted].some(field => verse[field] == null && !textFor(verse, field))) {
              try { enriched = { ...verse, ...await verse.load() }; } catch { failed = true; }
            }
            if (request !== revision || !panel.isConnected) return;
            for (const [field, label] of fields) {
              if (!wanted.has(field)) continue;
              const value = textFor(enriched, field) || textFor(verse, field);
              if (!value || (Array.isArray(value) && !value.length)) continue;
              if (wanted.size > 1) card.append(element('h4', '', label));
              card.append(element('p', 'sa-advanced-text', Array.isArray(value) ? value.join('\n\n') : value));
            }
            if (failed) card.append(element('p', '', 'Some text could not be retrieved. Open the verse to try again.'));
          }));
        }
      } catch {
        if (request === revision && panel.isConnected) {
          status.textContent = 'The chapter could not be loaded. ';
          status.append(control('Retry', render));
        }
      }
    }

    for (const [field, label] of available) {
      const choice = element('label', '');
      const input = element('input', '');
      input.type = 'checkbox';
      input.value = field;
      input.checked = chosen.has(field);
      input.addEventListener('change', () => {
        if (input.checked) chosen.add(field);
        else chosen.delete(field);
        selected = new Set(chosen);
        localStorage.setItem(storageKey, JSON.stringify([...selected]));
        render();
      });
      choice.append(input, ' ' + label);
      options.append(choice);
    }
    header.append(control('Default View', close));
    panel.append(header, options, list);
    const directBreadcrumb = host.querySelector(':scope > :is(.breadcrumb, .bg-breadcrumb, .studio-author-crumb)');
    if (directBreadcrumb) {
      directBreadcrumb.after(panel);
    } else {
      const nestedBreadcrumb = host.querySelector(':is(.sa-bg-overview, .sa-sb-overview) > :is(.breadcrumb, .bg-breadcrumb, .studio-author-crumb)');
      if (nestedBreadcrumb) {
        parkedCrumb = nestedBreadcrumb;
        parkedParent = nestedBreadcrumb.parentElement;
        parkedNext = nestedBreadcrumb.nextSibling;
        toolbar.after(nestedBreadcrumb, panel);
      } else {
        toolbar.after(panel);
      }
    }
    host.classList.add('sa-advanced-active');
    toolbar.setAttribute('aria-expanded', 'true');
    setViewActive('advanced');
    panel.tabIndex = -1;
    panel.focus({preventScroll:true});
    void render();
  }

  function vedabaseVerseLabel(verse) {
    if (verse.verseLabel) return 'TEXT ' + String(verse.verseLabel).split('.').pop() + ':';
    const ref = String(verse.reference || '').trim();
    const textMatch = ref.match(/^(?:NOI|(?:BG|SB|CC)(?:\s+[^\d.]+)?\s+\d+(?:\.\d+)*\.)\s*(\d+(?:-\d+)?)$/i);
    if (textMatch) return 'TEXT ' + textMatch[1] + ':';
    const isoMatch = ref.match(/^(Invocation|Mantra\s+.+)$/i);
    if (isoMatch) return isoMatch[1].toUpperCase() + ':';
    return ref || String(verse.verseLabel || '');
  }

  async function renderChapterIndex(host) {
    if (!document.documentElement.hasAttribute('data-studio')) return;
    const standalone = ['noi', 'iso'].includes(activeBookId) && host.querySelector('.scripture-book-overview');
    const overview = standalone || host.querySelector('.sa-bg-overview[data-bg-chapter]') ||
      (activeBookId === 'sb' && importedChapterKey ? host.querySelector('.sa-sb-overview') : null) ||
      (activeBookId === 'cc' && sourceReadingContext?.selected === -1 ? host.querySelector('.source-chapter-verse') : null);
    if (!overview || overview.querySelector('.studio-chapter-translations')) return;
    const chapter = context(host);
    if (!chapter) return;
    const index = element('section', 'studio-chapter-translations');
    const status = element('p', '', standalone ? 'Loading contents…' : 'Loading ślokas…');
    index.append(element('h2', '', standalone ? 'Contents' : 'Ślokas'), status);
    const title = standalone ? (activeBookId === 'noi' ? 'Texts Overview' : 'Mantra Overview') : 'Chapter Overview';
    const notes = element('details', 'studio-overview-notes studio-flow');
    const body = element('div', 'studio-overview-body');
    const key = 'saStudyOverviewV1_' + chapter.key;
    const refreshOverview = () => {
      const stored = localStorage.getItem(key);
      try { body.innerHTML = JSON.parse(stored) || ''; }
      catch { body.innerHTML = stored || ''; }
    };
    refreshOverview();
    document.addEventListener('sa-cloud-study-restored', () => {
      if (body.isConnected) refreshOverview();
    }, {once: true});
    const edit = control('Edit overview text', () => saOpenEditor(title, key, body));
    const flowBody = element('div', 'studio-flow-body');
    flowBody.append(body, edit);
    notes.append(element('summary', '', standalone ? 'Book Flow' : 'Chapter Flow'), flowBody);
    const heading = overview.querySelector(':scope > .sa-sb-section-head, :scope > h2');
    if (heading) heading.after(notes);
    else overview.prepend(notes);
    overview.append(index);
    try {
      let verses = await chapter.records(new Set(['translation']));
      if (standalone && activeBookId === 'noi') {
        verses = [{ reference: 'Preface', translation: '', open: () => openNoiPreface() }, ...verses];
      } else if (standalone && activeBookId === 'iso') {
        const { iso } = await readVedabaseCatalog();
        const intro = iso.find(page => page.slug === 'introduction');
        if (intro) {
          verses = [{ reference: intro.title, translation: '', open: () => openVedabaseReading('iso', intro.slug, intro.title, iso) }, ...verses];
        }
      }
      if (!index.isConnected) return;
      const rows = element('div', 'studio-verse-index');
      const summaries = verses.map(verse => {
        const row = element('p', 'studio-verse-summary');
        const reference = control(vedabaseVerseLabel(verse), verse.open);
        const translation = element('span', '', textFor(verse, 'translation'));
        row.append(reference, translation);
        return {row, translation};
      });
      rows.append(...summaries.map(item => item.row));
      status.replaceWith(rows);
      for (let start = 0; start < verses.length && index.isConnected; start += 5) {
        await Promise.all(verses.slice(start, start + 5).map(async (verse, offset) => {
          const label = summaries[start + offset].translation;
          if (label.textContent || !verse.load) return;
          try { label.textContent = textFor(await verse.load() || verse, 'translation'); }
          catch { /* A verse remains selectable when its summary is unavailable. */ }
        }));
      }
    } catch {
      if (index.isConnected) status.replaceWith(control('Retry loading ślokas', () => {
        index.remove();
        notes.remove();
        void renderChapterIndex(host);
      }));
    }
  }

  function refresh() {
    const host = workspace.querySelector('#noiView:not([hidden]), #bgView:not([hidden])');
    if (!host) return;
    void renderChapterIndex(host);
    const chapter = context(host);
    const existing = host.querySelector(':scope > .sa-advanced-toggle');
    if (chapter && existing?.dataset.chapter === chapter.key) return;
    existing?.remove();
    host.querySelector(':scope > .sa-advanced-panel')?.remove();
    host.classList.remove('sa-advanced-active');
    if (!chapter) return;
    const toolbar = element('nav', 'sa-advanced-toggle sa-view-pills');
    toolbar.setAttribute('aria-label', 'Reading view');
    toolbar.dataset.chapter = chapter.key;
    toolbar.setAttribute('aria-expanded', 'false');
    const defaultBtn = element('button', 'sa-view-pill is-active', 'Default View');
    defaultBtn.type = 'button';
    defaultBtn.dataset.viewMode = 'default';
    defaultBtn.setAttribute('aria-pressed', 'true');
    defaultBtn.addEventListener('click', () => toolbar.__saCloseAdvanced?.());
    const advancedBtn = element('button', 'sa-view-pill', 'Advanced View');
    advancedBtn.type = 'button';
    advancedBtn.dataset.viewMode = 'advanced';
    advancedBtn.setAttribute('aria-pressed', 'false');
    advancedBtn.addEventListener('click', () => {
      if (host.querySelector('.sa-advanced-panel')) return;
      show(host, chapter, toolbar);
    });
    toolbar.append(defaultBtn, advancedBtn);
    const breadcrumb = host.querySelector(':scope > .breadcrumb');
    if (breadcrumb && !document.documentElement.hasAttribute('data-studio')) breadcrumb.after(toolbar);
    else host.prepend(toolbar);
  }
  new MutationObserver(refresh).observe(workspace, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden'] });
  refresh();
})();
