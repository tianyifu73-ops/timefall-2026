# 时光瀑布 · Timefall 2026

[浏览示例相册](https://tianyifu73-ops.github.io/timefall-2026/) · [从空白相册开始](https://tianyifu73-ops.github.io/timefall-2026/studio/) · [示例素材署名](CREDITS.md)

滚动、拖动或上下挥手，浏览 100 张示例照片和 4 段视频。右上角可以切换中英文。开启手势后，右下角会显示可拖动的非镜像前置摄像头预览。摄像头画面只在设备上处理。

## 制作自己的相册

1. 打开[空白模板](https://tianyifu73-ops.github.io/timefall-2026/studio/)，选择照片和视频。也可以在示例相册中点「添加回忆 → 替换整个相册」。
2. 根据需要追加素材、打乱顺序，或在「相册 → 选择」中移除部分内容。
3. 点「存为网页 → 保存 HTML 文件」。打开下载的文件即可离线浏览、继续编辑并另存新版本。

编辑示例相册时，请在离开前保存。空白模板会在浏览器允许时保留本地草稿。导入的媒体不会上传。拿到导出文件的人可以查看其中的全部素材，请妥善保存。请将个人网页放在仓库目录之外。

## 本地使用与开发

直接打开 `studio/index.html` 即可使用独立模板。源文件及构建说明见 [Studio 文档](studio/README.md)。在 `studio` 目录运行 `node build.cjs` 可重新生成空白模板。

要在本地运行带示例的首页，在仓库根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 <http://127.0.0.1:8080/>。首页复用 Studio 的界面和相册编辑代码，`js/gallery.js` 负责加载公开示例和导出，`js/hand.js` 按需加载手势模型。更新界面时请同步首页和 `studio/ui.html`。

## English

[Explore the gallery](https://tianyifu73-ops.github.io/timefall-2026/) or [start with a blank album](https://tianyifu73-ops.github.io/timefall-2026/studio/). Switch to English at the top right. Choose **Add memories → Replace entire album** to replace the samples. Use **Save webpage → Save HTML file** to keep a standalone offline copy. Media and camera frames stay on your device. Anyone with your exported file can view the full album.
