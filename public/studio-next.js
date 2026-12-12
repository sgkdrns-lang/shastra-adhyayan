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
  if (modern) {
    sidebar.hidden = true;
    sidebar.setAttribute('aria-hidden', 'true');
  } else {
    library.after(links);
  }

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
  let randomStudyActive = false;
  const select = (id) => {
    selected = id;
    const section = ['home', 'spiritual', 'themes', 'presentations', 'sloka-mala', 'quotes', 'favorites', 'analogies', 'random', 'authors', 'bhajans'].includes(id) ? id : 'prabhupada';
    if (section !== 'random') randomStudyActive = false;
    shell.dataset.studioSection = section;
    for (const item of links.querySelectorAll('[data-studio-section]')) {
      if (modern) {
        item.parentElement.hidden = item.dataset.studioSection !== section;
        if (section === 'themes' && item.dataset.studioSection === section) item.parentElement.open = true;
      }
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

  function showStudyHome() {
    randomStudyActive = false;
    saShowWelcome();
    requestAnimationFrame(() => landing.querySelector('.studio-themes-entry')?.scrollIntoView({ block: 'start' }));
  }
  window.saShowStudyHome = showStudyHome;

  function showIndex(id, title) {
    randomStudyActive = false;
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

  function studioBreadcrumb(title, parents = []) {
    const trail = document.createElement('nav');
    trail.className = 'breadcrumb studio-author-crumb';
    trail.setAttribute('aria-label', 'Collection breadcrumb');
    for (const [name, action] of [['Home', () => saShowWelcome()], ...parents]) {
      trail.append(button(name, action, 'studio-crumb-button'), ' / ');
    }
    const current = document.createElement('span');
    current.setAttribute('aria-current', 'page');
    current.textContent = title;
    trail.append(current);
    return trail;
  }

  function showAuthor() {
    select('prabhupada');
    const view = showIndex('studio-author', 'Śrīla Prabhupāda');
    view.prepend(studioBreadcrumb('Śrīla Prabhupāda'));
    const grid = document.createElement('div');
    grid.className = 'studio-author-grid';
    const collections = [['books', 'Books', 'prabhupada-books.webp'], ['classes', 'Lectures', 'prabhupada-lecture.webp'],
      ['letters', 'Letters', 'prabhupada-writing.webp'], ['transcripts', 'Transcripts', 'study-notebook.webp'],
      ['others', 'Others', 'author-books.webp']];
    for (const [id, title, image] of collections) {
      const source = library.querySelector(`#authorTree > [data-library-order="${id}"]`);
      const trigger = source?.matches('button') ? source : source?.querySelector('button');
      const card = button(title, id === 'books' ? showBooks : id === 'others' ? showOthers : ['letters', 'transcripts'].includes(id) ? () => showArchiveChoices(id, title) : () => trigger?.click(), 'studio-entry-card studio-author-card');
      const label = document.createElement('strong');
      label.textContent = title;
      card.replaceChildren(collectionImage(image), label);
      grid.append(card);
    }
    view.append(grid);
  }

  function showArchiveChoices(id, title) {
    const view = showIndex('studio-' + id, title);
    view.prepend(studioBreadcrumb(title, [['Śrīla Prabhupāda', showAuthor]]));
    const grid = document.createElement('div');
    grid.className = 'studio-theme-grid';
    grid.append(
      entry('By Year', 'Browse the archive by year', id, () => saOpenScriptureArchive(id)),
      entry('By Topic', 'Browse the archive by topic', id, () => {
        const topic = showIndex('studio-' + id, title + ' by Topic');
        topic.prepend(studioBreadcrumb('By Topic', [['Śrīla Prabhupāda', showAuthor], [title, () => showArchiveChoices(id, title)]]));
        const message = document.createElement('p');
        message.textContent = 'No topics have been added yet.';
        topic.append(message);
      }),
    );
    view.append(grid);
  }

  function showBooks() {
    select('prabhupada');
    const view = showIndex('studio-books', 'Books');
    view.prepend(studioBreadcrumb('Books', [['Śrīla Prabhupāda', showAuthor]]));
    const grid = document.createElement('div');
    grid.className = 'studio-book-grid';
    for (const book of books()) {
      const card = button(book.title, () => activateBook(book.id), 'studio-book-card');
      const cover = document.createElement('span');
      cover.className = 'studio-book-art';
      const image = document.createElement('img');
      image.src = '/studio-covers/' + book.id + '.jpg';
      image.width = 320;
      image.height = 508;
      image.alt = '';
      image.loading = 'lazy';
      cover.append(image);
      const title = document.createElement('strong');
      title.textContent = book.title;
      card.replaceChildren(cover, title);
      grid.append(card);
    }
    view.append(grid);
  }

  let themeQuery = '';
  function showThemes() {
    select('themes');
    const view = showIndex('studio-themes', 'Themes');
    view.prepend(studioBreadcrumb('Themes', [['Study', showStudyHome]]));
    const controls = document.createElement('div');
    controls.className = 'studio-theme-controls';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'studio-theme-search';
    search.placeholder = 'Search themes…';
    search.setAttribute('aria-label', 'Search themes');
    search.value = themeQuery;
    const add = button('Add theme', () => {
      const name = prompt('Theme name');
      if (name && saCreateThemeNode(name)) showThemes();
    }, 'soft studio-add-theme');
    controls.append(search, add, button('Quotes', () => showQuotes(), 'soft studio-add-theme'));

    const grid = document.createElement('div');
    grid.className = 'studio-theme-grid';

    const makeThemeActions = (node) => {
      const menu = document.createElement('details');
      menu.className = 'sa-theme-menu studio-theme-node-menu';
      const trigger = document.createElement('summary');
      trigger.textContent = '⋮';
      trigger.setAttribute('aria-label', 'Manage ' + node.name);
      const pop = document.createElement('div');
      pop.className = 'sa-theme-menu-pop';
      pop.append(
        button('Open Theme', () => { menu.open = false; saOpenThemeWorkspace(node.id); }),
        button('Add Sub-theme', () => { menu.open = false; saThemeAdd(node.id); showThemes(); }),
        button('Edit Name', () => { menu.open = false; saRenameCategory(node.id); showThemes(); }),
        button('Delete', () => { menu.open = false; saDeleteCategory(node.id); showThemes(); }, 'sa-theme-delete-action')
      );
      menu.append(trigger, pop);
      return menu;
    };

    const renderThemeCards = () => {
      grid.innerHTML = '';
      const q = normalizeSearchText(themeQuery);
      const matchesNode = node => normalizeSearchText(node.name).includes(q) || (node.children || []).some(matchesNode);
      for (const theme of saThemeHierarchy) {
        if (q && !matchesNode(theme)) continue;
        const group = document.createElement('section');
        group.className = 'studio-theme-group';
        const head = document.createElement('div');
        head.className = 'studio-theme-group-head';
        head.append(button(theme.name, () => saOpenThemeWorkspace(theme.id), 'studio-theme-title'), makeThemeActions(theme));
        group.append(head);
        const appendChildren = (children, depth = 1) => {
          for (const child of children || []) {
            if (q && !matchesNode(child)) continue;
            const row = document.createElement('div');
            row.className = 'studio-theme-item-row';
            row.style.paddingInlineStart = ((depth - 1) * 12) + 'px';
            row.append(button(child.name, () => saOpenThemeWorkspace(child.id), 'studio-theme-item'), makeThemeActions(child));
            group.append(row);
            appendChildren(child.children, depth + 1);
          }
        };
        appendChildren(theme.children, 1);
        grid.append(group);
      }
      if (!grid.children.length) {
        const empty = document.createElement('p');
        empty.textContent = q ? 'No matching themes found.' : 'No themes created yet.';
        grid.append(empty);
      }
    };
    search.addEventListener('input', () => { themeQuery = search.value; renderThemeCards(); });
    renderThemeCards();
    view.append(controls, grid);
  }
  window.saShowThemesIndex = showThemes;

  function showOthers() {
    const view = showIndex('studio-others', 'Others');
    view.prepend(studioBreadcrumb('Others', [['Śrīla Prabhupāda', showAuthor]]));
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
    const brand = document.querySelector('.top .brand-logo');
    const wordmark = brand.querySelector('img');
    wordmark.alt = 'Śāstra Adhyayan';
    const tagline = document.createElement('span');
    tagline.className = 'studio-brand-tagline';
    tagline.textContent = 'The sacred place for study of scriptures.';
    brand.append(tagline);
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
    const view = showIndex('studio-mala', modern ? 'Ślokas' : 'Śloka Mala');
    view.prepend(studioBreadcrumb(modern ? 'Ślokas' : 'Śloka Mala', [['Study', showStudyHome]]));
    malaGrid(view, malaChoices);
  }

  async function showRatnamala(first, last) {
    select('sloka-mala');
    const view = showIndex('studio-mala', 'Ratnamala · Cantos ' + first + '–' + last);
    view.prepend(studioBreadcrumb('Ratnamala · Cantos ' + first + '–' + last, [['Study', showStudyHome], [modern ? 'Ślokas' : 'Śloka Mala', showMala]]));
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
    view.prepend(studioBreadcrumb('Tatva Mala', [['Study', showStudyHome], [modern ? 'Ślokas' : 'Śloka Mala', showMala]]));
    const message = document.createElement('p');
    message.textContent = 'No verses have been added to Tatva Mala yet.';
    view.append(message, button(modern ? 'Back to Ślokas' : 'Back to Śloka Mala', showMala, 'soft'));
  }

  if (modern) {
    addSection('spiritual', 'Spiritual Master', list => sectionLink(list, 'Browse teachings', 'spiritual', showSpiritual));
  }
  addSection('themes', 'Themes', list => {
    if (modern) sectionLink(list, 'Browse themes', 'themes', showThemes);
    list.append(themes);
  });
  addSection('sloka-mala', modern ? 'Ślokas' : 'Śloka Mala', list => {
    sectionLink(list, 'All collections', 'sloka-mala', showMala);
    for (const [name, open] of malaChoices) sectionLink(list, name, 'sloka-mala', open);
  });
  addSection('quotes', 'Quotes', list => sectionLink(list, 'Saved quotes', 'quotes', () => showQuotes()));
  function showPresentations() {
    select('presentations');
    const view = showIndex('studio-presentations', 'My Presentations');
    view.prepend(studioBreadcrumb('My Presentations', [['Study', showStudyHome]]));
    const info = document.createElement('p');
    info.textContent = 'No presentations yet.';
    view.append(info);
  }
  addSection('presentations', 'Presentations', list => sectionLink(list, 'My presentations', 'presentations', showPresentations));
  addSection('favorites', 'Favorites', list => sectionLink(list, 'Favorite quotes', 'favorites', () => showQuotes(true)));
  addSection('analogies', 'Analogies', list => sectionLink(list, 'Saved analogies', 'analogies', showAnalogies));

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
    if (quote.html) passage.innerHTML = quote.html;
    else passage.textContent = quote.quote;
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
    view.prepend(studioBreadcrumb(favorites ? 'Favorites' : 'Quotes', [['Study', showStudyHome]]));
    const quotes = savedQuotes().filter(quote => favorites ? quote.favorite : !quote.favoriteOnly);
    const kind = favorites ? 'favorite' : 'quote';
    view.append(button('Add ' + kind, () => saOpenEditor('', null, null, {
      heading: 'Add ' + kind,
      onSave(html) {
        const quote = new DOMParser().parseFromString(html, 'text/html').body.textContent;
        if (!quote.trim()) return;
        const item = { id: crypto.randomUUID(), title: '', quote, html, source: '', favorite: favorites, favoriteOnly: favorites };
        localStorage.setItem(quoteKey, JSON.stringify([item, ...savedQuotes()]));
        showQuotes(favorites);
      },
    }), 'soft'));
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
      card.append(button('Edit', () => {
        saOpenEditor('quote', null, card.querySelector('blockquote'), {
          html: quote.html ?? esc(quote.quote).replaceAll('\n', '<br>'),
          onSave(html) {
            const title = quote.title || '';
            const plain = new DOMParser().parseFromString(html, 'text/html').body.textContent;
            localStorage.setItem(quoteKey, JSON.stringify(savedQuotes().map(item =>
              item.id === quote.id ? {...item, title, html, quote: plain} : item)));
            showQuotes(favorites);
          },
        });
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

  const analogyKey = 'saStudioAnalogiesV1';
  function savedAnalogies() {
    try {
      const records = JSON.parse(localStorage.getItem(analogyKey));
      return Array.isArray(records) ? records : [];
    } catch { return []; }
  }

  function showAnalogies() {
    select('analogies');
    const view = showIndex('studio-analogies', 'Analogies');
    view.prepend(studioBreadcrumb('Analogies', [['Study', showStudyHome]]));
    const items = savedAnalogies();
    view.append(button('Add analogy', () => saOpenEditor('', null, null, {
      heading: 'Add analogy',
      onSave(html) {
        const text = new DOMParser().parseFromString(html, 'text/html').body.textContent;
        if (!text.trim()) return;
        const item = { id: crypto.randomUUID(), text, html };
        localStorage.setItem(analogyKey, JSON.stringify([item, ...savedAnalogies()]));
        showAnalogies();
      },
    }), 'soft'));
    if (!items.length) {
      const note = document.createElement('p');
      note.textContent = 'No analogies added yet. Click Add analogy to record a scriptural analogy.';
      view.append(note);
    }
    const cards = document.createElement('div');
    cards.className = 'studio-quote-grid';
    for (const item of items) {
      const card = document.createElement('figure');
      card.className = 'studio-quote';
      const passage = document.createElement('blockquote');
      if (item.html) passage.innerHTML = item.html;
      else passage.textContent = item.text || '';
      const copy = button('Copy analogy', async () => {
        const text = item.text || new DOMParser().parseFromString(item.html || '', 'text/html').body.textContent;
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = 'Copied';
        } catch {
          window.prompt('Copy this analogy', text);
        }
      }, 'soft');
      card.append(passage, copy);
      card.append(button('Edit', () => {
        saOpenEditor('analogy', null, passage, {
          html: item.html ?? esc(item.text || '').replaceAll('\n', '<br>'),
          onSave(html) {
            const plain = new DOMParser().parseFromString(html, 'text/html').body.textContent;
            localStorage.setItem(analogyKey, JSON.stringify(savedAnalogies().map(entry =>
              entry.id === item.id ? { ...entry, html, text: plain } : entry)));
            showAnalogies();
          },
        });
      }, 'soft'));
      card.append(button('Remove analogy', () => {
        if (!confirm('Remove this analogy?')) return;
        localStorage.setItem(analogyKey, JSON.stringify(savedAnalogies().filter(entry => entry.id !== item.id)));
        showAnalogies();
      }, 'soft'));
      cards.append(card);
    }
    view.append(cards);
  }
  window.saShowAnalogies = showAnalogies;

  const selectionTools = document.getElementById('selectionAction');
  function saveSelectedQuote(favorite = false) {
    if (!selectedPassageRange?.startContainer?.isConnected) return;
    const quote = (window.getSelection()?.toString().trim() || selectedPassageRange.toString().trim());
    const context = getActiveCaptureContext();
    const source = context?.reference;
    if (!source || !quote) return;
    const title = modern ? '' : prompt('Quote title (optional)', '');
    if (title === null) return;
    try {
      const quotes = savedQuotes();
      const existing = quotes.find(item => item.quote === quote && item.source === source && item.documentId === context.documentId);
      if (existing) {
        existing.favorite ||= favorite;
        if (!favorite) existing.favoriteOnly = false;
      } else {
        quotes.unshift({ id: crypto.randomUUID(), title, quote, source, favorite, favoriteOnly: favorite,
          documentId: context.documentId, sourceType: context.sourceType });
      }
      localStorage.setItem(quoteKey, JSON.stringify(quotes));
      selectionTools.classList.remove('show');
      window.getSelection()?.removeAllRanges();
      quoteNotice.textContent = favorite ? 'Added to Favorites.' : 'Quote saved to Quotes.';
      quoteNotice.hidden = false;
      clearTimeout(quoteNoticeTimer);
      quoteNoticeTimer = setTimeout(() => { quoteNotice.hidden = true; }, 3500);
    } catch {
      alert('The quote could not be saved in this browser.');
    }
  }
  const saveQuote = button('Save quote', () => saveSelectedQuote(), 'studio-save-quote');
  const saveFavorite = button('Favorite', () => saveSelectedQuote(true), 'studio-save-quote');
  saveFavorite.addEventListener('pointerdown', event => event.preventDefault());
  if (modern) selectionTools?.append(saveFavorite);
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

  function makeEditorMovable(panel, handle) {
    panel.setAttribute('aria-modal', 'false');
    let drag;
    const place = (left, top) => {
      panel.style.left = Math.max(0, Math.min(left, innerWidth - panel.offsetWidth)) + 'px';
      panel.style.top = Math.max(0, Math.min(top, innerHeight - panel.offsetHeight)) + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    };
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button, .sa-editor-resize')) return;
      const {left, top} = panel.getBoundingClientRect();
      drag = { id: event.pointerId, x: event.clientX - left, y: event.clientY - top };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
      if (drag?.id === event.pointerId) place(event.clientX - drag.x, event.clientY - drag.y);
    });
    handle.addEventListener('lostpointercapture', () => { drag = null; });
    window.addEventListener('resize', () => {
      if (panel.style.left && panel.getClientRects().length) {
        const {left, top} = panel.getBoundingClientRect();
        place(left, top);
      }
    });
  }

  const editorBackdrop = document.getElementById('saEditorBackdrop');
  const editorPanel = editorBackdrop.querySelector('.sa-editor');
  editorBackdrop.setAttribute('aria-modal', 'false');
  makeEditorMovable(editorPanel, editorPanel.querySelector('.sa-editor-head'));
  const sectionDialogObserver = new MutationObserver(() => {
    const panel = document.querySelector('#saChapterOrganisationDialog .sa-organisation-modal');
    if (!panel) return;
    makeEditorMovable(panel, panel.querySelector('.modalhead'));
    sectionDialogObserver.disconnect();
  });
  sectionDialogObserver.observe(document.body, {childList: true});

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
  const studyMarks = { 'sloka-mala':'✦', themes:'≡', presentations:'▣', quotes:'“', favorites:'♡', analogies:'≈', random:'↝' };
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
    view.prepend(studioBreadcrumb('Bhajans and Prayers'));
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
    if (body.querySelector('.studio-song-gloss')) {
      const reading = document.createElement('select');
      reading.setAttribute('aria-label', 'Bhajan reading format');
      reading.append(new Option('Stanzas with available word by word and translation', ''), new Option('Stanzas with translation', 'translation'));
      reading.addEventListener('change', () => { body.dataset.songDisplay = reading.value; });
      article.prepend(reading);
    }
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

  const prayerStudyVerses = new WeakMap();
  const baseCaptureContext = window.getActiveCaptureContext;
  window.getActiveCaptureContext = function() {
    if (activeBookId === 'studio-bhajans') {
      const range = selectedPassageRange;
      const studyBody = node => (node?.nodeType === 1 ? node : node?.parentElement)?.closest('[data-studio-study-id]');
      const body = studyBody(range?.startContainer);
      if (!body || !workspace.contains(body) || body !== studyBody(range.endContainer)) return null;
      return {
        reference: body.dataset.captureReference,
        verse: prayerStudyVerses.get(body) || {},
        passageOnly: !prayerStudyVerses.has(body),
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
    view.classList.add('studio-prayer-reading');
    view.setAttribute('data-translation', '');
    const format = document.createElement('select');
    format.setAttribute('aria-label', 'Prayer reading format');
    format.append(new Option('Śloka with translation', 'translation'), new Option('Śloka only', 'verse'));
    format.addEventListener('change', () => view.toggleAttribute('data-translation', format.value === 'translation'));
    view.append(heading, format, status);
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
          prayerStudyVerses.set(body, verse);
          for (const [field, className] of [['devanagari','bg-scripture'], ['transliteration','bg-scripture'], ['translation','']]) {
            for (const text of [verse[field]].flat().filter(Boolean)) {
              const passage = document.createElement('p');
              passage.className = 'bg-content ' + className;
              passage.textContent = text;
              if (field === 'translation') passage.dataset.prayerTranslation = '';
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
      view.prepend(studioBreadcrumb('Others'));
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
    entry('Analogies', 'Collect and study scriptural analogies', 'analogies', showAnalogies),
  );
  landing.querySelector('.studio-themes-entry').append(entry('Open a random verse', 'Discover a verse from the Bhagavad-gītā', 'random', () => {
    const verse = bgData[Math.floor(Math.random() * bgData.length)];
    goBgReference(verse.reference);
    randomStudyActive = true;
    select('random');
    refreshContents();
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
      <dialog id="studio-login-dialog" class="studio-login-dialog" aria-label="Log in">
      <form class="studio-login-form">
        <button type="button" class="studio-login-close" aria-label="Close login">×</button>
        <label for="studio-login-email">Email address</label>
        <input id="studio-login-email" type="email" autocomplete="username" required>
        <label for="studio-login-password">Password</label>
        <input id="studio-login-password" type="password" autocomplete="current-password" required>
        <button type="submit" disabled>Sign in</button>
        <button type="button" class="studio-forgot-password" disabled>Forgot password?</button>
        <p class="studio-login-status" role="status" aria-live="polite">Checking your session…</p>
      </form>
      </dialog>
    <img class="studio-login-background" src="/studio-images/prabhupada-reading-retouched.webp" width="1354" height="1161"
      alt="Śrīla Prabhupāda reading Śrīmad-Bhāgavatam at a desk with his books">`;
  shell.before(login);
  const form = login.querySelector('form');
  const loginDialog = login.querySelector('dialog');
  const openLogin = () => { if (!loginDialog.open) loginDialog.showModal(); };
  const loginButton = button('Log in', openLogin, 'studio-login-open');
  loginButton.setAttribute('aria-haspopup', 'dialog');
  loginButton.setAttribute('aria-controls', loginDialog.id);
  document.querySelector('.top').append(loginButton);
  login.querySelector('.studio-login-close').addEventListener('click', () => loginDialog.close());
  const email = login.querySelector('input[type="email"]');
  const password = login.querySelector('input[type="password"]');
  const submit = login.querySelector('[type="submit"]');
  const status = login.querySelector('[role="status"]');
  const forgot = login.querySelector('.studio-forgot-password');
  loginButton.addEventListener('click', () => email.focus());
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
      loginButton.focus({preventScroll:true});
    }
    if (recovering) openLogin();
    if (signedIn) {
      if (loginDialog.open) loginDialog.close();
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
    const authorView = shell.dataset.studioSection === 'prabhupada';
    if (renderedBook === 'bg') {
      return [...panel.querySelectorAll('.bg-front-row,.bg-chapter-row')].map(source => {
        if (!source.matches('.bg-chapter-row')) return contentsItem(source);
        const label = source.querySelector('strong').textContent;
        const number = Number(label.match(/\d+/)?.[0]);
        const chapter = button(label, () => saBgShowChapterOverview(number), 'studio-contents-item studio-read-chapter');
        const name = document.createElement('strong');
        name.textContent = source.dataset.tooltip || label;
        chapter.append(name);
        return chapter;
      });
    }
    if (authorView && renderedBook === 'sb') {
      return [...panel.querySelectorAll('.imported-canto-row')].map(source => {
        const canto = Number(source.dataset.toggleCanto);
        const label = source.querySelector('strong')?.textContent || ('Canto ' + canto);
        const item = button(label, () => saSbShowCanto(canto), 'studio-contents-item');
        if (source.dataset.tooltip) {
          const name = document.createElement('strong');
          name.textContent = source.dataset.tooltip;
          item.append(name);
        }
        return item;
      });
    }
    if (authorView && renderedBook === 'cc') {
      const slugs = ['adi', 'madhya', 'antya'];
      return [...panel.querySelectorAll('.vedabase-book-tree > details > summary')].map((source, index) => {
        const title = source.textContent.trim();
        return button(title, () => saCcShowDivision(slugs[index] || 'adi'), 'studio-contents-item');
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
    for (const trail of workspace.querySelectorAll('.breadcrumb, .bg-breadcrumb, .sa-sb-crumb')) {
      const libraryLink = trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="library"]');
      if (libraryLink) {
        if (libraryLink.textContent !== 'Home') libraryLink.textContent = 'Home';
        libraryLink.onclick = () => saShowWelcome();
      }
      const author = trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="author"]');
      if (!author) continue;
      author.onclick = showAuthor;
      if (trail.getAttribute('aria-label') === 'Archive breadcrumb' && ['letters', 'transcripts'].includes(activeBookId)) {
        let collection = trail.querySelector('[data-studio-archive-parent]');
        const id = activeBookId;
        const title = id === 'letters' ? 'Letters' : 'Transcripts';
        if (!collection) {
          collection = button(title, () => showArchiveChoices(id, title), 'studio-crumb-button');
          collection.dataset.studioArchiveParent = '';
          author.nextSibling.after(collection, ' / ');
        }
      }
      if (trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="book"]')) {
        let catalog = trail.querySelector('[data-studio-catalog]');
        if (!catalog) {
          catalog = button('Books', showBooks, 'studio-crumb-button');
          catalog.dataset.studioCatalog = '';
          author.nextSibling.after(catalog, ' / ');
        }
        catalog.onclick = showBooks;
      }
    }
  }

  const showGitaOverview = window.saBgShowChapterOverview;
  window.saBgShowChapterOverview = number => {
    bgChapter = Math.max(1, Math.min(18, Number(number) || 1));
    bgIndex = 0;
    bgFrontKey = null;
    showGitaOverview(bgChapter);
    window.saRenderChapterContents?.();
    workspace.scrollTop = 0;
  };
  window.changeBgChapter = offset => {
    const chapter = bgChapter + offset;
    if (chapter >= 1 && chapter <= 18) saBgShowChapterOverview(chapter);
  };
  const showBhagavatamChapter = window.saSbShowChapter;
  window.saSbShowChapter = async key => {
    await showBhagavatamChapter(key);
    if (activeBookId === 'sb' && importedChapterKey === key) {
      window.saRenderChapterContents?.();
      workspace.scrollTop = 0;
    }
  };

  const openGitaChapter = window.goBgChapter;
  window.goBgChapter = number => {
    if (activeBookId === 'bg') return saBgShowChapterOverview(number);
    return openGitaChapter(number);
  };
  const gitaTitle = number => 'Chapter ' + number + ' — ' + bgChapterTitles[number];
  function appendCurrentChapter(trail, title, open) {
    if (trail.querySelector('[data-studio-chapter-crumb]')) return;
    const current = open ? button(title, open, 'studio-crumb-button') : document.createElement('span');
    current.textContent = title;
    current.dataset.studioChapterCrumb = '';
    if (!open) current.setAttribute('aria-current', 'page');
    trail.append(' / ', current);
  }

  function updateReaderLocation() {
    const host = document.getElementById('bgView');
    if (!host) return;
    if (activeBookId === 'bg' && randomStudyActive) {
      const bgTrail = host.querySelector(':scope > .bg-breadcrumb:not(.studio-author-crumb)');
      if (bgTrail) {
        const crumb = studioBreadcrumb('Open a random verse', [['Study', showStudyHome]]);
        bgTrail.replaceWith(crumb);
        keepSingleBreadcrumb(host, crumb);
      }
      return;
    }
    const chapter = host.querySelector('.sa-bg-overview[data-bg-chapter]');
    const bgTrail = activeBookId === 'bg' && !bgFrontKey && host.querySelector(':scope > .bg-breadcrumb');
    if (bgTrail && host.querySelector('.bg-verse-nav')) {
      const bookCrumb = bgTrail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="book"]');
      if (bookCrumb) bookCrumb.onclick = saBgShowBookOverview;
      const chapCrumb = bgTrail.querySelector('[data-bg-chapter-crumb]');
      if (chapCrumb) chapCrumb.className = 'studio-crumb-button';
    }
    function keepSingleBreadcrumb(container, activeCrumb) {
      if (!container) return;
      for (const crumb of container.querySelectorAll(':scope > :is(.breadcrumb, .bg-breadcrumb, .sa-sb-crumb, .studio-author-crumb):not(.sa-current-section-headings)')) {
        if (crumb !== activeCrumb) crumb.remove();
      }
    }
    function formatCompactArrows(nav) {
      if (!nav) return;
      const prevBtn = nav.querySelector('button[aria-label="Previous entry"], button[aria-label="Previous section"], button[data-catalog-nav="previous"], button:first-child');
      const nextBtn = nav.querySelector('button[aria-label="Next entry"], button[aria-label="Next section"], button[data-catalog-nav="next"], button:last-child');
      if (prevBtn && prevBtn.textContent.trim() !== '‹ Previous') prevBtn.textContent = '‹ Previous';
      if (nextBtn && nextBtn !== prevBtn && nextBtn.textContent.trim() !== 'Next ›') nextBtn.textContent = 'Next ›';
    }
    function simplifyOverviewHead(head) {
      if (!head) return;
      for (const child of [...head.children]) {
        if (!child.matches('.sa-reading-arrows, .catalog-book-nav')) child.remove();
      }
      if (!head.classList.contains('sa-overview-nav-only')) head.classList.add('sa-overview-nav-only');
      formatCompactArrows(head.querySelector(':scope > .sa-reading-arrows, :scope > .catalog-book-nav'));
    }
    function simplifyCompactHeadingRow(row) {
      if (!row) return;
      for (const h of row.querySelectorAll('h2, h1')) h.remove();
      if (!row.classList.contains('sa-overview-nav-only')) row.classList.add('sa-overview-nav-only');
      formatCompactArrows(row);
    }
    const ccDiv = activeBookId === 'cc' && host.querySelector('.sa-cc-division-view');
    if (ccDiv) {
      const divSlug = ccDiv.dataset.ccDivision;
      const divisions = [['adi', 'Ādi-līlā'], ['madhya', 'Madhya-līlā'], ['antya', 'Antya-līlā']];
      const divIndex = divisions.findIndex(([slug]) => slug === divSlug);
      const trail = ccDiv.querySelector(':scope > .bg-breadcrumb');
      if (trail && !trail.classList.contains('studio-author-crumb') && divIndex >= 0) {
        const parents = studioBreadcrumb('Śrī Caitanya-caritāmṛta', [['Śrīla Prabhupāda', showAuthor], ['Books', showBooks]]);
        parents.lastElementChild.replaceWith(button('Śrī Caitanya-caritāmṛta', () => activateBook('cc'), 'studio-crumb-button'));
        appendCurrentChapter(parents, divisions[divIndex][1]);
        trail.replaceWith(parents);
        keepSingleBreadcrumb(ccDiv, parents);
      }
      const head = ccDiv.querySelector('.sa-sb-section-head');
      if (head && !head.querySelector('.sa-reading-arrows') && divIndex >= 0) {
        saReadingArrows(head,
          divIndex > 0 ? () => saCcShowDivision(divisions[divIndex - 1][0]) : null,
          divIndex + 1 < divisions.length ? () => saCcShowDivision(divisions[divIndex + 1][0]) : null);
      }
      simplifyOverviewHead(head);
    }
    const cc = activeBookId === 'cc' && sourceReadingContext && host.querySelector('.source-chapter-verse');
    if (cc) {
      const ctx = sourceReadingContext;
      const trail = host.querySelector(':scope > .bg-breadcrumb');
      const page = ctx.pages[0];
      if (trail && page) {
        const path = ctx.key.replace('.', '/');
        const divSlug = path.split('/')[0];
        const divTitle = { adi: 'Ādi-līlā', madhya: 'Madhya-līlā', antya: 'Antya-līlā' }[divSlug];
        if (divTitle && !trail.querySelector('[data-studio-cc-division]')) {
          const bookCrumb = trail.querySelector('button[onclick*="breadcrumbNavigate"][onclick*="book"]');
          const divButton = button(divTitle, () => saCcShowDivision(divSlug), 'studio-crumb-button');
          divButton.dataset.studioCcDivision = '';
          bookCrumb?.after(' / ', divButton);
        }
        const open = ctx.selected >= 0 ? () => showLocalCcChapter(path, ctx.title, ctx.pages) : null;
        const heading = cc.querySelector('.sa-sb-section-head h1, h2');
        const rawTitle = (heading?.textContent && !/^Chapter\s+\d+$/i.test(heading.textContent.trim())) ? heading.textContent : ctx.title;
        const chapSub = rawTitle.replace(/^(?:Chapter\s+(?:\d+|[A-Za-z-]+)(?:\s*[:—-]\s*|\s*$))+/i, '').trim();
        const crumbText = 'Chapter ' + path.split('/')[1] + (chapSub ? ' — ' + chapSub : '');
        appendCurrentChapter(trail, crumbText, open);
        keepSingleBreadcrumb(host, trail);
      }
      if (ctx.selected === -1 && !cc.querySelector('.bg-verse-nav')) {
        const head = cc.querySelector('.sa-sb-section-head');
        if (head && head.querySelector('.sa-reading-arrows')) simplifyOverviewHead(head);
      }
    }
    const sbFront = activeBookId === 'sb' && host.querySelector('[data-sb-frontmatter]');
    if (sbFront) {
      const trail = host.querySelector(':scope > .breadcrumb:not(.studio-author-crumb)');
      if (trail) {
        const parents = studioBreadcrumb('Canto 1', [
          ['Śrīla Prabhupāda', showAuthor], ['Books', showBooks], ['Śrīmad-Bhāgavatam', saSbShowBook],
        ]);
        parents.lastElementChild.replaceWith(button('Canto 1', () => saSbShowCanto(1), 'studio-crumb-button'));
        const heading = host.querySelector('.bg-chapter-heading h2');
        if (heading) appendCurrentChapter(parents, heading.textContent);
        trail.replaceWith(parents);
        keepSingleBreadcrumb(host, parents);
      }
      simplifyCompactHeadingRow(host.querySelector(':scope > .bg-chapter-heading'));
    }
    const sbReading = activeBookId === 'sb' && importedChapterKey && host.querySelector('.sb-verse-reader');
    if (sbReading) {
      const trail = host.querySelector(':scope > .breadcrumb:not(.studio-author-crumb)');
      if (trail) {
        const canto = Number(importedChapterKey.split('.')[0]);
        const parents = studioBreadcrumb('Canto ' + canto, [
          ['Śrīla Prabhupāda', showAuthor], ['Books', showBooks], ['Śrīmad-Bhāgavatam', saSbShowBook],
        ]);
        parents.lastElementChild.replaceWith(button('Canto ' + canto, () => saSbShowCanto(canto), 'studio-crumb-button'));
        const key = importedChapterKey;
        const number = Number(key.split('.')[1]);
        const title = importedScriptureCache.sb?.cantos.find(item => Number(item.number) === canto)
          ?.chapters.find(item => Number(item.number) === number)?.title;
        appendCurrentChapter(parents, 'Chapter ' + number + (title ? ' — ' + title : ''), () => saSbShowChapter(key));
        trail.replaceWith(parents);
        keepSingleBreadcrumb(host, parents);
      } else {
        const currentCrumb = host.querySelector(':scope > .studio-author-crumb');
        if (currentCrumb) keepSingleBreadcrumb(host, currentCrumb);
      }
    }
    const sbOverview = host.querySelector('.sa-sb-overview > .sa-sb-crumb');
    const prose = host.querySelector('.catalog-book-view > .breadcrumb:not(.studio-author-crumb)');
    if (prose) {
      const book = books().find(item => item.id === activeBookId);
      if (book) {
        const path = prose.dataset.catalogPath;
        if (!path) prose.parentElement.setAttribute('data-studio-book-index', '');
        const parents = [['Śrīla Prabhupāda', showAuthor], ['Books', showBooks]];
        if (path) {
          parents.push([book.title, () => saOpenCatalogBookPage(book.id)]);
          const parent = path.replace(/[^/]+\/$/, '');
          if (parent) parents.push([prose.dataset.catalogParentTitle || 'Contents', () => saOpenCatalogBookPage(book.id, parent)]);
        }
        const proseView = prose.parentElement;
        const proseHeading = proseView?.querySelector(':scope > .spiritual-document-heading');
        const headingText = path ? (proseHeading?.querySelector('h1')?.textContent || book.title) : book.title;
        const crumb = studioBreadcrumb(headingText, parents);
        prose.replaceWith(crumb);
        keepSingleBreadcrumb(proseView, crumb);
        if (path && proseHeading) simplifyOverviewHead(proseHeading);
        else if (proseHeading) proseHeading.querySelectorAll('.sa-sb-kicker').forEach(k => k.remove());
      }
    }
    const spiritual = host.querySelector('.spiritual-document > .breadcrumb, .spiritual-year-workspace .breadcrumb:not(.studio-author-crumb)');
    if (activeBookId === 'bg' && bgFrontKey && host.querySelector('.bg-frontmatter-content')) {
      const trail = host.querySelector(':scope > .bg-breadcrumb:not(.studio-author-crumb)');
      if (trail) {
        const parents = studioBreadcrumb('Bhagavad-gītā As It Is', [['Śrīla Prabhupāda', showAuthor], ['Books', showBooks]]);
        parents.lastElementChild.replaceWith(button('Bhagavad-gītā As It Is', saBgShowBookOverview, 'studio-crumb-button'));
        appendCurrentChapter(parents, String(bgFrontKey));
        trail.replaceWith(parents);
        keepSingleBreadcrumb(host, parents);
      }
      simplifyCompactHeadingRow(host.querySelector(':scope > .bg-chapter-heading'));
      host.querySelector(':scope > .bg-chapter-subtitle')?.remove();
    }
    if (chapter) {
      const trail = chapter.querySelector(':scope > .breadcrumb');
      const number = Number(chapter.dataset.bgChapter);
      if (trail && !trail.classList.contains('studio-author-crumb')) {
        const newTrail = studioBreadcrumb('Bhagavad-gītā As It Is', [
          ['Śrīla Prabhupāda', showAuthor], ['Books', showBooks],
        ]);
        newTrail.lastElementChild.replaceWith(button('Bhagavad-gītā As It Is', saBgShowBookOverview, 'studio-crumb-button'));
        appendCurrentChapter(newTrail, gitaTitle(number));
        trail.replaceWith(newTrail);
        keepSingleBreadcrumb(chapter, newTrail);
      }
      const head = chapter.querySelector('.sa-sb-section-head');
      if (head && !head.querySelector('.sa-reading-arrows')) {
        saReadingArrows(head,
          number > 1 ? () => saBgShowChapterOverview(number - 1) : null,
          number < 18 ? () => saBgShowChapterOverview(number + 1) : null);
      }
      simplifyOverviewHead(head);
    }
    if (sbOverview) {
      const sbContainer = sbOverview.parentElement;
      const cantoNum = Number(sbContainer.dataset.sbCanto);
      const head = sbContainer.querySelector('.sa-sb-section-head');
      if (cantoNum && !sbContainer.querySelector('.studio-overview-notes')) {
        const flow = document.createElement('details');
        flow.className = 'studio-overview-notes studio-flow';
        const sum = document.createElement('summary');
        sum.textContent = 'Canto at a Glance';
        const flowBody = document.createElement('div');
        flowBody.className = 'studio-flow-body';
        const noteBody = document.createElement('div');
        noteBody.className = 'studio-overview-body';
        const key = 'saStudyOverviewV1_sb_canto_' + cantoNum;
        const stored = localStorage.getItem(key);
        try { noteBody.innerHTML = JSON.parse(stored) || ''; } catch { noteBody.innerHTML = stored || ''; }
        const edit = button('Edit overview text', () => saOpenEditor('Canto ' + cantoNum + ' Overview', key, noteBody), 'soft');
        flowBody.append(noteBody, edit);
        flow.append(sum, flowBody);
        head?.after(flow);
      }
      const parents = studioBreadcrumb('Śrīmad-Bhāgavatam', [['Śrīla Prabhupāda', showAuthor], ['Books', showBooks]]);
      parents.lastElementChild.replaceWith(button('Śrīmad-Bhāgavatam', saSbShowBook, 'studio-crumb-button'));
      const cantoLink = sbOverview.querySelector('button[onclick*="saSbShowCanto"]');
      if (cantoLink) parents.append(' / ', cantoLink);
      const heading = sbContainer.querySelector('.sa-sb-section-head h1');
      if (heading) appendCurrentChapter(parents, heading.textContent);
      if (cantoNum && head) {
        saReadingArrows(head,
          cantoNum > 1 ? () => saSbShowCanto(cantoNum - 1) : null,
          cantoNum < 12 ? () => saSbShowCanto(cantoNum + 1) : null);
      } else if (importedChapterKey && head) {
        const [canto, number] = importedChapterKey.split('.').map(Number);
        const chapters = importedScriptureCache.sb?.cantos.find(item => Number(item.number) === canto)?.chapters || [];
        const position = chapters.findIndex(item => Number(item.number) === number);
        const open = offset => chapters[position + offset] ? () => saSbShowChapter(canto + '.' + chapters[position + offset].number) : null;
        saReadingArrows(head, open(-1), open(1));
      }
      simplifyOverviewHead(head);
      sbOverview.replaceWith(parents);
      keepSingleBreadcrumb(sbContainer, parents);
    }
    if (spiritual && !spiritual.classList.contains('studio-author-crumb')) {
      const inDoc = Boolean(spiritual.closest('.spiritual-document'));
      const year = inDoc
        ? (spiritual.querySelector('[data-spiritual-back]')?.textContent ||
          spiritual.closest('.spiritual-document')?.querySelector('[data-spiritual-document-year]')?.dataset.spiritualDocumentYear)
        : '';
      const trail = studioBreadcrumb(year || 'Spiritual Master', year ? [['Spiritual Master', () => saOpenSpiritualYear('')]] : []);
      if (year && inDoc) {
        trail.lastElementChild.replaceWith(button(year, () => saOpenSpiritualYear(year), 'studio-crumb-button'));
      }
      spiritual.replaceWith(trail);
    }
  }

  const desktopSections = matchMedia('(min-width: 1051px)');
  const rightColumn = shell.querySelector(':scope > .right');

  const glanceBooks = new Set(['bg', 'sb', 'cc', 'noi', 'iso']);

  function ensureBookGlance(heading, bookId) {
    if (!glanceBooks.has(bookId)) return null;
    if (heading.nextElementSibling?.matches('.studio-book-flow')) return heading.nextElementSibling;
    const flow = document.createElement('details');
    flow.className = 'studio-book-flow studio-flow';
    const summary = document.createElement('summary');
    summary.textContent = 'Book at a Glance';
    const blank = document.createElement('div');
    blank.className = 'studio-flow-body';
    const noteBody = document.createElement('div');
    noteBody.className = 'studio-overview-body';
    const key = 'saStudyOverviewV1_' + bookId + '_book';
    const refreshOverview = () => {
      const stored = localStorage.getItem(key);
      try { noteBody.innerHTML = JSON.parse(stored) || ''; } catch { noteBody.innerHTML = stored || ''; }
    };
    refreshOverview();
    document.addEventListener('sa-cloud-study-restored', () => {
      if (noteBody.isConnected) refreshOverview();
    }, { once: true });
    const edit = button('Edit overview text', () => saOpenEditor('Book Overview', key, noteBody), 'soft');
    blank.append(noteBody, edit);
    flow.append(summary, blank);
    heading.after(flow);
    return flow;
  }

  function refreshContents() {
    const welcome = document.body.classList.contains('sa-home-active');
    shell.classList.toggle('studio-at-home', welcome);
    if (welcome && selected !== 'home') select('home');
    const id = activeBookId;
    if (id === 'letters' || id === 'transcripts' || id === 'spiritual') select(id);
    const panel = id && document.getElementById('book-' + id);
    updateAuthorBreadcrumb();
    updateReaderLocation();
    const themeWorkspace = shell.classList.contains('theme-fullscreen');
    if (modern && themeWorkspace && selected !== 'themes') select('themes');
    const spiritualView = !welcome && !themeWorkspace && (id === 'spiritual' || Boolean(workspace.querySelector('.spiritual-year-workspace, .spiritual-document')));
    const themesView = !welcome && (themeWorkspace || id === 'studio-themes');
    shell.classList.toggle('studio-spiritual-view', spiritualView);
    shell.classList.toggle('studio-themes-view', themesView);
    shell.classList.toggle('studio-book-context', Boolean(panel) && !welcome && !themeWorkspace && !spiritualView);
    if (renderedBook !== id) organization.open = false;
    if (!panel || welcome || document.querySelector('.shell.theme-fullscreen')) {
      shell.classList.remove('studio-classic-sections');
      contents.remove();
      if (chapterPanel && organization.parentElement !== sidebar) sidebar.append(organization);
      renderedBook = null;
      return;
    }
    if (renderedBook !== id) {
      renderedBook = id;
      if (!['sloka-mala', 'random'].includes(selected)) select('books');
      contents.open = true;
    }
    for (const restored of workspace.querySelectorAll('.studio-contents')) {
      if (restored !== contents) restored.remove();
    }
    for (const restored of workspace.querySelectorAll('.studio-organization')) {
      if (restored !== organization) restored.remove();
    }
    const authorView = shell.dataset.studioSection === 'prabhupada';
    const host = workspace.querySelector('#bgView:not([hidden]), #noiView:not([hidden])');
    const bookLanding = host?.querySelector('.scripture-book-overview');
    if (bookLanding) {
      const previous = bookLanding.querySelector(':scope > .bg-breadcrumb');
      if (previous) {
        const trail = studioBreadcrumb('Books', [['Śrīla Prabhupāda', showAuthor]]);
        trail.lastElementChild.replaceWith(button('Books', showBooks, 'studio-crumb-button'));
        const bookTitle = books().find(item => item.id === id)?.title || scriptureOverviewTitles[id] || '';
        if (bookTitle) appendCurrentChapter(trail, bookTitle);
        previous.replaceWith(trail);
      }
    }
    const bookHeading = bookLanding?.querySelector('.sa-sb-section-head');
    if (bookHeading) {
      bookHeading.querySelectorAll('.sa-sb-kicker').forEach(kicker => kicker.remove());
    }
    const unifiedStandalone = Boolean(bookLanding && ['noi', 'iso'].includes(id));
    host?.querySelectorAll('.catalog-book-view .studio-book-flow, .catalog-book-view .studio-overview-notes').forEach(el => el.remove());
    if (!glanceBooks.has(id)) {
      host?.querySelectorAll('.studio-book-flow, .studio-overview-notes').forEach(el => el.remove());
    }
    if (!modern && !authorView) {
      if (contents.parentElement !== sidebar) sidebar.insertBefore(contents, organization.parentElement === sidebar ? organization : null);
    } else if (bookHeading && !unifiedStandalone) {
      const anchor = ensureBookGlance(bookHeading, id) || bookHeading;
      if (anchor.nextElementSibling !== contents) {
        contents.open = true;
        anchor.after(contents);
      }
    } else {
      contents.remove();
    }
    const chapter = host?.querySelector('.studio-overview-notes, .versecard:not(.bg-frontmatter-content)');
    const knownSections = window.saCurrentChapterOrganisation?.().ctx;
    const showSections = (authorView || modern) && chapterPanel && chapter && !bookLanding &&
      knownSections?.chapter && knownSections.refs.length > 0;
    const useRightColumn = Boolean(showSections && rightColumn && desktopSections.matches);
    shell.classList.toggle('studio-classic-sections', useRightColumn);
    if (useRightColumn) {
      if (organization.parentElement !== rightColumn) {
        organization.open = true;
        rightColumn.prepend(organization);
      }
    } else if (showSections) {
      if (organization.parentElement !== chapter.parentElement) chapter.before(organization);
    } else if (chapterPanel && organization.parentElement !== sidebar) {
      organization.open = false;
      sidebar.append(organization);
    }
    body.classList.toggle('studio-chapter-index', id === 'bg');
    body.replaceChildren(...contentsRows(panel));
  }

  desktopSections.addEventListener('change', refreshContents);
  const observer = new MutationObserver(records => {
    if (records.some(record => !contents.contains(record.target))) refreshContents();
  });
  observer.observe(library, { childList:true, subtree:true, attributes:true, attributeFilter:['hidden','open','aria-expanded'] });
  observer.observe(workspace, { childList:true, subtree:true });
  observer.observe(document.body, { attributes:true, attributeFilter:['class'] });
  select('home');
  refreshContents();
})();
