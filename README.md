# 吉卜力画舫

## 写一篇文章

1. 在终端进入博客目录：`cd blog-site`。
2. 创建文章：`npm run new -- "文章标题"`。Hexo 会在 `source/_posts/` 下新建 Markdown 文件。
3. 打开新文件，填写开头的文章信息并在下面写正文。例如：

   ```markdown
   ---
   title: 一段新的旅程
   date: 2025-03-08 20:00:00
   description: 这篇文章的简短介绍
   tags:
     - 日常
   categories:
     - 随笔
   cover: /images/my-cover.jpg
   ---

   从这里开始写正文。支持标准 Markdown。
   ```

   `description` 是摘要，`tags` 是标签，`categories` 是分类，`cover` 是封面路径；都可以按需填写或留空。正文从第二个 `---` 之后开始。封面和正文配图放在 `source/images/`（例如 `source/images/my-cover.jpg`），封面用 `/images/my-cover.jpg`，正文用 `![图片说明](/images/my-cover.jpg)`。

4. 本地预览：`npm run server`，打开终端显示的本地地址；保存文章后刷新页面。
5. 检查无误后生成静态站点：`npm run build`。
6. 发布到 GitHub Pages：只暂存本次文章和实际用到的图片，再提交并推送到 `main`。把下面的示例路径换成实际文件名；没有配图就删掉图片路径。

   ```powershell
   git add -- "source/_posts/文章标题.md" "source/images/my-cover.jpg"
   git commit -m "发布：文章标题"
   git push origin main
   ```

   推送后，GitHub Actions 会自动构建并部署到 GitHub Pages，可在仓库的 Actions 页面查看结果。

## 写草稿

1. `npm run new -- draft "文章标题"`：在 `source/_drafts/` 创建草稿。
2. `npm run server -- --draft`：本地预览时包含草稿；常规构建不会发布草稿。
3. `npx hexo publish "草稿文件名（不含 .md）"`：把草稿移到 `source/_posts/`。这一步不会上线；检查无误后再按上面的 Git 流程发布。

## 常用命令

| 目的 | 命令 |
| --- | --- |
| 新建文章 | `npm run new -- "文章标题"` |
| 本地预览 | `npm run server` |
| 生成网站 | `npm run build` |
| 触发网站发布 | 提交文章后执行 `git push origin main` |
