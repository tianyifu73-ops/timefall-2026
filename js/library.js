/* Local replacements for the 100 demo slots. No network requests. */
(() => {
  'use strict'

  const LIMIT = 100
  const STORE = 'replacements'
  const slots = new Map() // Insertion order doubles as the replacement queue.
  let db, initialized = false, persistent = false, sequence = 0
  let pending = Promise.resolve()

  // Serialize competing file-picker, restore, drop, and clear operations.
  function queue(action) {
    const result = pending.then(async () => {
      if (!initialized) await initialize()
      return action()
    })
    pending = result.catch(() => {})
    return result
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('still-2026-library', 1)
      let abandoned = false
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'index' })
      request.onerror = () => reject(request.error)
      request.onblocked = () => {
        abandoned = true
        reject(new Error('Local library is busy.'))
      }
      request.onsuccess = () => {
        if (abandoned) request.result.close()
        else resolve(request.result)
      }
    })
  }

  // Wait for the transaction commit, since quota failures may follow request success.
  function transact(mode, action) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  }

  async function initialize() {
    initialized = true
    try {
      db = await openDatabase()
      db.onversionchange = () => {
        db.close()
        db = null
        persistent = false
      }
      const records = await transact('readonly', store => store.getAll())
      for (const record of records.sort((a, b) => a.order - b.order)) {
        const { index, type, blob, order } = record
        if (!Number.isInteger(index) || index < 0 || index >= LIMIT ||
            !['photo', 'video'].includes(type) || !(blob instanceof Blob) ||
            !blob.size || !Number.isSafeInteger(order)) continue
        slots.set(index, { index, type, url: URL.createObjectURL(blob) })
        sequence = Math.max(sequence, order)
      }
      persistent = true
    } catch {
      // Private browsing and storage policies may make IndexedDB unavailable.
      db?.close()
      db = null
      persistent = false
    }
  }

  async function optimizePhoto(file) {
    const image = new Image()
    const url = URL.createObjectURL(file)
    const canvas = document.createElement('canvas')
    try {
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = reject
        image.src = url
      })
      const width = image.naturalWidth, height = image.naturalHeight
      if (!width || !height) return null
      const scale = Math.min(1, 1920 / Math.max(width, height))
      canvas.width = Math.max(1, Math.round(width * scale))
      canvas.height = Math.max(1, Math.round(height * scale))
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      return await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .86))
    } finally {
      image.onload = image.onerror = null
      image.removeAttribute('src')
      URL.revokeObjectURL(url)
      canvas.width = canvas.height = 0
    }
  }

  // Verify the browser can decode an actual frame. Audio-only files are skipped.
  async function validateVideo(file) {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    let timer
    try {
      video.preload = 'auto'
      video.muted = video.playsInline = true
      return await new Promise(resolve => {
        video.onloadeddata = () => resolve(video.videoWidth && video.videoHeight ? file : null)
        video.onerror = () => resolve(null)
        timer = setTimeout(() => resolve(null), 10000)
        video.src = url
      })
    } finally {
      clearTimeout(timer)
      video.onloadeddata = video.onerror = null
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
    }
  }

  async function prepare(file) {
    if (!(file instanceof Blob) || !file.size) return null
    const mime = file.type || '', name = file.name || ''
    if (/^video\//i.test(mime) || /\.(mp4|webm|m4v|mov|ogv|mkv)$/i.test(name)) {
      return { type: 'video', blob: await validateVideo(file) }
    }
    if (mime === 'image/svg+xml' || /\.svgz?$/i.test(name)) return null
    if (/^image\//i.test(mime) || /\.(jpe?g|png|webp|avif|heic|heif|gif|bmp|tiff?)$/i.test(name)) {
      return { type: 'photo', blob: await optimizePhoto(file) }
    }
    return null
  }

  function nextIndex() {
    for (let index = 0; index < LIMIT; index++) {
      if (!slots.has(index)) return index
    }
    return slots.keys().next().value
  }

  // Give the caller time to swap out any visible thumbnails and playing videos.
  function retire(urls) {
    if (urls.length) setTimeout(() => urls.forEach(url => URL.revokeObjectURL(url)), 30000)
  }

  async function importFiles(files, onProgress) {
    const changed = new Map(), obsolete = []
    let done = 0
    for (const file of files) {
      try {
        const media = await prepare(file)
        if (!media?.blob?.size) continue
        const index = nextIndex()
        const next = { index, type: media.type, url: URL.createObjectURL(media.blob) }
        if (db) {
          const record = { index, order: ++sequence, ...media }
          try {
            await transact('readwrite', store => store.put(record))
          } catch {
            // A failed write leaves the last saved version untouched on disk.
            // The new item remains usable in this tab for the current session.
            persistent = false
          }
        }
        const previous = slots.get(index)
        if (previous) {
          if (changed.has(index)) URL.revokeObjectURL(previous.url)
          else obsolete.push(previous.url)
          slots.delete(index)
        }
        slots.set(index, next)
        changed.set(index, next)
      } catch {
        // Decoding failure in one file should not interrupt the rest of the batch.
      } finally {
        done++
        onProgress?.(done, files.length)
      }
    }
    retire(obsolete)
    return Array.from(changed.values(), item => ({ ...item }))
  }

  window.photoLibrary = {
    get count() { return slots.size },
    get persistent() { return persistent },
    restore() {
      return queue(() => Array.from(slots.values(), item => ({ ...item })))
    },
    add(files, onProgress) {
      const batch = Array.from(files || [])
      return queue(() => importFiles(batch, onProgress))
    },
    clear() {
      return queue(async () => {
        if (db) {
          try {
            await transact('readwrite', store => store.clear())
            persistent = true
          } catch (error) {
            persistent = false
            throw error
          }
        }
        retire(Array.from(slots.values(), item => item.url))
        slots.clear()
        sequence = 0
      })
    }
  }
})()
