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

初版 Logo 使用绿顶画舫构图，见 Git 历史。根据反馈，新版改为龙猫式森林精灵主题。

新版由 PI-Desktop `GenerateImages` 使用 `gpt-image-2.6-sunburst` 生成 1 张原创图。精灵采用尖耳、奶油色肚皮与深色花纹，头顶绿叶，和两只黑色煤球精灵一起乘坐木舟；以温暖手绘水粉动画质感呈现于奶油圆章。没有文字，中文及英文字标继续由页面文字呈现。实际提示词：“One square website logo: an iconic friendly gray forest spirit with pointed ears, a round cream belly and simple dark chevrons, sitting in a tiny wooden boat. A green leaf rests on its head; two tiny black puffball spirits with bright eyes ride at the bow. Two forest green water strokes below. Whimsical Japanese hand-painted animated film style, warm gentle hand inked lines and gouache, cream circular badge with a thin old gold rim, transparent background outside the circle. Simple bold silhouette readable at 32px, centered, no text, no watermark, no mockup.”

原始图为 1254×1254 的透明 RGBA PNG。按主体透明边缘裁切、清理外围低透明度噪点并补边后，导出以下本地资源，均位于 `themes/linqigu/source/images/`；页面展示不需要调用生图服务。

| 文件 | 尺寸 | 大小 | 用途 |
| --- | --- | --- | --- |
| `ghibli-houseboat-logo.webp` | 128×128 | 7,006 bytes | 顶部导航、登船画面、首页船票与友链名片 |
| `ghibli-houseboat-logo.png` | 512×512 | 396,522 bytes | 可复制的友链头像地址与图库 |
| `apple-touch-icon.png` | 180×180 | 52,834 bytes | Apple 触屏图标 |
| `favicon.ico` | 16×16、32×32、48×48 | 9,727 bytes | 浏览器标签图标 |

尺寸预览核对了浅奶油和深绿背景下的 16、32、40、46、88、128、180px 显示：32px 及以上可辨认精灵的尖耳、面部和肚皮花纹；16px 仍保留角色及圆章轮廓。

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
