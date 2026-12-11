(() => {
  const sidebar = document.querySelector('.shell > .left');
  const workspace = document.querySelector('.shell > .main');
  const library = document.getElementById('libraryGroup');
  const themes = document.getElementById('themesGroup');
  if (!sidebar || !workspace || !library || !themes) return;

  const shell = workspace.parentElement;
  const modern = document.documentElement.hasAttribute('data-studio');
  const links = document.createElement('nav');
  links.className = 'studio-links';
  links.setAttribute('aria-label', 'Scripture library');
  if (modern) sidebar.prepend(links);
  else library.after(links);

  const books = () => [...library.querySelectorAll('.book-entry')].map(row => ({
    id: row.querySelector('.book-children').id.slice(5),
    title: row.querySelector('.book-title').firstChild.textContent.trim(),
  }));

  const button = (label, open, className) => {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = className;
    control.textContent = label;
    control.addEventListener('click', open);
    return control;
  };

  let selected = '';
  const select = (id) => {
    selected = id;
    const section = ['home', 'spiritual', 'themes', 'presentations', 'sloka-mala', 'quotes', 'favorites', 'authors', 'bhajans'].includes(id) ? id : 'prabhupada';
    shell.dataset.studioSection = section;
    for (const item of links.querySelectorAll('[data-studio-section]')) {
      if (modern) item.parentElement.hidden = item.dataset.studioSection !== section;
      if (item.dataset.studioSection === section) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  };

  function addSection(id, title, populate) {
    const group = document.createElement('details');
    group.className = 'studio-sidebar-section';
    const heading = document.createElement('summary');
    heading.className = 'studio-link';
    heading.dataset.studioSection = id;
    heading.textContent = title;
    const list = document.createElement('div');
    list.className = 'studio-sidebar-children';
    group.append(heading, list);
    links.append(group);
    populate(list);
  }

  function sectionLink(list, label, id, open) {
    list.append(button(label, () => { select(id); open(); }, 'studio-sidebar-child'));
  }

  function showIndex(id, title) {
    saRestoreWorkspaceReader();
    saLeaveWelcome();
    closeNoiPreface();
    activeBookId = id;
    document.getElementById('noiView').hidden = true;
    const host = document.getElementById('bgView');
    host.hidden = false;
    const view = document.createElement('section');
    view.className = 'source-archive-view studio-index';
    const heading = document.createElement('h1');
    heading.textContent = title;
    view.append(heading);
    host.replaceChildren(view);
    workspace.scrollTop = 0;
    return view;
  }

  function authorBreadcrumb(title) {
    const trail = document.createElement('nav');
    trail.className = 'breadcrumb studio-author-crumb';
    trail.setAttribute('aria-label', 'Collection breadcrumb');
    trail.append(button('Śrīla Prabhupāda', showAuthor, 'studio-crumb-button'), ' / ', title);
    return trail;
  }

  function showAuthor() {
    select('prabhupada');
    const view = showIndex('studio-author', 'Śrīla Prabhupāda');
    const grid = document.createElement('div');
    grid.className = 'studio-author-grid';
    const collections = [['books', 'Books', 'prabhupada-books.webp'], ['classes', 'Lectures', 'prabhupada-lecture.webp'],
      ['letters', 'Letters', 'prabhupada-writing.webp'], ['transcripts', 'Transcripts', 'study-notebook.webp'],
      ['others', 'Others', 'author-books.webp']];
    for (const [id, title, image] of collections) {
      const source = library.querySelector(`#authorTree > [data-library-order="${id}"]`);
      const trigger = source?.matches('button') ? source : source?.querySelector('button');
      const card = button(title, id === 'books' ? showBooks : id === 'others' ? showOthers : () => trigger?.click(), 'studio-entry-card studio-author-card');
      const label = document.createElement('strong');
      label.textContent = title;
      card.replaceChildren(collectionImage(image), label);
      grid.append(card);
    }
    view.append(grid);
  }

  function showBooks() {
    select('prabhupada');
    const view = showIndex('studio-books', 'Books');
    view.prepend(authorBreadcrumb('Books'));
    const grid = document.createElement('div');
    grid.className = 'studio-book-grid';
    for (const book of books()) {
      const card = button(book.title, () => activateBook(book.id), 'studio-book-card');
      const image = document.createElement('img');
      image.src = '/studio-covers/' + book.id + '.jpg';
      image.width = 320;
      image.height = 508;
      image.alt = book.title;
      image.loading = 'lazy';
      card.setAttribute('aria-label', book.title);
      card.replaceChildren(image);
      grid.append(card);
    }
    view.append(grid);
  }

  function showThemes() {
    const view = showIndex('studio-themes', 'Themes');
    const add = button('Add theme', () => {
      const name = prompt('Theme name');
      if (name && saCreateThemeNode(name)) showThemes();
    }, 'soft studio-add-theme');
    const grid = document.createElement('div');
    grid.className = 'studio-theme-grid';
    for (const theme of saThemeHierarchy) {
      const group = document.createElement('section');
      group.className = 'studio-theme-group';
      group.append(button(theme.name, () => saOpenThemeWorkspace(theme.id), 'studio-theme-title'));
      saWalkThemes(theme.children, child => {
        group.append(button(child.name, () => saOpenThemeWorkspace(child.id), 'studio-theme-item'));
      });
      grid.append(group);
    }
    view.append(add, button('Quotes', () => showQuotes(), 'soft studio-add-theme'), grid);
  }

  function showOthers() {
    const view = showIndex('studio-others', 'Others');
    view.prepend(authorBreadcrumb('Others'));
    const grid = document.createElement('div');
    grid.className = 'studio-theme-grid';
    for (const source of library.querySelectorAll('[data-other-item]')) {
      grid.append(button(source.textContent.trim(), () => source.click(), 'studio-theme-title'));
    }
    view.append(grid);
  }

  function showSpiritual() {
    saRestoreWorkspaceReader();
    const original = document.getElementById('spiritualTree');
    if (original.hidden) toggleLibraryTree('spiritualTree');
    else saOpenSpiritualYear();
    saRefreshSpiritualCloud();
  }
  if (modern) {
    const switcher = document.createElement('a');
    switcher.href = '/studio-preview/classic/';
    switcher.className = 'soft sa-layout-switch';
    switcher.setAttribute('aria-label', 'Switch to Classic view');
    switcher.textContent = 'Classic view';
    const homeButton = document.getElementById('saHeaderHomeButton');
    homeButton?.parentElement.append(switcher, homeButton);
  }
  const malaChoices = [
    ['Ratnamala · Cantos 1–6', () => showRatnamala(1, 6)],
    ['Ratnamala · Cantos 7–12', () => showRatnamala(7, 12)],
    ['CC · Caitanya-caritāmṛta', () => openMalaBook('cc')],
    ['BG · Bhagavad-gītā', () => openMalaBook('bg')],
    ['Tatva Mala', showTatvaMala],
    ['NOI · Nectar of Instruction', () => openMalaBook('noi')],
    ['Śrī Īśopaniṣad', () => openMalaBook('iso')],
  ];

  function openMalaBook(id) {
    saRestoreWorkspaceReader();
    select('sloka-mala');
    activateBook(id);
  }

  function malaGrid(view, choices) {
    const grid = document.createElement('div');
    grid.className = 'studio-theme-grid';
    for (const [name, open] of choices) grid.append(button(name, open, 'studio-theme-title'));
    view.append(grid);
    return grid;
  }

  function showMala() {
    select('sloka-mala');
    malaGrid(showIndex('studio-mala', modern ? 'Ślokas' : 'Śloka Mala'), malaChoices);
  }

  async function showRatnamala(first, last) {
    select('sloka-mala');
    const view = showIndex('studio-mala', 'Ratnamala · Cantos ' + first + '–' + last);
    view.append(button(modern ? 'Back to Ślokas' : 'Back to Śloka Mala', showMala, 'soft studio-mala-back'));
    try {
      const { cantos } = await loadImportedScripture('sb');
      if (!view.isConnected) return;
      malaGrid(view, cantos.filter(canto => canto.number >= first && canto.number <= last).map(canto => [
        'Canto ' + canto.number + ' · ' + canto.title,
        async () => {
          openMalaBook('sb');
          await openImportedScripture('sb', false, true);
          if (activeBookId === 'sb') saSbShowCanto(canto.number);
        },
      ]));
    } catch {
      if (view.isConnected) view.append(button('Retry loading cantos', () => showRatnamala(first, last), 'soft'));
    }
  }

  function showTatvaMala() {
    select('sloka-mala');
    const view = showIndex('studio-mala', 'Tatva Mala');
    const message = document.createElement('p');
    message.textContent = 'No verses have been added to Tatva Mala yet.';
    view.append(message, button(modern ? 'Back to Ślokas' : 'Back to Śloka Mala', showMala, 'soft'));
  }

  if (modern) {
    addSection('spiritual', 'Spiritual Master', list => sectionLink(list, 'Browse teachings', 'spiritual', showSpiritual));
  }
  addSection('themes', 'Themes', list => {
    if (!modern) {
      list.append(themes);
      return;
    }
    function renderThemes() {
      list.replaceChildren();
      sectionLink(list, 'Browse themes', 'themes', showThemes);
      for (const theme of saThemeHierarchy) sectionLink(list, theme.name, 'themes', () => saOpenThemeWorkspace(theme.id));
    }
    renderThemes();
    new MutationObserver(renderThemes).observe(themes, {childList:true, subtree:true});
  });
  addSection('sloka-mala', modern ? 'Ślokas' : 'Śloka Mala', list => {
    sectionLink(list, 'All collections', 'sloka-mala', showMala);
    for (const [name, open] of malaChoices) sectionLink(list, name, 'sloka-mala', open);
  });
  addSection('quotes', 'Quotes', list => sectionLink(list, 'Saved quotes', 'quotes', () => showQuotes()));
  function showPresentations() {
    const view = showIndex('studio-presentations', 'My Presentations');
    const info = document.createElement('p');
    info.textContent = 'No presentations yet.';
    view.append(info);
  }
  addSection('presentations', 'Presentations', list => sectionLink(list, 'My presentations', 'presentations', showPresentations));
  addSection('favorites', 'Favorites', list => sectionLink(list, 'Favorite quotes', 'favorites', () => showQuotes(true)));

  const quoteKey = 'saStudioQuotesV1';
  function savedQuotes() {
    try {
      const records = JSON.parse(localStorage.getItem(quoteKey));
      return Array.isArray(records) ? records : [];
    } catch { return []; }
  }

  function quoteCard(quote) {
    const card = document.createElement('figure');
    card.className = 'studio-quote';
    if (quote.title) {
      const heading = document.createElement('h3');
      heading.textContent = quote.title;
      card.append(heading);
    }
    const passage = document.createElement('blockquote');
    passage.textContent = quote.quote;
    const source = document.createElement('figcaption');
    const label = quote.url ? document.createElement('a') : document.createElement('span');
    label.textContent = quote.source;
    if (quote.url) { label.href = quote.url; label.target = '_blank'; label.rel = 'noopener noreferrer'; }
    source.append(label);
    const copy = button('Copy quote', async () => {
      const text = [quote.title, quote.quote, quote.source].filter(Boolean).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied';
      } catch {
        window.prompt('Copy this quote', text);
      }
    }, 'soft');
    card.append(passage, source, copy);
    const ref = quote.source.match(/^(BG|NOI|SB) (\d+(?:\.\d+){0,2}(?:-\d+)?)$/);
    if (quote.documentId || ref) {
      card.append(button('Open source', async () => {
        if (openDevotionalSource(quote)) return;
        if (quote.documentId) {
          select('spiritual');
          void saOpenSpiritualDocument(quote.documentId);
        } else if (ref[1] === 'BG') {
          goBgReference(quote.source);
        } else if (ref[1] === 'NOI') {
          goVerse(Number(ref[2]) - 1);
        } else {
          const [canto, chapter, label] = ref[2].split('.');
          activateBook('sb');
          const key = canto + '.' + chapter;
          try {
            const verses = await sbLoadChapter(key);
            const index = verses.findIndex(verse => verse.verseLabel === label);
            if (index >= 0 && activeBookId === 'sb') await showImportedChapter(key, index);
          } catch {
            alert('The source verse could not be opened.');
          }
        }
      }, 'soft'));
    }
    return card;
  }

  function showQuotes(favorites = false) {
    select(favorites ? 'favorites' : 'quotes');
    const view = showIndex('studio-quotes', favorites ? 'Favorites' : 'Quotes');
    const quotes = savedQuotes().filter(quote => !favorites || quote.favorite);
    if (!quotes.length) {
      const note = document.createElement('p');
      note.textContent = favorites ? 'Mark a saved quote as a favorite to see it here.' : 'Select a passage in the reader and choose Save quote to add your first quote.';
      view.append(note);
    }
    const cards = document.createElement('div');
    cards.className = 'studio-quote-grid';
    for (const quote of quotes) {
      const card = quoteCard(quote);
      card.append(button(quote.favorite ? 'Remove from favorites' : 'Add to favorites', () => {
        const updated = savedQuotes().map(item => item.id === quote.id ? {...item, favorite: !item.favorite} : item);
        localStorage.setItem(quoteKey, JSON.stringify(updated));
        showQuotes(favorites);
      }, 'soft'));
      card.append(button('Remove quote', () => {
        if (!confirm('Remove this saved quote?')) return;
        localStorage.setItem(quoteKey, JSON.stringify(savedQuotes().filter(item => item.id !== quote.id)));
        showQuotes(favorites);
      }, 'soft'));
      cards.append(card);
    }
    view.append(cards);
  }

  const selectionTools = document.getElementById('selectionAction');
  const saveQuote = button('Save quote', () => {
    if (!selectedPassageRange?.startContainer?.isConnected) return;
    const quote = (window.getSelection()?.toString().trim() || selectedPassageRange.toString().trim());
    const context = getActiveCaptureContext();
    const source = context?.reference;
    if (!source || !quote) return;
    const entered = prompt('Quote title (optional)', '');
    if (entered === null) return;
    const title = entered.trim();
    try {
      const quotes = savedQuotes();
      if (!quotes.some(item => item.quote === quote && item.source === source && item.title === title)) {
        localStorage.setItem(quoteKey, JSON.stringify([{ id: crypto.randomUUID(), title, quote, source, documentId: context.documentId, sourceType: context.sourceType }, ...quotes]));
      }
      selectionTools.classList.remove('show');
      window.getSelection()?.removeAllRanges();
      quoteNotice.textContent = 'Quote saved to Quotes.';
      quoteNotice.hidden = false;
      clearTimeout(quoteNoticeTimer);
      quoteNoticeTimer = setTimeout(() => { quoteNotice.hidden = true; }, 3500);
    } catch {
      alert('The quote could not be saved in this browser.');
    }
  }, 'studio-save-quote');
  const quoteNotice = document.createElement('p');
  quoteNotice.className = 'studio-quote-notice';
  quoteNotice.setAttribute('role', 'status');
  quoteNotice.hidden = true;
  let quoteNoticeTimer;
  document.body.append(quoteNotice);
  saveQuote.addEventListener('pointerdown', event => event.preventDefault());
  selectionTools?.append(saveQuote);

  if (!modern) {
    sidebar.id = 'classicLibrarySidebar';
    const libraryButton = button('Scripture Library', () => {
      const open = shell.classList.toggle('studio-classic-library-open');
      libraryButton.setAttribute('aria-expanded', String(open));
    }, 'soft studio-classic-library-button');
    libraryButton.setAttribute('aria-controls', sidebar.id);
    libraryButton.setAttribute('aria-expanded', 'false');
    sidebar.before(libraryButton);
    return;
  }

  const organization = document.createElement('details');
  organization.className = 'studio-organization studio-sidebar-section';
  const organizationHeading = document.createElement('summary');
  organizationHeading.className = 'studio-link';
  organizationHeading.textContent = 'Sections';
  const chapterPanel = document.querySelector('.chapter-contents-panel');
  if (chapterPanel) {
    organization.append(organizationHeading, chapterPanel);
    sidebar.append(organization);
  }

  const landing = document.createElement('main');
  landing.className = 'studio-landing';
  landing.innerHTML = `
    <section aria-labelledby="studio-library-title">
      <h2 id="studio-library-title">Scripture Library</h2>
      <div class="studio-entry-grid"></div>
    </section>
    <section class="studio-themes-entry" aria-labelledby="studio-themes-title">
      <h2 id="studio-themes-title">Study</h2>
    </section>`;
  const cardImages = {
    prabhupada: 'prabhupada-paris.webp',
    spiritual: 'radhanath-biography.webp',
    bhajans: 'prabhupada-germany-1974.webp',
    authors: 'author-books.webp',
  };
  function collectionImage(file) {
    const photo = document.createElement('img');
    photo.className = 'studio-card-photo';
    photo.src = '/studio-images/' + file;
    photo.alt = '';
    photo.loading = 'lazy';
    return photo;
  }
  const studyMarks = { 'sloka-mala':'✦', themes:'≡', presentations:'▣', quotes:'“', favorites:'♡', random:'↝' };
  function entry(title, description, section, open) {
    const card = button('', () => {
      select(section);
      open();
      requestAnimationFrame(() => workspace.focus({ preventScroll: true }));
    }, 'studio-entry-card');
    card.dataset.collection = section;
    if (cardImages[section]) {
      card.append(collectionImage(cardImages[section]));
    } else {
      const mark = document.createElement('span');
      mark.className = 'studio-card-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = studyMarks[section];
      card.append(mark);
    }
    const text = document.createElement('span');
    text.className = 'studio-card-text';
    const heading = document.createElement('strong');
    heading.textContent = title;
    const detail = document.createElement('span');
    detail.textContent = description;
    text.append(heading, detail);
    card.append(text);
    return card;
  }
  const devotionalTabs = [
    ['home', 'Bhajans'], ['books', 'Songbooks'], ['sp', 'Śrīla Prabhupāda'], ['prayers', 'Prayers'],
  ];
  let prayerReferences;
  function readPrayerReferences() {
    prayerReferences ??= fetch('/studio-prayer-references.json').then(response => {
      if (!response.ok) throw new Error('Prayer references could not be loaded.');
      return response.json();
    }).catch(error => {
      prayerReferences = null;
      throw error;
    });
    return prayerReferences;
  }

  function showDevotionalLibrary(tab = 'home', selection) {
    select('bhajans');
    const view = showIndex('studio-bhajans', 'Bhajans and Prayers');
    view.classList.add('studio-bhajans');
    const navigation = document.createElement('nav');
    navigation.className = 'studio-collection-nav';
    navigation.setAttribute('aria-label', 'Bhajans and Prayers collections');
    for (const [id, label] of devotionalTabs) {
      const option = button(label, () => showDevotionalLibrary(id), 'soft');
      if (id === tab) option.setAttribute('aria-current', 'page');
      navigation.append(option);
    }
    view.append(navigation);
    if (tab === 'prayers') {
      if (selection) void renderPrayer(view, selection);
      else void renderPrayerList(view);
      return;
    }
    void renderSongCollection(view, tab, selection);
  }

  const songCatalogs = new Map();
  function readSongs(tab) {
    if (!songCatalogs.has(tab)) {
      songCatalogs.set(tab, fetch('/studio-bhajans/' + tab + '.json').then(response => {
        if (!response.ok) throw new Error('Songs could not be loaded.');
        return response.json();
      }).catch(error => {
        songCatalogs.delete(tab);
        throw error;
      }));
    }
    return songCatalogs.get(tab);
  }

  function devotionalStudyBody(article, kind, id, title, reference = title) {
    const heading = document.createElement('div');
    heading.className = 'spiritual-document-heading';
    const label = document.createElement('h3');
    label.textContent = title;
    heading.append(label);
    const body = document.createElement('div');
    body.className = 'studio-devotional-text';
    body.dataset.studioStudyId = id;
    body.dataset.studioStudyKind = kind;
    article.append(heading, body);
    return { body, prepare: () => saPrepareReadingBody(body, kind, id, title, heading, reference) };
  }

  // Songbooks publish glosses inline as semicolon-separated term–meaning pairs.
  const songGlossPair = /^\s*[\p{L}\p{M}’'().]+(?:[- \t]+[\p{L}\p{M}’'().]+){0,7}\s*(?:--?|[–—])\s*[\p{L}(]/u;

  function appendSongbookParagraph(body, paragraph) {
    const lines = paragraph.split('\n');
    let section = [];
    let isGloss = false;

    function appendSection() {
      if (!section.length) return;
      const passage = document.createElement('p');
      passage.textContent = section.join('\n');
      if (isGloss) {
        const block = document.createElement('section');
        block.className = 'studio-song-gloss';
        const heading = document.createElement('h4');
        heading.textContent = 'Word by word';
        block.append(heading, passage);
        body.append(block);
      } else {
        body.append(passage);
      }
      section = [];
    }

    for (const line of lines) {
      const entries = line.split(';').filter(entry => entry.trim());
      const matches = entries.filter(entry => songGlossPair.test(entry)).length;
      const startsWithPair = songGlossPair.test(entries[0] || '');
      const wrap = isGloss && /[-–—]\s*$/.test(section.at(-1) || '');
      const gloss = (startsWithPair || wrap) && matches >= 2 && matches >= entries.length - 1;
      if (gloss !== isGloss) appendSection();
      isGloss = gloss;
      section.push(line);
    }
    appendSection();
  }

  function readSong(view, tab, song) {
    view.append(button('Browse ' + devotionalTabs.find(([id]) => tab === id)[1], () => showDevotionalLibrary(tab), 'soft'));
    const article = document.createElement('article');
    article.className = 'studio-prayer-verse';
    const { body, prepare } = devotionalStudyBody(article, 'bhajan', tab + ':' + song.id, song.title);
    if (song.author) {
      const author = document.createElement('p');
      author.className = 'sub';
      author.textContent = song.author;
      body.append(author);
    }
    for (const paragraph of song.body.split(/\n[ \t]*\n/)) {
      if (tab === 'books') {
        appendSongbookParagraph(body, paragraph);
        continue;
      }
      const passage = document.createElement('p');
      passage.textContent = paragraph;
      body.append(passage);
    }
    prepare();
    if (song.audio.length) {
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.src = song.audio[0][1];
      if (song.audio.length > 1) {
        const recording = document.createElement('select');
        recording.setAttribute('aria-label', 'Recording');
        for (const [label, url] of song.audio) recording.append(new Option(label, url));
        recording.addEventListener('change', () => { audio.src = recording.value; });
        article.append(recording);
      }
      article.append(audio);
    }
    view.append(article);
  }

  async function renderSongCollection(view, tab, selectedId) {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading songs…';
    view.append(status);
    try {
      const catalog = await readSongs(tab);
      if (!view.isConnected) return;
      const allSongs = tab === 'books' ? catalog.flatMap(book => book.chapters.flatMap(chapter => chapter.songs)) : catalog;
      if (selectedId) {
        const song = allSongs.find(entry => entry.id === selectedId);
        if (!song) throw new Error('This song is unavailable.');
        status.remove();
        readSong(view, tab, song);
        return;
      }
      const search = document.createElement('input');
      search.type = 'search';
      search.className = 'studio-song-search';
      search.placeholder = 'Search by title or author';
      search.setAttribute('aria-label', search.placeholder);
      const results = document.createElement('div');
      status.replaceWith(search, results);
      const matches = (song, query) => normalizeSongSearch(song.title + ' ' + song.author).includes(query);
      const list = songs => {
        const items = document.createElement('div');
        items.className = 'studio-song-list';
        for (const song of songs) items.append(button(song.title, () => showDevotionalLibrary(tab, song.id), 'soft'));
        return items;
      };
      const group = (title, contents, open) => {
        const details = document.createElement('details');
        details.className = 'studio-prayer-group';
        details.open = open;
        const summary = document.createElement('summary');
        summary.textContent = title;
        details.append(summary, ...contents);
        return details;
      };
      const update = () => {
        const query = normalizeSongSearch(search.value.trim());
        results.replaceChildren();
        if (tab === 'books') {
          for (const book of catalog) {
            const chapters = [];
            const bookMatches = normalizeSongSearch(book.title).includes(query);
            for (const chapter of book.chapters) {
              const songs = bookMatches || normalizeSongSearch(chapter.title).includes(query) ? chapter.songs : chapter.songs.filter(song => matches(song, query));
              if (songs.length) chapters.push(chapter.title ? group(chapter.title, [list(songs)], Boolean(query)) : list(songs));
            }
            if (chapters.length) results.append(group(book.title, chapters, Boolean(query)));
          }
        } else {
          const songs = allSongs.filter(song => matches(song, query));
          if (songs.length) results.append(list(songs));
        }
        if (!results.childElementCount) results.textContent = 'No matching songs.';
      };
      search.addEventListener('input', update);
      update();
    } catch (error) {
      if (status.isConnected) sbLoadError(status, error, () => showDevotionalLibrary(tab, selectedId));
    }
  }

  function normalizeSongSearch(text) {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }

  function openDevotionalSource(item) {
    if (item.sourceType === 'bhajan') {
      const [tab, id] = (item.documentId || '').split(':');
      if (['home', 'books', 'sp'].includes(tab) && id) showDevotionalLibrary(tab, id);
      return true;
    }
    if (item.sourceType === 'prayer') {
      const [book, range] = (item.documentId || '').split(':');
      if (['bg', 'sb'].includes(book) && range) showDevotionalLibrary('prayers', [book, [range]]);
      return true;
    }
    return false;
  }

  const baseCaptureContext = window.getActiveCaptureContext;
  window.getActiveCaptureContext = function() {
    if (activeBookId === 'studio-bhajans') {
      const range = selectedPassageRange;
      const studyBody = node => (node?.nodeType === 1 ? node : node?.parentElement)?.closest('[data-studio-study-id]');
      const body = studyBody(range?.startContainer);
      if (!body || !workspace.contains(body) || body !== studyBody(range.endContainer)) return null;
      return {
        reference: body.dataset.captureReference,
        verse: {},
        passageOnly: true,
        sourceType: body.dataset.studioStudyKind,
        documentId: body.dataset.studioStudyId,
      };
    }
    return baseCaptureContext();
  };
  const baseViewCapture = window.saViewCaptureInReader;
  window.saViewCaptureInReader = async function(index) {
    const item = saLoadWorkspaceCaptures()[index];
    if (!item || !openDevotionalSource(item)) return baseViewCapture(index);
  };

  function prayerLabel([book, ranges]) {
    return book.toUpperCase() + ' ' + ranges.join(' & ');
  }

  async function renderPrayerList(view) {
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading prayer references…';
    view.append(status);
    try {
      const groups = new Map();
      for (const entry of await readPrayerReferences()) {
        const [book, ranges] = entry;
        const title = book === 'bg' ? 'Bhagavad-gītā' : 'Śrīmad-Bhāgavatam · Canto ' + ranges[0].split('.')[0];
        if (!groups.has(title)) groups.set(title, []);
        groups.get(title).push(entry);
      }
      if (!view.isConnected) return;
      status.remove();
      for (const [title, entries] of groups) {
        const group = document.createElement('details');
        group.className = 'studio-prayer-group';
        const heading = document.createElement('summary');
        heading.textContent = title;
        const list = document.createElement('div');
        list.className = 'studio-prayer-references';
        for (const entry of entries) list.append(button(prayerLabel(entry), () => showDevotionalLibrary('prayers', entry), 'soft'));
        group.append(heading, list);
        view.append(group);
      }
    } catch (error) {
      if (status.isConnected) sbLoadError(status, error, () => showDevotionalLibrary('prayers'));
    }
  }

  async function renderPrayer(view, prayer) {
    const heading = document.createElement('h2');
    heading.textContent = prayerLabel(prayer);
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading verses…';
    view.append(heading, status);
    const [book, ranges] = prayer;
    try {
      const pages = new Map();
      for (const range of ranges) {
        const parts = range.split('.');
        const [start, end = start] = parts.pop().split('-').map(Number);
        const chapter = parts.join('/');
        const doc = await vedabasePage(book, chapter);
        const slugs = vedabaseChildSlugs(doc, book, chapter).filter(slug => {
          const [first, last = first] = slug.split('-').map(Number);
          return first <= end && last >= start;
        });
        if (!slugs.length) throw new Error('Verse references could not be resolved.');
        for (const slug of slugs) pages.set(chapter + '/' + slug, book.toUpperCase() + ' ' + parts.join('.') + '.' + slug);
      }
      const entries = [...pages];
      for (let i = 0; i < entries.length; i += 5) {
        if (!view.isConnected) return;
        const verses = await Promise.all(entries.slice(i, i + 5).map(async ([path, reference]) => {
          const verse = vedabaseVerse(await vedabasePage(book, path));
          if (!verse.transliteration && !verse.devanagari && !verse.translation) throw new Error('A verse could not be read.');
          return { ...verse, reference, path };
        }));
        if (!view.isConnected) return;
        for (const verse of verses) {
          const article = document.createElement('article');
          article.className = 'studio-prayer-verse';
          const id = book + ':' + verse.path.replaceAll('/', '.');
          const { body, prepare } = devotionalStudyBody(article, 'prayer', id, verse.reference);
          for (const [field, className] of [['devanagari','bg-scripture'], ['transliteration','bg-scripture'], ['synonyms',''], ['translation',''], ['purport','']]) {
            for (const text of [verse[field]].flat().filter(Boolean)) {
              const passage = document.createElement('p');
              passage.className = 'bg-content ' + className;
              passage.textContent = text;
              body.append(passage);
            }
          }
          prepare();
          status.before(article);
        }
      }
      status.remove();
    } catch (error) {
      if (status.isConnected) sbLoadError(status, error, () => showDevotionalLibrary('prayers', prayer));
    }
  }

  landing.querySelector('.studio-entry-grid').append(
    entry('Śrīla Prabhupāda', 'Books, lectures, letters, and transcripts', 'prabhupada', showAuthor),
    entry('Spiritual Master', 'Browse teachings by year or upload your own files', 'spiritual', showSpiritual),
    entry('Bhajans and Prayers', 'Devotional songs and prayers', 'bhajans', () => showDevotionalLibrary()),
    entry('Others', 'Browse additional author collections', 'authors', () => {
      const view = showIndex('studio-authors', 'Others');
      const message = document.createElement('p');
      message.textContent = 'No additional authors have been added yet.';
      view.append(message);
    }),
  );
  landing.querySelector('.studio-themes-entry').append(
    entry('Ślokas', 'Browse verses by book and canto', 'sloka-mala', showMala),
    entry('Themes', 'Thematic study', 'themes', showThemes),
    entry('My Presentations', 'Open your presentations workspace', 'presentations', showPresentations),
    entry('Quotes', 'Read and copy the passages you’ve saved', 'quotes', () => showQuotes()),
    entry('Favorites', 'Return to your favorite quotes', 'favorites', () => showQuotes(true)),
  );
  landing.querySelector('.studio-themes-entry').append(entry('Open a random verse', 'Discover a verse from the Bhagavad-gītā', 'random', () => {
    const verse = bgData[Math.floor(Math.random() * bgData.length)];
    goBgReference(verse.reference);
  }));
  const credits = document.createElement('details');
  credits.className = 'studio-photo-credits';
  credits.innerHTML = `<summary>Photo credits</summary><ul>
    <li><a href="https://commons.wikimedia.org/wiki/File:Prabhupada_Germany_Studio.jpg">Harmonium photograph</a> by Christian Jansen, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>, resized.</li>
    <li><a href="https://commons.wikimedia.org/wiki/File:SP_in_a_lecture_in_front_of_Rupa_Goswami_samadhi.jpg">Lecture photograph</a> via Vrindavan Chandrodaya Mandir, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, resized.</li>
    <li><a href="https://commons.wikimedia.org/wiki/File:Prabhupadai-handwrite.jpg">Handwriting</a> uploaded by Wikidas, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>.</li>
    <li><a href="https://commons.wikimedia.org/wiki/File:Prabupada_books.jpg">Book photograph</a> by Aavindraa, CC0, resized.</li>
  </ul>`;
  document.querySelector(`#siteMenu button[onclick="openInfoPanel('about')"]`)?.addEventListener('click', () => {
    document.getElementById('siteInfoBody')?.append(credits);
  });
  shell.prepend(landing);

  const login = document.createElement('main');
  login.className = 'studio-login';
  login.setAttribute('aria-labelledby', 'studio-login-title');
  login.innerHTML = `
    <header class="studio-login-intro">
      <p class="studio-login-welcome">Welcome to</p>
      <h1 id="studio-login-title">Śāstra Adhyayan</h1>
      <p class="studio-login-tagline">A sacred space for studying scriptures.</p>
    </header>
      <form class="studio-login-form">
        <label for="studio-login-email">Email address</label>
        <input id="studio-login-email" type="email" autocomplete="username" required>
        <label for="studio-login-password">Password</label>
        <input id="studio-login-password" type="password" autocomplete="current-password" required>
        <button type="submit" disabled>Sign in</button>
        <button type="button" class="studio-forgot-password" disabled>Forgot password?</button>
        <p class="studio-login-status" role="status" aria-live="polite">Checking your session…</p>
      </form>
    <img class="studio-login-background" src="/studio-images/prabhupada-reading-retouched.webp" width="1354" height="1161"
      alt="Śrīla Prabhupāda reading Śrīmad-Bhāgavatam at a desk with his books">`;
  shell.before(login);
  const form = login.querySelector('form');
  const email = login.querySelector('input[type="email"]');
  const password = login.querySelector('input[type="password"]');
  const submit = login.querySelector('[type="submit"]');
  const status = login.querySelector('[role="status"]');
  const forgot = login.querySelector('.studio-forgot-password');
  const root = document.documentElement;
  const siteMenu = document.getElementById('siteMenu');
  const accountAction = siteMenu?.querySelector(`button[onclick="openInfoPanel('login')"]`);
  let auth;
  let signedIn = false;
  let recovering = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';

  function updateSession(session) {
    const wasSignedIn = signedIn;
    signedIn = Boolean(session?.user) && !recovering;
    root.toggleAttribute('data-studio-locked', !signedIn);
    if (accountAction) accountAction.textContent = signedIn ? 'Logout' : 'Login';
    if (!signedIn && wasSignedIn) {
      if (siteMenu && !siteMenu.hidden) toggleSiteMenu();
      saShowWelcome();
      form.reset();
      email.focus({preventScroll:true});
    }
    if (signedIn) {
      password.value = '';
      if (!wasSignedIn) {
        const heading = landing.querySelector('h2');
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
    }
    email.required = !recovering;
    email.hidden = recovering;
    email.labels[0].hidden = recovering;
    password.labels[0].textContent = recovering ? 'New password' : 'Password';
    password.autocomplete = recovering ? 'new-password' : 'current-password';
    submit.textContent = recovering ? 'Save new password' : 'Sign in';
    forgot.hidden = recovering;
    forgot.disabled = false;
    status.textContent = recovering ? 'Enter a new password for your account.' : '';
    submit.disabled = false;
  }

  if (accountAction) accountAction.onclick = async () => {
    if (!signedIn || accountAction.disabled) return;
    accountAction.disabled = true;
    try {
      const { error } = await auth.signOut({ scope:'local' });
      if (error) throw error;
      if (signedIn) updateSession(null);
    } catch (error) {
      alert(error.message || 'Could not log out. Please try again.');
    } finally {
      accountAction.disabled = false;
    }
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!auth || signedIn || submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Signing in…';
    try {
      if (recovering) {
        const { error } = await auth.updateUser({ password:password.value });
        if (error) throw error;
        recovering = false;
        const { data } = await auth.getSession();
        updateSession(data.session);
        return;
      }
      const { data, error } = await auth.signInWithPassword({ email:email.value.trim(), password:password.value });
      if (error) throw error;
      updateSession(data.session);
    } catch (error) {
      status.textContent = error.message || 'Sign-in failed. Please try again.';
    } finally {
      submit.disabled = false;
    }
  });

  forgot.addEventListener('click', async () => {
    if (!email.reportValidity()) return;
    forgot.disabled = true;
    status.textContent = 'Sending password reset email…';
    try {
      const { error } = await auth.resetPasswordForEmail(email.value.trim(), { redirectTo:location.origin + location.pathname });
      if (error) throw error;
      status.textContent = 'If this email belongs to an approved account, a reset link has been sent.';
    } catch (error) {
      status.textContent = error.message || 'Could not send the password reset email.';
    } finally {
      forgot.disabled = false;
    }
  });

  function connectAuth() {
    auth = window.saSupabase?.auth;
    if (!auth) {
      status.textContent = 'Sign-in is temporarily unavailable. Refresh to try again.';
      return;
    }
    auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') recovering = true;
      if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) recovering = false;
      if (['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'TOKEN_REFRESHED', 'PASSWORD_RECOVERY'].includes(event)) updateSession(session);
    });
    auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (!data.session) recovering = false;
      updateSession(data.session);
    }).catch(() => {
      status.textContent = 'Could not check your session. You can still sign in.';
      forgot.disabled = false;
      submit.disabled = false;
    });
  }
  if (window.saSupabase) connectAuth();
  else if (document.readyState === 'complete') connectAuth();
  else window.addEventListener('DOMContentLoaded', connectAuth, { once:true });
  workspace.tabIndex = -1;

  const contents = document.createElement('details');
  contents.className = 'studio-contents';
  const label = document.createElement('summary');
  label.textContent = 'Book contents';
  const body = document.createElement('div');
  body.className = 'studio-contents-items';
  contents.append(label, body);
  let renderedBook;

  function contentsItem(source) {
    const number = source.textContent.trim().replace(/^[＋+−]\s*/, '');
    const title = source.dataset.tooltip;
    const expandable = source.matches('summary,[aria-expanded]');
    const item = button(number, () => {
      if (!expandable) contents.open = false;
      source.click();
      refreshContents();
    }, 'studio-contents-item');
    if (title && title !== number) {
      const name = document.createElement('strong');
      name.textContent = title;
      item.append(name);
    }
    if (source.matches('.active,[aria-current="page"]')) item.setAttribute('aria-current', 'page');
    return item;
  }

  function contentsRows(panel) {
    if (renderedBook === 'bg') {
      return [...panel.querySelectorAll('.bg-front-row,.bg-chapter-row')].map(source => {
        if (!source.matches('.bg-chapter-row')) return contentsItem(source);
        const chapter = document.createElement('details');
        chapter.className = 'studio-chapter';
        chapter.setAttribute('name', 'studio-gita-chapters');
        const heading = document.createElement('summary');
        const number = document.createElement('span');
        number.textContent = source.querySelector('strong').textContent;
        const name = document.createElement('strong');
        name.textContent = source.dataset.tooltip || number.textContent;
        heading.append(number, name);
        const verses = document.createElement('div');
        verses.className = 'studio-chapter-verses';
        const read = button('Read chapter in order', () => {
          contents.open = false;
          const chapterNumber = Number(number.textContent.match(/\d+/)?.[0]);
          if (!chapterNumber) return;
          goBgChapter(chapterNumber);
          requestAnimationFrame(() => workspace.querySelector('.sa-advanced-toggle')?.click());
        }, 'soft studio-read-chapter');
        chapter.append(heading, read, verses);
        chapter.addEventListener('toggle', () => {
          if (chapter.open && !verses.childElementCount) {
            verses.append(...[...source.nextElementSibling.querySelectorAll('button')].map(contentsItem));
          }
        });
        return chapter;
      });
    }
    return [...panel.querySelectorAll('button,summary')].filter(source => {
      if (source.matches('.sa-drag-handle') || source.closest('.book-order-controls')) return false;
      for (let node = source; node && node !== panel; node = node.parentElement) {
        if (node.hidden) return false;
        if (node.parentElement?.matches('details:not([open])') && !node.matches('summary')) return false;
      }
      return !!source.textContent.trim();
    }).map(contentsItem);
  }

  function updateAuthorBreadcrumb() {
    if (shell.dataset.studioSection !== 'prabhupada') return;
    for (const trail of workspace.querySelectorAll('.breadcrumb, .bg-breadcrumb, .sa-sb-crumb')) {
      const libraryLink = trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="library"]');
      if (libraryLink) {
        const separator = libraryLink.nextSibling;
        libraryLink.remove();
        if (separator?.nodeType === Node.TEXT_NODE && /^\s*\/\s*$/.test(separator.textContent)) separator.remove();
      }
      const author = trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="author"]');
      if (author) author.onclick = showAuthor;
    }
  }

  function refreshContents() {
    const welcome = document.body.classList.contains('sa-home-active');
    shell.classList.toggle('studio-at-home', welcome);
    if (welcome && selected !== 'home') select('home');
    const id = activeBookId;
    if (id === 'letters' || id === 'transcripts' || id === 'spiritual') select(id);
    const panel = id && document.getElementById('book-' + id);
    updateAuthorBreadcrumb();
    shell.classList.toggle('studio-book-context', Boolean(panel) && !welcome);
    if (renderedBook !== id) organization.open = false;
    if (!panel || welcome || document.querySelector('.shell.theme-fullscreen')) {
      contents.remove();
      if (chapterPanel && organization.parentElement !== sidebar) sidebar.append(organization);
      renderedBook = null;
      return;
    }
    if (renderedBook !== id) {
      renderedBook = id;
      if (selected !== 'sloka-mala') select('books');
      contents.open = true;
    }
    for (const restored of workspace.querySelectorAll('.studio-contents')) {
      if (restored !== contents) restored.remove();
    }
    for (const restored of workspace.querySelectorAll('.studio-organization')) {
      if (restored !== organization) restored.remove();
    }
    const authorView = shell.dataset.studioSection === 'prabhupada';
    if (authorView && contents.parentElement !== workspace) workspace.prepend(contents);
    if (!authorView && contents.parentElement !== sidebar) sidebar.insertBefore(contents, organization.isConnected ? organization : null);
    if (authorView && chapterPanel && organization.parentElement !== workspace) workspace.prepend(organization);
    if (!authorView && chapterPanel && organization.parentElement !== sidebar) sidebar.append(organization);
    body.classList.toggle('studio-chapter-index', id === 'bg');
    body.replaceChildren(...contentsRows(panel));
  }

  const observer = new MutationObserver(records => {
    if (records.some(record => !contents.contains(record.target))) refreshContents();
  });
  observer.observe(library, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden','open','aria-expanded'] });
  observer.observe(workspace, { childList:true, subtree:true });
  observer.observe(document.body, { attributes:true, attributeFilter:['class'] });
  const uploads = document.querySelector('.spiritual-upload-tools');
  if (uploads) {
    const cloneHost = document.createElement('div');
    cloneHost.className = 'studio-upload';
    const uploadFiles = button('Upload files', () => saChooseSpiritualUpload('spiritualFilePicker'), 'soft');
    const uploadFolders = button('Upload folders', () => saChooseSpiritualUpload('spiritualFolderPicker'), 'soft');
    cloneHost.append(uploadFiles,uploadFolders);
    new MutationObserver(() => {
      const yearWorkspace = workspace.querySelector('.spiritual-year-workspace');
      if (yearWorkspace && !cloneHost.isConnected) yearWorkspace.prepend(cloneHost);
    }).observe(workspace, {childList:true,subtree:true});
  }
  select('home');
  refreshContents();
})();
