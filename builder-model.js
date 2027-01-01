/* Meow Space — original parametric 3D concept models and orthographic editor.
   All dimensions are visualization units, not manufacturing specifications. */
(function(root){
  'use strict';
  // Fixed prototype sizes in cm. These are planning assumptions, not certified product specs.
  const CM=25, sizes={s:'小',m:'中',l:'大'};
  const families={
    base:{name:'原木底座',short:'原木底座',note:'放在地面，承接後續配件。',rows:[[65,45,4,399],[100,65,4,499],[125,80,5,699]]},
    post:{name:'貓抓柱',short:'貓抓柱',note:'全系列外徑統一 Ø 14 cm；僅高度不同，接頭規格仍待驗證。',rows:[[14,14,30,299],[14,14,45,399],[14,14,60,499]],economy:[179,249,329],materials:['瓦楞紙抓面','劍麻繩抓面']},
    shelf:{name:'原木休息平台',short:'休息平台',note:'可放在抓柱頂端或足夠大的承接面。',rows:[[35,30,3,249],[45,35,3,299],[60,45,4,399]]},
    step:{name:'擴充踏板',short:'擴充踏板',note:'可吸附到抓柱頂端或足夠大的承接面。',rows:[[25,25,3,299],[35,30,3,399],[45,35,4,499]]},
    cubby:{name:'採光圓孔休息艙',short:'圓孔休息艙',note:'須完整落在承接面；艙頂不得堆疊其他配件。',rows:[[35,32,32,599],[45,40,38,699],[55,45,42,899]],economy:[299,399,499],materials:['加厚瓦楞紙箱','加固布面結構']},
    hammock:{name:'柱間織帶吊床',short:'柱間吊床',note:'固定於兩根抓柱之間；短織帶雙端鎖扣。',rows:[[35,30,12,399],[45,35,14,499],[55,40,15,599]]},
    hammockPlatform:{name:'平台間柔軟吊床',short:'平台吊床',note:'固定在兩個同高休息平台之間，需保留懸空跨距。',rows:[[35,30,12,449],[45,35,14,549],[55,40,15,649]]},
    hammockMesh:{name:'柱間透氣網布吊床',short:'網布吊床',note:'兩根抓柱雙端鎖定，網布可拆換。',rows:[[35,30,12,429],[45,35,14,529],[55,40,15,629]]},
    bowl:{name:'雙柱透明太空艙',short:'雙柱太空艙',note:'只在兩根同高抓柱之間，以雙端承托環及防脫卡扣固定。',rows:[[35,35,15,699],[40,40,17,799],[45,45,18,999]]},
    pad:{name:'休息軟墊',short:'休息軟墊',note:'須完整放在底座、踏板或休息平台。',rows:[[30,25,3,199],[40,30,3,249],[55,40,4,329]],economy:[129,179,249],materials:['棉布','法蘭絨']},
    mat:{name:'貓咪睡墊',short:'貓咪睡墊',note:'可獨立放在地面，或配搭足夠大的平台。',rows:[[35,30,3,329],[45,35,4,449],[55,45,5,549]],economy:[199,299,399],materials:['棉質布面','柔軟法蘭絨']},
    bed:{name:'柔軟貓窩',short:'柔軟貓窩',note:'可獨立放在地面，或配搭足夠大的平台。',rows:[[40,35,12,499],[50,40,15,649],[60,45,17,799]],economy:[329,449,599],materials:['棉布','珊瑚絨']},
    connector:{name:'快拆安全卡扣組',short:'快拆卡扣',note:'按壓插接、二次鎖定；承重及防脫規格待測。',rows:[[10,10,2,149],[14,14,2,199],[18,18,2,249]]}
  };
  const parts={};
  const grades={economy:'經濟款',durable:'耐用款',shared:'共用款'};
  const sharedMaterials={base:'木質・預留卡接座',shelf:'原木・卡接座',step:'原木・卡接座',hammock:'棉質布面・雙端織帶扣',hammockPlatform:'柔軟法蘭絨・雙端平台扣',hammockMesh:'透氣網布・雙端織帶扣',bowl:'透明壓克力・雙柱承托環',connector:'插接防脫鎖扣'};
  const typeFor=(family,size,grade='durable')=>family+(grade==='economy'&&families[family]?.economy?'-e':'')+'-'+size;
  for(const [family,f] of Object.entries(families))Object.keys(sizes).forEach((size,i)=>{
    const [width,depth,height,price]=f.rows[i];
    for(const grade of f.economy?['durable','economy']:['shared']){
      const type=typeFor(family,size,grade),mat=grade==='economy'?f.materials[0]:grade==='durable'?f.materials[1]:sharedMaterials[family];
      const sizeName=family==='post'?{s:'短',m:'中',l:'長'}[size]:sizes[size];
      const name=(f.economy?grades[grade]+'・':'')+f.name+'（'+sizeName+'）';
      parts[type]={type,family,size,sizeName,name,shortName:f.short,grade,material:mat,price:grade==='economy'?f.economy[i]:price,w:width/CM,d:depth/CM,h:height/CM,width,depth,height};
    }
  });
  const styles={
    natural:{name:'原色',rgb:null},cream:{name:'奶油白',rgb:[239,226,205]},rose:{name:'霧粉',rgb:[206,155,153]},sage:{name:'鼠尾草綠',rgb:[153,177,151]},slate:{name:'霧藍灰',rgb:[147,166,184]},
    'spring-flax':{name:'春日棉麻',rgb:[216,201,160],accent:[178,167,128],theme:'春季'},
    'summer-cool':{name:'海風藍',rgb:[144,199,212],accent:[239,237,205],theme:'夏季'},
    'autumn-cotton':{name:'秋日焦糖',rgb:[187,131,87],accent:[231,200,151],theme:'秋季'},
    'winter-fleece':{name:'暖冬米白',rgb:[235,223,204],accent:[164,140,121],theme:'冬季'},
    'new-year':{name:'迎新金',rgb:[232,215,175],accent:[193,150,64],theme:'元旦迎新'},
    'lunar-new-year':{name:'新春紅金',rgb:[174,72,63],accent:[228,193,101],theme:'農曆新年'},
    sakura:{name:'櫻花粉',rgb:[224,166,182],accent:[250,230,224],theme:'櫻花季'},
    beach:{name:'沙灘藍白',rgb:[92,157,188],accent:[244,223,173],theme:'暑假海灘'},
    zhongyuan:{name:'平安暖棕',rgb:[155,118,81],accent:[226,176,92],theme:'中元節'},
    qixi:{name:'星夜藍',rgb:[79,100,153],accent:[238,214,167],theme:'七夕情人節'},
    halloween:{name:'南瓜橘',rgb:[219,128,62],accent:[94,79,66],theme:'萬聖節'},
    christmas:{name:'聖誕紅綠',rgb:[162,70,68],accent:[93,133,103],theme:'聖誕節'}
  };
  const styledFamilies=new Set(['post','pad','mat','bed','hammock','hammockPlatform','hammockMesh']);
  const bridgeFamilies=new Set(['hammock','hammockPlatform','hammockMesh','bowl']);
  const baseType=t=>t.split('--')[0];
  const styledType=(t,style='natural')=>style==='natural'?baseType(t):baseType(t)+'--'+style;
  for(const [t,p] of Object.entries(parts)){
    p.style='natural';
    if(!styledFamilies.has(p.family)||p.family==='post'&&p.grade==='economy')continue;
    for(const [key,style] of Object.entries(styles))if(key!=='natural'){
      const type=styledType(t,key);
      parts[type]={...p,type,style:key,name:p.name+'・'+style.name,price:p.price+(style.theme?70:0)};
    }
  }
  const styleOptions=t=>Object.keys(styles).filter(k=>Object.hasOwn(parts,styledType(t,k)));
  const LIMIT=40, GRID_X=4, GRID_Z=3, MAX_Y=6.4, BOUNDS={x:GRID_X,z:GRID_Z,y:MAX_Y};
  const clip=(n,min,max)=>Math.max(min,Math.min(max,n)), num=(n,fall=0)=>Number.isFinite(Number(n))?Number(n):fall;
  const round=(n,step=.25)=>Math.round(n/step)*step;
  function typeOf(type){return Object.hasOwn(parts,type)?type:Object.hasOwn(families,type)?type+'-m':null}
  function footprint(type,rot=0){const d=parts[typeOf(type)],swap=rot%2!==0;return {w:swap?d.d:d.w,d:swap?d.w:d.d,h:d.h}}
  function dimText(type){const p=parts[typeOf(type)];return p.family==='post'?'Ø '+p.width+' × 高 '+p.height+' cm':p.family==='bowl'?'Ø '+p.width+' × 高 '+p.height+' cm':p.width+' × '+p.depth+' × '+p.height+' cm'}
  function bound(p){const d=footprint(p.type,p.rot);return {...p,x:clip(num(p.x),-GRID_X+d.w/2,GRID_X-d.w/2),z:clip(num(p.z),-GRID_Z+d.d/2,GRID_Z-d.d/2),y:clip(num(p.y),0,MAX_Y-d.h)}}
  function sanitize(layout){if(!Array.isArray(layout))return [];const used=new Set();return layout.slice(0,LIMIT).filter(p=>p&&typeOf(p.type)).map((p,i)=>{let id=Number(p.id);if(!Number.isSafeInteger(id)||id<=0||used.has(id)){id=i+1;while(used.has(id))id++}used.add(id);const parent=Number(p.parent);return bound({id,type:typeOf(p.type),x:num(p.x),z:num(p.z),y:num(p.y),rot:((Math.round(num(p.rot))%4)+4)%4,parent:Number.isSafeInteger(parent)&&parent>0&&parent!==id?parent:null,parent2:Number.isSafeInteger(+p.parent2)&&+p.parent2>0&&+p.parent2!==id&&+p.parent2!==parent?+p.parent2:null})})}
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
    const {w,d,h,family,grade,style}=parts[p.type],paper=grade==="economy",fiber=grade==="durable",look=styles[style]||styles.natural,accent=look.accent;
    switch(family){
      case 'base':case 'shelf':case 'step':box(0,0,0,w,h,d);break;
      case 'post':{const r=w/2,cap=!layout.some(q=>q.parent===p.id&&Math.abs(q.y-(p.y+h))<.005);cyl(0,.025,0,r-.012,h-.05,(accent?PAL.rope:look.rgb)||(paper?[178,135,87]:PAL.rope),20,paper?'cardboard':'rope',r-.012,false);
        if(accent&&!paper)for(const y of [h*.23,h*.67])cyl(0,y,0,r-.008,h*.10,look.rgb,20,'rope',r-.008,false);cyl(0,0,0,r,.05,PAL.edge,20,'',r,true);cyl(0,h-.05,0,r,.05,PAL.edge,20,'',r,cap);if(cap){box(0,h-.006,0,r*.75,.006,r*.75,PAL.hardware);box(0,h-.002,0,r*.38,.002,r*.38,PAL.inside)}break;}
      case 'cubby': {
        let wall=.10, shell=paper?[186,143,93]:[201,185,161], lining=paper?PAL.inside:[138,121,100];
        box(0,0,0,w,wall,d,shell);box(0,h-wall,0,w,wall,d,shell);// Side portholes are gaps in the actual mesh, not painted dots.
        function perforatedSide(x){const lower=wall,upper=h-wall,holes=[{z:-d*.23,y:h*.56,r:Math.min(d,h)*.16},{z:d*.13,y:h*.37,r:Math.min(d,h)*.12},{z:d*.23,y:h*.74,r:Math.min(d,h)*.09}];const bands=52;
        for(let i=0;i<bands;i++){const z0=-d/2+i*d/bands,z1=z0+d/bands,zc=(z0+z1)/2;let gaps=holes.filter(o=>Math.abs(zc-o.z)<o.r).map(o=>{const dy=Math.sqrt(o.r*o.r-(zc-o.z)**2);return [Math.max(lower,o.y-dy),Math.min(upper,o.y+dy)]}).sort((a,b)=>a[0]-b[0]),y=lower;for(const [a,b] of gaps){if(a>y+.001)box(x,y,zc,wall,a-y,z1-z0,shell);y=Math.max(y,b)}if(y<upper-.001)box(x,y,zc,wall,upper-y,z1-z0,shell)}}
        perforatedSide(-w/2+wall/2);perforatedSide(w/2-wall/2);box(0,wall,-d/2+wall/2,w-2*wall,h-2*wall,wall,shell);
        face([[-w/2+wall,wall,-d/2+wall+.001],[w/2-wall,wall,-d/2+wall+.001],[w/2-wall,h-wall,-d/2+wall+.001],[-w/2+wall,h-wall,-d/2+wall+.001]],lining);
        const radius=Math.min(w*.29,h*.34),cy=h*.41,fy=h-wall;box(-(w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall,shell);box((w/2+radius)/2,wall,d/2-wall/2,w/2-radius,h-2*wall,wall,shell);
        for(let i=0;i<14;i++){let x0=-radius+i*2*radius/14,x1=x0+2*radius/14,y0=cy+Math.sqrt(Math.max(0,radius*radius-x0*x0)),y1=cy+Math.sqrt(Math.max(0,radius*radius-x1*x1)),z=d/2;face([[x0,y0,z],[x1,y1,z],[x1,fy,z],[x0,fy,z]],shell,'edge');face([[x1,y1,z-wall],[x0,y0,z-wall],[x0,fy,z-wall],[x1,fy,z-wall]],lining);face([[x0,y0,z-wall],[x1,y1,z-wall],[x1,y1,z],[x0,y0,z]],shade(shell,.88))}
        break;}
      case 'hammock':case 'hammockPlatform':case 'hammockMesh': {
        // Actual sagging cloth in the clear gap, with short side straps and locking tabs.
        const width=w-.10,steps=20,cloth=look.rgb|| (family==='hammockMesh'?[189,183,159]:PAL.cloth);
        const sag=x=>h*.14+(h*.83)*Math.pow(Math.abs(x)/(width/2),2);
        for(let i=0;i<steps;i++){let x0=-width/2+i*width/steps,x1=x0+width/steps;const color=accent&&[3,4,10,11,16,17].includes(i)?accent:shade(cloth,1-i%2*.025);const q=[[x0,sag(x0),-d*.45],[x0,sag(x0),d*.45],[x1,sag(x1),d*.45],[x1,sag(x1),-d*.45]];face(q,color,family==='hammockMesh'?'mesh':'fabric');face([...q].reverse(),shade(color,.87),'fabric')}
        // Anchor span is derived from the pair in the scene; the cloth itself stays fixed size.
        for(const sign of [-1,1]){const anchor=layout.find(q=>q.id===(sign<0?p.parent:p.parent2));const ext=anchor?Math.max(.08,Math.hypot(anchor.x-p.x,anchor.z-p.z)-width/2):.18;
        for(const zz of [-d*.19,d*.19]){box(sign*(width/2+ext/2),h-.045,zz,ext,.045,.085,[150,116,82]);box(sign*(width/2+ext*.75),h-.065,zz,.11,.07,.115,PAL.hardware)}}
        break;}
      case 'bowl': {
        // Transparent tinted shell and supporting wooden ring.
        const seg=24,outer=w/2,rr=outer-.085,top=h-.075;
        for(const sign of [-1,1]){const anchor=layout.find(q=>q.id===(sign<0?p.parent:p.parent2));const ext=anchor?Math.max(.12,Math.hypot(anchor.x-p.x,anchor.z-p.z)-outer):.18;box(sign*(outer+ext/2),h-.085,0,ext,.085,d*.44,PAL.wood);box(sign*(outer+ext*.85),h-.095,0,.10,.10,d*.31,PAL.hardware)}
        for(let j=0;j<8;j++){let a=j*Math.PI/16,b=(j+1)*Math.PI/16;let r0=rr*Math.sin(a),r1=rr*Math.sin(b),y0=top*(1-Math.cos(a)),y1=top*(1-Math.cos(b));for(let i=0;i<seg;i++){let t=i*2*Math.PI/seg,u=(i+1)*2*Math.PI/seg;face([[r0*Math.cos(t),y0,r0*Math.sin(t)],[r1*Math.cos(t),y1,r1*Math.sin(t)],[r1*Math.cos(u),y1,r1*Math.sin(u)],[r0*Math.cos(u),y0,r0*Math.sin(u)]],PAL.glass,'',.46)}}
        for(let i=0;i<seg;i++){let a=i*2*Math.PI/seg,b=(i+1)*2*Math.PI/seg;face([[rr*Math.cos(a),h,rr*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[rr*Math.cos(b),h,rr*Math.sin(b)]].reverse(),PAL.wood);face([[outer*Math.cos(a),top,outer*Math.sin(a)],[outer*Math.cos(a),h,outer*Math.sin(a)],[outer*Math.cos(b),h,outer*Math.sin(b)],[outer*Math.cos(b),top,outer*Math.sin(b)]],PAL.edge)}
        break;}
      case 'pad':case 'mat':box(0,0,0,w,h,d,look.rgb||(paper?[211,194,168]:[237,225,210]));if(accent)for(const x of [-w*.26,w*.24])box(x,h-.008,0,w*.08,.008,d*.94,accent);break;
      case 'bed':{
        const cloth=look.rgb||(paper?[209,185,153]:[237,224,209]),t=Math.min(.22,w*.15),b=Math.min(h*.3,.12);
        if(paper){box(0,0,0,w,b,d,cloth);box(-w/2+t/2,b,0,t,h-b,d,cloth);box(w/2-t/2,b,0,t,h-b,d,cloth);box(0,b,-d/2+t/2,w-2*t,h-b,t,cloth);box(0,b,d/2-t/2,w-2*t,(h-b)*.62,t,cloth)}
        else{const n=32,r=(a,y,k)=>[Math.cos(a)*w*.5*k,y,Math.sin(a)*d*.5*k],layers=[[b,.72],[b*.8,.93],[h*.46,1],[h*.86,.97],[h,.88],[h*.88,.76],[b,.70]];
          for(let j=0;j<n;j++){const a=j*Math.PI*2/n,c=(j+1)*Math.PI*2/n;face([[0,b,0],r(c,b,.74),r(a,b,.74)],cloth,'fabric');for(let k=0;k<layers.length-1;k++){const [y0,k0]=layers[k],[y1,k1]=layers[k+1];face([r(a,y0,k0),r(a,y1,k1),r(c,y1,k1),r(c,y0,k0)],k>3?shade(cloth,.92):accent&&j%8<=1?accent:cloth,'fabric')}}}
        break;}
      case 'connector':box(0,0,0,w,h*.45,d,PAL.hardware);for(const x of [-w*.26,w*.26]){box(x,h*.45,0,w*.16,h*.55,d*.68,[100,96,91]);box(x,h*.6,0,w*.19,h*.12,d*.4,[197,156,81])}break;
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
        if(f.texture==='mesh'){for(let j=1;j<5;j++){let t=j/5;line(c,[lerp(v[0],v[3],t),lerp(v[1],v[2],t)],'rgba(65,57,48,.20)',.6)}}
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
  root.MeowAssembly={parts,families,sizes,grades,typeFor,styles,styleOptions,styledType,baseType,styledFamilies,bridgeFamilies,CM,LIMIT,GRID_X,GRID_Z,MAX_Y,BOUNDS,typeOf,dimText,bound,footprint,sanitize,total,quantities,detail,designKey,sample,render,projection};
})(globalThis);
