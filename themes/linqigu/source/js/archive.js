(() => {
  const shell = document.querySelector('[data-archive-shell]');
  const routeData = document.querySelector('#archiveRoutes');
  if (!shell || !routeData || !window.history?.pushState || !window.fetch) return;

  let routes;
  try {
    routes = JSON.parse(routeData.textContent);
    if (!Array.isArray(routes)) return;
  } catch {
    return;
  }

  const normalizePath = (path) => {
    let value = path;
    try { value = decodeURIComponent(value); } catch {}
    return value.replace(/\/index\.html$/i, '/').replace(/\/?$/, '/');
  };
  const routeMap = new Map(routes.map((route) => [normalizePath(new URL(route.path, window.location.href).pathname), route]));
  const paginationDir = (shell.dataset.archivePaginationDir || 'page').replace(/^\/+|\/+$/g, '');
  const isTaxonomy = (route) => route.kind === 'categories' || route.kind === 'tags';
  const getRoute = (path = window.location.pathname) => {
    const pathname = new URL(path, window.location.href).pathname;
    const normalized = normalizePath(pathname);
    const direct = routeMap.get(normalized);
    if (direct) return { ...direct, page: 1, path: pathname };
    for (const [base, route] of routeMap) {
      if (isTaxonomy(route)) continue;
      const prefix = base + paginationDir + '/';
      if (!normalized.startsWith(prefix)) continue;
      const match = normalized.slice(prefix.length).match(/^([1-9]\d*)\/$/);
      if (match && Number(match[1]) > 1) return { ...route, page: Number(match[1]), path: pathname };
    }
    return null;
  };
  const panes = [...shell.querySelectorAll('[data-archive-pane]')];
  const list = shell.querySelector('#articleList');
  const pagination = shell.querySelector('#archivePagination');
  const viewLinks = [...shell.querySelectorAll('[data-archive-view-link]')];
  const categoryLinks = [...shell.querySelectorAll('[data-archive-category-link]')];
  const heading = shell.querySelector('#archiveViewHeading');
  const title = shell.querySelector('#archiveViewTitle');
  const hint = shell.querySelector('#filterHint');
  const empty = shell.querySelector('#emptyState');
  if (!list || !pagination || !heading || !title || !hint || !empty) return;
  const landscape = shell.querySelector('[data-archive-landscapes]');
  const scenes = JSON.parse(landscape?.dataset.archiveLandscapes || '{}');
  const index = shell.querySelector('.logbook-index');
  const compact = matchMedia('(max-width: 960px)');
  const sizeIndex = () => { if (index) index.open = !compact.matches; };
  compact.addEventListener('change', sizeIndex);
  sizeIndex();

  const surprise = shell.querySelector('[data-archive-surprise]');
  if (surprise) {
    const posts = JSON.parse(shell.querySelector('#archiveRandomPosts').textContent);
    const pick = () => {
      const candidates = posts.filter(path => path !== surprise.getAttribute('href'));
      if (candidates.length) surprise.href = candidates[Math.floor(Math.random() * candidates.length)];
    };
    surprise.href = posts[Math.floor(Math.random() * posts.length)];
    window.addEventListener('pageshow', event => { if (event.persisted) pick(); });
  }
  const siteTitle = shell.dataset.archiveSiteTitle || '';
  const localAuthorPreview = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const countKind = (kind) => routes.filter((route) => route.kind === kind).length;
  const groupFor = (kind) => kind === 'category' ? 'categories' : kind === 'tag' ? 'tags' : kind === 'period' ? 'posts' : kind;
  const setSelected = (link, selected) => {
    link.classList.toggle('selected', selected);
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  };
  const sameFilter = (first, second) => Boolean(first && second && first.kind === second.kind && first.name === second.name);

  const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  const stopEntrance = () => {
    animations.forEach((animation) => animation.cancel());
    animations.clear();
  };
  const motionAllowed = () => !document.hidden && !motionMedia.matches && document.documentElement.dataset.motion !== 'reduced';
  const playEntrance = (pane, direction) => {
    stopEntrance();
    if (!pane || !motionAllowed() || !Element.prototype.animate) return;
    // A short, bounded cue; never hide content while waiting for JavaScript or scrolling.
    [...pane.querySelectorAll('.taxonomy-card, .tag-cloud__item, [data-archive-post]')]
      .filter((element) => !element.classList.contains('reveal-pending')).slice(0, 6).forEach((element, index) => {
        const offset = direction ? `translateX(${direction * 16}px)` : 'translateY(4px)';
        const animation = element.animate([{ opacity: .76, transform: offset }, { opacity: 1, transform: 'none' }], {
          duration: 220, delay: Math.min(index, 4) * 18, easing: 'ease-out', fill: 'backwards',
        });
        animations.add(animation);
        const forget = () => animations.delete(animation);
        animation.finished.then(forget, forget);
      });
  };
  const syncMotion = () => { if (!motionAllowed()) stopEntrance(); };
  motionMedia.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', syncMotion);

  // Each snapshot is one real generator page, not a filtered copy of an all-post DOM.
  const pageCache = new Map();
  const readSnapshot = (source, path) => {
    const sourceShell = source.querySelector('[data-archive-shell]');
    if (!sourceShell?.dataset.archiveCurrentPath) return null;
    if (normalizePath(new URL(sourceShell.dataset.archiveCurrentPath, window.location.href).pathname) !== normalizePath(path)) return null;
    const sourceList = sourceShell.querySelector('#articleList');
    const sourcePagination = sourceShell.querySelector('#archivePagination');
    const sourceTitle = sourceShell.querySelector('#archiveViewTitle');
    const sourceHint = sourceShell.querySelector('#filterHint');
    const sourceEmpty = sourceShell.querySelector('#emptyState');
    if (!sourceList || !sourcePagination || !sourceTitle || !sourceHint || !sourceEmpty) return null;
    return {
      kind: sourceShell.dataset.archiveCurrentView,
      page: Number(sourceShell.dataset.archiveCurrentPage) || 1,
      articles: sourceList.innerHTML,
      pagination: sourcePagination.innerHTML,
      paginationHidden: sourcePagination.hidden,
      emptyHidden: sourceEmpty.hidden,
      label: sourceTitle.textContent,
      hint: sourceHint.textContent,
    };
  };
  const loadPage = async (route, signal) => {
    const key = normalizePath(route.path);
    if (pageCache.has(key)) return pageCache.get(key);
    const response = await fetch(route.path, { signal, credentials: 'same-origin' });
    if (!response.ok) throw new Error('Archive page unavailable');
    const source = new DOMParser().parseFromString(await response.text(), 'text/html');
    const snapshot = readSnapshot(source, route.path);
    if (!snapshot || snapshot.kind !== route.kind || snapshot.page !== route.page) throw new Error('Archive page mismatch');
    pageCache.set(key, snapshot);
    return snapshot;
  };

  let currentRoute;
  // Keep the hero, sidebars and taxonomy nodes alive; replace only the current static post page.
  const showRoute = (route, snapshot, focusHeading = false, renderPosts = true) => {
    const changed = !sameFilter(currentRoute, route) || currentRoute?.page !== route.page;
    const direction = sameFilter(currentRoute, route) ? Math.sign(route.page - currentRoute.page) : 0;
    const pane = isTaxonomy(route) ? route.kind : 'posts';
    panes.forEach((element) => { element.hidden = element.dataset.archivePane !== pane; });
    if (!isTaxonomy(route) && snapshot) {
      if (renderPosts) {
        list.innerHTML = snapshot.articles;
        pagination.innerHTML = snapshot.pagination;
        pagination.hidden = snapshot.paginationHidden;
        list.querySelectorAll('[data-author-only]').forEach((element) => { element.hidden = !localAuthorPreview; });
      }
      empty.hidden = snapshot.emptyHidden;
    }
    title.textContent = route.kind === 'categories' ? '文章分类' : route.kind === 'tags' ? '文章标签' : snapshot.label;
    hint.textContent = route.kind === 'categories' ? `共 ${countKind('category')} 个分类 · 按主题继续阅读`
      : route.kind === 'tags' ? `共 ${countKind('tag')} 个标签 · 从关键词出发` : snapshot.hint;
    viewLinks.forEach((link) => setSelected(link, link.dataset.archiveViewLink === groupFor(route.kind)));
    categoryLinks.forEach((link) => setSelected(link, route.kind === 'category'
      ? link.dataset.archiveCategoryLink === route.name
      : route.kind === 'posts' && link.dataset.archiveCategoryLink === ''));

    document.querySelectorAll('[data-archive-link]').forEach((link) => {
      const linkedRoute = getRoute(new URL(link.href).pathname);
      const selected = Boolean(linkedRoute && groupFor(linkedRoute.kind) === groupFor(route.kind));
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-archive-section]').forEach((link) => {
      link.classList.add('active');
      link.closest('.nav-dropdown')?.classList.add('is-active');
    });
    document.title = route.title + (route.page > 1 ? ' · 第 ' + route.page + ' 页' : '') + (siteTitle ? ' · ' + siteTitle : '');
    const scene = groupFor(route.kind);
    if (landscape && scenes[scene] && landscape.parentElement.dataset.scene !== scene) {
      landscape.parentElement.dataset.scene = scene;
      landscape.src = scenes[scene];
    }
    if (compact.matches && index) index.open = false;
    shell.dataset.archiveCurrentView = route.kind;
    shell.dataset.archiveCurrentPage = String(route.page);
    shell.dataset.archiveCurrentPath = route.path;
    currentRoute = route;
    if (focusHeading) {
      heading.focus({ preventScroll: true });
      const rect = heading.getBoundingClientRect();
      const header = document.querySelector('.site-header-bar')?.getBoundingClientRect().bottom || 0;
      if (direction || rect.top < header || rect.bottom > innerHeight) {
        heading.scrollIntoView({ block: 'start', behavior: motionAllowed() ? 'smooth' : 'instant' });
      }
    }
    if (changed) playEntrance(panes.find((element) => element.dataset.archivePane === pane), direction);
    document.dispatchEvent(new CustomEvent('archive:navigate', { detail: { kind: route.kind, name: route.name, page: route.page, path: route.path } }));
  };

  const initialRoute = getRoute();
  const initialSnapshot = readSnapshot(document, window.location.pathname);
  if (initialRoute && (isTaxonomy(initialRoute) || initialSnapshot)) {
    if (!isTaxonomy(initialRoute)) pageCache.set(normalizePath(initialRoute.path), initialSnapshot);
    // In particular, a direct /archives/page/2/ visit must keep its server-rendered three posts.
    showRoute(initialRoute, initialSnapshot, false, false);
  }

  let navigationId = 0;
  let pendingRequest;
  const navigate = async (route, push = false) => {
    const id = ++navigationId;
    pendingRequest?.abort();
    const controller = new AbortController();
    pendingRequest = controller;
    stopEntrance();
    shell.setAttribute('aria-busy', 'true');
    try {
      const snapshot = isTaxonomy(route) ? null : await loadPage(route, controller.signal);
      if (id !== navigationId) return;
      if (push && normalizePath(route.path) !== normalizePath(window.location.pathname)) {
        window.history.pushState({ archiveView: route.kind, archivePage: route.page }, '', route.path);
      }
      showRoute(route, snapshot, push);
    } catch (error) {
      if (id !== navigationId || error.name === 'AbortError') return;
      // Fetch/parse failures still use the real, independently accessible static link.
      if (push) window.location.assign(route.path);
      else window.location.replace(route.path);
    } finally {
      if (id === navigationId) {
        shell.removeAttribute('aria-busy');
        pendingRequest = null;
      }
    }
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    if ((link.getAttribute('href') || '').startsWith('#')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.search || url.hash) return;
    const route = getRoute(url.pathname);
    if (!route) return;
    event.preventDefault();
    navigate(route, true);
    const dropdown = link.closest('.nav-dropdown');
    if (dropdown) {
      dropdown.classList.remove('is-open');
      const menu = dropdown.querySelector('.nav-dropdown__menu');
      if (menu) menu.hidden = true;
      dropdown.querySelector('.nav-dropdown__toggle')?.setAttribute('aria-expanded', 'false');
    }
  });

  window.addEventListener('popstate', () => {
    const route = getRoute();
    if (route) navigate(route);
    else window.location.reload();
  });
  window.addEventListener('pagehide', () => {
    navigationId += 1;
    pendingRequest?.abort();
    shell.removeAttribute('aria-busy');
    stopEntrance();
  });
})();
