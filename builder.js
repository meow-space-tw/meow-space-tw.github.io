(function(){
  'use strict';
  const A=globalThis.MeowAssembly, $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const money=n=>'NT$ '+n.toLocaleString('zh-TW'), dialog=$('#assemblyDialog'), canvas=$('#assemblyCanvas');
  const STORE='meow_assembly_v20';
  const defaultView=()=>({yaw:Math.PI*.22,zoom:1.06,top:false,panX:0,panY:0});
  let items=[],selected=null,uid=0,view=defaultView(),scene=null,lastBounds=null,opener=null,history=[],redo=[],drag=null,raf=0;
  try{items=A.sanitize(JSON.parse(localStorage.getItem(STORE)||'[]'))}catch{}
  uid=Math.max(0,...items.map(p=>p.id));
  const getSelected=()=>items.find(p=>p.id===selected);
  const snapshot=()=>({items:items.map(p=>({...p})),selected});
  function restore(s){items=s.items.map(p=>({...p}));selected=items.some(p=>p.id===s.selected)?s.selected:null;uid=Math.max(uid,...items.map(p=>p.id),0);refresh()}
  function remember(){history.push(snapshot());if(history.length>50)history.shift();redo=[]}
  function undo(){if(!history.length)return;redo.push(snapshot());restore(history.pop())}
  function redoChange(){if(!redo.length)return;history.push(snapshot());restore(redo.pop())}
  function save(){try{localStorage.setItem(STORE,JSON.stringify(items))}catch{}}
  function fitBounds(){
    if(!items.length)return{x:A.GRID_X,z:A.GRID_Z,y:.15};
    let x=2.4,z=1.7,y=1.0;
    for(const p of items){const d=A.footprint(p.type,p.rot);x=Math.max(x,Math.abs(p.x)+d.w/2+.18);z=Math.max(z,Math.abs(p.z)+d.d/2+.18);y=Math.max(y,p.y+d.h+.18)}
    return{x,z,y};
  }
  function draw(){
    if(!dialog.open)return;
    lastBounds=drag?.bounds||fitBounds();
    scene=A.render(canvas,items,view,selected,{bounds:lastBounds,gridBounds:{x:A.GRID_X,z:A.GRID_Z}});
  }
  function renderSoon(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
  function updateSelection(){
    const p=getSelected();
    $('#assemblySelectionName').textContent=p?A.parts[p.type].name:'尚未選取配件';
    $('#assemblySelectionHint').textContent=p?'拖曳模型，或使用下方控制調整位置。':'加入配件後，點選圖中模型或清單即可調整。';
    $('#assemblyControlPanel').classList.toggle('inactive',!p);
    $$('[data-assembly-control]').forEach(b=>{b.disabled=!p});
    $('#assemblyHeight').value=p?Number(p.y.toFixed(2)):'0';
    $('#assemblyPosition').textContent=p?'X '+p.x.toFixed(2)+'　·　Z '+p.z.toFixed(2):'—';
    $('#assemblyRotation').textContent=p?(p.rot*90)+'°':'—';
    $$('[data-select-assembly]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.selectAssembly)===selected)));
    $('#assemblyUndo').disabled=!history.length;$('#assemblyRedo').disabled=!redo.length;
  }
  function refresh({persist=true}={}){
    const q=A.quantities(items);
    $('#assemblyCount').textContent=items.length+' 件配件';
    $('#assemblyTotal').textContent=money(A.total(items));
    $('#assemblySideTotal').textContent=money(A.total(items));
    $('#assemblyEmpty').hidden=items.length>0;
    $('#assemblyBuy').disabled=!items.length;
    $('#assemblyExport').disabled=!items.length;
    $('#assemblyClear').disabled=!items.length;
    $('#assemblyList').innerHTML=items.length?items.map((p,i)=>`<div class="assembly-line"><button class="assembly-line-main" type="button" data-select-assembly="${p.id}" aria-pressed="${p.id===selected}"><span class="assembly-line-num">${i+1}</span><span><strong>${A.parts[p.type].name}</strong><small>高度 ${Number(p.y.toFixed(2))} 格 · ${p.rot*90}°</small></span><b>${money(A.parts[p.type].price)}</b></button><button class="assembly-line-remove" type="button" data-remove-assembly="${p.id}" aria-label="移除第 ${i+1} 件 ${A.parts[p.type].name}">×</button></div>`).join(''):'<p class="assembly-list-empty">還沒有配件。從下方選擇底座、抓柱或其他模組開始。</p>';
    $('#assemblyMaterials').textContent=items.length?Object.entries(q).map(([t,n])=>A.parts[t].name+' × '+n).join('　'):'尚無配置';
    $('#assemblyMaterials').hidden=!items.length;
    const floating=items.filter(p=>p.y>.05&&!items.some(q=>{if(q.id===p.id)return false;const a=A.footprint(p.type,p.rot),b=A.footprint(q.type,q.rot);return Math.abs(q.y+b.h-p.y)<.10&&Math.abs(p.x-q.x)<(a.w+b.w)/2&&Math.abs(p.z-q.z)<(a.d+b.d)/2}));
    $('#assemblyWarning').hidden=!floating.length;
    $('#assemblyWarning').textContent=floating.length?'有 '+floating.length+' 件配件可能尚未與下方支撐接合，請確認位置與高度。':'';
    $('#assemblyStatus').textContent=items.length>=A.LIMIT?'已達 '+A.LIMIT+' 件配置上限。':'';
    $$('[data-add-assembly]').forEach(b=>b.disabled=items.length>=A.LIMIT);
    updateSelection();if(persist)save();renderSoon();
  }
  function select(id){selected=items.some(p=>p.id===id)?id:null;updateSelection();renderSoon()}
  function modify(fn){const p=getSelected();if(!p)return;remember();Object.assign(p,A.bound(fn({...p})));refresh()}
  function suggest(type){
    const p=getSelected(),d=A.parts[type],base=items.find(p=>p.type==='base');let x=0,y=0,z=0;
    function placeOnBase(preferRight=false){
      const b=A.footprint(base.type,base.rot),offsets=preferRight?[[1,.25],[-1,.25],[1,-.5],[-1,-.5],[0,0]]:[[-1.25,-.5],[1.25,-.5],[-1.25,.65],[1.25,.65],[0,0]];
      y=base.y+b.h;
      let candidates=offsets.map(([a,c])=>({x:base.x+Math.max(-(b.w-d.w)/2,Math.min((b.w-d.w)/2,a)),z:base.z+Math.max(-(b.d-d.d)/2,Math.min((b.d-d.d)/2,c))}));
      const open=candidates.find(r=>!items.some(q=>q.id!==base.id&&q.y<y+d.h-.01&&q.y+A.parts[q.type].h>y+.01&&Math.abs(q.x-r.x)<(A.footprint(q.type,q.rot).w+d.w)/2-.03&&Math.abs(q.z-r.z)<(A.footprint(q.type,q.rot).d+d.d)/2-.03));
      const best=open||candidates[0];x=best.x;z=best.z;
    }
    if(type==='base'){
      if(base){x=base.x+d.w;z=base.z}
    }else if(base&&['post','cubby','step'].includes(type)){placeOnBase(type==='cubby'||type==='step')}
    else if(type==='hammock'){
      const posts=items.filter(q=>q.type==='post');
      if(posts.length>=2){const [a,b]=posts.slice(-2);x=(a.x+b.x)/2;z=(a.z+b.z)/2;y=Math.max(0,Math.min(a.y+A.parts.post.h,b.y+A.parts.post.h)-d.h-.2)}
      else if(base){x=base.x+.65;z=base.z-.2;y=base.y+1.05}
      else if(p){x=p.x+.75;z=p.z;y=p.y}
    }else if(p){
      x=p.x;z=p.z;
      if(['shelf','pad','connector','bowl'].includes(type)&&['base','post','shelf','step','cubby'].includes(p.type))y=p.y+A.parts[p.type].h;
      else{x+=.75;z+=.5;y=p.y}
    }else if(items.length){let p0=items[items.length-1];x=p0.x+.75;z=p0.z+.5}
    return A.bound({id:++uid,type,x,y,z,rot:0});
  }
  function add(type){if(!A.parts[type]||items.length>=A.LIMIT)return;remember();const p=suggest(type);items.push(p);selected=p.id;refresh();$('#assemblyStatus').textContent='已加入 '+A.parts[type].name+'，可拖曳調整位置。'}
  function remove(id){if(!items.some(p=>p.id===id))return;remember();items=items.filter(p=>p.id!==id);if(selected===id)selected=items.length?items[items.length-1].id:null;refresh()}
  function clone(){const p=getSelected();if(!p||items.length>=A.LIMIT)return;remember();const next=A.bound({...p,id:++uid,x:p.x+.75,z:p.z+.5});items.push(next);selected=next.id;refresh()}
  function nudge(dx,dz){modify(p=>({...p,x:p.x+dx,z:p.z+dz}))}
  function nudgeScreen(dx,dy){if(!scene)return;const d=scene.projection.delta(dx*scene.projection.sc*.25,dy*scene.projection.sc*.16);let x=Math.round(d.x*4)/4,z=Math.round(d.z*4)/4;if(!x&&!z){if(Math.abs(d.x)>=Math.abs(d.z))x=Math.sign(d.x)*.25;else z=Math.sign(d.z)*.25}nudge(x,z)}
  function lowerToSupport(){
    const p=getSelected();if(!p)return;const d=A.footprint(p.type,p.rot);
    const underneath=items.filter(q=>q.id!==p.id&&q.y+A.parts[q.type].h<=p.y+.08).filter(q=>{const e=A.footprint(q.type,q.rot);return Math.abs(q.x-p.x)<(d.w+e.w)/2&&Math.abs(q.z-p.z)<(d.d+e.d)/2});
    modify(q=>({...q,y:Math.max(0,...underneath.map(n=>n.y+A.parts[n.type].h))}));
  }
  function open(trigger=null,layout=null){
    if(layout){remember();items=A.sanitize(layout);uid=Math.max(uid,...items.map(p=>p.id),0);selected=items.at(-1)?.id??null;view=defaultView()}
    opener=trigger||opener;
    if(!dialog.open){dialog.showModal();$('#assemblyClose').focus({preventScroll:true})}
    refresh();requestAnimationFrame(()=>{draw();drawThumbnails()});
  }
  function buildPalette(){
    $('#assemblyPalette').innerHTML=Object.entries(A.parts).map(([type,p])=>`<button class="assembly-part" type="button" data-add-assembly="${type}" aria-label="新增${p.name} ${money(p.price)}"><canvas data-part-thumb="${type}" width="132" height="86" aria-hidden="true"></canvas><span><strong>${p.name}</strong><small>${money(p.price)}</small></span><span class="part-plus" aria-hidden="true">＋</span></button>`).join('');
  }
  function drawThumbnails(){
    $$('[data-part-thumb]').forEach(c=>{const type=c.dataset.partThumb,d=A.parts[type];A.render(c,[{id:1,type,x:0,z:0,y:0,rot:0}],{yaw:.7,zoom:1.02},null,{dpr:1.4,grid:false,bounds:{x:d.w*.66,z:d.d*.66,y:d.h*1.12+.06},width:c.clientWidth||132,height:c.clientHeight||76})})
  }
  function cardPreview(){
    const c=$('#assemblyCardPreview');if(!c)return;A.render(c,A.sample,{yaw:.74,zoom:1.07},null,{grid:true,bounds:{x:2.65,z:1.95,y:3.75}});
  }
  function pointer(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;if(!scene)return;
    const {x,y}=pointer(e),id=scene.hit(x,y),p=items.find(p=>p.id===id);
    canvas.setPointerCapture(e.pointerId);
    if(p){select(p.id);drag={pointerId:e.pointerId,x,y,initial:{...p},snapshot:snapshot(),projection:scene.projection,bounds:lastBounds,moved:false};canvas.classList.add('dragging')}
    else{drag={pointerId:e.pointerId,x,y,projection:scene.projection,bounds:lastBounds,blank:true,moved:false}}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.pointerId!==e.pointerId)return;
    const {x,y}=pointer(e),du=x-drag.x,dv=y-drag.y;
    if(Math.hypot(du,dv)>4)drag.moved=true;
    if(drag.blank||!drag.moved)return;
    const p=getSelected();if(!p)return;
    const d=drag.projection.delta(du,dv);
    Object.assign(p,A.bound({...drag.initial,x:drag.initial.x+d.x,z:drag.initial.z+d.z}));
    $('#assemblyPosition').textContent='X '+p.x.toFixed(2)+'　·　Z '+p.z.toFixed(2);
    renderSoon();
  });
  function release(e,cancel=false){
    if(!drag||e.pointerId!==drag.pointerId)return;
    const d=drag;drag=null;canvas.classList.remove('dragging');
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(d.blank){if(!d.moved&&!cancel&&getSelected()){const p=getSelected(),v=d.projection.unproject(d.x,d.y,p.y);if(Math.abs(v.x)<=A.GRID_X&&Math.abs(v.z)<=A.GRID_Z)modify(q=>({...q,x:v.x,z:v.z}))}return}
    const p=getSelected();if(cancel&&p){Object.assign(p,d.initial);refresh();return}
    if(p&&(p.x!==d.initial.x||p.z!==d.initial.z)){history.push(d.snapshot);if(history.length>50)history.shift();redo=[];refresh()}
  }
  canvas.addEventListener('pointerup',e=>release(e));canvas.addEventListener('pointercancel',e=>release(e,true));canvas.addEventListener('lostpointercapture',e=>{if(drag)release(e,true)});
  canvas.addEventListener('keydown',e=>{
    if(!getSelected())return;
    const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(dirs[e.key]){e.preventDefault();nudgeScreen(...dirs[e.key])}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(selected)}
  });
  function exportImage(){
    if(!items.length)return;
    const image=document.createElement('canvas');A.render(image,items,{...view,zoom:1.04,panX:0,panY:0},null,{width:1400,height:850,dpr:1,grid:true,bounds:fitBounds(),gridBounds:{x:A.GRID_X,z:A.GRID_Z}});
    const output=document.createElement('canvas'),counts=Object.entries(A.quantities(items)),rows=Math.ceil(counts.length/3);
    output.width=1400;output.height=1055+rows*50;const c=output.getContext('2d');c.fillStyle='#fffdf9';c.fillRect(0,0,output.width,output.height);c.fillStyle='#352e2a';c.font='bold 46px "Microsoft JhengHei",sans-serif';c.fillText('Meow Space｜我的自由組裝設計',55,73);c.drawImage(image,0,108);c.font='bold 31px "Microsoft JhengHei",sans-serif';c.fillStyle='#a95146';c.fillText('預估總價  '+money(A.total(items)),55,1003);
    c.fillStyle='#51463d';c.font='23px "Microsoft JhengHei",sans-serif';counts.forEach(([type,n],i)=>c.fillText(A.parts[type].name+' × '+n,55+(i%3)*450,1044+Math.floor(i/3)*50));c.font='18px "Microsoft JhengHei",sans-serif';c.fillStyle='#766b5f';c.fillText('概念配置示意，非工程圖；售價、尺寸、連接方式及承重仍須確認。',55,output.height-20);
    output.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Meow-Space-我的配置圖.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)},'image/png');
  }
  document.addEventListener('click',e=>{
    const find=s=>e.target.closest(s);
    const trigger=find('[data-assembly-open]'),addBtn=find('[data-add-assembly]'),selectBtn=find('[data-select-assembly]'),removeBtn=find('[data-remove-assembly]'),restoreBtn=find('[data-restore-assembly]');
    if(trigger){e.preventDefault();open(trigger)}
    if(addBtn)add(addBtn.dataset.addAssembly);
    if(selectBtn){select(Number(selectBtn.dataset.selectAssembly));}
    if(removeBtn)remove(Number(removeBtn.dataset.removeAssembly));
    if(restoreBtn){const line=cartLines[Number(restoreBtn.dataset.restoreAssembly)];if(line?.kind==='custom'){const copied=A.sanitize(line.layout);if(cart.open)cart.close();open($('#assemblyCardButton'),copied)}}
    const v=find('[data-view-action]');if(v){const k=v.dataset.viewAction;if(k==='left')view.yaw-=Math.PI/4;if(k==='right')view.yaw+=Math.PI/4;if(k==='top')view.top=!view.top;if(k==='zoom-in')view.zoom=Math.min(1.8,view.zoom+.15);if(k==='zoom-out')view.zoom=Math.max(.65,view.zoom-.15);if(k==='reset')view=defaultView();$('#assemblyTop').setAttribute('aria-pressed',String(view.top));$('#assemblyTop').textContent=view.top?'3D 視角':'俯視';renderSoon()}
    const n=find('[data-move]');if(n){const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};nudgeScreen(...dirs[n.dataset.move])}
  });
  $('#assemblyUndo').onclick=undo;$('#assemblyRedo').onclick=redoChange;$('#assemblyClear').onclick=()=>{if(!items.length)return;remember();items=[];selected=null;refresh()};
  $('#assemblyRotate').onclick=()=>modify(p=>({...p,rot:(p.rot+1)%4}));$('#assemblyDuplicate').onclick=clone;$('#assemblyDelete').onclick=()=>remove(selected);
  $('#assemblyHeightDown').onclick=()=>modify(p=>({...p,y:p.y-.25}));$('#assemblyHeightUp').onclick=()=>modify(p=>({...p,y:p.y+.25}));
  $('#assemblyHeight').onchange=e=>modify(p=>({...p,y:Number(e.target.value)}));$('#assemblySetGround').onclick=()=>modify(p=>({...p,y:0}));$('#assemblySnapSupport').onclick=lowerToSupport;
  $('#assemblyExport').onclick=exportImage;
  $('#assemblyBuy').onclick=()=>{if(!items.length)return;addCart({kind:'custom',layout:A.sanitize(items),qty:1});dialog.close();cart.showModal()};
  dialog.addEventListener('close',()=>{if(location.hash==='#assembly')historyReplace();if(opener?.getClientRects().length&&!cart.open)opener.focus({preventScroll:true})});
  function historyReplace(){window.history.replaceState(null,'',location.pathname+location.search+'#products')}
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  function handleHash(){if(location.hash==='#assembly')open()}
  window.addEventListener('hashchange',handleHash);
  buildPalette();refresh();
  const ro=new ResizeObserver(()=>{renderSoon();if(dialog.open)drawThumbnails();cardPreview()});
  ro.observe(canvas);ro.observe($('#assemblyCardPreview'));window.addEventListener('resize',()=>{if(dialog.open){renderSoon();drawThumbnails()}});
  cardPreview();handleHash();
})();
