(function({line,label,clamp}){
  function hud(c,W,H,s){
    const zh=s.lang==="zh", m=W<700, unit=Math.min(W/351,clamp(Math.min(W/1450,H/860),.92,1.4)), pad=(m?18:43)*unit, y=(m?39:51)*unit, b=H-y
    const controls={},ink='#f6f5f0'
    function at(x,y,draw,hover){
      c.save();c.translate(x,y);c.scale(unit,unit);c.lineJoin='round';c.lineCap='round';c.fillStyle=c.strokeStyle=ink;c.lineWidth=1.3
      if(hover)c.globalAlpha=.68
      draw();c.restore()
    }
    function button(id,x,y,w,h,draw){
      controls[id]=[x-w*unit/2,y-h*unit/2,w*unit,h*unit]
      at(x,y,draw,s.over===id)
    }
    function oval(x,y,rx,ry,a=1,rot=0){
      c.save();c.globalAlpha*=a;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.stroke();c.restore()
    }
    function pill(x,y,w,h,a=1){
      c.save();c.globalAlpha*=a;c.lineWidth=1;c.beginPath();c.roundRect(x,y,w,h,h/2);c.stroke();c.restore()
    }
    at(pad+(m?13:16)*unit,y,()=>{
      c.save();c.scale(m?.84:1,m?.84:1);c.lineWidth=.95
      for(let i=0;i<6;i++)oval(0,0,6.4,17,1,i*Math.PI/6)
      c.restore()
      if(zh){
        const size=m?17:21
        for(const [i,glyph] of Array.from('时光瀑布').entries()){
          label(c,glyph,(m?23:29)+i*(size+2),size*.36,size+'px Song','left')
        }
      }else label(c,'Timefall',m?23:29,8,(m?'26':'30')+'px Caslon','left')
    })
    const right=W-pad
    button('language',right-(m?18:31)*unit,y,m?41:76,43,()=>{
      if(m){
        label(c,zh?'EN':'中',0,5.5,zh?'17px Gar':'16px Song')
      }else{
        label(c,'中',-22,5.4,'15px Song','center',zh?1:.55)
        line(c,-6,8,0,-8,.42,.95)
        label(c,'EN',17,5.5,'17px Gar','center',zh?.56:1)
      }
    })
    if(s.count)button('save',right-(m?162:zh?414:460)*unit,y,m?42:zh?108:126,46,()=>{
      const x=m?0:zh?-38:-47
      line(c,x,-9,x,3,1,1.3);line(c,x-4,-1,x,3,1,1.3);line(c,x+4,-1,x,3,1,1.3)
      c.beginPath();c.moveTo(x-8,3);c.lineTo(x-8,8);c.lineTo(x+8,8);c.lineTo(x+8,3);c.stroke()
      if(!m)label(c,zh?'存为网页':'Save webpage',x+15,5.5,zh?'15px Song':'17px Gar','left')
    })
    button('add',right-(m?114:(zh?292:322))*unit,y,m?42:(zh?109:124),46,()=>{
      const x=m?0:zh?-38:-47
      line(c,x-6,0,x+6,0,1,1.35);line(c,x,-6,x,6,1,1.35)
      if(!m)label(c,zh?'添加回忆':'Add memories',x+15,5.5,zh?'15px Song':'17px Gar','left')
    })
    button('camera',right-(m?63:(zh?151:159))*unit,y,m?43:(zh?138:155),46,()=>{
      if(m)oval(0,0,20,20,.6)
      else pill(zh?-69:-77,-21,zh?138:154,42,.51)
      c.save();c.translate(m?0:zh?-44:-52,0)
      c.beginPath();c.moveTo(-6,5);c.lineTo(-10,-1);c.bezierCurveTo(-11,-3,-9,-4,-7,-2);c.lineTo(-5,0);c.lineTo(-5,-8);c.bezierCurveTo(-5,-10,-2,-10,-2,-8);c.lineTo(-2,-2);c.lineTo(-2,-10);c.bezierCurveTo(-2,-12,1,-12,1,-10);c.lineTo(1,-2);c.lineTo(1,-8);c.bezierCurveTo(1,-10,4,-10,4,-8);c.lineTo(4,-1);c.lineTo(4,-6);c.bezierCurveTo(4,-8,7,-8,7,-6);c.lineTo(7,3);c.bezierCurveTo(7,11,-2,12,-6,5);c.stroke();c.restore()
      if(!m&&zh)label(c,s.starting?'正在开启':s.previewOnly?'仅预览':s.camera?'手势已开启':'手势控制',10,5.5,'15px Song')
      if(!m&&!zh)label(c,s.starting?'Starting…':s.previewOnly?'Camera on':s.camera?'Gestures on':'Hand gestures',12,5.5,'17px Gar')
      if(s.camera){c.beginPath();c.arc(m?13:zh?56:63,m?-14:0,3,0,Math.PI*2);c.fill()}
    })
    if(!s.count)return controls
    button('pause',pad+(m?20:52)*unit,b,m?43:108,48,()=>{
      const x=m?0:-32
      c.lineWidth=1;oval(x,0,19.5,19.5,.48)
      if(s.paused){c.beginPath();c.moveTo(x-3.5,-6);c.lineTo(x+5.5,0);c.lineTo(x-3.5,6);c.fill()}
      else {c.fillRect(x-4,-5.5,2.5,11);c.fillRect(x+1.5,-5.5,2.5,11)}
      if(!m)label(c,zh?(s.paused?'播放':'暂停'):(s.paused?'Play':'Pause'),1,5.5,zh?'15px Song':'17px Gar','left')
    })
    at(W/2,b,()=>{
      c.globalAlpha=.85
      if(s.camera&&!s.previewOnly){
        const full=s.tracked&&!m&&W>850
        const cn=full?'上下挥手浏览   ·   捏合打开   ·   手掌停住暂停':'上下挥手快速浏览'
        const en=full?'Wave up or down to scroll   ·   Pinch to open   ·   Hold palm to pause':'Wave up or down to scroll'
        label(c,zh?cn:en,0,5,zh?(m?'13px Song':'15px Song'):(m?'15':'17')+'px Gar')
      }else{
        const left=zh?-44:m?-63:-70
        c.lineWidth=1.2
        if(m){
          line(c,left,-7,left,8,1,1.3);line(c,left-4,-3,left,-7,1,1.3);line(c,left+4,-3,left,-7,1,1.3)
        } else {
          pill(left-6,-10,12,20,1);line(c,left,-5,left,-2,1,1.4)
        }
        if(zh)label(c,m?'上下滑动':'滚动浏览',10,5.5,'15px Song')
        else label(c,m?'Swipe to explore':'Scroll to explore',10,5.5,'17px Gar')
      }
    })
    button('index',right-(m?20:125)*unit,b,m?46:108,46,()=>{
      const x=m?0:-30
      c.lineWidth=1.2
      for(let j=0;j<4;j++){c.beginPath();c.roundRect(x-8+j%2*10,-8+Math.floor(j/2)*10,6.1,6.1,1);c.stroke()}
      if(!m)label(c,zh?'相册':'Index',-11,5.5,zh?'15px Song':'17px Gar','left')
    })
    if(!m){
      at(right-64*unit,b,()=>line(c,0,-9,0,9,.32))
      button('expand',right-17*unit,b,46,46,()=>{
        for(let i=0;i<4;i++){c.rotate(Math.PI/2)
          const e=s.full?3:8,l=s.full?8:3
          c.beginPath();c.moveTo(e,l);c.lineTo(e,e);c.lineTo(l,e);c.stroke()
        }
      })
    }
    return controls
  }
  globalThis.Flow.hud=hud
})(globalThis.Flow)
