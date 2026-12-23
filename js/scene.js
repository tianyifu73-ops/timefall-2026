/* A depth-sorted field of 104 photographs and film loops, in normalized world space. */
(function (root) {
  const tau=Math.PI*2, clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)), wrap=(n,m)=>(n%m+m)%m
  const noise=i=>wrap(Math.sin(i*973.291+2.98)*19843.216,1)
  const ease=t=>clamp(t)**2*(3-2*clamp(t))
  const color='#f5f4ef'
  // x, first centre, stride, base width, depth, initial frames (1-based)
  const bands=[
    [.012,.185,.436,.172,.96,[5,3,16]],
    [.145,.365,.355,.139,.84,[1,13]],
    [.251,.104,.28,.084,.61,[9,12,10,23]],
    [.322,.252,.229,.085,.55,[4,38,22,6]],
    [.405,.041,.186,.054,.34,[18,19,30,55,7,36]],
    [.502,.177,.205,.063,.43,[2,51,50,17,29]],
    [.585,.076,.188,.048,.32,[8,52,66,72,21,35]],
    [.669,.237,.24,.082,.55,[102,62,24,15]],
    [.762,.116,.278,.092,.62,[14,11,20,28]],
    [.861,.333,.36,.144,.86,[101,104]],
    [1.006,.063,.447,.176,1,[42,67,40]]
  ]
  const used = new Set(bands.flatMap(b=>b[5]))
  const spare=Array.from({length:104},(_,i)=>i+1).filter(i=>!used.has(i))
  const frames=bands.flatMap(([x,y,gap,w,z,ids],b)=>{
    const count=[8,9,10,10,11,11,11,10,9,8,7][b]
    return Array.from({length:count},(_,i)=>{
      const id=(ids[i]||spare.shift())-1, f=noise(60+id)
      return {id,x,y:y+gap*i,gap,z:z*(.92+.16*f),w,b,loop:count*gap,tilt:(noise(323+id)-.5)*.13}
    })
  })
  const specks=Array.from({length:620},(_,i)=>({x:noise(i),y:noise(i+931),z:noise(i+682)**2,r:noise(i+64)}))
  function project(width,height,s) {
    const ratio=width/height, narrow=ratio<1.08, layout=[]
    for(const f of frames){
      const id=f.id, z=f.z, t=s.t, p=s.py||0, q=s.px||0
      
      const persp=1/(1-.04*Math.sin(t*.47+id*.83)*z)
      const bandX=narrow?(.5+(f.x-.5)*1.1):f.x
      let y=wrap(f.y+t*(.033+.085*z)+.085*(noise(id+21)-.5)+.25,f.loop)-.25
      y=.5+(y-.5)*persp+p*(z-.47)*.058
      if (y<-.235||y>1.235) continue
      let x=.5+((bandX-.5)+(.025+.018*z)*(noise(2000+id)-.5)+.009*Math.cos(id+t*.52))*persp+q*(z-.43)*.081
      const scale=(.78+noise(id+79)*.22)*persp
      const factor=clamp(1.63/ratio,.78,narrow?1.78:1.26)
      const wide=f.w*scale*width*factor
      const shape=(id>=100?1.58:[1.39,.79,1.46,1.22,.78,1.48,1.28][Math.floor(noise(id+133)*7)])
      const aspect=({0:1.29,1:1.48,2:.78,3:1.5,4:1.52,6:1.5,8:.78,9:1.5,10:1.4,11:.82,12:1.46,13:1.35,16:.89,19:1.32,66:.86})[id]||shape
      const high=Math.min(wide/aspect,f.gap*height*.83)
      const d=Math.hypot((x-.5)/(narrow?.43:.21),(y-.495)/(narrow?.166:.215))
      const fade=ease((d-.9)/.65)
      if(fade<.01)continue
      const small=1-(narrow?.28:.16)*(1-fade)
      const h=high*small, w=wide*small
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
      if(!im||im.complete===false)continue
      const iw=im.videoWidth||im.naturalWidth||im.width,ih=im.videoHeight||im.naturalHeight||im.height
      if(!iw||!ih) continue
      c.save();c.translate(f.x,f.y);c.rotate(f.angle);c.transform(1,f.skew,0,1,0,0)
      const w=f.w,h=f.h,k=Math.max(w/iw,h/ih)
      c.globalAlpha=f.a;c.fillStyle='#010102'
      c.fillRect(-w/2,-h/2,w,h)
      c.drawImage(im,(iw-w/k)/2,(ih-h/k)/2,w/k,h/k,-w/2,-h/2,w,h)
      if((f.id>=100||state.video?.[f.id])&&w>65){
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
  root.Flow={scene,project,hit,label,line,clamp,frames}
})(globalThis)
