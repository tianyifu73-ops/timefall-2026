(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const sky = $('sky'), c = sky.getContext('2d', { alpha:false })
  const { scene, project, hud, hit, clamp } = Flow
  const { t } = window.Locale
  const preview = window.cameraPreview
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { lang:Locale.lang, t:0, px:0, py:0, paused:reduced, focus:new Float32Array(0), count:0, aspect:[], video:[] }
  const lib = window.photoLibrary
  const viewer=$('viewer'), grid=$('grid'), uploader=$('uploader'), guide=$('guide')
  const exporter=$('exporter')
  const modal = () => exporter.open||viewer.open||grid.open||uploader.open||guide.open
  let items=lib.items
  const images=[], stills=[], players=new Map()
  let W=0,H=0,field=[],cursor=null,drag=null,hover=-1,hold=false,velocity=0
  let waveRemaining=0
  let lastFrame=0,lastMotion=0,needsPaint=true,toastId,active=-1,album=[],epoch=0
  const dirty=()=>{needsPaint=true}
  let toastMessage
  const report=(key,duration=3700,...args)=>{
    clearTimeout(toastId)
    toastMessage=[key,...args]
    $('toast').textContent=t(...toastMessage)
    $('toast').hidden=false
    toastId=setTimeout(()=>$('toast').hidden=true,duration)
  }
  function resize(){
    W=sky.clientWidth||innerWidth; H=sky.clientHeight||innerHeight
    const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(6000000/(W*H)))
    sky.width=Math.round(W*dpr);sky.height=Math.round(H*dpr)
    c.setTransform(sky.width/W,0,0,sky.height/H,0,0)
    field=project(W,H,state)
    const bounds=hud(c,W,H,state)
    for(const btn of $('toolbar').children){
      const r=bounds[btn.id]
      btn.hidden=!r
      if(r){
        const [x,y,w,h]=r
        Object.assign(btn.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
      }
    }
    dirty()
  }
  addEventListener('resize',resize)
  resize()
  function loadSong(){
    document.fonts?.load('24px Song','时光瀑布流动的一年').then(dirty).catch(()=>{})
  }
  loadSong()
  for(const family of ['Caslon','Gar','GarItalic']){
    document.fonts?.load('24px '+family).then(dirty).catch(()=>{})
  }
  for(const button of $('toolbar').children){
    button.onpointerenter=()=>{state.over=button.id;dirty()}
    button.onpointerleave=()=>{state.over='';dirty()}
  }

  // The field keeps small previews in memory. Only the viewer reads full-size photos.
  function thumbnail(source) {
    const w=source.videoWidth||source.naturalWidth,h=source.videoHeight||source.naturalHeight
    const k=Math.min(1,480/Math.max(w,h))
    const thumb=document.createElement('canvas')
    thumb.width=Math.max(1,Math.round(w*k));thumb.height=Math.max(1,Math.round(h*k))
    thumb.getContext('2d').drawImage(source,0,0,thumb.width,thumb.height)
    return thumb
  }
  function load(i){
    const item=items[i]
    state.video[i]=item.type==='video'
    const src=item.poster||(item.type==='photo'?item.url:null)
    if(!src)return Promise.resolve()
    return new Promise(done=>{
      const img=new Image()
      img.onload=()=>{
        if(items[i]===item){
          stills[i]=thumbnail(img)
          if(!players.get(i)?.videoWidth) images[i]=stills[i]
          dirty()
        }
        done()
      }
      img.onerror=done
      img.src=src
    })
  }
  function release(i) {
    const v=players.get(i)
    if(!v)return
    players.delete(i)
    v.pause();v.removeAttribute('src');v.load()
    images[i]=stills[i]
    if(i!==active)items[i]?.release()
  }
  function startClip(i,stop) {
    const v=document.createElement('video')
    v.playsInline=true;v.loop=true;v.muted=true;v.preload='auto'
    players.set(i,v)
    v.onloadeddata=()=>{
      if(players.get(i)!==v)return
      if(!stills[i])stills[i]=thumbnail(v)
      images[i]=v;dirty()
    }
    v.onerror=()=>{if(players.get(i)===v){images[i]=stills[i];dirty()}}
    v.src=items[i].url
    if(!stop)v.play().catch(()=>{})
  }
  function syncClips(stop){
    const ids=field.filter(f=>state.video[f.id]&&f.a>.12&&f.y+f.h/2>0&&f.y-f.h/2<H).reverse().slice(0,W<700?2:4).map(f=>f.id)
    for(const [id,v] of players){
      if(!ids.includes(id))release(id)
      else if(stop&&!v.paused)v.pause()
      else if(!stop&&v.paused&&v.readyState>=2)v.play().catch(()=>{})
    }
    if(!modal())for(const id of ids)if(!players.has(id))startClip(id,stop)
  }
  function refresh(){
    const run=++epoch
    for(const i of [...players.keys()])release(i)
    images.length=stills.length=0
    items=lib.items
    state.video=items.map(item=>item.type==='video')
    state.aspect=items.map(item=>item.ratio)
    state.count=items.length
    state.focus=new Float32Array(state.count)
    Flow.arrange(state.count)
    $('begin').hidden=!!state.count
    state.t=state.px=state.py=velocity=waveRemaining=0
    hover=active=-1;drag=null;cursor=null
    resize()
    const todo=[...new Set([...[...field].reverse().map(f=>f.id),...items.keys()])]
    async function next(){while(run===epoch&&todo.length)await load(todo.shift())}
    Promise.all(Array.from({length:5},next)).catch(()=>report('loadFailed'))
    dirty()
  }
  refresh()
  if(lib.studio){
    for (const b of [$('add'),$('begin')])b.disabled=true
    lib.restore().then(()=>{
      if(lib.items!==items)refresh()
      for (const b of [$('add'),$('begin')])b.disabled=false
    })
  }
  let lastSync=-500
  function tick(now){
    requestAnimationFrame(tick)
    if(document.hidden)return
    if(modal()){
      syncClips(true)
      lastFrame=now
      return
    }
    const dt=Math.min(.055,(now-lastFrame)/1000)
    if(dt<.013&&!needsPaint)return
    if(state.paused&&!needsPaint&&!waveRemaining&&Math.abs(velocity)<.001&&now-lastMotion>850)return
    lastFrame=now
    const frozen=state.paused||hold||!!drag
    if(!frozen)state.t+=dt*.18
    if(!drag&&Math.abs(velocity)>.001){
      state.t+=velocity*dt;velocity*=Math.exp(-dt*5.8)
    }
    // A wave moves a fixed distance even at low frame rates. An open palm
    // stops the ambient drift without cancelling the requested movement.
    if(waveRemaining){
      const step=reduced||Math.abs(waveRemaining)<.012?waveRemaining:waveRemaining*(1-Math.exp(-dt*10))
      state.t+=step
      waveRemaining-=step
    }
    const tx=cursor&&!reduced?cursor.x/W*2-1:0,ty=cursor&&!reduced?cursor.y/H*2-1:0
    const blend=1-Math.exp(-dt*6)
    state.px+=(tx-state.px)*blend
    state.py+=(ty-state.py)*blend
    hover=cursor&&!drag&&!hold&&Math.abs(waveRemaining)<.3?hit(field,cursor.x,cursor.y,state.tracked?10:0):-1
    sky.style.cursor=drag?'grabbing':hover>=0?'pointer':'grab'
    for(let i=0;i<state.focus.length;i++){
      state.focus[i]+=((i===hover?1:0)-state.focus[i])*(1-Math.exp(-dt*10))
    }
    field=scene(c,W,H,state,images)
    hud(c,W,H,state)
    if(now-lastSync>240||needsPaint){syncClips(frozen);lastSync=now}
    needsPaint=false
  }
  requestAnimationFrame(tick)
  function move(x,y){
    cursor={x,y};lastMotion=performance.now();dirty()
  }
  function leave(){cursor=null;lastMotion=performance.now();dirty()}
  function pause(){
    state.paused=!state.paused;velocity=waveRemaining=0
    controlLabels()
    dirty()
  }
  function controlLabels(){
    $('pause').setAttribute('aria-label',t(state.paused?'play':'pause'))
    const camera=t(state.starting?'cancelCamera':state.camera?'turnOff':'camera')
    $('camera').setAttribute('aria-label',camera)
    $('camera').title=camera
  }
  controlLabels()
  $('pause').onclick=pause
  sky.onwheel=e=>{
    e.preventDefault()
    waveRemaining=0
    const amount=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?18:e.deltaMode===2?H:1)
    velocity=clamp(velocity-amount/H*8,-7,7);lastMotion=performance.now();dirty()
  }
  sky.onpointerdown=e=>{
    if(e.button!==0||drag)return
    sky.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,at:state.t,id:e.pointerId,index:hit(field,e.clientX,e.clientY),moved:false}
    velocity=waveRemaining=0;dirty()
  }
  sky.onpointermove=e=>{
    if(state.tracked&&!drag)return
    move(e.clientX,e.clientY)
    if(!drag||drag.id!==e.pointerId)return
    let diff=e.clientY-drag.y
    if(Math.hypot(diff,e.clientX-drag.x)>7)drag.moved=true
    if(drag.moved)state.t=drag.at+diff/H*9.7
  }
  sky.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.moved&&drag.index>=0)openMemory(drag.index)
    if(e.pointerType==='touch')leave()
    drag=null;dirty()
  }
  sky.onpointercancel=()=>{drag=null;leave()}
  window.addEventListener('blur',()=>{drag=null;leave()})
  sky.onpointerleave=()=>{if(!state.tracked)leave()}
  $('expand').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen()
      else report('noFullscreen')
    }catch{report('noFullscreen')}
  }
  document.onfullscreenchange=()=>{state.full=!!document.fullscreenElement;resize()}

  // The viewer and the contact sheet share a stable order, independent of depth.
  function openMemory(id){
    if(busy||id<0||id>=items.length)return
    if(!grid.open)album=[...items.keys()]
    active=id;lastSwipe=performance.now();travel=[];waveHistory=[]
    velocity=waveRemaining=0
    showMemory()
    if(!viewer.open)viewer.showModal()
    if(session)preview.attachToViewer(true)
    $('pointer').hidden=true
    dirty()
  }
  let lastViewed=null
  function releaseViewer(){
    const old=$('media').firstElementChild
    if(old?.tagName==='VIDEO'){old.pause();old.removeAttribute('src');old.load()}
    if(lastViewed && !players.has(lastViewed.id))lastViewed.item.release()
    lastViewed=null
    $('media').replaceChildren()
  }
  function showMemory(){
    releaseViewer()
    const item=items[active],film=item.type==='video'
    const media=document.createElement(film?'video':'img')
    if(film){
      media.controls=true;media.loop=true;media.playsInline=true;media.muted=true
      if(item.poster)media.poster=item.poster
    }
    lastViewed={item,id:active}
    if(film)media.onerror=()=>{if(lastViewed?.item===item)$('counter').textContent=t('failedMedia')}
    media.src=item.url
    $('media').replaceChildren(media)
    if(film)media.play().catch(()=>{})
    viewerLabels()
  }
  function viewerLabels(){
    const media=$('media').firstElementChild
    if(!media||active<0)return
    if(media.tagName==='IMG')media.alt=t('memory',active+1)
    else media.setAttribute('aria-label',t('memory',active+1))
    const n=album.indexOf(active)+1
    $('counter').textContent=String(n).padStart(3,'0')+'   /   '+String(album.length).padStart(3,'0')
    $('counter').setAttribute('aria-label',t('counter',n,album.length))
    $('prev').hidden=$('next').hidden=album.length<=1
  }
  const advance=direction=>{
    active=album[(album.indexOf(active)+direction+album.length)%album.length]
    showMemory()
  }
  $('prev').onclick=()=>advance(-1)
  $('next').onclick=()=>advance(1)
  viewer.onclose=()=>{
    preview.attachToViewer(false)
    releaseViewer()
    active=-1;travel=[];recent=-1;dirty()
  }
  let finger=null
  $('media').onpointerdown=e=>{finger={x:e.clientX,y:e.clientY}}
  $('media').onpointerup=e=>{
    if(!finger)return
    const dx=e.clientX-finger.x,dy=e.clientY-finger.y
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))advance(dx<0?1:-1)
    else if(e.target===$('media')&&Math.hypot(dx,dy)<6)viewer.close()
    finger=null
  }
  let selecting=false, selected=new Set()
  function updateSelection() {
    $('select').textContent=t(selecting?'cancel':'select')
    $('delete').hidden=!selecting
    $('delete').disabled=!selected.size
    $('delete').textContent=t('remove',selected.size)
    $('save-grid').hidden=selecting
    for(const btn of $('thumbs').children){
      if(selecting)btn.setAttribute('aria-pressed',String(selected.has(+btn.dataset.memory)))
      else btn.removeAttribute('aria-pressed')
    }
  }
  function populate(){
    const frag=document.createDocumentFragment()
    album=[...items.keys()]
    items.forEach((item,i)=>{
      const btn=document.createElement('button'),img=new Image()
      btn.dataset.memory=i
      if(item.type==='video')btn.className='clip'
      img.loading='lazy';img.alt='';img.src=item.poster
      btn.append(img)
      btn.onclick=()=>{
        if (!selecting) return openMemory(i)
        if (selected.has(i)) selected.delete(i)
        else selected.add(i)
        updateSelection()
      }
      frag.append(btn)
    })
    $('thumbs').replaceChildren(frag)
    indexLabels()
  }
  function totals(){
    const films=items.filter(item=>item.type==='video').length
    return t('counts',items.length-films,films)
  }
  function indexLabels(){
    updateSelection()
    for(const button of $('thumbs').children){
      const id=Number(button.dataset.memory)
      button.setAttribute('aria-label',t('open',items[id].type,id+1))
    }
    $('counts').textContent=totals()
  }
  $('select').onclick=()=>{selecting=!selecting;selected.clear();updateSelection()}
  $('delete').onclick=async()=>{
    const n=selected.size
    if(busy||!n||!confirm(t('confirmRemove',n)))return
    const request=lib.remove(selected)
    refresh()
    selected.clear();selecting=false
    if(!items.length)grid.close()
    else populate()
    await request
    if(!grid.open)report('removed',3200,n)
  }
  $('index').onclick=()=>{
    if(!items.length)return $('add').click()
    selecting=false;selected.clear();populate();grid.showModal();grid.scrollTop=0;$('pointer').hidden=true
  }
  grid.onclose=()=>{$('thumbs').replaceChildren();dirty()}
  for(const dialog of [uploader,guide,grid,viewer,exporter])dialog.addEventListener('close',()=>{
    leave();lastSync=-500;waveHistory=[];recent=-1
    lastWave=dialog===guide?-Infinity:performance.now()
  })

  let busy=false, replacing=false, progress=['drop']
  function setProgress(...message){
    progress=message
    $('progress').textContent=t(...message)
  }
  function uploadInfo(){
    $('summary').textContent=items.length?totals():t('empty')
    $('choose').textContent=t(items.length?'append':'choose')
    $('replace').hidden=$('save-copy').hidden=!items.length
    $('shuffle').hidden=items.length<2
    $('storage').textContent=t(lib.persistent&&items.length?'draft':'storage')
    $('progress').textContent=t(...progress)
  }
  $('begin').onclick=()=>$('add').click()
  $('add').onclick=()=>{
    if(busy)return
    setProgress('drop');uploadInfo()
    uploader.showModal();$('pointer').hidden=true
  }
  $('choose').onclick=()=>{replacing=false;$('files').click()}
  $('replace').onclick=()=>{replacing=true;$('files').click()}
  function lock(value) {
    busy=value
    for(const b of uploader.querySelectorAll('button'))b.disabled=value
  }
  uploader.oncancel=exporter.oncancel=e=>{if(busy)e.preventDefault()}
  async function add(files,replaceAll=false){
    if(busy||!files.length)return
    if(!uploader.open)$('add').click()
    if(replaceAll && items.length && !confirm(t('confirmReplace')))return
    lock(true)
    try{
      setProgress('preparing',0,files.length)
      const {next,errors}=await lib.prepare(files,(n,m)=>setProgress('preparing',n,m))
      if(!next.length){setProgress('unreadable');return}
      if(replaceAll && errors.length && !confirm(t('partial',next.length,errors.length))){
        setProgress('drop');return
      }
      await lib.apply(next,replaceAll)
      refresh()
      if(errors.length){
        setProgress('skipped',next.length,errors.length,errors.slice(0,3).join(', '))
        uploadInfo()
      }else{
        uploader.close()
        report('imported',4100,next.length,lib.persistent)
      }
    }catch{setProgress('loadFailed')}
    finally{lock(false)}
  }
  $('files').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';add(files,replacing)}
  $('shuffle').onclick=async()=>{
    if(busy)return
    lock(true)
    try {await lib.shuffle();refresh();uploader.close();report('shuffled')}
    finally {lock(false)}
  }
  window.addEventListener('dragover',e=>e.preventDefault())
  window.addEventListener('drop',e=>{
    e.preventDefault()
    if(!$('add').disabled&&(!modal()||uploader.open))add([...e.dataTransfer.files])
  })
  for(const dialog of [guide,uploader,exporter])dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect()
    if(!busy&&e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  }

  const link=$('download-ready'),download=$('download'),status=$('export-status'),meter=$('export-progress')
  const name='Timefall-2026.html'
  function startExport(){
    if(busy||!items.length)return
    link.hidden=status.hidden=meter.hidden=true
    download.hidden=download.disabled=false
    $('export-count').textContent=totals()
    exporter.showModal()
    $('pointer').hidden=true
  }
  $('save').onclick=$('save-copy').onclick=$('save-grid').onclick=startExport
  exporter.addEventListener('close',()=>{
    const href=link.getAttribute('href')
    if(href)setTimeout(()=>URL.revokeObjectURL(href),60000)
    link.removeAttribute('href')
  })
  download.onclick=async()=>{
    if(busy||!items.length)return
    busy=true
    const close=exporter.querySelector('.close')
    download.disabled=close.disabled=true
    status.hidden=false
    meter.hidden=false;meter.max=items.length;meter.value=0
    const update=(n,m)=>{meter.value=n;status.textContent=t('progress',n,m)}
    update(0,items.length)
    try{
      let handle
      if(window.showSaveFilePicker && window.top===window.self){
        try{
          handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'HTML',accept:{'text/html':['.html']}}]})
        }catch(e){
          if(e.name==='AbortError'){status.hidden=true;return}
          // A sandboxed context may only permit normal file downloads.
        }
      }
      const file=await lib.save(Locale.lang,update,handle)
      download.hidden=true
      if(file){
        link.href=URL.createObjectURL(file)
        link.download=name
        link.hidden=false
        status.textContent=t('ready')
        link.click()
      }else status.textContent=t('success')
    }catch(e){status.textContent=t('failedSave')}
    finally{meter.hidden=true;busy=false;download.disabled=close.disabled=false}
  }

  // The viewer uses horizontal swipes. Only the waterfall responds to vertical motion.
  let session,stop,wasPinched=false,lastPinch=-1000,lastSwipe=0,travel=[],recent=-1,seenAt=0
  let waveHistory=[],lastWave=-Infinity
  const webcam=$('webcam')
  preview.mount(webcam,disconnect)
  function disconnect(){
    session?.abort();stop?.()
    session=stop=null
    preview.hide()
    preview.attachToViewer(false)
    state.motionMode=state.previewOnly=state.camera=state.starting=state.tracked=hold=wasPinched=false
    $('pointer').hidden=true
    controlLabels()
    waveHistory=[];waveRemaining=0;travel=[];recent=-1
    lastWave=lastPinch=-Infinity
    leave()
  }
  function scrollWave(direction,now,p){
    if(modal()||drag||now-lastWave<460)return
    velocity=0
    waveRemaining=direction*8.4
    lastWave=now
    waveHistory=[]
    recent=-1
    preview.update({...p,swipe:direction<0?'up':'down'})
    dirty()
  }
  function checkVertical(p,now){
    if(p.pinch||now-lastPinch<280||now-lastWave<460){
      waveHistory=[]
      return
    }
    const x=p.palmX??p.x,y=p.palmY??p.y
    waveHistory=waveHistory.filter(s=>now-s.time<=280)
    waveHistory.push({x,y,time:now})
    // Require a deliberate vertical stroke across multiple camera frames.
    // Look back from the newest sample so an initial pause costs no speed.
    for(let i=waveHistory.length-3;i>=0;i--){
      const start=waveHistory[i],elapsed=now-start.time
      const dy=y-start.y,dyAbs=Math.abs(dy)
      if(elapsed<65||dyAbs<(p.open ? .145 : .195)||dyAbs<elapsed*.00068)continue
      if(dyAbs<Math.abs(x-start.x)*1.45)continue
      const mid=waveHistory[i+1].y
      if((mid-start.y)*Math.sign(dy)<.012||(y-mid)*Math.sign(dy)<.012)continue
      scrollWave(Math.sign(dy),now,p)
      break
    }
  }
  function onPose(p){
    if(p.error){disconnect();report('disconnected');return}
    const now=performance.now()
    if(p.motion){
      scrollWave(p.motion,now,p)
      return
    }
    preview.update(p)
    const pinch=p.pinch&&!wasPinched
    wasPinched=p.pinch;state.tracked=p.tracked
    hold=p.tracked&&p.open&&!modal()&&!drag
    $('pointer').hidden=!p.tracked||modal()||!!drag
    if(!p.tracked||drag||guide.open||uploader.open||(grid.open&&!viewer.open)){
      travel=[];waveHistory=[];recent=-1
      if(!drag)leave()
      return
    }
    if(viewer.open){
      if(pinch&&now-lastPinch>480){lastPinch=now;viewer.close();travel=[];return}
      if(!p.pinch&&now-lastSwipe>700){
        travel=travel.filter(v=>now-v.time<380)
        travel.push({x:p.x,y:p.y,time:now})
        const dx=p.x-travel[0].x,dy=p.y-travel[0].y
        if(Math.abs(dx)>.24&&Math.abs(dy)<.2){
          advance(dx<0?1:-1);lastSwipe=now;travel=[]
          preview.update({...p,swipe:dx<0?'left':'right'})
        }
      }
      return
    }
    const x=p.x*W,y=p.y*H
    move(x,y)
    const pointer=$('pointer')
    pointer.style.left=x+'px';pointer.style.top=y+'px'
    pointer.className=p.pinch?'pinch':p.open?'open':''
    checkVertical(p,now)
    if(now-lastWave<360)return
    const id=hit(field,x,y,14)
    if(id>=0&&!p.pinch){recent=id;seenAt=now}
    if(pinch&&now-lastPinch>480){
      const target=now-seenAt<300&&recent>=0?recent:id
      if(target>=0){lastPinch=now;openMemory(target)}
    }
  }
  $('camera').onclick=()=>{
    if(session){disconnect();report('cameraOff');return}
    $('camera-error').hidden=true
    guide.showModal()
  }
  $('enable').onclick=async()=>{
    if(session)return
    $('camera-error').hidden=true
    guide.close()
    const current=session=new AbortController()
    state.starting=true;dirty()
    controlLabels()
    try{
      const {startHand}=window.TimefallHand
      const cleanup=await startHand(webcam,onPose,current.signal,mode=>{
        if(session!==current)return
        if(mode==='warming'){
          preview.attachToViewer(viewer.open)
          preview.show()
          preview.update({status:mode})
          return
        }
        state.motionMode=mode==='motionMode'
        state.previewOnly=mode==='previewOnly'
        state.tracked=hold=wasPinched=false
        $('pointer').hidden=true
        waveHistory=[];recent=-1;leave()
        preview.update({status:mode})
        report(state.previewOnly?'unavailable':'motionHelp',6500)
      })
      if(session!==current){cleanup();return}
      stop=cleanup
      state.camera=true;state.starting=false;dirty()
      controlLabels()
      preview.attachToViewer(viewer.open)
      preview.show()
      if(!state.previewOnly&&!state.motionMode){
        preview.update({status:'notDetected'})
        report('cameraOn')
      }
    }catch(err){
      if(session!==current)return
      disconnect()
      const reasons={NotAllowedError:'denied',SecurityError:'denied',NotSupportedError:'noCameraAPI',
        NotFoundError:'absent',NotReadableError:'busy'}
      const reason=reasons[err.name]||'failed'
      report(reason,8000)
      if(!modal()&&(reason==='denied'||reason==='noCameraAPI')){
        const message=$('camera-error')
        message.querySelector('span').textContent=t(reason)
        message.querySelector('code').textContent=location.protocol==='file:'?'':location.origin+location.pathname
        message.hidden=false
        guide.showModal()
        guide.scrollTop=guide.scrollHeight
      }
    }
  }
  // Translate in place. A locale change must not restart a video, rebuild the
  // contact sheet, reset the current gesture, or interrupt an import.
  function localize(){
    controlLabels()
    indexLabels()
    viewerLabels()
    uploadInfo()
    if(toastMessage)$('toast').textContent=t(...toastMessage)
  }
  localize()
  $('language').onclick=Locale.toggle
  window.addEventListener('localechange',()=>{
    state.lang=Locale.lang
    localize()
    loadSong()
    resize()
    dirty()
  })
  window.addEventListener('pagehide',disconnect)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){syncClips(true);if(session)disconnect()}
    dirty()
  })
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(viewer.open){
      if(e.key==='ArrowRight')advance(1)
      if(e.key==='ArrowLeft')advance(-1)
      return
    }
    if(modal()||busy)return
    if(e.key===' '&&!e.repeat){
      if(e.target.matches('button:focus-visible'))return
      e.preventDefault();pause()
    }
    if(e.key==='Escape'&&session)disconnect()
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      waveRemaining=0
      velocity=e.key==='ArrowDown'?-3.7:3.7;dirty()
    }
    if(e.key.toLowerCase()==='i')$('index').click()
    if(e.key.toLowerCase()==='f')$('expand').click()
  })
})()
