(() => {
  'use strict'

  const key = 'timefall-language'
  let lang = 'zh'
  try { if (localStorage.getItem(key) === 'en') lang = 'en' } catch { /* Storage is optional. */ }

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
    fileHelp: ['摄像头需要本地服务。请先运行 Start.command，再', 'Camera access needs a local server. Run Start.command, then '],
    localLink: ['打开时光瀑布', 'open Timefall here'],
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
    choose: ['选择照片或视频', 'Choose photos or videos'],
    drop: ['也可以把文件拖到这里', 'Or drop your files here'],
    storage: ['仅保存在此浏览器中，不会改动设备上的原文件。', 'Stored in this browser only. The originals on your device stay untouched.'],
    reset: ['恢复示例照片', 'Restore sample memories'],
    summary: [
      n => `已使用 ${n} / 100 个位置。` + (n === 100 ? '继续添加会先替换最早导入的回忆。' : '导入的文件会替换示例照片。'),
      n => `${n} of 100 slots filled. ` + (n === 100 ? 'New memories will replace the oldest ones.' : 'Your files replace the sample photos.')
    ],
    firstHundred: ['最多可以添加 100 个文件。要使用前 100 个吗？', 'There are 100 slots. Use the first 100 files?'],
    overwrite: ['部分已保存的回忆将被替换，从最早导入的开始。要继续吗？', 'Some of your saved memories will be replaced, oldest first. Continue?'],
    preparing: [(n,m) => `正在处理 ${n} / ${m}…`, (n,m) => `Preparing ${n} of ${m}…`],
    unreadable: ['未找到可读取的文件。请尝试 JPEG、PNG 或 MP4。', 'No readable files. Try JPEG, PNG or MP4.'],
    imported: [
      (n,skip,saved) => `已添加 ${n} 个` + (skip ? ` · 已跳过 ${skip} 个` : '') + (saved ? ' · 已保存到此浏览器' : ' · 部分更改仅本次有效'),
      (n,skip,saved) => `${n} added` + (skip ? ` · ${skip} skipped` : '') + (saved ? ' · Saved in this browser' : ' · Some changes are temporary')
    ],
    loadFailed: ['文件加载失败。请减少一次导入的数量后重试。', 'Could not load these files. Try a smaller selection.'],
    confirmClear: ['要清除此浏览器中保存的副本，恢复全部示例照片吗？', 'Clear your saved copies from this browser and restore all sample photos?'],
    restored: ['已恢复示例照片', 'Sample photos restored'],
    clearFailed: ['清除失败，请重试。', 'Could not clear storage. Please try again.'],
    mine: ['我的回忆', 'My memories'],
    all: ['全部回忆', 'All memories'],
    closeIndex: ['关闭相册', 'Close index'],
    credits: ['素材来源', 'Credits'],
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
    '#guideTitle': 'camera', '#enable': 'enable', '#uploadTitle': 'add',
    '#choose': 'choose', '#uploader .note': 'storage', '#reset': 'reset',
    '#gridTitle': 'index', '#grid footer a': 'credits', noscript: 'noscript'
  }
  const aria = {
    '#toolbar': 'toolbar', '#add': 'add', '#language': 'language', '#index': 'index',
    '#expand': 'fullscreen', '#guide .close, #uploader .close': 'close', '#grid .close': 'closeIndex',
    '#viewer': 'viewer', '#viewer .close': 'closeViewer', '#prev': 'prev', '#next': 'next'
  }
  const titles = {
    '#add': 'addHint', '#language': 'language', '#pause': 'pauseHint',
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
    const localFile = location.protocol === 'file:'
    document.getElementById('enable').hidden = localFile
    if (localFile) {
      const link = document.createElement('a')
      link.href = 'http://127.0.0.1:20260/'
      link.textContent = t('localLink')
      privacy.replaceChildren(t('fileHelp'),link,lang === 'zh' ? '。' : '.')
    } else privacy.textContent = t('privacy')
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
