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

当前版本以带船舱的圆章 Logo 为参考，由 PI-Desktop `GenerateImages` 使用 `gpt-image-2.6-sunburst` 编辑生成 1 张图。为融入博客的奶油纸色、森林绿文字和旧金色细线，去掉圆章与外圈，船身和舱体改为低饱和绿色，窗户保留少量旧金色。绿顶、两扇窗户、弯曲船身与舱门中的尖耳森林精灵共同保留画舫意象。

图像为 AI 编辑生成并经透明背景处理，未标注为人工手绘；中文与英文字标继续由 HTML 呈现。导航、船票、登船画面与友链名片使用开放轮廓，不再添加圆形裁切、底色、边框或投影。样式集中在公共样式末尾加载的 `brand-mark.css`，沿用现有导航尺寸和字标间距。

实际编辑提示词：“Redesign the supplied logo to belong beside fine forest-green serif typography on a quiet Japanese travel journal website. Preserve BOTH an unmistakable wooden HOUSEBOAT with a raised little cabin, peaked green roof, two windows and curved boat hull, AND the friendly big-eared forest spirit in its doorway. Make a real small brand mark, not a detailed scene. Remove the circular badge, rim and cream disk completely. Open silhouette directly on plain white, no enclosing shape. Restrained two-color ink illustration: forest-green #385c49 contours and main shapes, pale sage #bbc9ad washes, very small muted old-gold #a58b4d window accents. Large clear forms, about a dozen deliberate pen strokes, barely any grain. Simplify wood and roof into broad shapes; no tiles, dense hatching, planks texture, lantern, rope, railings, trees or soot-sprite clutter. Keep the gray-green spirit small but recognizable in the cabin; its cream belly is plain paper. One short calm water stroke below. Slightly imperfect ink edges, flat print appearance. Centered, nearly square composition with generous clear margin, readable at 36px. White background for clean cutout. No circle, sticker, 3D, glow, brown/orange mass, drop shadow, text, lettering or watermark.”

原图为 1254×1254 的 RGB PNG，1,842,544 bytes，背景为近白色。按近白且中性的像素识别画外背景，从画布边缘连通去底，并单独清除船尾栏杆末端的封闭白色空隙；保留角色眼睛、奶油色肚皮和舱体内部浅色。遮罩在原尺寸收边一像素、柔化 0.35px，按主体范围裁切并补透明留白，得到 1160×1160 的透明母版，再缩小导出。以下文件均位于 `themes/linqigu/source/images/`；网页展示不调用生图服务。

| 文件 | 尺寸 | 大小 | 用途 |
| --- | --- | --- | --- |
| `ghibli-houseboat-logo.webp` | 128×128 | 6,912 bytes | 顶部导航、登船画面、首页船票与友链名片 |
| `ghibli-houseboat-logo.png` | 512×512 | 304,558 bytes | 可复制的友链头像地址与图库 |
| `apple-touch-icon.png` | 180×180 | 45,254 bytes | Apple 触屏图标 |
| `favicon.ico` | 16×16、32×32、48×48 | 8,316 bytes | 浏览器标签图标 |

Logo、分享头像、图库、favicon、触屏图标与品牌样式使用 `houseboat-journal-v1` 缓存版本。尺寸预览包含浅纸色和深绿背景下的 16、32、35、39、46、88、128、180px 显示。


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
