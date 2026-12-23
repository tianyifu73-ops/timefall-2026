// An archive contains the unchanged player followed only by this album's media.
// Never snapshot the live DOM (which can include the old album or a camera preview).
(function () {
  const block = 768 * 1024
  const end = '</scr' + 'ipt>\n'
  const node = id => document.getElementById(id)
  function decode(value, type) {
    if (value instanceof Blob) return value
    const data = value.textContent
    const parts = []
    for (let i = 0; i < data.length; i += 1048576) {
      const s = data.slice(i, i+1048576)
      if (Uint8Array.fromBase64) parts.push(Uint8Array.fromBase64(s))
      else {
        const binary = atob(s)
        const bytes = new Uint8Array(binary.length)
        for (let j = 0; j < binary.length; j++) bytes[j] = binary.charCodeAt(j)
        parts.push(bytes)
      }
    }
    return new Blob(parts, {type})
  }

  // A blob URL is local to this document. Decode full-size originals lazily.
  function materialize(record) {
    let url, poster
    return {
      record, type: record.type, ratio: record.width/record.height,
      get url() { return url ||= URL.createObjectURL(decode(record.data, record.mime)) },
      get poster() { return poster ||= URL.createObjectURL(decode(record.thumb, 'image/jpeg')) },
      release() { if (url) URL.revokeObjectURL(url); url = null },
      dispose() { this.release(); if (poster) URL.revokeObjectURL(poster); poster = null }
    }
  }
  function load() {
    const manifest = JSON.parse(node('album-data').textContent)
    const records = manifest.items.map((meta,i) => {
      const data=node('full-'+i), thumb=node('thumb-'+i)
      if (!data || !thumb || !meta.width || !meta.height) throw Error('Incomplete archive')
      return {...meta, data, thumb}
    })
    return {records, lang:manifest.lang}
  }
  function base64(blob) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(reader.error)
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.readAsDataURL(blob)
    })
  }
  const safeJSON = value => JSON.stringify(value).replace(/</g,'\\u003c')
  async function* generate(records, lang, progress) {
    yield playerShell
    const items = records.map(({type,mime,width,height}) => ({type,mime,width,height}))
    yield '<script id="album-data" type="application/json">'+safeJSON({lang,items})+end
    for (let i=0; i<records.length; ++i) {
      const row=records[i]
      for (const key of ['thumb','full']) {
        yield '<script type="application/octet-stream" id="'+key+'-'+i+'">'
        const source = key==='thumb' ? row.thumb : row.data
        if (source instanceof Blob) {
          for (let at=0; at<source.size; at+=block) yield await base64(source.slice(at,at+block))
        } else {
          yield source.textContent
        }
        yield end
      }
      progress(i+1, records.length)
      if (i%4===3) await new Promise(resolve => setTimeout(resolve,0))
    }
    yield '</body></html>\n'
  }
  async function save(records, lang, progress, handle) {
    const chunks = []
    const stream = handle ? await handle.createWritable() : null
    try {
      for await (const part of generate(records,lang,progress)) {
        if (stream) await stream.write(part)
        else chunks.push(part instanceof Blob ? part : new Blob([part]))
      }
      if (stream) { await stream.close(); return null }
      return new Blob(chunks,{type:'text/html;charset=utf-8'})
    } catch (err) {
      if (stream) await stream.abort().catch(()=>{})
      throw err
    }
  }
  window.Portable = {load, save, materialize}
})()
