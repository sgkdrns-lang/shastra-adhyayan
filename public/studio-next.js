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
    cover: row.querySelector('img')?.src,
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
    const section = ['home', 'spiritual', 'themes', 'presentations', 'sloka-mala', 'quotes', 'favorites', 'authors'].includes(id) ? id : 'prabhupada';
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

  const slokaBooks = new Set(['bg', 'sb', 'cc', 'noi', 'iso']);

  function showBooks(slokasOnly = false) {
    const view = showIndex('studio-books', slokasOnly ? 'Śloka Mala' : 'Śrīla Prabhupāda');
    const tabs = document.createElement('nav');
    tabs.className = 'studio-collection-nav';
    tabs.setAttribute('aria-label', 'Śrīla Prabhupāda collections');
    for (const row of library.querySelectorAll('#authorTree > [data-library-order]')) {
      const id = row.dataset.libraryOrder;
      const source = row.matches('button') ? row : row.querySelector('button');
      const title = source.querySelector('strong')?.textContent || source.textContent;
      const item = button(title, id === 'books' ? () => showBooks() : id === 'others' ? showOthers : () => source.click(), 'soft');
      if (id === 'books' && !slokasOnly) item.setAttribute('aria-current', 'page');
      tabs.append(item);
    }
    const slokas = button('Śloka Books', () => showBooks(true), 'soft');
    if (slokasOnly) slokas.setAttribute('aria-current', 'page');
    tabs.insertBefore(slokas, tabs.children[1] || null);
    view.append(tabs);
    const heading = document.createElement('h2');
    heading.textContent = 'Books';
    if (!slokasOnly) view.append(heading);
    const grid = document.createElement('div');
    grid.className = 'studio-book-grid';
    for (const book of books()) {
      if (slokasOnly && !slokaBooks.has(book.id)) continue;
      const card = button(book.title, () => activateBook(book.id), 'studio-book-card');
      if (book.cover) {
        const image = document.createElement('img');
        image.src = book.cover;
        image.alt = '';
        image.loading = 'lazy';
        card.prepend(image);
      }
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
    const view = showIndex('studio-others', 'Other collections');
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
    document.querySelector('.topright')?.append(switcher);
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
    malaGrid(showIndex('studio-mala', 'Śloka Mala'), malaChoices);
  }

  async function showRatnamala(first, last) {
    select('sloka-mala');
    const view = showIndex('studio-mala', 'Ratnamala · Cantos ' + first + '–' + last);
    view.append(button('Back to Śloka Mala', showMala, 'soft studio-mala-back'));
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
    view.append(message, button('Back to Śloka Mala', showMala, 'soft'));
  }

  if (modern) {
    addSection('prabhupada', 'Śrīla Prabhupāda', list => {
      sectionLink(list, 'Browse library', 'prabhupada', () => showBooks());
      for (const book of books()) sectionLink(list, book.title, 'prabhupada', () => activateBook(book.id));
    });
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
  addSection('sloka-mala', 'Śloka Mala', list => {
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
        localStorage.setItem(quoteKey, JSON.stringify([{ id: crypto.randomUUID(), title, quote, source, documentId: context.documentId }, ...quotes]));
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

  if (!modern) return;

  const navigation = document.createElement('div');
  navigation.className = 'studio-context';
  navigation.append(button('← Dashboard', () => saShowWelcome(), 'studio-sidebar-child'));
  sidebar.prepend(navigation);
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
  function entry(title, description, section, open) {
    const card = button(title, () => {
      select(section);
      open();
      requestAnimationFrame(() => workspace.focus({ preventScroll: true }));
    }, 'studio-entry-card');
    const detail = document.createElement('span');
    detail.textContent = description;
    card.append(detail);
    return card;
  }
  landing.querySelector('.studio-entry-grid').append(
    entry('Śrīla Prabhupāda', 'Books, lectures, letters, and transcripts', 'prabhupada', () => showBooks()),
    entry('Spiritual Master', 'Browse teachings by year or upload your own files', 'spiritual', showSpiritual),
    entry('Other Authors', 'Browse additional author collections', 'authors', () => {
      const view = showIndex('studio-authors', 'Other Authors');
      const message = document.createElement('p');
      message.textContent = 'No additional authors have been added yet.';
      view.append(message);
    }),
  );
  landing.querySelector('.studio-themes-entry').append(
    entry('Śloka Mala', 'Browse verse collections by book and canto', 'sloka-mala', showMala),
    entry('Themes', 'Study saved passages and notes by topic', 'themes', showThemes),
    entry('My Presentations', 'Open your presentations workspace', 'presentations', showPresentations),
    entry('Quotes', 'Read and copy the passages you’ve saved', 'quotes', () => showQuotes()),
    entry('Favorites', 'Return to your favorite quotes', 'favorites', () => showQuotes(true)),
  );
  landing.querySelector('[aria-labelledby="studio-themes-title"]').append(button('Open a random verse', () => {
    const verse = bgData[Math.floor(Math.random() * bgData.length)];
    goBgReference(verse.reference);
  }, 'studio-random-verse'));
  const featured = document.createElement('section');
  const featuredHeading = document.createElement('h2');
  featuredHeading.textContent = 'From Śrīla Prabhupāda’s teachings';
  featured.append(featuredHeading, quoteCard(saTeachingQuotes[saLocalDay() % saTeachingQuotes.length]));
  landing.append(featured);
  shell.prepend(landing);

  const login = document.createElement('main');
  login.className = 'studio-login';
  login.setAttribute('aria-labelledby', 'studio-login-title');
  login.innerHTML = `
    <div class="studio-login-card">
      <p class="studio-login-welcome">Welcome to</p>
      <h1 id="studio-login-title">Śāstra Adhyayan</h1>
      <p class="studio-login-tagline">A sacred space for studying scriptures.</p>
      <form class="studio-login-form">
        <label for="studio-login-email">Email address</label>
        <input id="studio-login-email" type="email" autocomplete="username" required>
        <label for="studio-login-password">Password</label>
        <input id="studio-login-password" type="password" autocomplete="current-password" required>
        <button type="submit" disabled>Sign in</button>
        <button type="button" class="studio-forgot-password" disabled>Forgot password?</button>
        <p class="studio-login-status" role="status" aria-live="polite">Checking your session…</p>
      </form>
    </div>
    <aside class="studio-login-art" aria-label="Śrīla Prabhupāda and his books">
      <figure class="studio-login-photo">
        <img src="/studio-images/prabhupada-germany-1974.webp" width="960" height="634"
          alt="Śrīla Prabhupāda playing a harmonium in a recording studio">
        <figcaption>
          <strong>Śrīla Prabhupāda</strong>
          <span>Germany, June 1974</span>
          <span><a href="https://commons.wikimedia.org/wiki/File:Prabhupada_Germany_Studio.jpg" target="_blank" rel="noopener noreferrer">Christian Jansen</a> ·
          <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a> · Resized</span>
        </figcaption>
      </figure>
      <div class="studio-login-books"></div>
    </aside>`;
  const covers = login.querySelector('.studio-login-books');
  const featuredBooks = new Set(['bg', 'sb', 'cc']);
  for (const book of books()) {
    if (!featuredBooks.has(book.id) || !book.cover) continue;
    const cover = document.createElement('img');
    cover.src = book.cover;
    cover.alt = book.title + ' cover';
    covers.append(cover);
  }
  shell.before(login);
  const form = login.querySelector('form');
  const email = login.querySelector('input[type="email"]');
  const password = login.querySelector('input[type="password"]');
  const submit = login.querySelector('[type="submit"]');
  const status = login.querySelector('[role="status"]');
  const forgot = login.querySelector('.studio-forgot-password');
  const root = document.documentElement;
  let auth;
  let signedIn = false;
  let recovering = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';

  function updateSession(session) {
    const wasSignedIn = signedIn;
    signedIn = Boolean(session?.user) && !recovering;
    root.toggleAttribute('data-studio-locked', !signedIn);
    if (!signedIn && wasSignedIn) {
      saShowWelcome();
      form.reset();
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

  function refreshContents() {
    const welcome = document.body.classList.contains('sa-home-active');
    shell.classList.toggle('studio-at-home', welcome);
    if (welcome && selected !== 'home') select('home');
    const id = activeBookId;
    if (id === 'letters' || id === 'transcripts' || id === 'spiritual') select(id);
    const panel = id && document.getElementById('book-' + id);
    shell.classList.toggle('studio-book-context', Boolean(panel) && !welcome);
    if (renderedBook !== id) organization.open = false;
    if (!panel || welcome || document.querySelector('.shell.theme-fullscreen')) {
      contents.remove();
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
    if (!contents.isConnected) sidebar.insertBefore(contents, organization.isConnected ? organization : null);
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
