# 时光瀑布 · Timefall Studio

这是一份不带相册素材的 2026 年度瀑布流模板。用新版桌面 Chrome、Edge 或 Safari 打开 index.html 即可。相册、字体、手势识别和 HEIC 解码都在本地运行。无需安装依赖。

## 制作自己的网页

1. 点击「选择照片和视频」，再选择一批文件。也可直接将文件拖进页面。浏览器能解码的图片和视频都可以尝试，推荐 JPG、PNG、HEIC、H.264 MP4。
2. 点击「添加回忆」可以继续添加、替换整个相册、打乱顺序。在「相册 → 选择」里可批量移除。操作不修改原文件。
3. 点击「存为网页 → 保存 HTML 文件」。手机窄屏时保存按钮是顶部向下箭头。选好保存位置，或在浏览器下载目录中查找文件。如果浏览器未自动下载，可手动点「下载网页」。
4. 新 HTML 包含当前相册和顺序，能在另一台电脑离线打开。编辑后再点一次「存为网页」即可生成新版本。请勿使用浏览器自带的「网页另存为」。

空白模板在浏览器允许时会将草稿存入当前地址的 IndexedDB。已导出的 HTML 只读取其内置内容。隐私模式、清理浏览器数据或空间不足都可能丢失草稿，请及时导出。照片使用长边不超过 1920 像素的 JPEG 副本，视频保留原文件的编码和元数据。超大视频会增加内存占用，建议先转成 H.264 MP4。不要用相册文件代替原件备份。

## 浏览

滚动或拖动浏览，空格暂停。点击打开大图，用左右键或左右滑动切换。视频默认静音，可在放大后开启声音。按 I 打开相册，Esc 返回。

点「手势控制 → 开启前置摄像头」允许访问。右下角会显示非镜像实时画面，可拖动、收起、关闭。上下挥手滚动，食指移动光标，捏合打开或关闭大图。画面只在本机处理。若浏览器限制本地文件使用摄像头，可在此目录运行 python3 -m http.server 20262 --bind 127.0.0.1 并访问 http://127.0.0.1:20262/ 。部分设备仅支持上下挥手。

## 开发与分享

直接使用 index.html 即可。若修改源文件，可使用 Node.js 18+ 运行 node build.cjs 重新生成空模板。template.html 为文档头，ui.html、styles.css 为界面，js/scene.js 和 js/hud.js 负责绘制，js/library.js 和 js/portable.js 负责导入及离线导出，js/hand.js 与 js/camera-preview.js 负责摄像头。构建脚本仅使用 Node.js 内置模块。

只发布空白模板和源文件。请把个人网页保存在源码目录外，任何拿到个人网页的人都能提取其中所有影像。模板不包含上传接口。对外开源前请为自有代码选择许可证，保留字体、MediaPipe 和 libheif-js 的第三方许可。字体许可见 fonts 目录。MediaPipe 说明与许可见 js/vendor。HEIC 解码器及替换说明、许可和上游链接见 js/decode-heic.js 文件头。

## English

Open index.html, switch to EN, and import photos or videos. Use Add memories to shuffle, add or replace the album. Index → Select removes individual items. Save webpage → Save HTML file creates an independent offline copy. Save again after making changes. Share the blank template separately from any personal archives. All camera and import processing takes place on the device.
