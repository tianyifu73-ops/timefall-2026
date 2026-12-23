(() => {
  'use strict'

  let layer, panel, video, label, toggle, stopCamera, drag, swipeTimer
  const { t } = window.Locale
  let visible = false, current = 'notDetected', swipe = null

  function mount(source, stopFn) {
    stopCamera = stopFn
    if (layer) return
    video = source
    layer = document.createElement('div')
    layer.id = 'camera-preview'
    layer.hidden = true
    layer.innerHTML = `
      <section class="cam-card">
        <div class="cam-feed" id="cam-feed"></div>
        <div class="cam-tools">
          <span class="cam-dot" aria-hidden="true"></span>
          <span class="cam-label" role="status"></span>
          <button type="button" class="cam-size" aria-controls="cam-feed">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/><path class="cam-plus" d="M8 3v10"/></svg>
          </button>
          <button type="button" class="cam-off">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9l-9 9"/></svg>
          </button>
        </div>
      </section>`
    panel = layer.querySelector('.cam-card')
    label = layer.querySelector('.cam-label')
    toggle = layer.querySelector('.cam-size')
    layer.querySelector('.cam-feed').append(video)
    document.body.append(layer)

    video.muted = true
    video.playsInline = true
    video.addEventListener('resize', sizeFeed)
    video.addEventListener('loadedmetadata', sizeFeed)
    toggle.onclick = () => minimize(!panel.classList.contains('cam-mini'))
    layer.querySelector('.cam-off').onclick = () => {
      hide()
      stopCamera()
    }
    localize()
    window.addEventListener('localechange', localize)
    panel.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button') || drag) return
      const box = panel.getBoundingClientRect()
      drag = { id: event.pointerId, x: event.clientX - box.left, y: event.clientY - box.top }
      panel.setPointerCapture(drag.id)
      panel.classList.add('cam-drag')
    })
    panel.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return
      const area = layer.getBoundingClientRect()
      const box = panel.getBoundingClientRect()
      // Anchor in the remaining space, so resizing never strands a control offscreen.
      const percent = (delta, span) => 100 * Math.max(0, Math.min(1, delta / Math.max(1, span))) + '%'
      panel.style.setProperty('--cam-x', percent(event.clientX - area.left - drag.x, area.width - box.width))
      panel.style.setProperty('--cam-y', percent(event.clientY - area.top - drag.y, area.height - box.height))
    })
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      panel.addEventListener(event, e => { if (e.pointerId === drag?.id) endDrag() })
    }
  }

  function sizeFeed() {
    if (video.videoWidth && video.videoHeight) {
      panel.style.setProperty('--cam-ratio', video.videoWidth + ' / ' + video.videoHeight)
    }
  }

  function endDrag() {
    if (!drag) return
    const id = drag.id
    drag = null
    if (panel.hasPointerCapture(id)) panel.releasePointerCapture(id)
    panel.classList.remove('cam-drag')
  }

  function showLabel() {
    const text = t(swipe || current)
    if (label.textContent !== text) label.textContent = text
  }

  function localize() {
    panel.setAttribute('aria-label', t('preview'))
    const off = layer.querySelector('.cam-off')
    off.title = t('turnOff')
    off.setAttribute('aria-label', off.title)
    minimize(panel.classList.contains('cam-mini'))
    showLabel()
  }

  function minimize(small) {
    panel.classList.toggle('cam-mini', small)
    toggle.title = t(small ? 'expand' : 'minimize')
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-expanded', String(!small))
  }

  function show() {
    if (!layer || visible) return
    visible = true
    sizeFeed()
    minimize(false)
    layer.hidden = false
  }

  function update(pose) {
    if (!layer || !visible) return
    if (pose.status) {
      clearTimeout(swipeTimer)
      swipeTimer = null
      panel.classList.remove('cam-tracked')
      swipe = null
      current = pose.status
      showLabel()
      return
    }
    current = pose.motion ? 'motionMode' : !pose.tracked ? 'notDetected'
      : pose.pinch ? 'pinch' : pose.open ? 'palm' : 'point'
    panel.classList.toggle('cam-tracked', !!pose.tracked)
    if (pose.swipe) {
      swipe = pose.swipe
      clearTimeout(swipeTimer)
      swipeTimer = setTimeout(() => {
        swipeTimer = null
        swipe = null
        showLabel()
      }, 550)
    }
    showLabel()
  }

  function hide() {
    if (!layer) return
    endDrag()
    visible = false
    clearTimeout(swipeTimer)
    swipeTimer = null
    layer.hidden = true
    panel.classList.remove('cam-tracked')
    swipe = null
    current = 'notDetected'
    showLabel()
    minimize(false)
  }

  function attachToViewer(inViewer) {
    if (!layer) return
    const parent = inViewer ? document.getElementById('viewer') : document.body
    if (!parent || layer.parentNode === parent) return
    endDrag()
    // Atomic moves keep media playback alive. Older browsers can pause a
    // reparented video at the next microtask. Resume that same stream only.
    if (parent.moveBefore) {
      parent.moveBefore(layer, null)
    } else {
      const stream = video.srcObject
      parent.append(layer)
      if (stream) requestAnimationFrame(() => {
        if (video.srcObject === stream && stream.active !== false && video.paused) video.play().catch(() => {})
      })
    }
  }

  window.cameraPreview = { mount, show, update, hide, attachToViewer }
})()
