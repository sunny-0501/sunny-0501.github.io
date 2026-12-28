(() => {
  const toggle = document.querySelector('#themeToggle');
  const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
  const appearanceToggle = document.querySelector('#appearanceToggle');
  const appearancePanel = document.querySelector('#appearancePanel');
  const themeHue = document.querySelector('#themeHue');
  const themeHueValue = document.querySelector('#themeHueValue');
  const accentHue = document.querySelector('#accentHue');
  const accentHueValue = document.querySelector('#accentHueValue');
  const layoutToggle = document.querySelector('[data-layout-toggle]');
  const windIntensity = document.querySelector('#windIntensity');
  const windIntensityValue = document.querySelector('#windIntensityValue');
  const windLayer = document.querySelector('#windLayer');
  const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion = window.journalMotion || {
    allowed: () => false, play: () => {}, rearrange: (_container, _selector, change) => change()
  };
  const storage = {
    getItem(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
    setItem(key, value) { try { window.localStorage.setItem(key, value); return true; } catch { return false; } },
  };
  const initialWindIntensity = () => {
    const stored = storage.getItem('blog-wind-intensity');
    if (stored !== null) {
      const value = Number(stored);
      return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value)) / 10) * 10 : 60;
    }
    return storage.getItem('blog-reduce-motion') === 'true' || storage.getItem('blog-wind') === 'false' ? 0 : 60;
  };
  if (windIntensity) windIntensity.value = String(initialWindIntensity());
  const reducedMotion = { get matches() { return motionMedia.matches || Number(windIntensity?.value ?? 60) === 0; } };
  const createWind = (intensity) => {
    if (!windLayer) return;
    const maxStreaks = document.body.classList.contains('home-page') ? (innerWidth < 720 ? 3 : 7) : (innerWidth < 960 ? 0 : 3);
    const streakCount = !maxStreaks || !intensity || motionMedia.matches ? 0 : Math.max(1, Math.round(maxStreaks * intensity / 100));
    if (windLayer.childElementCount === streakCount) return;
    windLayer.replaceChildren();
    for (let index = 0; index < streakCount; index += 1) {
      const streak = document.createElement('span');
      streak.className = 'wind-streak';
      streak.style.setProperty('--wind-top', `${8 + Math.random() * 84}%`);
      streak.style.setProperty('--wind-width', `${70 + Math.random() * 170}px`);
      streak.style.setProperty('--wind-drift', `${-28 + Math.random() * 56}px`);
      streak.style.setProperty('--wind-angle', `${-3 + Math.random() * 6}deg`);
      streak.dataset.windFactor = String(.72 + Math.random() * .28);
      streak.style.setProperty('--wind-duration', `${5 + Math.random() * 5}s`);
      streak.style.setProperty('--wind-delay', `${-Math.random() * 10}s`);
      windLayer.append(streak);
    }
  };
  const applyWind = (rawIntensity) => {
    if (!windLayer) return;
    const intensity = Math.round(Math.max(0, Math.min(100, Number(rawIntensity) || 0)) / 10) * 10;
    createWind(intensity);
    const strength = intensity / 100;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--journal-motion-strength', String(strength));
    rootStyle.setProperty('--journal-bookmark-scale', String(1 + strength * .2));
    rootStyle.setProperty('--journal-note-angle', `${-10 * strength}deg`);
    rootStyle.setProperty('--journal-note-shift', `${-8 * strength}px`);
    rootStyle.setProperty('--journal-gust-distance', `${Math.max(window.innerWidth * .9, 320)}px`);
    rootStyle.setProperty('--journal-gust-flight', `${Math.max(window.innerWidth * .7, 240)}px`);
    rootStyle.setProperty('--journal-gust-lift', `${-(24 + strength * 42)}px`);
    rootStyle.setProperty('--journal-gust-duration', `${1.8 - strength * .55}s`);
    rootStyle.setProperty('--journal-gust-action-duration', `${.45 + strength * .35}s`);
    const opacity = .12 + intensity / 100 * .55;
    windLayer.querySelectorAll('.wind-streak').forEach((streak) => {
      streak.style.setProperty('--wind-opacity', String(opacity * Number(streak.dataset.windFactor)));
    });
    if (windIntensityValue) windIntensityValue.textContent = intensity === 0 ? '关闭' : `${intensity}%`;
    document.body.classList.toggle('wind-on', intensity > 0 && !motionMedia.matches);
    return intensity;
  };
  window.addEventListener('resize', () => applyWind(windIntensity?.value ?? 60), { passive: true });
  let revealObserver;

  const applyMotionPreference = () => {
    const wasReduced = document.documentElement.dataset.motion === 'reduced';
    const isReduced = reducedMotion.matches;
    document.documentElement.dataset.motion = isReduced ? 'reduced' : 'full';
    if (windIntensity) windIntensity.disabled = motionMedia.matches;
    applyWind(windIntensity?.value ?? 60);
    if (isReduced && !wasReduced) {
      revealObserver?.disconnect();
      document.querySelectorAll('.reveal-pending').forEach((element) => element.classList.remove('reveal-pending'));
      document.getAnimations().forEach((animation) => animation.cancel());
    }
  };
  const startArchiveTypewriter = () => {
    const note = document.querySelector('.archive-hero p[data-typewriter]');
    if (!note || reducedMotion.matches || !note.animate) return;
    try {
      if (sessionStorage.getItem('archive-typewriter-seen')) return;
      sessionStorage.setItem('archive-typewriter-seen', 'true');
    } catch { return; }
    const steps = Math.max(1, [...note.textContent.trim()].length);
    motion.play(note, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
      duration: 480, easing: `steps(${steps}, end)`
    });
  };
  motionMedia.addEventListener('change', applyMotionPreference);
  windIntensity?.addEventListener('input', () => {
    const intensity = Math.round(Math.max(0, Math.min(100, Number(windIntensity.value) || 0)) / 10) * 10;
    windIntensity.value = String(intensity);
    storage.setItem('blog-wind-intensity', String(intensity));
    applyMotionPreference();
  });
  applyMotionPreference();
  startArchiveTypewriter();
  // Author tools are available only in the local preview; the public site has no login backend.
  const localAuthorPreview = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  document.querySelectorAll('[data-author-only]').forEach((element) => { element.hidden = !localAuthorPreview; });

  const themePanel = document.querySelector('#themePanel');
  const themeOptions = [...document.querySelectorAll('[data-theme-mode]')];
  const savedThemeMode = storage.getItem('blog-theme-mode');
  const legacyThemeMode = storage.getItem('blog-theme');
  let themeMode = ['light', 'dark', 'system', 'clock'].includes(savedThemeMode)
    ? savedThemeMode
    : ['light', 'dark'].includes(legacyThemeMode) ? legacyThemeMode : 'clock';
  const themeModeNames = { clock: '随当地时间', light: '亮色', dark: '暗色', system: '跟随系统' };
  // Share the selected stop with the scene switcher, including its live caption.
  const hillside = document.querySelector('[data-scene-image][data-night-src]');
  const hillsideStop = hillside && document.querySelector(`[data-scene-select="${hillside.dataset.sceneImage}"]`);
  const stopName = hillsideStop?.querySelector('.scene-frame-name');
  const daylight = hillside && stopName && {
    src: hillside.getAttribute('src'), alt: hillside.alt, name: stopName.textContent, caption: hillside.dataset.sceneCaption
  };
  const setHillsideLight = (dark) => {
    if (!daylight) return;
    const { nightSrc, nightAlt, nightName, nightCaption } = hillside.dataset;
    if (dark && !moonlight.isConnected) {
      if (!moonlight.src) moonlight.src = nightSrc;
      return;
    }
    const scene = dark ? { src: nightSrc, alt: nightAlt, name: nightName, caption: nightCaption } : daylight;
    if (stopName.textContent === scene.name) return;
    hillside.alt = scene.alt;
    hillside.dataset.sceneCaption = scene.caption;
    stopName.textContent = scene.name;
    hillsideStop.setAttribute('aria-label', `选择场景：${scene.name}`);
    hillsideStop.querySelector('.route-print img').src = scene.src;
    if (hillside.classList.contains('is-current')) {
      const caption = document.querySelector('.cover-caption');
      caption.querySelector('[data-scene-name]').textContent = scene.name;
      caption.querySelector('[data-scene-caption]').textContent = scene.caption;
    }
  };
  // Leave the original on the page so returning to daylight never needs a decode.
  const moonlight = daylight && new Image();
  if (moonlight) {
    moonlight.className = 'cover-picture moonlit-paint';
    moonlight.dataset.sceneTone = hillside.dataset.sceneTone;
    moonlight.alt = '';
    moonlight.setAttribute('aria-hidden', 'true');
    moonlight.addEventListener('load', () => {
      hillside.after(moonlight);
      hillside.classList.add('has-moonlight');
      setHillsideLight(document.body.classList.contains('dark'));
    }, { once: true });
    moonlight.addEventListener('error', () => moonlight.removeAttribute('src'));
  }

  const season = document.querySelector('#voyageSeason');
  const light = document.querySelector('#voyageLight');
  for (const [input, key] of [[season, 'blog-season'], [light, 'blog-light']]) {
    input.value = storage.getItem(key) || 'auto';
    if (!input.value) input.value = 'auto';
    input.addEventListener('change', () => {
      storage.setItem(key, input.value);
      applyTheme(themeMode);
    });
  }
  const applyTheme = (mode) => {
    const sky = window.houseboatLight(mode, light.value);
    const quarter = Math.floor(((new Date().getMonth() + 1) % 12) / 3);
    document.body.dataset.season = season.value === 'auto' ? ['winter', 'spring', 'summer', 'autumn'][quarter] : season.value;
    const changedLight = document.body.dataset.light !== sky;
    document.body.dataset.light = sky;
    const dark = sky === 'night';
    if (document.body.classList.contains('dark') !== dark) {
      motion.play(document.querySelector('.twilight'), [
        { opacity: 0 }, { opacity: .65, offset: .4 }, { opacity: 0 }
      ], { duration: 680, easing: 'ease-in-out' });
    }
    document.body.classList.toggle('dark', dark);
    setHillsideLight(dark);
    if (changedLight) document.dispatchEvent(new Event('houseboat:light'));
    const label = light.value === 'auto' ? themeModeNames[mode] : '手动光线 · ' + light.selectedOptions[0].textContent;
    toggle?.setAttribute('aria-label', `颜色主题：${label}（当前${dark ? '暗色' : '亮色'}）`);
    toggle?.setAttribute('title', `颜色主题：${label}`);
    themeOptions.forEach((option) => option.setAttribute('aria-pressed', String(light.value === 'auto' && option.dataset.themeMode === mode)));
  };
  applyTheme(themeMode);
  setInterval(() => { if (!document.hidden) applyTheme(themeMode); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) applyTheme(themeMode); });
  themeMedia.addEventListener('change', () => {
    if (themeMode === 'system') applyTheme('system');
  });

  const applyThemeHue = (value) => {
    const hue = Math.max(0, Math.min(360, Number(value) || 0));
    document.body.style.setProperty('--theme-hue', String(hue % 360));
    document.body.style.setProperty('--theme-warm-hue', String((hue + 210) % 360));
    document.body.style.setProperty('--theme-butter-hue', String((hue + 240) % 360));
    document.body.style.setProperty('--theme-cool-hue', String((hue + 42) % 360));
    if (themeHue) themeHue.value = String(hue);
    if (themeHueValue) themeHueValue.value = String(hue);
  };
  applyThemeHue(storage.getItem('blog-hue') || '148');
  themeHue?.addEventListener('input', () => {
    applyThemeHue(themeHue.value);
    storage.setItem('blog-hue', themeHue.value);
  });

  const applyAccentHue = (value) => {
    const hue = Math.round(Math.max(0, Math.min(360, Number(value) || 0)));
    document.body.style.setProperty('--accent-hue', String(hue % 360));
    if (accentHue) accentHue.value = String(hue);
    if (accentHueValue) accentHueValue.value = String(hue);
  };
  applyAccentHue(storage.getItem('blog-accent-hue') || '43');
  accentHue?.addEventListener('input', () => {
    applyAccentHue(accentHue.value);
    storage.setItem('blog-accent-hue', accentHue.value);
  });

  // Keep the same links and focus throughout the layout change.
  const applyLayout = (mode, animate = false) => {
    if (!layoutToggle) return;
    const grid = mode === 'grid';
    const articleList = document.querySelector('.home-page .article-list');
    const isGrid = document.body.classList.contains('layout-grid');
    const setLayout = () => {
      document.body.classList.toggle('layout-grid', grid);
      layoutToggle.hidden = false;
      layoutToggle.title = grid ? '切换为列表布局' : '切换为网格布局';
      layoutToggle.setAttribute('aria-label', layoutToggle.title);
      storage.setItem('blog-layout', grid ? 'grid' : 'list');
    };

    if (animate && grid !== isGrid) motion.rearrange(articleList, '.article-row', setLayout);
    else setLayout();
  };

  applyLayout(storage.getItem('blog-layout') || 'list');
  layoutToggle?.addEventListener('click', () => {
    applyLayout(document.body.classList.contains('layout-grid') ? 'list' : 'grid', true);
  });

  const setAppearanceOpen = (open) => {
    if (!appearancePanel || !appearanceToggle) return;
    appearancePanel.hidden = !open;
    appearanceToggle.setAttribute('aria-expanded', String(open));
    if (open) appearancePanel.querySelector('input:not(:disabled), button:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')?.focus();
  };
  const setThemePanelOpen = (open, restoreFocus = false) => {
    if (!themePanel || !toggle) return;
    themePanel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) themeOptions.find((option) => option.dataset.themeMode === themeMode)?.focus();
    else if (restoreFocus) toggle.focus();
  };
  toggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    setAppearanceOpen(false);
    setThemePanelOpen(themePanel?.hidden !== false);
  });
  themeOptions.forEach((option) => option.addEventListener('click', () => {
    themeMode = option.dataset.themeMode;
    light.value = 'auto';
    storage.setItem('blog-light', 'auto');
    applyTheme(themeMode);
    storage.setItem('blog-theme-mode', themeMode);
    setThemePanelOpen(false, true);
  }));
  appearanceToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    setThemePanelOpen(false);
    setAppearanceOpen(appearancePanel?.hidden !== false);
  });
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (appearancePanel && !appearancePanel.hidden && !appearancePanel.contains(target) && !appearanceToggle?.contains(target)) setAppearanceOpen(false);
    if (themePanel && !themePanel.hidden && !themePanel.contains(target) && !toggle?.contains(target)) setThemePanelOpen(false);
  });
  appearancePanel?.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    requestAnimationFrame(() => {
      if (!appearancePanel.contains(document.activeElement)) setAppearanceOpen(false);
    });
  });
  themePanel?.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    requestAnimationFrame(() => {
      if (!themePanel.contains(document.activeElement)) setThemePanelOpen(false);
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (themePanel && !themePanel.hidden) {
      event.preventDefault();
      setThemePanelOpen(false, true);
      return;
    }
    if (appearancePanel && !appearancePanel.hidden) {
      event.preventDefault();
      setAppearanceOpen(false);
      appearanceToggle?.focus();
    }
  });

  const navDropdowns = [...document.querySelectorAll('.nav-dropdown')];
  const setNavDropdownOpen = (dropdown, open) => {
    const button = dropdown.querySelector('.nav-dropdown__toggle');
    const menu = dropdown.querySelector('.nav-dropdown__menu');
    if (!button || !menu) return;
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    dropdown.classList.toggle('is-open', open);
  };
  const closeNavDropdowns = (restoreFocus = false) => {
    navDropdowns.forEach((dropdown) => {
      const wasOpen = dropdown.classList.contains('is-open');
      setNavDropdownOpen(dropdown, false);
      if (restoreFocus && wasOpen) dropdown.querySelector('.nav-dropdown__toggle')?.focus();
    });
  };
  navDropdowns.forEach((dropdown) => {
    const button = dropdown.querySelector('.nav-dropdown__toggle');
    dropdown.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!dropdown.contains(document.activeElement)) setNavDropdownOpen(dropdown, false);
      });
    });

    button?.addEventListener('click', (event) => {
      event.stopPropagation();
      const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
      closeNavDropdowns();
      if (shouldOpen) setNavDropdownOpen(dropdown, true);
    });
    button?.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      closeNavDropdowns();
      setNavDropdownOpen(dropdown, true);
      dropdown.querySelector('.nav-dropdown__menu a:not([hidden])')?.focus();
    });
    dropdown.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !dropdown.classList.contains('is-open')) return;
      event.preventDefault();
      closeNavDropdowns(true);
    });
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Node)) return;
    if (!navDropdowns.some((dropdown) => dropdown.contains(event.target))) closeNavDropdowns();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navDropdowns.some((dropdown) => dropdown.classList.contains('is-open'))) closeNavDropdowns(true);
  });


  const menuShelf = document.querySelector('#myMenu a[href$="#bookshelf"]');
  const menuAuthor = menuShelf?.nextElementSibling;
  if (menuShelf && menuAuthor && document.querySelector('#bookshelf')) {
    const syncShelfLink = () => {
      for (const link of [menuShelf, menuAuthor]) {
        const active = link === (location.hash === '#bookshelf' ? menuShelf : menuAuthor);
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    menuShelf.addEventListener('click', () => closeNavDropdowns());
    window.addEventListener('hashchange', syncShelfLink);
    syncShelfLink();
  }

  const searchTrigger = document.querySelector('#searchTrigger');
  const searchDialog = document.querySelector('#siteSearchDialog');
  const searchInput = document.querySelector('#siteSearchInput');
  const searchStatus = document.querySelector('#siteSearchStatus');
  const searchResults = document.querySelector('#siteSearchResults');
  const searchRetry = document.querySelector('#searchRetry');
  let searchIndexPromise = null;
  let searchIndexLoaded = false;
  let searchRevision = 0;

  const loadSearchIndex = () => {
    if (!searchDialog) return Promise.resolve([]);
    if (!searchIndexPromise) {
      const searchUrl = searchDialog.dataset.searchUrl;
      searchIndexPromise = fetch(searchUrl, { cache: 'force-cache' })
        .then((response) => {
          if (!response.ok) throw new Error('Search index unavailable');
          return response.text();
        })
        .then((xml) => {
          const documentXml = new DOMParser().parseFromString(xml, 'application/xml');
          if (documentXml.querySelector('parsererror')) throw new Error('Invalid search index');
          searchIndexLoaded = true;
          return [...documentXml.querySelectorAll('entry')].map((entry) => {
            const rawContent = entry.querySelector('content')?.textContent || '';
            const contentDocument = new DOMParser().parseFromString(rawContent, 'text/html');
            return {
              title: entry.querySelector('title')?.textContent || '未命名文章',
              url: entry.querySelector('url')?.textContent || '/',
              content: contentDocument.body.textContent.replace(/\s+/g, ' ').trim(),
            };
          });
        })
        .catch((error) => {
          searchIndexPromise = null;
          searchIndexLoaded = false;
          throw error;
        });
    }
    return searchIndexPromise;
  };

  // Keep user input literal, even when the search includes punctuation or markup.
  const highlightMatches = (element, text, query) => {
    const lower = text.toLowerCase();
    let start = 0;
    let index = lower.indexOf(query);
    while (index >= 0) {
      const mark = document.createElement('mark');
      mark.textContent = text.slice(index, index + query.length);
      element.append(text.slice(start, index), mark);
      start = index + query.length;
      index = lower.indexOf(query, start);
    }
    element.append(text.slice(start));
  };

  const searchExcerpt = (text, query) => {
    const match = Math.max(0, text.toLowerCase().indexOf(query));
    const before = Array.from(text.slice(Math.max(0, match - 20), match)).slice(-10).join('');
    const length = Math.max(36 - Array.from(before).length, Array.from(query).length);
    const after = Array.from(text.slice(match, match + length * 2)).slice(0, length).join('');
    return (before.length < match ? '…' : '') + before + after + (match + after.length < text.length ? '…' : '');
  };

  const renderSearchResults = (entries, rawQuery) => {
    if (!searchResults || !searchStatus) return;
    const query = rawQuery.trim().toLowerCase();
    searchResults.replaceChildren();
    searchDialog.scrollTop = 0;

    if (!query) {
      searchDialog.dataset.sprout = 'idle';
      searchStatus.textContent = entries.length ? '输入关键词，可按标题或正文搜索全部文章。' : '暂无可搜索的文章，稍后再来看看。';
      return;
    }

    const matches = entries
      .map((entry) => {
        const title = entry.title.toLowerCase();
        const content = entry.content.toLowerCase();
        const titleMatch = title.includes(query);
        const contentMatch = content.includes(query);
        return { ...entry, score: titleMatch ? 2 : contentMatch ? 1 : 0 };
      })
      .filter((entry) => entry.score > 0)
      .sort((first, second) => second.score - first.score)
      .slice(0, 8);

    searchDialog.dataset.sprout = matches.length ? 'bloom' : 'rest';
    searchStatus.textContent = matches.length
      ? `找到 ${matches.length} 篇相关文章`
      : `没有找到与“${rawQuery.trim()}”相关的文章，试试其他关键词。`;

    matches.forEach((entry) => {
      const result = document.createElement('a');
      result.className = 'search-result';
      result.href = entry.url;

      const title = document.createElement('strong');
      highlightMatches(title, entry.title, query);
      const summary = document.createElement('span');
      highlightMatches(summary, searchExcerpt(entry.content, query), query);
      const arrow = document.createElement('i');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';

      result.append(title, summary, arrow);
      searchResults.append(result);
    });
  };

  const updateSearch = () => {
    if (!searchDialog?.open) return;
    const revision = ++searchRevision;
    const query = searchInput?.value || '';
    searchResults?.setAttribute('aria-busy', 'true');
    if (searchRetry) searchRetry.hidden = true;
    if (!searchIndexLoaded) {
      searchDialog.dataset.sprout = query.trim() ? 'growing' : 'idle';
      searchResults?.replaceChildren();
      if (searchStatus) searchStatus.textContent = '正在加载文章索引…';
    }
    loadSearchIndex()
      .then((entries) => {
        if (revision === searchRevision && searchDialog.open) renderSearchResults(entries, query);
      })
      .catch(() => {
        if (revision !== searchRevision || !searchDialog.open) return;
        searchDialog.dataset.sprout = 'idle';
        searchResults?.replaceChildren();
        if (searchStatus) searchStatus.textContent = '搜索暂时不可用，请检查网络后重试。';
        if (searchRetry) searchRetry.hidden = false;
      })
      .finally(() => {
        if (revision === searchRevision) searchResults?.setAttribute('aria-busy', 'false');
      });
  };

  const openSearch = () => {
    if (!searchDialog) return;
    setAppearanceOpen(false);
    if (!searchDialog.open) searchDialog.showModal();
    document.body.classList.add('search-open');
    requestAnimationFrame(() => searchInput?.focus());
    updateSearch();
  };

  const resetSearchState = () => {
    searchRevision += 1;
    searchResults?.setAttribute('aria-busy', 'false');
    document.body.classList.remove('search-open');
  };
  const closeSearch = () => {
    resetSearchState();
    if (searchDialog?.open) searchDialog.close();
  };

  searchTrigger?.addEventListener('click', openSearch);
  document.querySelector('[data-search-close]')?.addEventListener('click', closeSearch);
  searchDialog?.addEventListener('close', resetSearchState);
  searchDialog?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    closeSearch();
  });
  searchDialog?.addEventListener('click', (event) => {
    if (event.target === searchDialog) closeSearch();
  });
  searchInput?.addEventListener('input', updateSearch);
  searchRetry?.addEventListener('click', () => {
    searchInput?.focus();
    updateSearch();
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });

  const gallerySearch = document.querySelector('#gallerySearch');
  const galleryFilters = [...document.querySelectorAll('[data-gallery-filter]')];
  const galleryPhotos = [...document.querySelectorAll('[data-gallery-photo]')];
  const galleryAlbums = [...document.querySelectorAll('[data-gallery-album]')];
  const galleryCards = galleryPhotos.length ? galleryPhotos : galleryAlbums;
  const galleryPhotoCount = document.querySelector('#galleryPhotoCount');
  const galleryEmpty = document.querySelector('#galleryEmpty');
  const galleryGrid = document.querySelector('#galleryGrid');
  const galleryViewOptions = [...document.querySelectorAll('[data-gallery-view]')];
  let activeGalleryFilter = 'all';
  const filterGallery = () => {
    const query = gallerySearch?.value.trim().toLowerCase() || '';
    let visible = 0;
    galleryCards.forEach((card) => {
      const categories = (card.dataset.galleryCategory || '').split(/\s+/);
      const searchText = `${card.dataset.gallerySearch || ''} ${card.textContent || ''}`.toLowerCase();
      const matchesCategory = activeGalleryFilter === 'all' || categories.includes(activeGalleryFilter);
      const matchesSearch = !query || searchText.includes(query);
      card.hidden = !(matchesCategory && matchesSearch);
      if (!card.hidden) visible += 1;
    });
    if (galleryPhotoCount) {
      galleryPhotoCount.textContent = activeGalleryFilter === 'all' && !query
        ? `共 ${galleryPhotos.length} 张照片`
        : `找到 ${visible} 张照片 · 共 ${galleryPhotos.length} 张`;
    }
    if (galleryEmpty) galleryEmpty.hidden = visible > 0;
  };
  galleryFilters.forEach((filter) => filter.addEventListener('click', () => {
    activeGalleryFilter = filter.dataset.galleryFilter || 'all';
    galleryFilters.forEach((item) => item.setAttribute('aria-pressed', String(item === filter)));
    filterGallery();
  }));
  gallerySearch?.addEventListener('input', filterGallery);
  filterGallery();

  const applyGalleryView = (view) => {
    if (!galleryGrid) return;
    const layout = view === 'list' ? 'list' : 'grid';
    galleryGrid.dataset.galleryLayout = layout;
    galleryViewOptions.forEach((option) => option.setAttribute('aria-pressed', String(option.dataset.galleryView === layout)));
  };
  applyGalleryView(storage.getItem('blog-gallery-view'));
  galleryViewOptions.forEach((option) => option.addEventListener('click', () => {
    const view = option.dataset.galleryView === 'list' ? 'list' : 'grid';
    motion.rearrange(galleryGrid, '[data-gallery-photo]:not([hidden])', () => applyGalleryView(view));
    storage.setItem('blog-gallery-view', view);
  }));

  // Image preview and gestures are handled by lightbox.js.

  const guestbookForm = document.querySelector('#guestbookForm');
  guestbookForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = document.querySelector('#guestbookName')?.value.trim() || '一位访客';
    const message = document.querySelector('#guestbookMessage')?.value.trim();
    if (!message) return;
    const title = `留言：来自 ${name}`;
    const body = `**称呼**：${name}\n\n${message}`;
    const issueUrl = `https://github.com/sunny-0501/sunny-0501.github.io/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
    document.dispatchEvent(new Event('houseboat:letter'));
  });

  const quoteCard = document.querySelector('.quote-card');
  const quoteSlides = [...document.querySelectorAll('.quote-slide')];
  const quoteControls = [...document.querySelectorAll('.quote-control')];
  let quoteIndex = 0;
  const showQuote = (nextIndex) => {
    if (!quoteSlides.length) return;
    quoteIndex = (nextIndex + quoteSlides.length) % quoteSlides.length;
    quoteSlides.forEach((slide, index) => {
      const active = index === quoteIndex;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.inert = !active;
    });
    quoteControls.forEach((control, index) => {
      const active = index === quoteIndex;
      control.classList.toggle('is-active', active);
      control.setAttribute('aria-selected', String(active));
      control.tabIndex = active ? 0 : -1;
    });
  };
  quoteControls.forEach((control, index) => control.addEventListener('click', () => showQuote(index)));
  quoteCard?.querySelector('[role="tablist"]')?.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? quoteSlides.length - 1 : quoteIndex + (event.key === 'ArrowRight' ? 1 : -1);
    showQuote(next);
    quoteControls[quoteIndex]?.focus();
  });

  const backToTop = document.querySelector('#backToTop');
  const readingProgress = document.querySelector('#readingProgressBar');
  const articleContent = document.querySelector('.article-content');
  const siteHeader = document.querySelector('.site-header');
  const headerBar = document.querySelector('.site-header-bar') || siteHeader;
  const syncHeaderHeight = () => {
    if (headerBar) document.documentElement.style.setProperty('--site-header-height', `${Math.ceil(headerBar.getBoundingClientRect().height)}px`);
  };
  syncHeaderHeight();
  if (headerBar && 'ResizeObserver' in window) new ResizeObserver(syncHeaderHeight).observe(headerBar);
  const readingEntry = document.querySelector('[data-reading-entry]');
  const readingShelf = document.querySelector('[data-reading-shelf]');
  const saveButtons = [...document.querySelectorAll('[data-reading-save]')];
  const readingSave = document.querySelector('.reading-save');
  const readingNotice = document.querySelector('[data-reading-notice]');
  let noticeTimer;
  const dismissNotice = () => {
    if (!readingNotice || readingNotice.contains(document.activeElement)) return;
    readingNotice.hidden = true;
    clearTimeout(noticeTimer);
  };
  const showNotice = (message, showLink) => {
    if (!readingNotice) return;
    readingNotice.querySelector('[data-notice-text]').textContent = message;
    readingNotice.querySelector('[data-reading-link]').hidden = !showLink;
    readingNotice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(dismissNotice, 6000);
  };
  readingNotice?.addEventListener('focusout', () => requestAnimationFrame(dismissNotice));
  document.querySelector('[data-reading-top]')?.addEventListener('click', () => {
    readingEntry.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: motion.allowed() ? 'smooth' : 'instant' });
  });
  const mobileToc = document.querySelector('#articleContents');
  document.querySelector('[data-reading-toc]')?.addEventListener('click', () => {
    if (!mobileToc) return;
    mobileToc.open = true;
    mobileToc.querySelector('summary').focus({ preventScroll: true });
    mobileToc.scrollIntoView({ block: 'start', behavior: motion.allowed() ? 'smooth' : 'instant' });
  });
  const readingResume = document.querySelector('[data-reading-resume]');
  const readingStatus = document.querySelector('[data-reading-status]');
  const readingSaveMark = readingSave?.querySelector('[data-reading-mark]');
  let readingSaveFeedbackTimer = null;
  const stopReadingSaveFeedback = () => {
    window.clearTimeout(readingSaveFeedbackTimer);
    readingSave?.classList.remove('is-feedback', 'is-bookmarking');
  };
  const syncReadingSaveFeedback = () => { if (reducedMotion.matches || document.hidden) stopReadingSaveFeedback(); };
  if (readingSave) {
    motionMedia.addEventListener('change', syncReadingSaveFeedback);
    windIntensity?.addEventListener('input', syncReadingSaveFeedback);
    document.addEventListener('visibilitychange', syncReadingSaveFeedback);
  }
  const readingListKey = 'houseboat-reading-list-v1';
  const readingHistoryKey = 'houseboat-reading-history-v1';
  const readReadingArray = (key) => {
    try {
      const value = JSON.parse(storage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  };
  const safeReadingUrl = (value) => {
    try {
      const url = new URL(value, window.location.origin);
      return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : null;
    } catch { return null; }
  };
  const normalizeReadingItem = (item) => {
    const url = safeReadingUrl(item?.url);
    if (!url || !item?.title) return null;
    return {
      url,
      title: String(item.title).slice(0, 160),
      category: String(item.category || '随笔').slice(0, 30),
      date: String(item.date || '').slice(0, 20),
      minutes: Math.max(1, Number(item.minutes) || 1),
      progress: Math.max(0, Math.min(1, Number(item.progress) || 0)),
      lastReadAt: Number(item.lastReadAt) || 0,
    };
  };
  let readingList = readReadingArray(readingListKey).map(normalizeReadingItem).filter(Boolean);
  let readingHistory = readReadingArray(readingHistoryKey).map(normalizeReadingItem).filter(Boolean);
  const currentReading = readingEntry ? normalizeReadingItem({
    url: readingEntry.dataset.readingUrl,
    title: readingEntry.dataset.readingTitle,
    category: readingEntry.dataset.readingCategory,
    date: readingEntry.dataset.readingDate,
    minutes: readingEntry.dataset.readingMinutes,
  }) : null;
  const writeReadingArray = (key, entries) => storage.setItem(key, JSON.stringify(entries));
  const readingHistoryFor = (url) => readingHistory.find((item) => item.url === url);
  let currentReadingProgress = currentReading ? (readingHistoryFor(currentReading.url)?.progress || 0) : 0;
  const bookmark = document.querySelector('[data-resume-bookmark]');
  const syncResume = () => {
    const progress = currentReadingProgress;
    if (bookmark) {
      bookmark.hidden = progress < .05 || progress >= .96 || Boolean(location.hash) || scrollY > 1;
      if (!bookmark.hidden) bookmark.textContent = `接着读 · ${Math.round(progress * 100)}%`;
    }
    if (readingResume) {
      readingResume.hidden = progress < .05 || progress >= .96;
      if (!readingResume.hidden) readingResume.textContent = `继续上次阅读 · ${Math.round(progress * 100)}%`;
    }
  };
  const updateReadingTools = () => {
    if (!currentReading || !readingSave) return;
    const saved = readingList.some((item) => item.url === currentReading.url);
    readingEntry.classList.toggle('has-bookmark', saved);
    saveButtons.forEach((button) => {
      button.hidden = false;
      button.setAttribute('aria-pressed', String(saved));
      button.classList.toggle('is-saved', saved);
      const savedLabel = button === readingSave ? '移出阅读清单' : '已收藏';
      button.querySelector('[data-reading-save-label]').textContent = saved ? savedLabel : button.dataset.label;
      button.title = saved ? '移出阅读清单' : '加入阅读清单，仅保存在此浏览器';
    });
    if (readingSaveMark) readingSaveMark.textContent = saved ? '✦' : '＋';
    if (readingStatus) {
      readingStatus.querySelector('[data-reading-message]').textContent = saved
        ? '已加入阅读清单，仅保存在此浏览器。' : '读到喜欢的文章，可以先放进清单。';
      readingStatus.querySelector('[data-reading-link]').hidden = !saved;
    }
    syncResume();
  };
  const undo = readingShelf?.querySelector('.shelf-undo');
  const undoButton = undo?.querySelector('button');
  let removed;
  let undoTimer;
  const clearUndo = () => {
    clearTimeout(undoTimer);
    removed = null;
    if (undo) undo.hidden = true;
  };
  const expireUndo = () => {
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { if (!undo?.matches(':focus-within, :hover')) clearUndo(); }, 8000);
  };
  undo?.addEventListener('focusout', expireUndo);
  undo?.addEventListener('pointerleave', expireUndo);
  undoButton?.addEventListener('click', () => {
    if (!removed) return;
    const { item, index } = removed;
    readingList.splice(index, 0, item);
    writeReadingArray(readingListKey, readingList);
    clearUndo();
    renderReadingShelf();
    const restored = readingShelf.querySelector('[data-reading-list]').children[index];
    restored.querySelector('a').focus();
    motion.play(restored, [{ opacity: .45, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }]);
  });
  window.addEventListener('pagehide', clearUndo);
  const makeReadingCard = (item, removable) => {
    const card = document.createElement('article');
    card.className = 'reading-card';
    const progressValue = readingHistoryFor(item.url)?.progress ?? item.progress;
    if (progressValue >= .96) card.classList.add('is-read');
    const link = document.createElement('a');
    link.className = 'reading-card__link';
    link.href = item.url;
    const meta = document.createElement('span');
    meta.className = 'reading-card__meta';
    meta.textContent = [item.category, item.date, `${item.minutes} 分钟`].filter(Boolean).join(' · ');
    const title = document.createElement('strong');
    title.textContent = item.title;
    link.append(meta, title);
    card.append(link);
    if (progressValue > 0) {
      const progress = document.createElement('div');
      progress.className = 'reading-card__progress';
      progress.setAttribute('aria-label', `已读 ${Math.round(progressValue * 100)}%`);
      const bar = document.createElement('span');
      bar.style.width = `${Math.round(progressValue * 100)}%`;
      progress.append(bar);
      card.append(progress);
    }
    if (removable) {
      const remove = document.createElement('button');
      remove.className = 'reading-card__remove';
      remove.type = 'button';
      remove.textContent = '移除';
      remove.setAttribute('aria-label', `从阅读清单移除：${item.title}`);
      remove.addEventListener('click', () => {
        const index = readingList.findIndex(entry => entry.url === item.url);
        if (index < 0) return;
        removed = { index, item };
        readingList.splice(index, 1);
        writeReadingArray(readingListKey, readingList);
        const parent = card.parentElement;
        const box = card.getBoundingClientRect();
        motion.rearrange(parent, '.reading-card', () => card.remove());
        if (!readingList.length) renderReadingShelf();
        else updateShelfCount();
        undo.hidden = false;
        undo.querySelector('span').textContent = `已移除《${item.title}》`;
        expireUndo();
        const adjacent = parent.children[Math.min(index, readingList.length - 1)];
        (adjacent?.querySelector('button') || undoButton).focus({ preventScroll: true });
        if (!motion.allowed()) return;
        // Use the detached card for a short exit. The real list is already interactive.
        card.inert = true;
        card.classList.add('shelf-exit');
        Object.assign(card.style, { top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px` });
        document.body.append(card);
        const exit = motion.play(card, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(30px) rotate(2deg)' }], { duration: 180 });
        if (exit) exit.finished.then(() => card.remove(), () => card.remove());
        else card.remove();
      });
      card.append(remove);
    }
    return card;
  };
  function updateShelfCount() {
    const summary = readingShelf.querySelector('[data-reading-shelf-summary]');
    if (summary) summary.textContent = readingList.length ? `已收藏 ${readingList.length} 篇，记录只保存在当前浏览器。` : '把想读的文章留在这里。';
  }
  function renderReadingShelf() {
    if (!readingShelf) return;
    const list = readingShelf.querySelector('[data-reading-list]');
    const history = readingShelf.querySelector('[data-reading-history]');
    updateShelfCount();
    if (list) {
      list.replaceChildren();
      if (!readingList.length) {
        const empty = document.createElement('p');
        empty.className = 'reading-shelf__empty';
        empty.textContent = '还没有收藏文章，遇到想慢慢读的内容就先加入清单。';
        list.append(empty);
      } else readingList.forEach((item) => list.append(makeReadingCard(item, true)));
    }
    if (history) {
      history.replaceChildren();
      const recent = readingHistory.slice().sort((first, second) => second.lastReadAt - first.lastReadAt).slice(0, 5);
      if (!recent.length) {
        const empty = document.createElement('p');
        empty.className = 'reading-shelf__empty';
        empty.textContent = '打开一篇文章后，这里会留下最近的阅读足迹。';
        history.append(empty);
      } else recent.forEach((item) => history.append(makeReadingCard(item, false)));
    }
  }
  const toggleSaved = (event) => {
    if (!currentReading) return;
    const saved = readingList.some((item) => item.url === currentReading.url);
    const nextList = saved ? readingList.filter((item) => item.url !== currentReading.url) : [currentReading, ...readingList].slice(0, 30);
    if (!writeReadingArray(readingListKey, nextList)) {
      const message = '浏览器无法保存清单，请检查本地存储设置。';
      readingStatus.querySelector('[data-reading-message]').textContent = message;
      showNotice(message, false);
      return;
    }
    readingList = nextList;
    updateReadingTools();
    if (event.currentTarget !== readingSave) {
      showNotice(saved ? '已移出阅读清单' : '已收藏，仅保存在此浏览器', !saved);
    } else dismissNotice();
    stopReadingSaveFeedback();
    if (readingSave && !reducedMotion.matches && !document.hidden) {
      void readingSave.offsetWidth;
      readingSave.classList.add('is-feedback');
      if (!saved) readingSave.classList.add('is-bookmarking');
      readingSaveFeedbackTimer = window.setTimeout(stopReadingSaveFeedback, 760);
    }
  };
  saveButtons.forEach((button) => button.addEventListener('click', toggleSaved));
  // The shelf may have changed in another tab or while this page was in history.
  if (readingEntry || readingShelf) {
    const reloadList = () => {
      readingList = readReadingArray(readingListKey).map(normalizeReadingItem).filter(Boolean);
      dismissNotice();
      clearUndo();
      updateReadingTools();
      renderReadingShelf();
    };
    window.addEventListener('pageshow', (event) => { if (event.persisted) reloadList(); });
    window.addEventListener('storage', (event) => { if (!event.key || event.key === readingListKey) reloadList(); });
  }
  const resumeReading = () => {
    const progress = currentReadingProgress;
    if (!articleContent || !progress) return;
    refreshArticleMetrics();
    const line = articleStart + progress * articleDistance;
    const target = [...articleContent.children].find(node => node.getBoundingClientRect().bottom + scrollY >= line);
    window.scrollTo({ top: Math.max(0, line - innerHeight * .35), behavior: motion.allowed() ? 'smooth' : 'instant' });
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    motion.play(target, [{ backgroundColor: 'transparent' }, { backgroundColor: '#eec55c50', offset: .36 }, { backgroundColor: 'transparent' }], { duration: 1400 });
  };
  readingResume?.addEventListener('click', resumeReading);
  bookmark?.addEventListener('click', resumeReading);
  renderReadingShelf();
  if (currentReading && !readingHistoryFor(currentReading.url)) {
    readingHistory = [{ ...currentReading, lastReadAt: Date.now() }, ...readingHistory].slice(0, 12);
    writeReadingArray(readingHistoryKey, readingHistory);
    renderReadingShelf();
  }
  if (currentReading) {
    readingHistory = readingHistory.map((item) => item.url === currentReading.url ? { ...item, title: currentReading.title, category: currentReading.category, date: currentReading.date, minutes: currentReading.minutes } : item);
  }
  updateReadingTools();
  let readingSaveTimer = null;
  let lastSavedReadingProgress = currentReadingProgress;
  let latestReadingProgress = currentReadingProgress;
  let hasReadScroll = window.scrollY > 0;
  const rememberReadingProgress = (progress) => {
    if (!currentReading || Math.abs(progress - lastSavedReadingProgress) < .015 && (progress < .96 || lastSavedReadingProgress >= .96)) return;
    lastSavedReadingProgress = progress;
    readingHistory = [{ ...currentReading, progress, lastReadAt: Date.now() }, ...readingHistory.filter((item) => item.url !== currentReading.url)].slice(0, 12);
    writeReadingArray(readingHistoryKey, readingHistory);
    currentReadingProgress = progress;
    syncResume();
  };
  const scheduleReadingProgress = (progress) => {
    latestReadingProgress = progress;
    if (progress >= .96 && !readingEntry.dataset.finished) {
      readingEntry.dataset.finished = 'true';
      document.dispatchEvent(new Event('houseboat:finished'));
    }
    window.clearTimeout(readingSaveTimer);
    readingSaveTimer = window.setTimeout(() => rememberReadingProgress(progress), 260);
  };
  window.addEventListener('pagehide', () => {
    window.clearTimeout(readingSaveTimer);
    stopReadingSaveFeedback();
    if (hasReadScroll) rememberReadingProgress(latestReadingProgress);
  });
  let scrollTicking = false;
  let articleStart = 0;
  let articleDistance = 1;
  let readingJourneyStart = 0;
  let readingJourneyDistance = 1;

  const setClass = (element, className, enabled) => {
    if (!element || element.classList.contains(className) === enabled) return;
    element.classList.toggle(className, enabled);
  };

  const refreshArticleMetrics = () => {
    if (!articleContent) return;
    articleStart = articleContent.getBoundingClientRect().top + window.scrollY;
    articleDistance = Math.max(articleContent.offsetHeight - window.innerHeight * .65, 1);
    const maximumScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
    const journeyStart = readingEntry ? readingEntry.getBoundingClientRect().top + window.scrollY : articleStart;
    readingJourneyStart = Math.min(journeyStart, Math.max(maximumScroll - window.innerHeight, 0));
    readingJourneyDistance = Math.max(maximumScroll - readingJourneyStart, 1);
  };

  const updateScrollInterface = () => {
    const scrollTop = window.scrollY;
    setClass(backToTop, 'is-visible', scrollTop > 520);
    if (backToTop) backToTop.inert = scrollTop <= 520;
    setClass(siteHeader, 'navbar-sticky-shadow', scrollTop > 14);
    setClass(headerBar, 'is-scrolled', scrollTop > 14);
    if (readingEntry) {
      const keepNavigation = siteHeader.querySelector(':focus-visible, [aria-expanded="true"]');
      setClass(headerBar, 'is-reading', scrollTop > 96 && !keepNavigation);
    }
    if (readingProgress && articleContent) {
      const progress = Math.min(1, Math.max(0, (scrollTop - articleStart + window.innerHeight * .35) / articleDistance));
      const journeyProgress = Math.min(1, Math.max(0, (scrollTop - readingJourneyStart) / readingJourneyDistance));
      readingProgress.style.setProperty('--reading-progress-value', String(journeyProgress));
      if (hasReadScroll) scheduleReadingProgress(progress);
    }
    scrollTicking = false;
  };

  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(updateScrollInterface);
  };

  if (articleContent && 'ResizeObserver' in window) {
    new ResizeObserver(() => { refreshArticleMetrics(); requestScrollUpdate(); }).observe(articleContent);
  }
  refreshArticleMetrics();
  if (readingEntry) {
    siteHeader.addEventListener('focusout', requestScrollUpdate);
    window.addEventListener('scroll', dismissNotice, { passive: true });
    mobileToc?.addEventListener('toggle', () => { refreshArticleMetrics(); requestScrollUpdate(); });
  }
  window.addEventListener('scroll', () => { hasReadScroll = true; requestScrollUpdate(); }, { passive: true });
  window.addEventListener('resize', () => {
    syncHeaderHeight();
    refreshArticleMetrics();
    requestScrollUpdate();
  });
  updateScrollInterface();
  // The return control and its flight share a single scroll handler in margins.js.

  const tocLinks = [...document.querySelectorAll('.article-toc a, .article-mobile-toc a')];
  const headingForLink = (link) => {
    try { return document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch { return null; }
  };
  const tocHeadings = [...new Set(tocLinks.map(headingForLink).filter(Boolean))];
  if (tocHeadings.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find((item) => item.isIntersecting);
      if (!entry) return;
      tocLinks.forEach((link) => {
        const active = headingForLink(link) === entry.target;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-18% 0px -60% 0px' });
    tocHeadings.forEach((heading) => observer.observe(heading));
  }

  // Reveal navigational cards once; article text always stays visible.
  const revealSelector = '.explore-card, .link-card, .post-nav-card';
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('reveal-pending');
        if (!reducedMotion.matches) {
          entry.target.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
        }
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px 40px 0px', threshold: 0 });
    document.querySelectorAll(revealSelector).forEach((element) => {
      if (element.getBoundingClientRect().top < window.innerHeight || element.hidden) return;
      element.classList.add('reveal-pending');
      revealObserver.observe(element);
    });
  }
  window.addEventListener('pageshow', () => {
    document.querySelectorAll('.reveal-pending').forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        element.classList.remove('reveal-pending');
        revealObserver?.unobserve(element);
      }
    });
    refreshArticleMetrics();
    requestScrollUpdate();
  });
})();
