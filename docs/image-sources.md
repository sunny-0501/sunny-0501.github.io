# 新增配图来源

以下四张场景配图来自吉卜力工作室发布的作品剧照。本地文件已压缩到 1280px 宽，页面无需向图片站发起请求。

| 本地文件（主题 images/） | 原始图片 | 作品 |
| --- | --- | --- |
| meadow-afternoon.jpg | https://www.ghibli.jp/gallery/majo001.jpg | 魔女宅急便 |
| sea-flight.jpg | https://www.ghibli.jp/gallery/chihiro032.jpg | 千与千寻 |
| sea-train.jpg | https://www.ghibli.jp/gallery/chihiro042.jpg | 千与千寻 |
| hat-shop.jpg | https://www.ghibli.jp/gallery/howl001.jpg | 哈尔的移动城堡 |

官方作品与图片页：https://www.ghibli.jp/works/ 。友链卡片里的风景为本站配图，不表示对应博主的作品或头像。

## 吉卜力画舫 Logo

初版为绿顶帆船。根据反馈加入龙猫式森林精灵后，又将敞口小木舟改为带舱体的木屋画舫。本次以木屋画舫图为参考精修，减少密集纹理、光晕和装饰，让船身、船舱和角色在小尺寸下更清楚。

最终版由 PI-Desktop `GenerateImages` 使用 `gpt-image-2.6-sunburst` 编辑生成 1 张图。保留灰色尖耳森林精灵、两只煤球精灵、木板船身、深绿尖顶和木屋舱门；去掉树林、荷叶和倒影，将窗户收成哑光赭黄色，金色外圈改为低饱和橄榄色。采用较平的色块、略有起伏的深色轮廓与少量笔触。图像仍为 AI 生成并经透明背景处理，不标注为人工手绘；中文与英文字标继续由页面文字呈现。

实际精修提示词：“Refine this exact houseboat logo into a restrained, thoughtfully drawn editorial illustration for a literary blog. Preserve the wooden boat hull, raised cabin, peaked dark-green roof, two windows and friendly big-eared gray forest spirit sitting in the doorway. Keep the two little soot sprites. Simplify strongly: matte flat gouache, a limited muted cream/forest-green/ochre/gray palette, slightly uneven dark pencil outlines and a few deliberate brush marks. Clear architectural shapes and believable boat construction. Warm ochre window panes without luminous glow. Only three or four broad hull planks, simple roof planes. Remove background trees, lily pads, reflections and ornamental clutter; use just two quiet water strokes. Give the cream circular badge breathing room and a thin muted olive rim. Gentle asymmetry, no gradients, no shiny finish, no dense wood grain, no generic fantasy rendering. Readable at 40 pixels. Transparent outside the cream badge. No text or watermark.”

原始精修图为 1254×1254 的 RGB PNG，透明区域被生成为灰色棋盘格。依据连续的橄榄色圆章边缘提取主体遮罩，清除棋盘格并收边、柔化一像素后，裁切补边导出真正带透明通道的资源。以下文件均位于 `themes/linqigu/source/images/`；页面展示不需要调用生图服务。

| 文件 | 尺寸 | 大小 | 用途 |
| --- | --- | --- | --- |
| `ghibli-houseboat-logo.webp` | 128×128 | 7,298 bytes | 顶部导航、登船画面、首页船票与友链名片 |
| `ghibli-houseboat-logo.png` | 512×512 | 390,752 bytes | 可复制的友链头像地址与图库 |
| `apple-touch-icon.png` | 180×180 | 55,373 bytes | Apple 触屏图标 |
| `favicon.ico` | 16×16、32×32、48×48 | 9,876 bytes | 浏览器标签图标 |

全部引用使用 `houseboat-ink-v1` 缓存版本。尺寸预览包含浅奶油和深绿背景下的 16、32、40、46、88、128、180px 显示。


## 晴空航志航空主题

以下照片下载至 `themes/aeronote/source/images/`，页面不依赖远程图片请求。照片用于航空氛围配图，不表示照片中的飞机就是程序化示意模型对应的具体机型。
画舫主题复用这些航空照片作为文章封面；本地副本位于 `themes/linqigu/source/images/`。它们是氛围配图，不表示文章讨论的具体机型。

| 本地文件 | 图片源 |
| --- | --- |
| wing-clouds.jpg | https://images.unsplash.com/photo-1436491865332-7a61a109cc05 |
| aircraft-runway.jpg | https://images.unsplash.com/photo-1569154941061-e231b4725ef1 |
| wing-sunset.jpg | https://images.unsplash.com/photo-1474302770737-173ee21bab63 |
| cloud-window.jpg | https://images.unsplash.com/photo-1436491865332-7a61a109cc05 （另一尺寸） |

画舫封面文件与原照片的对应关系：

| 画舫封面文件 | 来源文件 |
| --- | --- |
| aviation-cloud-window.svg | aircraft-fallback.svg（原创插图） |
| aviation-wing-clouds.jpg | wing-clouds.jpg |
| aviation-runway.jpg | aircraft-runway.jpg |
| aviation-wingtip-sunset.jpg | wing-sunset.jpg |

三维客机、云朵纹理、航空标志、俯视轮廓与静态飞机插图为本次主题内程序化/原创绘制。Three.js 授权随 `source/js/vendor/THREE-LICENSE.txt` 保存。
