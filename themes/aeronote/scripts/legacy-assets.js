'use strict';
// Keep pre-existing album URLs available without duplicating the old image files.
const fs = require('node:fs');
const path = require('node:path');
hexo.extend.filter.register('after_generate', async function preserveAlbumAssets() {
  const directory = path.join(hexo.base_dir, 'themes', 'linqigu', 'source', 'images');
  if (!fs.existsSync(directory)) return;
  for (const entry of await fs.promises.readdir(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(png|jpe?g|svg|webp)$/i.test(entry.name)) continue;
    const route = 'images/' + entry.name;
    if (!hexo.route.get(route)) hexo.route.set(route, () => fs.createReadStream(path.join(directory, entry.name)));
  }
});
