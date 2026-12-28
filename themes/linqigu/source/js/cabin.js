(() => {
  'use strict';
  const scene = document.querySelector('.cabin-scene');
  const view = scene.querySelector('#cabinView');
  const base = view.getAttribute('href').replace(/[^/]+$/, '');
  const notice = document.getElementById('cabinNotice');
  const windowButton = scene.querySelector('[data-object="window"]');
  const radio = scene.querySelector('[data-object="radio"]');
  const views = [['hillside.webp','晴日草坡'], ['sea-train.jpg','海上电车'], ['meadow-afternoon.jpg','午后原野'], ['sea-flight.jpg','海上飞行'], ['hat-shop.jpg','街角帽店']];
  let index = 0;
  function paintWindow() {
    const night = !index && document.body.classList.contains('dark');
    view.setAttribute('href', base + (night ? 'hillside-night.webp' : views[index][0]));
    windowButton.title = '窗外是' + (night ? '月下草坡' : views[index][1]) + '，点击换景';
  }
  windowButton.hidden = false;
  windowButton.addEventListener('click', () => {
    index = (index + 1) % views.length;
    paintWindow();
    notice.textContent = windowButton.title;
  });
  document.addEventListener('houseboat:light', paintWindow);
  paintWindow();

  // One locally synthesized soundscape at a time, started by a user gesture.
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  let channel = 0;
  let context, timer;
  function waves(ctx, output) {
    const noise = ctx.createBuffer(1, 4 * ctx.sampleRate, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const sea = ctx.createBufferSource();
    sea.buffer = noise;
    sea.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = 520;
    const tide = ctx.createOscillator();
    tide.frequency.value = .14;
    const depth = ctx.createGain();
    depth.gain.value = 300;
    tide.connect(depth).connect(filter.frequency);
    sea.connect(filter).connect(output);
    tide.start();
    sea.start();
  }
  function chimes(ctx, output) {
    const steps = [0, 7, 14, 16, 9, 0, 12, 7, 4, 14, 9, 19, 7, 2, 12, 4];
    let beat = 0;
    const play = () => {
      const note = ctx.createOscillator();
      const volume = ctx.createGain();
      const now = ctx.currentTime;
      note.frequency.value = 220 * 2 ** (steps[beat++ % steps.length] / 12);
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(.22, now + .055);
      volume.gain.exponentialRampToValueAtTime(.0001, now + 2.6);
      note.connect(volume).connect(output);
      note.start();
      note.stop(now + 2.7);
      timer = setTimeout(play, beat % 4 ? 480 : 1380);
    };
    play();
  }
  function stop() {
    clearTimeout(timer);
    context?.close().catch(() => {});
    context = null;
    channel = 0;
    scene.classList.remove('playing');
    radio.textContent = '电台 · 关';
    radio.title = '播放水声';
  }
  radio.hidden = false;
  stop();
  radio.addEventListener('click', async () => {
    const next = (channel + 1) % 3;
    stop();
    notice.textContent = '电台已关闭';
    if (!next) return;
    let ctx;
    try {
      channel = next;
      ctx = context = new Audio();
      await ctx.resume();
      if (ctx !== context) return;
      const output = ctx.createGain();
      output.gain.value = .18;
      output.connect(ctx.destination);
      (next === 1 ? waves : chimes)(ctx, output);
      scene.classList.add('playing');
      radio.textContent = next === 1 ? '电台 · 水声' : '电台 · 琴音';
      radio.title = next === 1 ? '切到琴音' : '关闭电台';
      notice.textContent = radio.textContent + '，再点一次' + radio.title;
    } catch {
      if (ctx && ctx !== context) return;
      stop();
      notice.textContent = '暂时无法播放声音。';
    }
  });
  window.addEventListener('pagehide', stop);
})();
