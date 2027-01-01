/* Meow Space — original parametric 3D concept models and orthographic editor.
   All dimensions are visualization units, not manufacturing specifications. */
(function(root){
  'use strict';
  const parts={
    base:{name:'原木底座',price:499,w:4.2,d:2.8,h:.22,category:'structure'},
    post:{name:'耐磨抓柱',price:399,w:.54,d:.54,h:1.65,category:'structure'},
    shelf:{name:'原木休息平台',price:299,w:1.85,d:1.45,h:.19,category:'structure'},
    step:{name:'擴充踏板',price:399,w:1.30,d:1.05,h:.17,category:'structure'},
    cubby:{name:'木質休息艙',price:699,w:1.75,d:1.65,h:1.45,category:'comfort'},
    hammock:{name:'舒適吊床',price:499,w:1.9,d:1.4,h:.42,category:'comfort'},
    bowl:{name:'透明太空艙',price:799,w:1.65,d:1.65,h:.68,category:'comfort'},
    pad:{name:'休息軟墊',price:249,w:1.55,d:1.16,h:.13,category:'comfort'},
    connector:{name:'連接配件組',price:199,w:.56,d:.52,h:.08,category:'structure'}
  };
  const LIMIT=40, GRID_X=4.5, GRID_Z=3.5, MAX_Y=5.5;
  const clip=(n,min,max)=>Math.max(min,Math.min(max,n)), num=(n,fall=0)=>Number.isFinite(Number(n))?Number(n):fall;
  const round=(n,step=.25)=>Math.round(n/step)*step;
  function footprint(type,rot=0){const d=parts[type],swap=rot%2!==0;return {w:swap?d.d:d.w,d:swap?d.w:d.d,h:d.h}}
  function bound(p){const d=footprint(p.type,p.rot);return {...p,x:clip(round(num(p.x)),Math.ceil((-GRID_X+d.w/2)*4)/4,Math.floor((GRID_X-d.w/2)*4)/4),z:clip(round(num(p.z)),Math.ceil((-GRID_Z+d.d/2)*4)/4,Math.floor((GRID_Z-d.d/2)*4)/4),y:clip(Math.round(num(p.y)*100)/100,0,MAX_Y)}}
  function sanitize(layout){if(!Array.isArray(layout))return [];return layout.slice(0,LIMIT).filter(p=>p&&Object.hasOwn(parts,p.type)).map((p,i)=>bound({id:i+1,type:p.type,x:p.x,z:p.z,y:p.y,rot:((Math.round(num(p.rot))%4)+4)%4}))}
  function quantities(layout){const q={};for(const p of layout)if(parts[p.type])q[p.type]=(q[p.type]||0)+1;return q}
  function total(layout){return layout.reduce((sum,p)=>sum+(parts[p.type]?.price||0),0)}
  function detail(layout){return Object.entries(quantities(layout)).map(([k,n])=>parts[k].name+' × '+n).join('、')}
  function designKey(layout){return JSON.stringify(sanitize(layout).map(({type,x,y,z,rot})=>[type,x,y,z,rot]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))}
  const sample=sanitize([
    {type:'base',x:0,z:0,y:0},{type:'post',x:-1.25,z:-.5,y:.22},{type:'shelf',x:-1.25,z:-.5,y:1.87},
    {type:'cubby',x:1,z:.25,y:.22},{type:'post',x:1.25,z:-.75,y:1.67},{type:'shelf',x:1.25,z:-.75,y:3.32},
    {type:'step',x:-1,z:.95,y:.22},{type:'hammock',x:0,z:-.2,y:1.6}
  ]);
  const PAL={wood:[211,177,126],edge:[184,146,99],rope:[192,161,114],inside:[105,77,52],cloth:[225,212,190],pad:[227,212,193],hardware:[153,151,144],glass:[175,211,215]};
  const rgba=(rgb,a=1)=>'rgba('+rgb.map(x=>Math.round(clip(x,0,255))).join(',')+','+a+')';
  const shade=(rgb,k)=>rgb.map(v=>v*k);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
  function transform(v,p){const t=p.rot*Math.PI/2,c=Math.cos(t),s=Math.sin(t);return [p.x+v[0]*c-v[2]*s,p.y+v[1],p.z+v[0]*s+v[2]*c]}
  function mesh(p,F){
    function face(v,color,texture='',alpha=1){F.push({id:p.id,v:v.map(x=>transform(x,p)),color,texture,alpha})}
    function box(x,y,z,w,h,d,mat=PAL.wood){
      const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
      face([[a,y,c],[b,y,c],[b,y,e],[a,y,e]],mat);
      face([[a,t,c],[a,t,e],[b,t,e],[b,t,c]],mat,'wood');
      face([[a,y,e],[b,y,e],[b,t,e],[a,t,e]],mat,'edge');
      face([[b,y,c],[a,y,c],[a,t,c],[b,t,c]],mat,'edge');
      face([[b,y,e],[b,y,c],[b,t,c],[b,t,e]],mat,'edge');
      face([[a,y,c],[a,y,e],[a,t,e],[a,t,c]],mat,'edge');
    }
    function cyl(x,y,z,r,h,mat,segments=16,texture='rope',rTop=r){
      let bottom=[],top=[];
      for(let i=0;i<segments;i++){let t=i*2*Math.PI/segments;bottom.push([x+r*Math.cos(t),y,z+r*Math.sin(t)]);top.push([x+rTop*Math.cos(t),y+h,z+rTop*Math.sin(t)])}
      face([...bottom],mat);face([...top].reverse(),mat,texture==='rope'?'wood':'');
      for(let i=0;i<segments;i++){let j=(i+1)%segments;face([bottom[i],top[i],top[j],bottom[j]],mat,texture)}
    }
    const {w,d,h}=parts[p.type];
    switch(p.type){
      case 'base':case 'shelf':case 'step':box(0,0,0,w,h,d);break;
      case 'post':cyl(0,0,0,.26,h,PAL.rope,20,'rope');cyl(0,0,0,.275,.075,PAL.edge,16,'');cyl(0,h-.075,0,.275,.075,PAL.edge,16,'');break;
      case 'cubby': {
        let wall=.13;
        box(0,0,0,w,wall,d);box(0,h-wall,0,w,wall,d);box(-w/2+wall/2,wall,0,wall,h-2*wall,d);box(w/2-wall/2,wall,0,wall,h-2*wall,d);box(0,wall,-d/2+wall/2,w-2*wall,h-2*wall,wall,PAL.wood);
        face([[-w/2+wall,wall,-d/2+wall+.001],[w/2-wall,wall,-d/2+wall+.001],[w/2-wall,h-wall,-d/2+wall+.001],[-w/2+wall,h-wall,-d/2+wall+.001]],PAL.inside);
        const radius=.49,cy=.63,fy=h-wall;box(-(w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall);box((w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall);
        for(let i=0;i<14;i++){let x0=-radius+i*2*radius/14,x1=x0+2*radius/14,y0=cy+Math.sqrt(Math.max(0,radius*radius-x0*x0)),y1=cy+Math.sqrt(Math.max(0,radius*radius-x1*x1)),z=d/2;face([[x0,y0,z],[x1,y1,z],[x1,fy,z],[x0,fy,z]],PAL.wood,'edge');face([[x1,y1,z-wall],[x0,y0,z-wall],[x0,fy,z-wall],[x1,fy,z-wall]],PAL.inside);face([[x0,y0,z-wall],[x1,y1,z-wall],[x1,y1,z],[x0,y0,z]],PAL.edge)}
        break;}
      case 'hammock': {
        box(-w/2+.07,h-.12,0,.14,.12,d,PAL.edge);box(w/2-.07,h-.12,0,.14,.12,d,PAL.edge);
        const width=w-.23,steps=18;
        const sag=x=>.055+(h-.055)*Math.pow(Math.abs(x)/(width/2),2);
        for(let i=0;i<steps;i++){let x0=-width/2+i*width/steps,x1=x0+width/steps;const q=[[x0,sag(x0),-d*.42],[x0,sag(x0),d*.42],[x1,sag(x1),d*.42],[x1,sag(x1),-d*.42]];face(q,shade(PAL.cloth,1-i%2*.013),'fabric');face([...q].reverse(),shade(PAL.cloth,.85),'fabric')}
        break;}
      case 'bowl': {
        // Transparent tinted shell and supporting wooden ring.
        const seg=24,rr=.72,outer=.825,top=h-.09;
        for(let j=0;j<8;j++){let a=j*Math.PI/16,b=(j+1)*Math.PI/16;let r0=rr*Math.sin(a),r1=rr*Math.sin(b),y0=top*(1-Math.cos(a)),y1=top*(1-Math.cos(b));for(let i=0;i<seg;i++){let t=i*2*Math.PI/seg,u=(i+1)*2*Math.PI/seg;face([[r0*Math.cos(t),y0,r0*Math.sin(t)],[r1*Math.cos(t),y1,r1*Math.sin(t)],[r1*Math.cos(u),y1,r1*Math.sin(u)],[r0*Math.cos(u),y0,r0*Math.sin(u)]],PAL.glass,'',.46)}}
        for(let i=0;i<seg;i++){let a=i*2*Math.PI/seg,b=(i+1)*2*Math.PI/seg;face([[rr*Math.cos(a),h,rr*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[rr*Math.cos(b),h,rr*Math.sin(b)]].reverse(),PAL.wood);face([[outer*Math.cos(a),top,outer*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[outer*Math.cos(b),top,outer*Math.sin(b)]],PAL.edge)}
        break;}
      case 'pad':box(0,0,0,w,h,d,PAL.pad);break;
      case 'connector':box(0,0,0,w,h,d,PAL.hardware);for(const x of [-.18,.18])for(const z of [-.16,.16])cyl(x,h,z,.045,.025,[104,101,95],10,'');break;
    }
  }
  function projection(W,H,view={},bounds={x:GRID_X,z:GRID_Z,y:MAX_Y}){
    const yaw=view.yaw??Math.PI*.22,el=view.top?Math.PI*.495:Math.PI*.20,c=Math.cos(yaw),s=Math.sin(yaw),ce=Math.cos(el),se=Math.sin(el);
    const corners=[];for(const x of [-bounds.x,bounds.x])for(const y of [0,bounds.y])for(const z of [-bounds.z,bounds.z])corners.push([x,y,z]);
    const raw=([x,y,z])=>[x*c-z*s,(x*s+z*c)*se-y*ce,(x*s+z*c)*ce+y*se];
    const ranges=corners.map(raw),minX=Math.min(...ranges.map(p=>p[0])),maxX=Math.max(...ranges.map(p=>p[0])),minY=Math.min(...ranges.map(p=>p[1])),maxY=Math.max(...ranges.map(p=>p[1]));
    const sc=Math.min(W*.89/(maxX-minX||1),H*.89/(maxY-minY||1))*(view.zoom??1);
    const ox=W/2-(maxX+minX)*sc/2+(view.panX||0),oy=H/2-(maxY+minY)*sc/2+(view.panY||0);
    return {raw,cam:[s*ce,se,c*ce],sc,project(v){const a=raw(v);return [ox+a[0]*sc,oy+a[1]*sc,a[2]]},unproject(u,v,y=0){const a=(u-ox)/sc,b=((v-oy)/sc+y*ce)/se;return {x:a*c+b*s,z:-a*s+b*c}},delta(du,dv){const a=du/sc,b=dv/sc/se;return{x:a*c+b*s,z:-a*s+b*c}}}
  }
  function poly(c,vs,fill,stroke,width=1){c.beginPath();vs.forEach((p,i)=>i===0?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1]));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
  function line(c,vs,color,width=1){c.beginPath();vs.forEach((p,i)=>i===0?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1]));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  function hit(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
  function render(canvas,layout,view={},selected=null,options={}){
    const W=options.width||canvas.clientWidth||canvas.width,H=options.height||canvas.clientHeight||canvas.height;
    if(W<2||H<2)return null;
    const dpr=options.dpr??Math.min(2,root.devicePixelRatio||1),dw=Math.round(W*dpr),dh=Math.round(H*dpr);
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh}
    const c=canvas.getContext('2d');if(!c)return null;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#f7f5ef');bg.addColorStop(1,'#eee9df');c.fillStyle=bg;c.fillRect(0,0,W,H);
    let bounds=options.bounds||{x:GRID_X,z:GRID_Z,y:3.8};
    if(!options.bounds){let top=Math.max(3.8,...layout.map(p=>p.y+parts[p.type].h));bounds={...bounds,y:top+.15}}
    const P=projection(W,H,view,bounds),proj=v=>P.project(v);
    if(options.grid!==false){
      const gridBounds=options.gridBounds||bounds;
      const x=gridBounds.x,z=gridBounds.z,g=[[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z]].map(proj);
      poly(c,g,'#f4f0e7','#cbbfae',1.25);
      const startX=Math.ceil(-x*2)/2,startZ=Math.ceil(-z*2)/2;
      for(let n=startX;n<=x+.01;n+=.5)line(c,[[n,0,-z],[n,0,z]].map(proj),n%1===0?'#d1c8b9':'#e1d9cb',n%1===0?.85:.55);
      for(let n=startZ;n<=z+.01;n+=.5)line(c,[[-x,0,n],[x,0,n]].map(proj),n%1===0?'#d1c8b9':'#e1d9cb',n%1===0?.85:.55);
    }
    for(const p of layout){const d=footprint(p.type,p.rot),sz=d.w/2,sx=d.d/2,shadow=[[p.x-sz,0,p.z-sx],[p.x+sz,0,p.z-sx],[p.x+sz,0,p.z+sx],[p.x-sz,0,p.z+sx]].map(proj);poly(c,shadow,'rgba(77,56,32,.10)');if(p.id===selected){c.setLineDash([5,3]);poly(c,shadow,'rgba(169,81,70,.06)','#a95146',1.8);c.setLineDash([])}}
    const faces=[];for(const p of layout)mesh(p,faces);
    const drawable=[];
    for(const f of faces){let norm=cross(sub(f.v[1],f.v[0]),sub(f.v[2],f.v[0])),nl=Math.hypot(...norm);if(nl<.00001)continue;norm=norm.map(n=>n/nl);if(dot(norm,P.cam)<.0001)continue;const v=f.v.map(proj),depth=v.reduce((s,p)=>s+p[2],0)/v.length;const light=.79+Math.max(0,dot(norm,[-.28,.85,.43]))*.27;drawable.push({...f,p:v,depth,light,norm})}
    drawable.sort((a,b)=>a.depth-b.depth);
    const hitFaces=[];
    for(const f of drawable){
      const isSel=f.id===selected, color=shade(f.color,f.light),outline=isSel?'rgba(163,82,63,.48)':rgba(shade(color,.83),f.alpha*.52);
      poly(c,f.p,rgba(color,f.alpha),outline,isSel?.75:.52);
      if(f.p.length===4&&P.sc>15&&f.alpha===1){
        const v=f.p,lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(f.texture==='rope'){let count=Math.max(2,Math.round(Math.hypot(...sub(v[1],v[0]).slice(0,2))/4));for(let j=1;j<count;j++){let t=j/count;line(c,[lerp(v[0],v[1],t),lerp(v[3],v[2],t)],'rgba(94,66,37,.21)',.65)}}
        if(f.texture==='wood'&&options.texture!==false){for(let j=1;j<13;j++){let t=j/13;line(c,[lerp(v[0],v[1],t),lerp(v[3],v[2],t)],'rgba(126,87,50,.12)',.55)}}
      }
      hitFaces.push({id:f.id,p:f.p});
    }
    const active=layout.find(p=>p.id===selected);
    if(active){
      const d=footprint(active.type,active.rot),x=active.x,z=active.z,y=active.y+.015;
      c.setLineDash([4,3]);poly(c,[[x-d.w/2,y,z-d.d/2],[x+d.w/2,y,z-d.d/2],[x+d.w/2,y,z+d.d/2],[x-d.w/2,y,z+d.d/2]].map(proj),null,'#a95146',1.4);c.setLineDash([]);
    }
    return {projection:P,hit(x,y){for(let i=hitFaces.length-1;i>=0;i--)if(hit(hitFaces[i].p,x,y))return hitFaces[i].id;return null}}
  }
  root.MeowAssembly={parts,LIMIT,GRID_X,GRID_Z,MAX_Y,bound,footprint,sanitize,total,quantities,detail,designKey,sample,render};
})(globalThis);
