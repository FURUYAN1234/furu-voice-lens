const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const paint=['#54ebdf','#ff9965'], rgb=['66,236,227','255,144,84']
const graph=$('#graph'),g=graph.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let view=0,animate=true,lastFrame=0,dirty=true
function fit(c){
 const r=Math.min(2,devicePixelRatio),w=c.clientWidth,h=c.clientHeight
 if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
 c.getContext('2d').setTransform(r,0,0,r,0,0)
 return [w,h]
}
function wave(ctx,x,l,y,w,h,c,n){
 ctx.fillStyle=c
 for(let i=0;i<n;i++){
  const from=Math.floor(x.length*i/n),to=Math.floor(x.length*(i+1)/n)
  let a=0
  for(let k=from;k<to;k+=Math.max(1,(to-from)>>6))a=Math.max(a,Math.abs(x[k]))
  const dy=Math.min(1,Math.sqrt(a))*h*.46
  ctx.fillRect(l+i*w/n,y-dy,Math.max(1,w/n*.65),Math.max(1,dy*2))
 }
}
function mini(id,x){
 const c=$('#mini'+id);if(!c)return
 const [w,h]=fit(c),ctx=c.getContext('2d')
 ctx.clearRect(0,0,w,h);wave(ctx,x,0,h/2,w,h,paint[id],Math.floor(w/3))
}
function preview(x){
 // 96 windows, 80 log-spaced Goertzel bands. The worker replaces these with the actual mel filter bank.
 const out=new Float32Array(96*80)
 for(let j=0;j<80;j++){
  const co=2*Math.cos(2*Math.PI*(60*120**(j/79))/16000)
  for(let k=0;k<96;k++){
   let a=0,b=0
   const from=Math.floor(k/96*Math.max(0,x.length-400))
   for(let i=0;i<400;i++){const v=(x[from+i]||0)+co*a-b;b=a;a=v}
   out[k*80+j]=Math.log(1e-7+(a*a+b*b-co*a*b)/400)
  }
 }
 return out
}
const fx={start:0,end:null,mark:null,elapsed:0,shown:false,playing:false}
const stagePanel=$('#flow'),scope=$('.scope'),clockLabel=$('#elapsed'),scanTab=$('[data-view="3"]')
function stage(id,active,done=false,text=''){
 const e=$('#'+id); e.className=done?'done':active?'active':''
 if(text)e.lastElementChild.textContent=text
}
function clearFX(){
 fx.shown=false;fx.end=null;fx.mark=null;stagePanel.hidden=true;scanTab.hidden=true
 scope.classList.remove('working','locked','finished')
 $('#results').classList.remove('reveal')
}
function beginFX(){
 fx.start=performance.now();fx.shown=true;fx.end=null;fx.mark=null;fx.elapsed=0
 stagePanel.hidden=false;scanTab.hidden=false;scope.classList.add('working')
 stage('stepA',true);stage('stepB',false);stage('stepMatch',false);stage('stepApi',false,false,'Astra')
 clockLabel.textContent='00:00.0'
 changeView(3)
 if(scope.getBoundingClientRect().top<0)scope.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'})
}
function updateFX(id,m){
 stage(id?'stepB':'stepA',!m.done,!!m.done)
 if(!id&&m.done)stage('stepB',true)
 if(id&&m.done)stage('stepMatch',true)
}
function matchFX(){
 fx.mark=performance.now();scope.classList.add('locked')
 $('#results').classList.add('reveal')
 stage('stepMatch',false,true)
}
function endFX(ok){
 fx.end=performance.now();fx.elapsed=fx.end-fx.start;scope.classList.remove('working');scope.classList.add('finished')
 stage('stepApi',false,ok,ok?'Astra':'未完了')
 setClock(fx.elapsed);dirty=true
}
function setClock(ms){
 const s=Math.max(0,ms)/1000
 const label=String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')+'.'+Math.floor(s*10)%10
 if(clockLabel.textContent!==label)clockLabel.textContent=label
}
const twoPi=Math.PI*2,fract=x=>x-Math.floor(x)
function drawFX(t,w,h){
 const still=reduced.matches,small=w<640,cx=w*.5,cy=h*.503,r=Math.min(h*.257,w*.116)
 const end=fx.end===null?0:Math.min(1,Math.max(0,(t-fx.end)/1200))
 const time=still?0:(fx.end===null?(t-fx.start)/1000:fx.elapsed/1000+1.2*(end-end*end/2))
 const hit=fx.mark===null||still?1:Math.max(0,Math.min(1,(t-fx.mark)/1050))
 const fade=still?1:Math.min(1,Math.max(0,(t-fx.start)/310))
 const q=1-Math.pow(1-fade,3)
 const gap=r*1.19,span=cx-gap
 function glow(x,y,rx,ry,c,p){
  g.save();g.translate(x,y);g.scale(rx,ry)
  const z=g.createRadialGradient(0,0,0,0,0,1)
  z.addColorStop(0,'rgba('+c+','+p+')');z.addColorStop(.32,'rgba('+c+','+p*.4+')');z.addColorStop(1,'rgba('+c+',0)')
  g.fillStyle=z;g.fillRect(-1,-1,2,2);g.restore()
 }
 function path(x,y,u,v,c,sw=1){g.strokeStyle=c;g.lineWidth=sw;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function arc(rad,a,l,c,sw=1){g.beginPath();g.arc(cx,cy,rad,a,a+l);g.strokeStyle=c;g.lineWidth=sw;g.stroke()}
 g.save()
 g.fillStyle='#050b14';g.fillRect(0,0,w,h)
 for(let i=0;i<=40;i++){
  const x=w*i/40
  path(x,h*.05,x,h*.95,'#6d9ad511')
  path(cx+(x-cx)*.45,cy,cx+(x-cx)*2,h,'#4f8db220')
 }
 for(let i=1;i<12;i++)path(0,i*h/12,w,i*h/12,'#6d9ad512')
 for(let side=0;side<2;side++){
  const d=stats[side],src=slots[side],v=d.vector,map=d.map||src?.map
  const tint=rgb[side],color=a=>'rgba('+tint+','+a+')'
  const n=small?92:192,step=span/n,seed=side*1.73
  const phi=time*1.65+seed,scan=fract(time*.29+.16)
  const focus=scan*span
  const envelope=new Float32Array(n+1),rough=new Float32Array(n+1)
  g.save()
  if(side){g.translate(w,0);g.scale(-1,1)}
  g.globalCompositeOperation='lighter'
  glow(span*.68,cy,span*.68,h*.56,tint,.12)
  glow(span,cy,span*.48,h*.33,tint,.2)
  path(0,cy,span+gap*.3,cy,color(.36))
  for(let i=0;i<=n;i++){
   const u=i/n,k=Math.min(191,Math.floor(192*u)),idx=Math.min(79,Math.floor(79*u))
   const z=map?map[Math.floor(fract(time*.18+u*.4)*96)*80+idx]:-16
   rough[i]=v?Math.min(1,Math.abs(v[k])*6):Math.min(1,Math.max(0,(z+16)/17))
  }
  for(let i=0;i<=n;i++){
   const x=i*step,u=i/n
   let a=0
   for(let j=-4;j<=4;j++)a+=rough[Math.max(0,Math.min(n,i+j))]*(5-Math.abs(j))
   envelope[i]=(a/25*.62+.38)*Math.pow(Math.sin(Math.PI*u),.68)
   const hi=Math.max(0,1-Math.abs(x-focus)/(span*.12))
   const dy=rough[i]*h*.32*envelope[i]
   path(x,cy-dy,x,cy+dy,color(.085+hi*.38),Math.max(1,step*.51))
   if(i%3===0){
    const y=h*.884-(.3+.7*rough[i])*h*.045
    path(x,y,x,h*.884,color(.27+hi*.53),1.5)
   }
  }
  const reach=span*(.83+.17*q)
  const layers=small?20:34
  // Two counter-rotating families of strands, weighted by the measured signal.
  for(let family=0;family<2;family++){
   const sign=family?-1:1
   for(let k=0;k<layers;k++){
    const z=k/(layers-1),p=(z-.5)*1.7
    g.beginPath()
    for(let i=0;i<=n;i++){
     const u=i/n,x=u*reach
     const angle=u*8.8-phi+sign*p+.65*Math.sin(phi*.71-u*5+p)
     const a=envelope[i]*h*q
     const y=cy+a*(sign*.338*Math.sin(angle)+.073*Math.sin(u*16-phi*1.35-sign*p*1.9)+.028*Math.cos(u*37-phi+p))
     if(i===0)g.moveTo(x,y);else g.lineTo(x,y)
    }
    g.strokeStyle=color(k===0||k===layers-1?.52:.072+.09*Math.cos(p*2)**6)
    g.lineWidth=k===0?1.45:.85;g.stroke()
   }
  }
  const count=small?185:520
  for(let i=0;i<count;i++){
   const depth=fract(i*.754877666),u=fract(i*.6180339+time*(.12+.46*depth))
   const x=u*span,k=Math.floor(u*n)
   const sideWave=Math.sin(u*8-phi+i*17)*envelope[k]
   const y=cy+(sideWave*.26+(1-u)*Math.cos(i*37+time*1.7)*.38)*h
   const alpha=(.12+.58*depth**3)*Math.min(1,u*6)*(1-end*.7)
   g.fillStyle=color(alpha)
   g.fillRect(x,y,depth>.92?2+depth*4:1+depth,depth>.88?1.6:.95)
  }
  if(end<1&&!still){
   const a=Math.sin(scan*Math.PI)**.65*(1-end)
   const fill=g.createLinearGradient(focus-span*.23,0,focus,0)
   fill.addColorStop(0,color(0));fill.addColorStop(1,color(.18*a))
   g.fillStyle=fill;g.fillRect(focus-span*.23,h*.16,span*.23,h*.67)
   const beam=g.createLinearGradient(0,h*.1,0,h*.9)
   for(const [j,f] of [[0,0],[.2,.78],[.5,1],[.8,.78],[1,0]])beam.addColorStop(j,color(f*a))
   path(focus,h*.1,focus,h*.9,beam,2)
   glow(focus,cy,small?10:26,h*.44,tint,a*.68)
   glow(focus,cy,span*.26,3,tint,a)
   for(const s of [-1,1]){
    const y=cy+s*h*.333
    path(focus-5,y,focus+5,y,color(a),2)
   }
  }
  glow(span,cy,r*.31,r*.22,tint,.96)
  glow(span,cy,r*1.36,3,tint,.87)
  for(let i=0;i<6;i++){
   const d=fract(i/6+time*.36)
   const x=span*(.66+.34*d)
   path(x-6,cy-3,x,cy,color(.28+d*.5))
   path(x-6,cy+3,x,cy,color(.28+d*.5))
  }
  g.restore()
  if(!small){
   g.font='11px Consolas,monospace';g.fillStyle=paint[side];g.textAlign=side?'right':'left'
   const info=(src.x.length/16000).toFixed(2)+' s   /   '+(v?'192 DIM':'16 kHz')
   g.fillText(info,side?w-24:24,h-13)
  }
 }
 // The central readout always uses the real result or actual local pipeline state.
 const top=-Math.PI/2
 const core=g.createRadialGradient(cx,cy,0,cx,cy,r*1.2)
 core.addColorStop(0,'#18334a');core.addColorStop(.64,'#081628');core.addColorStop(1,'#050d19')
 g.fillStyle=core;g.beginPath();g.arc(cx,cy,r*1.17,0,twoPi);g.fill()
 for(let j=0;j<2;j++){
  const start=top+Math.PI*(1-j),c=paint[j],v=stats[j].vector
  arc(r*1.19,start+.03,Math.PI-.06,c,1)
  arc(r*.74,start+.11,Math.PI-.22,c+'96',1.5)
  const count=small?48:96
  for(let k=0;k<count;k++){
   const a=start+k*Math.PI/count,x=Math.cos(a),y=Math.sin(a)
   const val=v?Math.min(1,Math.abs(v[Math.floor(k*192/count)])*7):.3+.23*Math.sin(7*a-time*3)
   const len=r*(.90+.22*val)
   path(cx+x*r*.875,cy+y*r*.875,cx+x*len,cy+y*len,c+(k%4?'ac':'ff'),small?1:1.7)
  }
  for(let k=0;k<3;k++){
   const a=start+time*(k%2?1.22:-.82)+k*2
   arc(r*(1.25+k*.052),a,.52+k*.12,c+(k?'7c':'cc'),k?1:2.5)
   if(k===0)glow(cx+Math.cos(a)*r*1.25,cy+Math.sin(a)*r*1.25,10,10,rgb[j],.91)
  }
 }
 const shock=Math.min(1,hit)
 if(shock<1){
  const size=r*(1+shock*2.9)
  arc(size,0,twoPi,'rgba(193,245,255,'+(.7*(1-shock))+')',2.4)
  glow(cx,cy,w*.46,h*.41,'122,219,255',.4*(1-shock))
 }
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold '+Math.max(10,Math.floor(r*.36))+'px Consolas,monospace'
 g.fillStyle='#f1fcff'
 const matched=fx.mark!==null
 g.fillText(matched?(score==null?'—':score.toFixed(3)):Math.round(progress*100)+'%',cx,cy-r*.035,r*1.3)
 g.fillStyle='#a1c9df';g.font=Math.max(8,Math.floor(r*.128))+'px Consolas,monospace'
 g.fillText(matched?'COSINE':'SCAN',cx,cy+r*.29)
 if(!small){g.fillStyle='#7fe6ec';g.fillText(matched?'A  ×  B':'CAM++',cx,cy-r*.365)}
 g.restore()
}
function draw(t){
 requestAnimationFrame(draw)
 if(fx.shown&&busy&&!document.hidden)setClock(t-fx.start)
 const tail=fx.end!==null&&t-fx.end<1250
 if(document.hidden||(!dirty&&(reduced.matches||(!busy&&!tail&&!recording&&slots.some(Boolean))||t-lastFrame<(view===3?30:45))))return
 lastFrame=t;dirty=false
 const [w,h]=fit(graph),mx=w/2,my=h*.5,small=w<650,R=Math.min(h*.26,w*.087)
 const idle=!slots.some(Boolean)&&!recording
 const phase=reduced.matches?0:t*.00075
 g.clearRect(0,0,w,h)
 if(view===3&&fx.shown){drawFX(t,w,h);return}
 const line=(x,y,x2,y2,color,sw=1)=>{g.strokeStyle=color;g.lineWidth=sw;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
 const ring=(r,col,width,s=0,e=Math.PI*2)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.arc(mx,my,r,s,e);g.stroke()}
 for(let i=-28;i<=28;i++)line(mx+i*w/40,0,mx+i*w/40,h,'#88ceff0b')
 for(let j=1;j<10;j++)line(0,j*h/10,w,j*h/10,'#88ceff0c')
 for(let j=0;j<2;j++){
  const x0=j?w:0,dir=j?-1:1,span=mx-R*1.2, color=(a)=>'rgba('+rgb[j]+','+a+')',s=slots[j],d=stats[j],map=d?.map||s?.map,live=recording?.id===j?recording:null
  const grad=g.createRadialGradient(x0+dir*span*.56,my,0,x0+dir*span*.56,my,span*.7)
  grad.addColorStop(0,color(.12));grad.addColorStop(1,color(0));g.fillStyle=grad;g.fillRect(x0,0,dir*span,h)
  for(let i=0;i<58;i++){
   const xx=x0+dir*i*span/58
   line(xx,my-2,xx,my+2,color(.2))
   line(xx,h*.91,xx,h*.91-(i%5===0?7:3),color(.32))
  }
  if(view===1&&!idle&&(live||s)){wave(g,live?.data||s.x,j?w-span:0,my,span,h*.76,paint[j],Math.floor(span/3));continue}
  if(view===2&&d?.vector){
   for(let k=0;k<192;k++){
    const v=d.vector[k],xx=x0+dir*span*(k+.5)/192,dy=Math.min(.38,Math.abs(v)*1.75)*h
    line(xx,my,xx,my-dy*Math.sign(v),color(Math.min(1,.42+dy/100)),Math.max(1,span/235))
   }
   continue
  }
  if((!idle&&!map&&!live)||view===2){
   g.fillStyle='#8294a7';g.font='11px "Yu Gothic UI"';g.textAlign='center';g.fillText(view===2?'抽出待ち':'入力待ち',x0+dir*span*.48,my-10);continue
  }
  const layers=small?36:62,points=small?100:220
  const ridge=(u,z)=>{
   const v=Math.max(0,Math.min(1,u))
   if(live)return Math.min(1,live.freq[Math.floor(v*live.freq.length*.67)]/205)*(.78+.2*Math.cos(z*7))
   if(map){
    const row=Math.round((1-z)*95),idx=Math.floor(v*78)
    const val=map[row*80+idx]*.6+map[row*80+idx+1]*.4
    return Math.max(.01,Math.min(1,(val+14)/16))**1.35
   }
   const gauss=(x,r)=>Math.exp(-((v-x)**2)/(r*r))
   const q=phase+j*5+z*3.5
   return (.59*gauss(.34+.07*Math.sin(q),.105)+.78*gauss(.55+.07*Math.sin(q+1),.083)+.39*gauss(.74+.035*Math.cos(q*2),.095)+.18*gauss(.16,.07)+.025)*(.65+.35*Math.sin(3*z+.35))*(1+.16*Math.sin(v*46+q*3)+.083*Math.cos(v*78-z*7)+.04*Math.sin(v*143+q))
  }
  for(let k=0;k<layers;k++){
   const z=k/(layers-1),base=h*(.45+z*.36),amp=h*(.38+.085*Math.sin(z*Math.PI))
   g.beginPath()
   for(let i=0;i<=points;i++){
    const u=i/points,xx=x0+dir*span*(u*.94+.06*(1-z)),yy=base-amp*ridge(u,z)*(idle?1:.9)
    if(!i)g.moveTo(xx,yy);else g.lineTo(xx,yy)
   }
   g.strokeStyle=color(.25+.45*z+.17*Math.pow(Math.sin(k*.21+phase),6));g.lineWidth=k%9===0?1.45:.8;g.stroke()
   g.lineTo(x0+dir*span*(1-.06*z),base+6);g.lineTo(x0+dir*span*.06*(1-z),base+6);g.closePath()
   g.fillStyle='rgba(6,15,23,.17)';g.fill()
  }
  if(busy&&d&&d.progress<1){
   const pos=x0+dir*(.06+.88*d.progress)*span
   line(pos,h*.15,pos,h*.85,paint[j],1.5)
  }
 }
 if(idle&&view===1){g.clearRect(0,h*.14,w,h*.73);for(let j=0;j<2;j++)for(let i=0;i<210;i++){
  let xx=(j?w:0)+(j?-1:1)*i/210*(mx-R*1.3),v=h*.26*Math.sin(i/210*Math.PI)*(.55+.45*Math.sin(i*.07+phase+j))*Math.abs(Math.cos(i*2.33))
  line(xx,my-v,xx,my+v,paint[j],1)
 }}
 const tau=Math.PI*2
 ring(R*1.24,'#304454',.7)
 for(let i=0;i<100;i++){
  const a=i/100*tau,cc=Math.cos(a),ss=Math.sin(a),r=R*(i%5?1.12:1.06)
  line(mx+cc*r,my+ss*r,mx+cc*R*1.19,my+ss*R*1.19,i%5?'#44566a':'#b1d6e8',i%5?1:1.5)
 }
 ring(R,'#1f3443',3)
 if(!busy&&!completed){ring(R,paint[0],2,1.72,4.57);ring(R,paint[1],2,-1.43,1.43)}
 else ring(R,paint[0],3,-Math.PI/2,-Math.PI/2+tau*progress)
 g.fillStyle='#edf8fc';g.textAlign='center';g.textBaseline='middle'
 g.font='bold '+Math.round(R*.44)+'px Consolas,monospace'
 g.fillText(score!=null?score.toFixed(3):busy?Math.round(progress*100)+'%':recording?'REC':slots.filter(Boolean).length+' / 2',mx,my-R*.1)
 g.fillStyle='#9cafc2';g.font=Math.max(8,Math.round(R*.16))+'px Consolas,monospace';g.fillText(score!=null?'COSINE':busy?'SCAN':recording?'LIVE':'INPUT',mx,my+R*.35)
}
addEventListener('resize',()=>{dirty=true;slots.forEach((s,i)=>{if(s)mini(i,s.x)})})
new ResizeObserver(()=>{dirty=true}).observe(graph)
reduced.addEventListener('change',()=>{dirty=true})
