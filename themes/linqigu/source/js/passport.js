(() => {
  'use strict';
  const body = document.body;
  const key = 'houseboat-passport-v1';
  const albums = body.dataset.albums.split(',').filter(Boolean);
  const stations = [...document.querySelectorAll('[data-scene-image]')];
  const entry = document.querySelector('[data-reading-entry]');
  const passport = document.querySelector('#passport');
  let log = {};
  let persistent = true;
  function record(list, id, award) {
    if (persistent) {
      try { log = JSON.parse(localStorage.getItem(key)) || {}; } catch { persistent = false; }
    }
    if (typeof log !== 'object' || Array.isArray(log)) log = {};
    for (const name of ['posts', 'stations', 'albums']) if (!Array.isArray(log[name])) log[name] = [];
    if (!log.stamps || typeof log.stamps !== 'object') log.stamps = {};
    let changed = false;
    const stamp = name => {
      if (log.stamps[name]) return;
      const now = new Date();
      log.stamps[name] = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('.');
      changed = true;
    };
    stamp('arrival');
    if (award) stamp(award);
    if (id && !log[list].includes(id)) { log[list].push(id); changed = true; }
    if (log.posts.length >= 5) stamp('reader');
    if (albums.length && albums.every(name => log.albums.includes(name))) stamp('gallery');
    if (stations.length && stations.every(img => log.stations.includes(img.dataset.sceneTone))) stamp('wanderer');
    if (persistent && changed) {
      try { localStorage.setItem(key, JSON.stringify(log)); } catch { persistent = false; }
    }
    if (!passport) return;
    passport.querySelector('[data-storage]').textContent = persistent ? '日期和足迹只保存在这台设备的当前浏览器里。' : '浏览器存储不可用，本页的邮戳无法保留。';
    for (const seal of passport.querySelectorAll('[data-stamp]')) {
      const date = log.stamps[seal.dataset.stamp];
      seal.classList.toggle('inked', Boolean(date));
      seal.querySelector('time').textContent = date || '待盖章';
    }
  }
  record('albums', body.dataset.album);
  window.addEventListener('storage', event => { if (event.key === key) record(); });
  window.addEventListener('pageshow', event => { if (event.persisted) record(); });
  document.addEventListener('houseboat:letter', () => record(null, null, 'letter'));
  if (entry) {
    const night = () => { const h = new Date().getHours(); return h >= 23 || h < 5; };
    if (night()) record(null, null, 'night');
    document.addEventListener('houseboat:finished', () => record('posts', entry.dataset.readingUrl, night() ? 'night' : null));
  }

  const copy = document.querySelector('[data-voyages]');
  const stories = copy ? JSON.parse(copy.dataset.voyages) : [];
  const pick = items => items[Math.floor(Math.random() * items.length)];
  for (const cat of document.querySelectorAll('[data-cat]')) {
    const older = cat.dataset.cat ? JSON.parse(cat.dataset.cat) : stories.slice(1).map(item => item.href);
    cat.href = pick(older) || cat.href;
    if (copy) {
      const shelf = cat.parentElement;
      const landscape = document.querySelector('.cover-landscape');
      const byWindow = Math.random() < .22;
      const perch = () => (byWindow || body.dataset.light === 'dawn' ? landscape : shelf).append(cat);
      document.addEventListener('houseboat:light', perch);
      perch();
    }
  }
  if (!copy) return;
  record('stations', stations[0].dataset.sceneTone);
  const title = copy.querySelector('h1');
  const bio = copy.querySelector('.cover-bio');
  const link = copy.querySelector('.journal-button');
  const byline = copy.querySelector('.cover-byline span');
  const original = [title, bio, link, byline].map(el => [el, [...el.childNodes]]);
  const book = link.querySelector('svg').cloneNode(true);
  const arrow = document.createElement('span');
  arrow.textContent = '→';
  arrow.setAttribute('aria-hidden', 'true');
  document.addEventListener('houseboat:scenechange', ({detail}) => {
    const {index, name, tone, shuffle} = detail;
    record('stations', tone);
    const older = stories.slice(1).filter(item => item.href !== link.getAttribute('href'));
    const story = shuffle ? pick(older) || pick(stories) : stories.find(item => item.station === index);
    copy.classList.toggle('at-station', Boolean(story));
    copy.querySelector('.voyage-index').hidden = !story;
    if (!story) {
      original.forEach(([el, nodes]) => el.replaceChildren(...nodes));
      link.href = '#articles';
      return;
    }
    byline.textContent = (shuffle ? '漫游旧文' : '第 ' + String(index + 1).padStart(2, '0') + ' 站') + '　·　' + name;
    const text = /[。！？]$/.test(story.title) ? story.title : story.title + '。';
    const cut = text.includes('，') ? text.indexOf('，') + 1 : Math.ceil(text.length / 2);
    const second = document.createElement('span');
    second.textContent = text.slice(cut);
    title.replaceChildren(text.slice(0, cut), second);
    title.style.setProperty('--line-length', Math.max(9, cut, text.length - cut));
    bio.replaceChildren();
    story.intro.split('|').forEach((line, i) => { if (i) bio.append(document.createElement('br')); bio.append(line); });
    link.href = story.href;
    link.replaceChildren(book, '读这篇手记', arrow);
  });
})();
