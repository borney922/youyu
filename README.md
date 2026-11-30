# 有余 · 我的手帐（第一阶段 v1.0.1）

一个可以加到 iPhone 主屏幕的手帐网页。所有记录只存在你的手机里。

第一阶段包含：首页、模板库、选封面、设置（主题色、备份与恢复、已用空间），以及习惯打卡、饮品记录、体重记录三个模板。

## 文件说明（所有文件都在同一层，没有子文件夹）
- `index.html`：网页入口
- `app.css`：样式和五套主题色
- `app.js`：App 的全部功能
- `db.js`：在手机本机存数据
- `art.js`：小余、朋友、贴纸、封面等图案
- `sw.js`：离线功能（没网也能打开）
- `manifest.webmanifest` 和 4 个 png：加到主屏幕时用的名字和图标

## 放到 GitHub Pages
1. 在 GitHub 新建一个 Public 项目，名字叫 `youyu`。
2. 把这个文件夹里的 12 个文件全部选中，一起上传到项目里。
3. Settings → Pages → Branch 选 `main`、`/ (root)` → Save。
4. 等 1–2 分钟，打开 https://borney922.github.io/youyu/

## 以后更新
上传新文件覆盖同名旧文件即可；记得同时更新 `sw.js` 里的 VERSION，手机下次打开就会换成新版本。
