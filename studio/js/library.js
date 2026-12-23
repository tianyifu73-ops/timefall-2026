// The blank studio can keep a local draft. Each exported album is independent.
(() => {
  'use strict'
  const {records: first, lang} = Portable.load()
  const studio = first.length===0
  let records=first, db=null, saved=false
  let items=records.map(Portable.materialize)
  let writing=Promise.resolve()
  function transaction(write, rows) {
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('draft',write?'readwrite':'readonly')
      const store=tx.objectStore('draft')
      const request=write ? (rows.length ? store.put(rows,'album') : store.delete('album')) : store.get('album')
      tx.oncomplete=()=>resolve(request.result)
      tx.onabort=()=>reject(tx.error)
    })
  }
  async function restore() {
    if (!studio) return
    try {
      const key='timefall-studio-v2:'+location.pathname
      db=await new Promise((resolve,reject)=>{
        const r=indexedDB.open(key,1)
        r.onupgradeneeded=()=>r.result.createObjectStore('draft')
        r.onsuccess=()=>resolve(r.result)
        r.onerror=r.onblocked=()=>reject(r.error)
      })
      db.onversionchange=()=>{ db.close();db=null;saved=false }
      const rows=await transaction(false)
      if (Array.isArray(rows)) {
        records=rows.filter(r=>r?.data instanceof Blob && r.thumb instanceof Blob && r.width && r.height)
        items=records.map(Portable.materialize)
      }
      saved=true
    } catch { db?.close(); db=null }
  }
  function change(next) {
    const old=items
    records=next
    items=next.map(Portable.materialize)
    old.forEach(m=>m.dispose())
    saved=false
    if (db) writing=writing.then(async()=>{
      try {await transaction(true,next); if(records===next)saved=true}
      catch {saved=false}
    })
    return writing
  }
  async function jpeg(source,width,height,limit,quality) {
    const factor=Math.min(1,limit/Math.max(width,height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(width*factor))
    canvas.height=Math.max(1,Math.round(height*factor))
    try {
      const ctx=canvas.getContext('2d',{alpha:false})
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(source,0,0,canvas.width,canvas.height)
      const data=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
      if (!data?.size) throw Error('Empty image')
      return data
    } finally {canvas.width=canvas.height=0}
  }
  async function photo(file) {
    const img=new Image(), url=URL.createObjectURL(file)
    let source=img
    try {
      try {
        await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
      } catch (e) {
        if (!/hei[cf]/i.test(file.type) && !/\.hei[cf]$/i.test(file.name)) throw e
        source=await window.decodeHEIC(file)
      }
      const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height
      if(!width||!height)throw Error('No pixels')
      const data=await jpeg(source,width,height,1920,.89)
      const thumb=await jpeg(source,width,height,520,.84)
      return {type:'photo',mime:data.type,width,height,data,thumb}
    } finally {
      URL.revokeObjectURL(url)
      img.onload=img.onerror=null
      img.removeAttribute('src')
      if (source!==img) source.width=source.height=0
    }
  }
  async function video(file) {
    const player=document.createElement('video'), url=URL.createObjectURL(file)
    let timer
    try {
      player.muted=player.playsInline=true
      player.preload='auto'
      await new Promise((resolve,reject)=>{
        player.onloadeddata=resolve
        player.onerror=reject
        timer=setTimeout(()=>reject(Error('No video frames')),16000)
        player.src=url
      })
      clearTimeout(timer)
      const width=player.videoWidth,height=player.videoHeight
      if (!width||!height) throw Error('No frames')
      if (player.duration>.2 && Number.isFinite(player.duration)) {
        await new Promise(resolve=>{
          player.onseeked=resolve;timer=setTimeout(resolve,1700)
          player.currentTime=Math.min(.75,player.duration*.24)
        })
      }
      const thumb=await jpeg(player,width,height,520,.84)
      const mime=/^video\/[\w.+-]+$/i.test(file.type)?file.type:
        /\.mov$/i.test(file.name)?'video/quicktime':/\.webm$/i.test(file.name)?'video/webm':'video/mp4'
      // Strip the local File name and lastModified from the stored Blob.
      return {type:'video',mime,width,height,data:file.slice(0,file.size,mime),thumb}
    } finally {
      clearTimeout(timer);player.onloadeddata=player.onseeked=player.onerror=null
      player.removeAttribute('src');player.load();URL.revokeObjectURL(url)
    }
  }
  async function prepare(files,update) {
    const next=[],errors=[]
    for (const file of files) {
      try {
        if (!file.size || /\.svgz?$/i.test(file.name) || file.type==='image/svg+xml') throw Error()
        if (/^video\//i.test(file.type) || /\.(mov|mp4|webm|m4v|ogv|mkv)$/i.test(file.name)) next.push(await video(file))
        else if (/^image\//i.test(file.type) || /\.(jpe?g|bmp|png|webp|gif|avif|hei[cf]|tiff?)$/i.test(file.name)) next.push(await photo(file))
        else throw Error()
      } catch {errors.push(file.name)}
      update(next.length+errors.length,files.length)
    }
    return {next,errors}
  }
  function shuffle() {
    const next=records.slice()
    for (let i=next.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[next[i],next[j]]=[next[j],next[i]]
    }
    if (next.length>1 && next[0]===records[0]) next.push(next.shift())
    return change(next)
  }
  window.photoLibrary={
    get items(){return items},get persistent(){return saved},studio,lang,restore,prepare,shuffle,
    apply:(rows,replace)=>change(replace?rows:records.concat(rows)),
    remove:indices=>change(records.filter((r,i)=>!indices.has(i))),
    save:(language,progress,handle)=>Portable.save(records,language,progress,handle)
  }
})()
