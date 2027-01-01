/* Meow Space — original parametric 3D concept models and orthographic editor.
   All dimensions are visualization units, not manufacturing specifications. */
(function(root){
  'use strict';
  // Fixed prototype sizes in cm. These are planning assumptions, not certified product specs.
  const CM=25, sizes={s:'小',m:'中',l:'大'};
  const families={
    base:{name:'原木底座',short:'原木底座',note:'放在地面，承接後續配件。',rows:[[65,45,4,399],[100,65,4,499],[125,80,5,699]]},
    post:{name:'貓抓柱',short:'貓抓柱',note:'自動貼齊承接面；承重芯件及接合方式待確認。',rows:[[12,12,30,299],[14,14,45,399],[16,16,60,499]],economy:[179,249,329],materials:['瓦楞紙抓面','劍麻繩抓面']},
    shelf:{name:'原木休息平台',short:'休息平台',note:'可放在抓柱頂端或足夠大的承接面。',rows:[[35,30,3,249],[45,35,3,299],[60,45,4,399]]},
    step:{name:'擴充踏板',short:'擴充踏板',note:'可吸附到抓柱頂端或足夠大的承接面。',rows:[[25,25,3,299],[35,30,3,399],[45,35,4,499]]},
    cubby:{name:'休息艙',short:'休息艙',note:'須完整落在承接面；艙頂不得堆疊其他配件。',rows:[[35,32,32,599],[45,40,38,699],[55,45,42,899]],economy:[299,399,499],materials:['加厚瓦楞紙箱','加固布面結構']},
    hammock:{name:'舒適吊床架',short:'舒適吊床',note:'附低型承接架；可放在足夠大的底座或平台。',rows:[[35,30,12,399],[45,35,14,499],[55,40,15,599]]},
    bowl:{name:'透明太空艙',short:'透明太空艙',note:'可放置於足夠大的承接平台。',rows:[[35,35,15,699],[40,40,17,799],[45,45,18,999]]},
    pad:{name:'休息軟墊',short:'休息軟墊',note:'須完整放在底座、踏板或休息平台。',rows:[[30,25,3,199],[40,30,3,249],[55,40,4,329]],economy:[129,179,249],materials:['棉布','法蘭絨']},
    mat:{name:'貓咪睡墊',short:'貓咪睡墊',note:'可獨立放在地面，或配搭足夠大的平台。',rows:[[35,30,3,329],[45,35,4,449],[55,45,5,549]],economy:[199,299,399],materials:['棉質布面','柔軟法蘭絨']},
    bed:{name:'柔軟貓窩',short:'柔軟貓窩',note:'可獨立放在地面，或配搭足夠大的平台。',rows:[[40,35,12,499],[50,40,15,649],[60,45,17,799]],economy:[329,449,599],materials:['棉布','珊瑚絨']},
    connector:{name:'連接配件組',short:'連接配件',note:'固定尺寸連接板的概念零件。',rows:[[10,10,2,149],[14,14,2,199],[18,18,2,249]]}
  };
  const parts={};
  const grades={economy:'經濟款',durable:'耐用款',shared:'共用款'};
  const sharedMaterials={base:'原木',shelf:'原木',step:'原木',hammock:'布面、承接架',bowl:'透明艙體',connector:'連接五金'};
  const typeFor=(family,size,grade='durable')=>family+(grade==='economy'&&families[family]?.economy?'-e':'')+'-'+size;
  for(const [family,f] of Object.entries(families))Object.keys(sizes).forEach((size,i)=>{
    const [width,depth,height,price]=f.rows[i];
    for(const grade of f.economy?['durable','economy']:['shared']){
      const type=typeFor(family,size,grade),mat=grade==='economy'?f.materials[0]:grade==='durable'?f.materials[1]:sharedMaterials[family];
      const name=(f.economy?grades[grade]+'・':'')+f.name+'（'+sizes[size]+'）';
      parts[type]={type,family,size,sizeName:sizes[size],name,shortName:f.short,grade,material:mat,price:grade==='economy'?f.economy[i]:price,w:width/CM,d:depth/CM,h:height/CM,width,depth,height};
    }
  });
  const LIMIT=40, GRID_X=4, GRID_Z=3, MAX_Y=6.4, BOUNDS={x:GRID_X,z:GRID_Z,y:MAX_Y};
  const clip=(n,min,max)=>Math.max(min,Math.min(max,n)), num=(n,fall=0)=>Number.isFinite(Number(n))?Number(n):fall;
  const round=(n,step=.25)=>Math.round(n/step)*step;
  function typeOf(type){return Object.hasOwn(parts,type)?type:Object.hasOwn(families,type)?type+'-m':null}
  function footprint(type,rot=0){const d=parts[typeOf(type)],swap=rot%2!==0;return {w:swap?d.d:d.w,d:swap?d.w:d.d,h:d.h}}
  function dimText(type){const p=parts[typeOf(type)];return p.family==='post'?'Ø '+p.width+' × 高 '+p.height+' cm':p.family==='bowl'?'Ø '+p.width+' × 高 '+p.height+' cm':p.width+' × '+p.depth+' × '+p.height+' cm'}
  function bound(p){const d=footprint(p.type,p.rot);return {...p,x:clip(num(p.x),-GRID_X+d.w/2,GRID_X-d.w/2),z:clip(num(p.z),-GRID_Z+d.d/2,GRID_Z-d.d/2),y:clip(num(p.y),0,MAX_Y-d.h)}}
  function sanitize(layout){if(!Array.isArray(layout))return [];const used=new Set();return layout.slice(0,LIMIT).filter(p=>p&&typeOf(p.type)).map((p,i)=>{let id=Number(p.id);if(!Number.isSafeInteger(id)||id<=0||used.has(id)){id=i+1;while(used.has(id))id++}used.add(id);const parent=Number(p.parent);return bound({id,type:typeOf(p.type),x:num(p.x),z:num(p.z),y:num(p.y),rot:((Math.round(num(p.rot))%4)+4)%4,parent:Number.isSafeInteger(parent)&&parent>0&&parent!==id?parent:null})})}
  function quantities(layout){const q={};for(const p of layout)if(parts[p.type])q[p.type]=(q[p.type]||0)+1;return q}
  function total(layout){return layout.reduce((sum,p)=>sum+(parts[p.type]?.price||0),0)}
  function detail(layout){return Object.entries(quantities(layout)).map(([k,n])=>parts[k].name+' × '+n).join('、')}
  function designKey(layout){return JSON.stringify(sanitize(layout).map(({type,x,y,z,rot})=>[type,x,y,z,rot]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))}
  const sample=sanitize([
    {id:1,type:'base-l',x:0,z:0,y:0},
    {id:2,type:'post-l',x:-1.55,z:-.65,y:.2,parent:1},
    {id:3,type:'shelf-m',x:-1.55,z:-.65,y:2.6,parent:2},
    {id:4,type:'cubby-m',x:.95,z:.55,y:.2,parent:1},
    {id:5,type:'post-m',x:1.35,z:-1.05,y:.2,parent:1},
    {id:6,type:'step-m',x:1.35,z:-1.05,y:2,parent:5}
  ]);
  const PAL={wood:[211,177,126],edge:[184,146,99],rope:[192,161,114],inside:[105,77,52],cloth:[225,212,190],pad:[227,212,193],hardware:[153,151,144],glass:[175,211,215]};
  const rgba=(rgb,a=1)=>'rgba('+rgb.map(x=>Math.round(clip(x,0,255))).join(',')+','+a+')';
  const shade=(rgb,k)=>rgb.map(v=>v*k);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
  function transform(v,p){const t=p.rot*Math.PI/2,c=Math.cos(t),s=Math.sin(t);return [p.x+v[0]*c-v[2]*s,p.y+v[1],p.z+v[0]*s+v[2]*c]}
  function mesh(p,F,layout){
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
    function cyl(x,y,z,r,h,mat,segments=16,texture='rope',rTop=r,cap=true){
      let bottom=[],top=[];
      for(let i=0;i<segments;i++){let t=i*2*Math.PI/segments;bottom.push([x+r*Math.cos(t),y,z+r*Math.sin(t)]);top.push([x+rTop*Math.cos(t),y+h,z+rTop*Math.sin(t)])}
      face([...bottom],mat);if(cap)face([...top].reverse(),mat,texture==='rope'?'wood':'');
      for(let i=0;i<segments;i++){let j=(i+1)%segments;face([bottom[i],top[i],top[j],bottom[j]],mat,texture)}
    }
    const {w,d,h,family,grade}=parts[p.type],paper=grade==="economy",fiber=grade==="durable";
    switch(family){
      case 'base':case 'shelf':case 'step':box(0,0,0,w,h,d);break;
      case 'post':{const r=w/2,cap=!layout.some(q=>q.parent===p.id&&Math.abs(q.y-(p.y+h))<.005);cyl(0,.025,0,r-.012,h-.05,paper?[178,135,87]:PAL.rope,20,paper?'cardboard':'rope',r-.012,false);cyl(0,0,0,r,.05,PAL.edge,20,'',r,true);cyl(0,h-.05,0,r,.05,PAL.edge,20,'',r,cap);break;}
      case 'cubby': {
        let wall=.10, shell=paper?[186,143,93]:[201,185,161], lining=paper?PAL.inside:[138,121,100];
        box(0,0,0,w,wall,d,shell);box(0,h-wall,0,w,wall,d,shell);box(-w/2+wall/2,wall,0,wall,h-2*wall,d,shell);box(w/2-wall/2,wall,0,wall,h-2*wall,d,shell);box(0,wall,-d/2+wall/2,w-2*wall,h-2*wall,wall,shell);
        face([[-w/2+wall,wall,-d/2+wall+.001],[w/2-wall,wall,-d/2+wall+.001],[w/2-wall,h-wall,-d/2+wall+.001],[-w/2+wall,h-wall,-d/2+wall+.001]],lining);
        const radius=Math.min(w*.29,h*.34),cy=h*.41,fy=h-wall;box(-(w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall,shell);box((w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall,shell);
        for(let i=0;i<14;i++){let x0=-radius+i*2*radius/14,x1=x0+2*radius/14,y0=cy+Math.sqrt(Math.max(0,radius*radius-x0*x0)),y1=cy+Math.sqrt(Math.max(0,radius*radius-x1*x1)),z=d/2;face([[x0,y0,z],[x1,y1,z],[x1,fy,z],[x0,fy,z]],shell,'edge');face([[x1,y1,z-wall],[x0,y0,z-wall],[x0,fy,z-wall],[x1,fy,z-wall]],lining);face([[x0,y0,z-wall],[x1,y1,z-wall],[x1,y1,z],[x0,y0,z]],shade(shell,.88))}
        break;}
      case 'hammock': {
        box(-w/2+.055,0,-d*.35,.11,h,d*.18,PAL.edge);box(w/2-.055,0,-d*.35,.11,h,d*.18,PAL.edge);
        box(-w/2+.055,0,d*.35,.11,h,d*.18,PAL.edge);box(w/2-.055,0,d*.35,.11,h,d*.18,PAL.edge);
        box(-w/2+.055,h-.085,0,.11,.085,d,PAL.edge);box(w/2-.055,h-.085,0,.11,.085,d,PAL.edge);
        const width=w-.18,steps=18;
        const sag=x=>h*.22+(h*.78)*Math.pow(Math.abs(x)/(width/2),2);
        for(let i=0;i<steps;i++){let x0=-width/2+i*width/steps,x1=x0+width/steps;const q=[[x0,sag(x0),-d*.42],[x0,sag(x0),d*.42],[x1,sag(x1),d*.42],[x1,sag(x1),-d*.42]];face(q,shade(PAL.cloth,1-i%2*.013),'fabric');face([...q].reverse(),shade(PAL.cloth,.85),'fabric')}
        break;}
      case 'bowl': {
        // Transparent tinted shell and supporting wooden ring.
        const seg=24,outer=w/2,rr=outer-.085,top=h-.075;
        for(let j=0;j<8;j++){let a=j*Math.PI/16,b=(j+1)*Math.PI/16;let r0=rr*Math.sin(a),r1=rr*Math.sin(b),y0=top*(1-Math.cos(a)),y1=top*(1-Math.cos(b));for(let i=0;i<seg;i++){let t=i*2*Math.PI/seg,u=(i+1)*2*Math.PI/seg;face([[r0*Math.cos(t),y0,r0*Math.sin(t)],[r1*Math.cos(t),y1,r1*Math.sin(t)],[r1*Math.cos(u),y1,r1*Math.sin(u)],[r0*Math.cos(u),y0,r0*Math.sin(u)]],PAL.glass,'',.46)}}
        for(let i=0;i<seg;i++){let a=i*2*Math.PI/seg,b=(i+1)*2*Math.PI/seg;face([[rr*Math.cos(a),h,rr*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[rr*Math.cos(b),h,rr*Math.sin(b)]].reverse(),PAL.wood);face([[outer*Math.cos(a),top,outer*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[outer*Math.cos(b),top,outer*Math.sin(b)]],PAL.edge)}
        break;}
      case 'pad':case 'mat':box(0,0,0,w,h,d,paper?[211,194,168]:[237,225,210]);break;
      case 'bed':{
        const cloth=paper?[209,185,153]:[237,224,209],t=Math.min(.22,w*.15),b=Math.min(h*.3,.12);
        if(paper){box(0,0,0,w,b,d,cloth);box(-w/2+t/2,b,0,t,h-b,d,cloth);box(w/2-t/2,b,0,t,h-b,d,cloth);box(0,b,-d/2+t/2,w-2*t,h-b,t,cloth);box(0,b,d/2-t/2,w-2*t,(h-b)*.62,t,cloth)}
        else{const n=32,r=(a,y,k)=>[Math.cos(a)*w*.5*k,y,Math.sin(a)*d*.5*k],layers=[[b,.72],[b*.8,.93],[h*.46,1],[h*.86,.97],[h,.88],[h*.88,.76],[b,.70]];
          for(let j=0;j<n;j++){const a=j*Math.PI*2/n,c=(j+1)*Math.PI*2/n;face([[0,b,0],r(c,b,.74),r(a,b,.74)],cloth,'fabric');for(let k=0;k<layers.length-1;k++){const [y0,k0]=layers[k],[y1,k1]=layers[k+1];face([r(a,y0,k0),r(a,y1,k1),r(c,y1,k1),r(c,y0,k0)],k>3?shade(cloth,.92):cloth,'fabric')}}}
        break;}
      case 'connector':box(0,0,0,w,h,d,PAL.hardware);for(const x of [-w*.27,w*.27])for(const z of [-d*.27,d*.27])cyl(x,h-.01,z,.029,.01,[104,101,95],10,'');break;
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
    const bounds=options.bounds||BOUNDS;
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
    const faces=[];for(const p of layout)mesh(p,faces,layout);
    const drawable=[];
    for(const f of faces){let norm=cross(sub(f.v[1],f.v[0]),sub(f.v[2],f.v[0])),nl=Math.hypot(...norm);if(nl<.00001)continue;norm=norm.map(n=>n/nl);if(dot(norm,P.cam)<.0001)continue;const v=f.v.map(proj),depth=v.reduce((s,p)=>s+p[2],0)/v.length;const light=.79+Math.max(0,dot(norm,[-.28,.85,.43]))*.27;drawable.push({...f,p:v,depth,light,norm})}
    // A mounted child's visible surfaces must be above those of its supporting part.
    // Preserve the ordinary depth ordering among unrelated parts.
    const maxDepth=new Map(),parentById=new Map(layout.map(p=>[p.id,p.parent]));
    for(const f of drawable)maxDepth.set(f.id,Math.max(maxDepth.get(f.id)??-Infinity,f.depth));
    const floors=new Map(),tops=new Map();
    function endDepth(id,seen=new Set()){
      if(tops.has(id))return tops.get(id);
      if(seen.has(id))return maxDepth.get(id)??-Infinity;
      seen.add(id);const parent=parentById.get(id);
      const floor=parent?endDepth(parent,seen)+.0001:-Infinity;
      floors.set(id,floor);const top=Math.max(maxDepth.get(id)??-Infinity,floor);tops.set(id,top);return top;
    }
    for(const p of layout)endDepth(p.id);
    drawable.sort((a,b)=>Math.max(a.depth,floors.get(a.id)??-Infinity)-Math.max(b.depth,floors.get(b.id)??-Infinity)||a.depth-b.depth);
    const hitFaces=[];
    for(const f of drawable){
      const isSel=f.id===selected, color=shade(f.color,f.light),outline=isSel?'rgba(163,82,63,.48)':rgba(shade(color,.83),f.alpha*.52);
      poly(c,f.p,rgba(color,f.alpha),outline,isSel?.75:.52);
      if(f.p.length===4&&P.sc>15&&f.alpha===1){
        const v=f.p,lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(f.texture==='rope'){let count=Math.max(2,Math.round(Math.hypot(...sub(v[1],v[0]).slice(0,2))/4));for(let j=1;j<count;j++){let t=j/count;line(c,[lerp(v[0],v[1],t),lerp(v[3],v[2],t)],'rgba(94,66,37,.21)',.65)}}
        if(f.texture==='cardboard'){for(let j=1;j<4;j++){const t=j/4;line(c,[lerp(v[0],v[3],t),lerp(v[1],v[2],t)],'rgba(87,56,32,.44)',.8)}}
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
  root.MeowAssembly={parts,families,sizes,grades,typeFor,CM,LIMIT,GRID_X,GRID_Z,MAX_Y,BOUNDS,typeOf,dimText,bound,footprint,sanitize,total,quantities,detail,designKey,sample,render,projection};
})(globalThis);
