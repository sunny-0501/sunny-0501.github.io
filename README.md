# 吉卜力画舫

## 网页写作后台

在博客页脚点击「写文章」，或直接打开 [线上写作后台](https://sunny-0501.github.io/admin/)。开通后，登录 Decap，进入「文章 → ＋ 文章」，即可写正文、预览、添加封面和插图。已有文章也可以直接打开编辑。

- **保存草稿**：保存未发布的条目，不会触发博客上线。草稿存在 GitHub 的分支和拉取请求里；仓库是公开的，所以不要把这里当作私密草稿箱。
- **发布文章**：把草稿设为可发布，再点发布。内容合并到 `main` 后，由现有 GitHub Actions 重新构建博客。
- **照片与日期**：上传文件存到 `source/images/uploads/`；日期按北京时间填写，改动已发布文章的日期可能改变链接。

### 站长首次开通

1. 到 [Decap Turbo](https://turbo.decapcms.org/signup) 用 GitHub 注册或登录，创建单人组织。在 **Git connection** 安装 GitHub App，选择 **Only select repositories**，只授权 `sunny-0501/sunny-0501.github.io`。
2. 在 **Sites** 新建站点，选 **GitHub**，仓库填 `sunny-0501/sunny-0501.github.io`，分支填 `main`，**Config path** 填 `source/admin/config.yml`，**Admin interface URL** 填 `https://sunny-0501.github.io/admin/`。从站点 **Overview** 复制 **Site ID**。
3. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions → Variables** 新建仓库变量 `CMS_TURBO_SITE_ID`，填入 Site ID。它是公开站点标识，不是令牌，不要在此填写任何凭据。
4. 在仓库 **Actions → Deploy Hexo site to GitHub Pages → Run workflow** 选择 `main` 重新部署。成功后重新打开写作后台，点击 **Login with Turbo**。设定步骤可参见 [Decap 官方指南](https://decapcms.org/docs/turbo-getting-started/)。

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
