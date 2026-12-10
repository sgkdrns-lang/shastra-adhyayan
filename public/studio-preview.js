(() => {
  const sidebar = document.querySelector('.shell > .left');
  const workspace = document.querySelector('.shell > .main');
  const library = document.getElementById('libraryGroup');
  const themes = document.getElementById('themesGroup');
  if (!sidebar || !workspace || !library || !themes) return;

  const shell = workspace.parentElement;
  const links = document.createElement('nav');
  links.className = 'studio-links';
  links.setAttribute('aria-label', 'Scripture library');
  sidebar.prepend(links);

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
    const section = ['home', 'spiritual', 'themes', 'presentations', 'authors'].includes(id) ? id : 'prabhupada';
    shell.dataset.studioSection = section;
    for (const item of links.querySelectorAll('button')) {
      if (item.dataset.studioSection === section) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  };

  const addLink = (id, title, open) => {
    const control = button(title, () => { select(id); open(); }, 'studio-link');
    control.dataset.studioSection = id;
    links.append(control);
  };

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

  function showBooks() {
    const view = showIndex('studio-books', 'Śrīla Prabhupāda');
    const tabs = document.createElement('nav');
    tabs.className = 'studio-collection-nav';
    tabs.setAttribute('aria-label', 'Śrīla Prabhupāda collections');
    for (const row of library.querySelectorAll('#authorTree > [data-library-order]')) {
      const id = row.dataset.libraryOrder;
      const source = row.matches('button') ? row : row.querySelector('button');
      const title = source.querySelector('strong')?.textContent || source.textContent;
      const item = button(title, id === 'books' ? showBooks : id === 'others' ? showOthers : () => source.click(), 'soft');
      if (id === 'books') item.setAttribute('aria-current', 'page');
      tabs.append(item);
    }
    view.append(tabs);
    const grid = document.createElement('div');
    grid.className = 'studio-book-grid';
    for (const book of books()) {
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
    view.append(add, grid);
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

  addLink('home', 'Home', () => saShowWelcome());
  addLink('prabhupada', 'Śrīla Prabhupāda', showBooks);
  function showSpiritual() {
    const original = document.getElementById('spiritualTree');
    if (original.hidden) toggleLibraryTree('spiritualTree');
    else saOpenSpiritualYear();
    saRefreshSpiritualCloud();
  }
  addLink('spiritual', 'Spiritual Master', showSpiritual);
  addLink('themes', 'Themes', showThemes);
  for (const [id, title, message] of [
    ['presentations', 'My Presentations', 'Presentations will appear here when that feature is available.'],
    ['authors', 'Other Authors', 'Additional author collections will appear here when they’re added.'],
  ]) {
    addLink(id, title, () => {
      const view = showIndex('studio-' + id, title);
      const info = document.createElement('p');
      info.textContent = message;
      view.append(info);
    });
  }
  const original = document.createElement('a');
  original.href = '/';
  original.className = 'studio-original';
  original.textContent = 'Original layout';
  links.append(original);

  const landing = document.createElement('main');
  landing.className = 'studio-landing';
  landing.innerHTML = `
    <header class="studio-landing-heading"><h1>Śāstra Adhyayan</h1>
      <p>A sacred space for reading and studying Vedic scriptures.</p></header>
    <section aria-labelledby="studio-library-title">
      <h2 id="studio-library-title">Scripture Library</h2>
      <div class="studio-entry-grid"></div>
    </section>
    <section class="studio-themes-entry" aria-labelledby="studio-themes-title">
      <h2 id="studio-themes-title">Themes</h2>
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
    entry('Śrīla Prabhupāda', 'Books, lectures, letters, transcripts, and other collections', 'books', showBooks),
    entry('Spiritual Master', 'Browse teachings by year or upload your own files', 'spiritual', showSpiritual),
  );
  landing.querySelector('.studio-themes-entry').append(
    entry('Browse themes', 'Find your saved passages and notes by theme', 'themes', showThemes),
  );
  shell.prepend(landing);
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
    if (!panel || welcome || document.querySelector('.shell.theme-fullscreen')) {
      contents.remove();
      renderedBook = null;
      return;
    }
    if (renderedBook !== id) {
      renderedBook = id;
      select('books');
      contents.open = !workspace.querySelector(':is(#bgView,#noiView):not([hidden]) .versecard');
    }
    for (const restored of workspace.querySelectorAll('.studio-contents')) {
      if (restored !== contents) restored.remove();
    }
    if (!contents.isConnected) workspace.prepend(contents);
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
