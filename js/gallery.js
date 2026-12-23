// The public gallery uses the Studio editor with same-origin sample URLs.
// Only a user-initiated export needs the complete offline player.
let playerShell
;(() => {
  'use strict'
  const {materialize, save} = Portable
  const sizes = JSON.parse(document.getElementById('sample-sizes').textContent)
  const examples = new Set(sizes.map(([width, height], i) => {
    const video = i >= 100
    const base = 'media/' + (video ? 'v' + (i-99) : String(i+1).padStart(3,'0'))
    return {
      type:video?'video':'photo', mime:video?'video/mp4':'image/jpeg',
      width, height, url:base+(video?'.mp4':'.jpg'), poster:base+'.jpg'
    }
  }))
  Portable.load = () => {
    let lang = 'zh'
    try { if (localStorage.getItem('timefall-language')==='en') lang='en' } catch {}
    return {lang,records:[...examples]}
  }
  Portable.materialize = record => examples.has(record)
    ? {record,type:record.type,ratio:record.width/record.height,url:record.url,poster:record.poster,release(){},dispose(){}}
    : materialize(record)

  async function getAsset(path) {
    const response = await fetch(path, {mode:'same-origin', credentials:'omit'})
    if (!response.ok) throw Error('Unavailable static asset: '+path)
    return response
  }
  async function preparePlayer() {
    if (playerShell) return
    const html = await (await getAsset('studio/index.html?v=studio1')).text()
    const empty = '<script id="album-data" type="application/json">{"lang":"zh","items":[]}</script>\n</body></html>\n'
    if (!html.endsWith(empty)) throw Error('Incomplete blank template')
    playerShell = new Blob([html.slice(0,-empty.length)])
  }
  Portable.save = async (records, lang, progress, handle) => {
    const rows = records.slice()
    let cursor = 0
    // Fetch only the public examples still present in this edit.
    async function loadSamples() {
      while (cursor < records.length) {
        const i = cursor++, item = records[i]
        if (!examples.has(item)) continue
        const data = await (await getAsset(item.url)).blob()
        const thumb = item.poster===item.url ? data : await (await getAsset(item.poster)).blob()
        if (!data.size || !thumb.size) throw Error('Empty example')
        rows[i] = {...item, data, thumb}
      }
    }
    await Promise.all([preparePlayer(), ...Array.from({length:5},loadSamples)])
    return save(rows,lang,progress,handle)
  }
  window.decodeHEIC = async file => {
    await import('../studio/js/decode-heic.js?v=studio1')
    return window.decodeHEIC(file)
  }
  function labels() {
    const zh = document.documentElement.lang === 'zh-CN'
    document.getElementById('open-studio').textContent = zh?'用空白模板制作':'Start with a blank album'
    document.getElementById('credits').textContent = zh?'素材来源':'Credits'
  }
  document.addEventListener('DOMContentLoaded',labels)
  window.addEventListener('localechange',labels)
})()
