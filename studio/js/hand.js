// All detector resources are part of this file, including in exported albums.
(() => {
const clamp = n => Math.max(0, Math.min(1, n))
const idle = { x: .5, y: .5, tracked: false, open: false, pinch: false }
let active = false
let resources
async function unpack(key, type) {
  const compressed=atob(visionFiles[key])
  const bytes=new Uint8Array(compressed.length)
  for(let i=0;i<bytes.length;i++) bytes[i]=compressed.charCodeAt(i)
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const blob=await new Response(stream).blob()
  if(!type) return new Uint8Array(await blob.arrayBuffer())
  return URL.createObjectURL(blob.slice(0,blob.size,type))
}
async function setup() {
  const script=await unpack('module','text/javascript')
  const { FilesetResolver, HandLandmarker } = await import(script)
  URL.revokeObjectURL(script)
  if (!await FilesetResolver.isSimdSupported()) throw Error('WebAssembly SIMD unavailable')
  const files={wasmLoaderPath:await unpack('loader','text/javascript'),wasmBinaryPath:await unpack('wasm','application/wasm')}
  return {HandLandmarker,files,model:await unpack('model')}
}
async function createDetector() {
  const {HandLandmarker,files,model} = await (resources ||= setup())
  return HandLandmarker.createFromOptions(files, {
    canvas: document.createElement('canvas'),
    baseOptions: { modelAssetBuffer:model.slice(), delegate:'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: .55,
    minHandPresenceConfidence: .55,
    minTrackingConfidence: .5
  })
}

// Use distances in camera pixels so portrait and landscape frames behave alike.
function readPose(points, video, previous) {
  const distance = (a, b) => Math.hypot(
    (points[a].x - points[b].x) * video.videoWidth,
    (points[a].y - points[b].y) * video.videoHeight
  )
  const palmSize = Math.max(distance(0, 9), distance(5, 17), 1)
  const gap = distance(4, 8) / palmSize
  // A wider release threshold avoids repeated clicks as the fingers touch.
  const pinch = gap < (previous.pinch ? .46 : .28)
  const open = !pinch && [8, 12, 16, 20].every(tip =>
    distance(0, tip) > distance(0, tip - 2) + .12 * palmSize &&
    distance(tip - 3, tip) > distance(tip - 3, tip - 1) * 1.06
  )
  // Leave room at the edges for the rest of the hand to stay in frame.
  const x = clamp((points[8].x - .09) / .82)
  const y = clamp((points[8].y - .06) / .73)
  // Track the knuckles independently of the fingertip. Curling the fingers
  // or opening a pinch should not produce a swipe.
  const palmX = (points[5].x + points[9].x + points[13].x + points[17].x) / 4
  const palmY = (points[5].y + points[9].y + points[13].y + points[17].y) / 4
  const speed = Math.hypot(x - previous.x, y - previous.y)
  const blend = previous.tracked ? Math.min(.85, .32 + 3 * speed) : 1
  return {
    x: previous.x + blend * (x - previous.x),
    y: previous.y + blend * (y - previous.y),
    palmX, palmY,
    tracked: true, open, pinch
  }
}

// Fallback for camera motion only. The preview and landmark coordinates both use the raw camera orientation.
function motionReader(video) {
  const canvas = document.createElement('canvas')
  const w = canvas.width = 80, h = canvas.height = 60
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const gray = new Uint8Array(w * h), history = new Uint8Array(w * h)
  const vectors = () => ({ x: new Int16Array(w * h), y: new Int16Array(w * h) })
  let old = vectors(), next = vectors(), last = -Infinity, previous = 0

  return function read(now) {
    if (video.readyState < 2 || !video.videoWidth) return 0
    ctx.drawImage(video, 0, 0, w, h)
    const rgba = ctx.getImageData(0, 0, w, h).data
    let shift = 0
    for (let i = 0; i < gray.length; i++) {
      const j = i * 4
      gray[i] = (rgba[j] + 2 * rgba[j + 1] + rgba[j + 2]) >> 2
      shift += gray[i] - history[i]
    }
    shift /= gray.length

    // Follow changing edges rather than pixel brightness. A uniform exposure
    // change leaves these gradients intact. Static background edges get no vote.
    const points = []
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const gx = next.x[i] = gray[i + 1] - gray[i - 1]
      const gy = next.y[i] = gray[i + w] - gray[i - w]
      const weight = Math.abs(old.x[i]) + Math.abs(old.y[i])
      if (Math.abs(gray[i] - history[i] - shift) < 16) continue
      if (weight >= 35 && Math.abs(old.x[i] - gx) + Math.abs(old.y[i] - gy) >= 25) {
        points.push({ i, x, y, weight })
      }
    }
    const dt = now - last
    last = now
    let direction = 0
    if (dt > 0 && dt < 180 && points.length >= 14 && points.length < w * h * .45) {
      // Search both axes so a horizontal pass can beat a spurious vertical fit.
      const stride = Math.ceil(points.length / 160)
      const count = Math.ceil(points.length / stride)
      let best = count * .28, dx = 0, dy = 0
      for (let v = -14; v <= 14; v++) for (let u = -14; u <= 14; u++) {
        let score = 0
        const offset = v * w + u
        for (let j = 0; j < points.length; j += stride) {
          const { i, x, y, weight } = points[j]
          if (x + u < 1 || x + u >= w - 1 || y + v < 1 || y + v >= h - 1) continue
          const error = Math.abs(old.x[i] - next.x[i + offset]) + Math.abs(old.y[i] - next.y[i + offset])
          score += Math.max(0, 1 - error / weight)
        }
        if (score > best) { best = score; dx = u; dy = v }
      }
      if (Math.abs(dy) >= Math.max(2, dt * .043) && Math.abs(dy) > 1.45 * Math.abs(dx)) {
        direction = Math.sign(dy)
      }
    }
    history.set(gray)
    const swap = old
    old = next
    next = swap
    // Require two successive estimates to suppress one-frame jumps and jitter.
    const result = direction === previous ? direction : 0
    previous = direction
    return result
  }
}

function stopTracks(stream) {
  stream?.getTracks().forEach(track => track.stop())
}

/**
 * Call after the user opts in. The supplied video should be a dedicated camera preview.
 * Resolves to a stop function. An optional AbortSignal can also cancel startup.
 */
async function startHand(video, emit, signal, onMode) {
  if (signal?.aborted) throw new DOMException('Camera cancelled.', 'AbortError')
  if (active || video.srcObject) throw new DOMException('Camera is already active.', 'InvalidStateError')
  if (!globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    throw new DOMException('Camera access requires HTTPS or localhost and a compatible browser.', 'NotSupportedError')
  }
  active = true
  let camera, detector, animation, rejectStart, readMotion
  let stopped = false, ready = false
  let previous = idle, lastTime = -Infinity, lastVideo = -1, lastSeen = -Infinity
  const interrupted = new Promise((_, reject) => { rejectStart = reject })

  function finish(error) {
    if (stopped) return
    stopped = true
    active = false
    if (animation != null) cancelAnimationFrame(animation)
    window.removeEventListener('pagehide', stop)
    signal?.removeEventListener('abort', stop)
    video.removeEventListener('error', disconnect)
    camera?.getTracks().forEach(track => track.removeEventListener('ended', disconnect))
    stopTracks(camera)
    if (camera && video.srcObject === camera) {
      video.pause()
      video.srcObject = null
    }
    try { detector?.close() } catch { /* A failed WASM runtime can already be closed. */ }
    detector = null
    readMotion = null
    camera = null
    if (!ready) rejectStart(error || new DOMException('Camera cancelled.', 'AbortError'))
    else if (error) emit({ ...idle, error })
  }
  function stop() { finish() }
  function disconnect() { finish(new Error('Camera disconnected.')) }

  function useMotion() {
    try { detector?.close() } catch {}
    detector = null
    previous = idle
    try { readMotion = motionReader(video) } catch { readMotion = null }
    onMode?.(readMotion ? 'motionMode' : 'previewOnly')
  }

  function frame(now) {
    if (stopped) return
    if (now - lastTime >= 45 && video.readyState >= 2 && video.currentTime !== lastVideo) {
      lastVideo = video.currentTime
      lastTime = now
      if (readMotion) {
        let direction
        try { direction = readMotion(now) }
        catch {
          readMotion = null
          onMode?.('previewOnly')
          return
        }
        if (direction) emit({ motion: direction })
      } else {
        let points
        try { points = detector.detectForVideo(video, now).landmarks[0] }
        catch { useMotion() }
        if (points) {
          lastSeen = now
          previous = readPose(points, video, previous)
          emit(previous)
        }
      }
    }
    if (previous.tracked && now - lastSeen > 170) {
      previous = idle
      emit({ ...idle })
    }
    if (!stopped && (detector || readMotion)) animation = requestAnimationFrame(frame)
  }

  async function begin() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    })
    // A native permission prompt may return after the app has already closed it.
    if (stopped) return stopTracks(stream)
    camera = stream
    camera.getTracks().forEach(track => track.addEventListener('ended', disconnect))
    video.addEventListener('error', disconnect)
    video.muted = true
    video.playsInline = true
    video.srcObject = camera
    onMode?.('warming')
    await video.play()
    if (stopped) return
    let model
    try { model = await createDetector() }
    catch {
      if (!stopped) useMotion()
      return
    }
    if (stopped) return model.close()
    detector = model
  }

  window.addEventListener('pagehide', stop)
  signal?.addEventListener('abort', stop, { once: true })
  try {
    await Promise.race([begin(), interrupted])
    if (stopped) throw new DOMException('Camera cancelled.', 'AbortError')
    if (detector || readMotion) animation = requestAnimationFrame(frame)
    ready = true
    return stop
  } catch (error) {
    stop()
    throw error
  }
}

window.TimefallHand={startHand}
})()
