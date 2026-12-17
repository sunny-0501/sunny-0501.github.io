'use strict';

const { readFileSync } = require('node:fs');

// Publish the pinned browser build alongside the theme, keeping its license header.
hexo.extend.generator.register('cover-motion', () => ({
  path: 'js/gsap.min.js',
  data: readFileSync(require.resolve('gsap/dist/gsap.min.js'))
}));
