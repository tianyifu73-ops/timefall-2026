(() => {
  'use strict'

  const key = 'timefall-language'
  let lang = photoLibrary.lang === 'en' ? 'en' : 'zh'
  try { if (photoLibrary.studio && localStorage.getItem(key) === 'en') lang = 'en' } catch { /* Storage is optional. */ }

  // Keep each translation next to its counterpart. Only the selected formatter runs.
  const messages = {
    title: ['时光瀑布 — 2026，流动的一年', 'Timefall — 2026, A year in motion'],
    heading: ['时光瀑布。2026。流动的一年。', 'Timefall. 2026. A year in motion.'],
    description: [
      '在时光瀑布中回顾 2026 年的照片和视频。用手势、鼠标或触控浏览这一年的回忆。',
      'Revisit 2026 in a flowing gallery of photos and videos. Explore your year with hand gestures, a mouse or touch.'
    ],
    instructions: [
      '上下滚动或拖动，回顾这一年。按空格键暂停，打开相册查看全部回忆。',
      'Scroll or drag to travel through the year. Press space to pause, or open the index to browse every memory.'
    ],
    stamp: ['时光瀑布　/　2026', 'Timefall　/　2026'],
    toolbar: ['相册控制', 'Gallery controls'],
    language: ['Switch to English', '切换到中文'],
    add: ['添加回忆', 'Add memories'],
    edit: ['我的回忆', 'My memories'],
    addHint: ['添加照片或视频', 'Add photos or videos'],
    camera: ['手势控制', 'Hand gestures'],
    cancelCamera: ['取消开启摄像头', 'Cancel camera'],
    turnOff: ['关闭摄像头', 'Turn off camera'],
    play: ['播放', 'Play'],
    pause: ['暂停', 'Pause'],
    pauseHint: ['播放或暂停（空格键）', 'Play or pause (Space)'],
    index: ['相册', 'Index'],
    indexHint: ['浏览全部回忆（I）', 'Browse all memories (I)'],
    fullscreen: ['切换全屏', 'Toggle full screen'],
    fullHint: ['切换全屏（F）', 'Full screen (F)'],
    noFullscreen: ['当前浏览器不支持全屏。', 'Full screen is unavailable in this browser.'],
    close: ['关闭', 'Close'],
    vertical: ['上下挥手', 'Swipe up or down'],
    verticalHelp: ['在主画面上下挥手，照片会跟着快速滚动。', 'On the main screen, wave up or down to scroll quickly in that direction.'],
    point: ['点选', 'Point'],
    pinch: ['捏合', 'Pinch'],
    palm: ['张开手掌', 'Open palm'],
    swipe: ['左右挥手', 'Swipe sideways'],
    up: ['向上挥手', 'Swipe up'],
    down: ['向下挥手', 'Swipe down'],
    left: ['向左挥手', 'Swipe left'],
    right: ['向右挥手', 'Swipe right'],
    pointHelp: ['用食指指向想看的照片或视频。', 'Move your index finger over a memory.'],
    pinchHelp: ['拇指和食指捏合打开，再捏合一次关闭。', 'Touch your thumb to your index finger to open it. Pinch again to close.'],
    palmHelp: ['张开手掌，保持不动即可暂停。', 'Hold your open palm still to pause.'],
    swipeHelp: ['放大查看时，切换上一张或下一张。', 'In the viewer, swipe left or right to change photos.'],
    privacy: ['右下角会显示前置镜头的非镜像画面。仅在本机识别，不会录制或上传。', 'A non-mirrored camera preview will appear in the lower right. Video stays on your device. Nothing is recorded or uploaded.'],
    enable: ['开启前置摄像头', 'Enable front camera'],
    preview: ['前置摄像头预览', 'Front camera preview'],
    minimize: ['收起预览', 'Minimize preview'],
    expand: ['展开预览', 'Expand preview'],
    warming: ['正在加载手势识别', 'Loading gestures…'],
    notDetected: ['请举起一只手', 'Raise one hand'],
    motionMode: ['上下挥手模式', 'Vertical swipes'],
    motionHelp: ['完整手势识别不可用。请保持镜头稳定，仍可上下挥手浏览。', 'Full hand tracking is unavailable. Keep the camera still and wave up or down to scroll.'],
    previewOnly: ['仅预览', 'Preview only'],
    unavailable: ['手势识别不可用，请用鼠标或触控板浏览。', 'Hand tracking is unavailable. Use your mouse or trackpad.'],
    disconnected: ['摄像头已断开。可继续用鼠标或触控板浏览。', 'Camera disconnected. Use your mouse or trackpad.'],
    cameraOff: ['摄像头已关闭', 'Camera off'],
    cameraOn: ['摄像头已开启 · 上下挥手快速浏览', 'Camera on · Wave up or down to scroll'],
    denied: ['摄像头权限被拒绝。请在系统和网站设置中允许访问，或用 Safari、Chrome 打开本页。', 'Camera permission was denied. Check system and site permissions, or open this page in Safari or Chrome.'],
    noCameraAPI: ['当前浏览器无法调用摄像头，请用 Safari 或 Chrome 打开本页。', 'This browser cannot access the camera. Open this page in Safari or Chrome.'],
    absent: ['未找到摄像头。仍可滚动和点击浏览。', 'No camera detected. You can still scroll and click.'],
    busy: ['摄像头正被占用。请关闭其他使用摄像头的应用后重试。', 'The camera is busy. Close other camera apps and try again.'],
    failed: ['手势识别启动失败。请更新浏览器，并从本地服务打开网站。', 'Hand tracking could not start. Try an updated browser on localhost.'],

    begin: ['选择照片和视频', 'Choose photos & videos'],
    choose: ['选择照片或视频', 'Choose photos or videos'],
    append: ['继续添加', 'Add more'],
    replace: ['替换整个相册', 'Replace entire album'],
    drop: ['也可以将文件拖到这里', 'Or drop files here'],
    empty: ['用自己的照片和视频，留住这一年。', 'Make a year of memories yours.'],
    storage: ['素材仅在本机处理。编辑后请另存为网页，原文件会保留。', 'Your files stay on this device. Save a new webpage to keep edits. Your originals are untouched.'],
    draft: ['草稿保存在此浏览器中。请另存为网页，方便离线打开或转移到其他设备。', 'Draft saved in this browser. Save a webpage to keep an offline copy or move it to another device.'],
    confirmReplace: ['用新选择的文件替换整本相册？已导出的网页和原文件不会改变。', 'Replace all current memories with your selection? Previous exports and originals will stay intact.'],
    partial: [(n,s)=>n+' 个文件可用，'+s+' 个无法读取。仍要替换整本相册吗？',(n,s)=>n+' readable, '+s+' skipped. Replace the entire album anyway?'],
    preparing: [(n,m) => '正在处理 '+n+' / '+m+'…', (n,m) => 'Preparing '+n+' of '+m+'…'],
    unreadable: ['未找到可读取的文件。请尝试 JPEG、HEIC 或 H.264 MP4。', 'No readable files. Try JPEG, HEIC or H.264 MP4.'],
    imported: [(n,saved)=>'已导入 '+n+' 项'+(saved?' · 草稿已保存':' · 可另存为网页'), (n,saved)=>n+' imported'+(saved?' · Draft saved':' · Ready to save as a webpage')],
    skipped: [(n,m,list)=>'已导入 '+n+' 项，跳过 '+m+' 项。请检查文件格式。'+list,(n,m,list)=>n+' imported, '+m+' skipped. Check the format of '+list],
    loadFailed: ['文件加载失败。请减少一次导入的数量后重试。', 'Could not load these files. Try a smaller selection.'],
    select: ['选择', 'Select'],
    cancel: ['取消','Cancel'],
    remove: [n=>'移除'+(n?' ('+n+')':''),n=>'Remove'+(n?' ('+n+')':'')],
    confirmRemove: [n=>'从相册移除选中的 '+n+' 项？原文件不会被删除。',n=>'Remove '+n+' selected memories? Your original files will stay intact.'],
    removed: [n=>'已从相册移除 '+n+' 项',n=>n+' removed from the album'],
    shuffle: ['打乱顺序', 'Shuffle album'],
    shuffled: ['已打乱顺序', 'Album shuffled'],
    save: ['存为网页','Save webpage'],
    exportTitle: ['存为本地网页','Save offline'],
    exportInfo: ['所有照片、视频和手势功能都会放进一个 HTML 文件，双击即可离线打开。文件包含完整相册，请只分享给信任的人。', 'One HTML file includes the photos, videos and gesture controls. Double-click to open offline. Anyone with the file can view the album.'],
    download: ['保存 HTML 文件','Save HTML file'],
    progress: [(n,m)=>'正在打包 '+n+' / '+m+'…',(n,m)=>'Packaging '+n+' of '+m+'…'],
    success: ['已保存。双击新文件即可打开。','Saved. Double-click the new file to open it.'],
    ready: ['网页已生成。如未自动下载，请点下方按钮。','Your file is ready. If the download did not start, use the button below.'],
    retry: ['下载网页','Download webpage'],
    failedSave: ['未能保存。请检查可用空间，或减少视频后重试。','Could not save. Check available space or try fewer videos.'],
    failedMedia: ['此浏览器无法播放这段视频，建议改用与导入时相同的浏览器。','This video format is unsupported here. Try the browser used to import it.'],
    closeIndex: ['关闭相册', 'Close index'],
    viewer: ['查看回忆', 'Memory viewer'],
    closeViewer: ['关闭回忆', 'Close memory'],
    prev: ['上一张', 'Previous memory'],
    next: ['下一张', 'Next memory'],
    memory: [n => `2026 年的第 ${n} 段回忆`, n => `Memory ${n} of 2026`],
    counter: [(n,m) => `第 ${n} 项，共 ${m} 项`, (n,m) => `Memory ${n} of ${m}`],
    open: [(type,n) => `打开${type === 'video' ? '视频' : '照片'} ${n}`, (type,n) => `Open ${type} ${n}`],
    counts: [
      (p,v) => `${p} 张照片  ·  ${v} 个视频`,
      (p,v) => `${p} photo${p === 1 ? '' : 's'}  ·  ${v} video${v === 1 ? '' : 's'}`
    ],
    noscript: ['请启用 JavaScript，回顾 2026 年。', 'Please enable JavaScript to explore 2026.']
  }

  function t(name, ...args) {
    const value = messages[name][lang === 'zh' ? 0 : 1]
    return typeof value === 'function' ? value(...args) : value
  }

  const text = {
    '#stage h1': 'heading', '#stage p.sr': 'instructions', '.eyebrow': 'stamp',
    '#guideTitle': 'camera', '#enable': 'enable', '#uploadTitle': 'edit',
    '#begin strong':'begin', '#replace':'replace', '#shuffle':'shuffle',
    '#save-copy, #save-grid':'save', '#export-title':'exportTitle', '#export-info':'exportInfo',
    '#download':'download','#download-ready':'retry',
    '#gridTitle': 'index', noscript: 'noscript'
  }
  const aria = {
    '#toolbar': 'toolbar', '#save':'save', '#add': 'add', '#language': 'language', '#index': 'index',
    '#expand': 'fullscreen', '#guide .close, #uploader .close, #exporter .close': 'close', '#grid .close': 'closeIndex',
    '#viewer': 'viewer', '#viewer .close': 'closeViewer', '#prev': 'prev', '#next': 'next'
  }
  const titles = {
    '#save':'save', '#add': 'addHint', '#language': 'language', '#pause': 'pauseHint',
    '#index': 'indexHint', '#expand': 'fullHint'
  }

  function apply() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = t('title')
    let description = document.querySelector('meta[name=description]')
    if (!description) {
      description = document.createElement('meta')
      description.name = 'description'
      document.head.append(description)
    }
    description.content = t('description')
    for (const [entries, attribute] of [[text], [aria,'aria-label'], [titles,'title']]) {
      for (const [selector, name] of Object.entries(entries)) {
        for (const node of document.querySelectorAll(selector)) {
          if (attribute) node.setAttribute(attribute,t(name))
          else node.textContent = t(name)
        }
      }
    }
    const language = document.getElementById('language')
    if (language) language.lang = lang === 'zh' ? 'en' : 'zh-CN'
    const gestures = ['vertical', 'point', 'pinch', 'palm', 'swipe']
    document.querySelectorAll('#guide .rows p').forEach((row,i) => {
      row.querySelector('em').textContent = t(gestures[i])
      row.querySelector('span').textContent = t(gestures[i] + 'Help')
    })
    const privacy = document.getElementById('privacy')
    privacy.textContent = t('privacy')
  }

  function toggle() {
    lang = lang === 'zh' ? 'en' : 'zh'
    try { localStorage.setItem(key, lang) } catch { /* Continue for this visit. */ }
    apply()
    window.dispatchEvent(new CustomEvent('localechange', { detail: { lang } }))
  }

  window.Locale = { get lang() { return lang }, t, toggle }
  apply()
})()
