# Cogrel — 0 元永久上线公网指南（方案三：免费云主机 + Turso 免费永久云库）

本方案 **全程 0 元、无需信用卡、无需购买域名**，24 小时全球可访问，且**所有文章、上传封面图、点赞、收藏、评论、投稿和管理员配置全部永久保存在云端数据库**，免费云容器休眠或重启也绝不丢数据！

---

## 第一步：领取免费永久云数据库（Turso，免费 9GB，约 1 分钟）

1. 打开 **[https://turso.tech](https://turso.tech)**，用 GitHub 账号免费登录（无需绑信用卡）。
2. 进入控制台 → 点击 **Create Database**：
   - Database Name 填：`cogrel`
   - Group / Location 选离你最近的节点（如 Tokyo / Singapore）。
3. 创建完成后，点进 `cogrel` 数据库：
   - 复制 **Database URL**（形如 `libsql://cogrel-你的名字.turso.io`） → 这就是 `TURSO_DATABASE_URL`
   - 点击 **Create Token**（选 **Read & Write**，永不过期）并复制长字符串 → 这就是 `TURSO_AUTH_TOKEN`

---

## 第二步：选一个免费云托管平台上线（二选一，均 0 元）

### 选项 A：Hugging Face Spaces（强烈推荐，免费 2 核 16G，最稳、不需信用卡）

1. 打开 **[https://huggingface.co/new-space](https://huggingface.co/new-space)**（免费注册/登录）。
2. 填写信息：
   - **Space name**：填 `cogrel`
   - **Select the Space SDK**：选 **Docker** → **Blank**
   - **Space hardware**：默认 **CPU basic · 2 vCPU · 16 GB · FREE**
   - **Visibility**：选 **Public** → 点击 **Create Space**。
3. 上传代码（任选一种）：
   - **网页上传**：点击 Space 页面的 **Files → Add file → Upload files**，把本文件夹里除 `node_modules`、`dist`、`data` 以外的所有文件和文件夹（`package.json`、`package-lock.json`、`Dockerfile`、`README.md`、`index.html`、`vite.config.ts`、`tsconfig.json`、`public/`、`server/`、`src/`）拖进去提交。
   - **或 Git 推送**：
     ```bash
     git init && git add . && git commit -m "Deploy Cogrel"
     git remote add hf https://huggingface.co/spaces/你的用户名/cogrel
     git push hf main
     ```
4. 配置环境变量（实现永久存数据 & 自定义管理员密码）：
   - 点击 Space 页面右上角 **Settings → Variables and secrets**：
   - 点 **New secret** 依次添加 3 个秘密变量：
     - `TURSO_DATABASE_URL` = 第一步复制的 `libsql://...`
     - `TURSO_AUTH_TOKEN` = 第一步复制的 Token
     - `ADMIN_PASSWORD` = 你自己设的管理员强口令（例如 `Cogrel@2026!`）
5. 等待约 1–2 分钟自动构建完成，访问你的免费永久公网网址：
   - **`https://你的用户名-cogrel.hf.space`**（全屏直达版，发给任何人都能直接打开！）

---

### 选项 B：Render 免费版（拿到 `https://cogrel.onrender.com`）

1. 把本项目推送到你的 GitHub 仓库（如 `cogrel`）。
2. 打开 **[https://dashboard.render.com](https://dashboard.render.com)** → 点击 **New + → Blueprint** → 连接你的 GitHub 仓库。
3. Render 会自动识别 [render.yaml](./render.yaml) 的免费配置，按提示填入第一步的 `TURSO_DATABASE_URL` 和 `TURSO_AUTH_TOKEN` 并点击 **Apply**。
4. 构建完成后，所有人即可通过 **`https://cogrel.onrender.com`**（或 Render 分配的 `.onrender.com` 网址）公开访问！

---

## 第三步：验证永久云端存储已生效

上线后打开你的公网网址 `/#/admin` → 用你设置的 `ADMIN_PASSWORD` 登录 → 点进 **「安全与公网域名」**，看到：
- `当前数据库存储模式：✅ Turso 云端永久 SQLite（0 元永不丢数据）`
- `上传封面持久化：✅ 已启用数据库直存`

就说明 100% 大功告成了！以后随时还可以加 4 个环境变量（`SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`）开启服务器端自动向作者发真实外部邮件。
