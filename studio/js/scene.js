/* A depth-sorted field of photographs and film loops, in normalized world space. */
(function (root) {
  const tau=Math.PI*2, clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)), wrap=(n,m)=>(n%m+m)%m
  const noise=i=>wrap(Math.sin(i*973.291+2.98)*19843.216,1)
  const ease=t=>clamp(t)**2*(3-2*clamp(t))
  const color='#f5f4ef'
  // x, first centre, stride, base width, depth, initial frames (1-based)
  const bands=[
    [.014,.185,.436,.172,.96,[23,3,30]],
    [.145,.365,.355,.139,.84,[1,8]],
    [.251,.104,.28,.084,.61,[9,2,14,33]],
    [.322,.252,.229,.085,.55,[12,27,17,15]],
    [.405,.041,.186,.054,.34,[25,13,26,32,7,21]],
    [.502,.177,.205,.063,.43,[18,31,29,6,24]],
    [.585,.076,.188,.048,.32,[19,37,22,38,5,36]],
    [.669,.237,.24,.082,.55,[10,28,35,16]],
    [.762,.116,.278,.092,.62,[34,20,11,39]],
    [.861,.333,.36,.144,.86,[4,41]],
    [1.006,.063,.447,.176,1,[43,42,44]]
  ]
  const frames=[]
  // Assign each memory exactly once, keeping the original depth and spacing.
  // Different loop lengths absorb new files without crowding the opening.
  function arrange(total) {
    frames.length=0
    if (!total) return
    const weight=[8,9,10,10,11,11,11,10,9,8,7]
    const columns=bands.map(b=>b[5].filter(n=>n<=total).map(n=>n-1))
    const used=new Set(columns.flat())
    for (let id=0;id<total;id++) {
      if(used.has(id))continue
      let b=0
      for(let j=1;j<bands.length;j++)
        if(columns[j].length/weight[j] < columns[b].length/weight[b])b=j
      columns[b].push(id)
    }
    // Small editions stay in motion with distinct, separated repetitions.
    if(total<32){
      const order=[1,9,2,8,3,7,0,10,4,6,5]
      columns.forEach(list=>{list.length=0})
      for(let i=0;i<total;i++)columns[order[i%order.length]].push(i)
    }
    columns.forEach((ids,b)=>{
      if(!ids.length)return
      const [x,y,gap,w,z]=bands[b]
      const loop=Math.max(ids.length*gap,1.48)
      ids.forEach((id,i)=>{
        const f=noise(60+id)
        frames.push({id,x,y:y+(ids.length<4&&i===0&&b===10?.18:0)+gap*i,gap,z:z*(.92+.16*f),w,b,loop,tilt:(noise(323+id)-.5)*.13})
      })
    })
  }
  const specks=Array.from({length:620},(_,i)=>({x:noise(i),y:noise(i+931),z:noise(i+682)**2,r:noise(i+64)}))
  function project(width,height,s) {
    const ratio=width/height, narrow=ratio<1.08, layout=[]
    for(const f of frames){
      const id=f.id, z=f.z, t=s.t, p=s.py||0, q=s.px||0
      
      const persp=1/(1-.04*Math.sin(t*.47+id*.83)*z)
      const bandX=narrow?(.5+(f.x-.5)*.96):f.x
      let y=wrap(f.y+t*(.033+.085*z)+.085*(noise(id+21)-.5)+.25,f.loop)-.25
      y=.5+(y-.5)*persp+p*(z-.47)*.058
      if (y<-.235||y>1.235) continue
      let x=.5+((bandX-.5)+(.025+.018*z)*(noise(2000+id)-.5)+.009*Math.cos(id+t*.52))*persp+q*(z-.43)*.081
      const scale=(.78+noise(id+79)*.22)*persp
      const factor=clamp(1.63/ratio,.78,narrow?1.78:1.26)
      const wide=f.w*scale*width*factor
      const aspect=clamp(s.aspect?.[id]||1.25,.59,1.78)
      const high=Math.min(wide/aspect,f.gap*height*.84)
      const naturalWidth=Math.min(wide,high*aspect*1.17)
      const d=Math.hypot((x-.5)/(narrow?.43:.21),(y-.495)/(narrow?.166:.215))
      const fade=ease((d-.9)/.65)
      if(fade<.01)continue
      const small=1-(narrow?.28:.16)*(1-fade)
      const h=high*small, w=naturalWidth*small
      let a=(.145+.85*z)*fade
      if(narrow)a*=.94
      const v=s.focus?.[id]||0
      layout.push({id,x:x*width,y:y*height,w:w*(1+.18*v),h:h*(1+.18*v),z:z+v,a:clamp(a+(1-a)*v),angle:(f.tilt+.019*Math.sin(id+t*.46))*(1-v),skew:(.5-x)*.064*(1-v),v})
    }
    return layout.sort((a,b)=>a.z-b.z)
  }
  function line(c,x,y,xx,yy,a=.6,size=1) {
    c.save();c.globalAlpha*=a;c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();c.restore()
  }
  function spark(c,x,y,r) {
    c.save();c.translate(x,y);c.beginPath();c.moveTo(0,-r)
    for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r,0);c.rotate(Math.PI/2)}
    c.fill();c.restore()
  }
  function label(c,text,x,y,font,align='center',alpha=1) {
    c.save();c.fillStyle=color;c.globalAlpha*=alpha;c.font=font;c.textBaseline='alphabetic';c.textAlign=align;c.fillText(text,x,y);c.restore()
  }
  function scene(c,W,H,state,images) {
    const field=project(W,H,state),time=state.t, mobile=W/H<1.08
    const S=Math.min(W/1500,H/880), u=clamp(S,.83,1.35)
    c.save();c.fillStyle='#030304';c.fillRect(0,0,W,H)
    c.fillStyle='#fcfbf6'
    for(const p of specks) {
      const x=wrap(p.x+(state.px||0)*p.z*.026+.002*Math.sin(time+p.r*63),1)*W
      const y=wrap(p.y+time*(.009+.031*p.z)+(state.py||0)*p.z*.026,1)*H
      const r=(.34+p.z*.83)*u
      c.globalAlpha=(.18+.55*p.z)*(.73+.27*Math.cos(time*1.1+p.r*53))
      if (p.r>.968&&p.z>.38) spark(c,x,y,r*3.8)
      else{c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
    }
    c.globalAlpha=1
    for(const f of field){
      const im=images[f.id]
      if(!im||im.complete===false||im.readyState<2)continue
      const iw=im.videoWidth||im.naturalWidth||im.width,ih=im.videoHeight||im.naturalHeight||im.height
      if(!iw||!ih) continue
      c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.transform(1,f.skew,0,1,0,0)
      const w=f.w,h=f.h,k=Math.max(w/iw,h/ih)
      c.globalAlpha=f.a;c.fillStyle='#010102'
      c.fillRect(-w/2,-h/2,w,h)
      c.drawImage(im,(iw-w/k)/2,(ih-h/k)*.38,w/k,h/k,-w/2,-h/2,w,h)
      if((state.video?.[f.id])&&w>65){
        c.fillStyle='white';c.globalAlpha=.88*f.a;c.beginPath();c.moveTo(10-w/2,h/2-17);c.lineTo(10-w/2,h/2-9);c.lineTo(16.5-w/2,h/2-13);c.fill()
      }
      c.restore()
    }
    const shade=c.createLinearGradient(0,0,0,H)
    ;[[0,.96],[.076,.78],[.225,0],[.78,0],[.94,.77],[1,.96]].forEach(([stop,a])=>shade.addColorStop(stop,'rgba(0,0,0,'+a+')'))
    c.fillStyle=shade;c.fillRect(0,0,W,H)
    const X=W*.5,Y=H*.49,scale=mobile?Math.min(W/688,H/900):S
    c.save();c.translate(X,Y);c.scale(scale,scale)
    const vignette=c.createRadialGradient(0,0,25,0,0,295)
    vignette.addColorStop(0,'rgba(3,3,4,.76)');vignette.addColorStop(1,'rgba(3,3,4,0)')
    c.fillStyle=vignette;c.fillRect(-300,-300,600,600)
    label(c,'2026',0,53,'217px Caslon')
    if(state.lang==='zh'){
      const pitch=mobile?46:35
      for(const [i,glyph] of Array.from('流动的一年').entries()){
        label(c,glyph,(i-2)*pitch,116,mobile?'33px Song':'24px Song')
      }
    }else label(c,'A year in motion',0,117,(mobile?'38':'32')+'px GarItalic')
    c.fillStyle=color;spark(c,0,-137,12)
    line(c,-68,-137,-19,-137,.48);line(c,19,-137,68,-137,.48)
    c.restore();c.restore()
    return field
  }
  function hit(field,x,y,extra=0) {
    for(let i=field.length-1;i>=0;i--) {
      const f=field[i],dx=x-f.x,dy=y-f.y
      const X=dx*Math.cos(f.angle)+dy*Math.sin(f.angle), Y=dy*Math.cos(f.angle)-dx*Math.sin(f.angle)-X*f.skew
      if(f.a>.15 && Math.abs(X)<f.w/2+extra&&Math.abs(Y)<f.h/2+extra)return f.id
    }
    return -1
  }
  root.Flow={scene,project,hit,label,line,clamp,frames,arrange}
})(globalThis)
