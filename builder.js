(function(){
'use strict';
const A=globalThis.MeowAssembly,P=globalThis.MeowPlacement,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const dialog=$('#assemblyDialog'),canvas=$('#assemblyCanvas'),money=n=>'NT$ '+n.toLocaleString('zh-TW'),STORE='meow_assembly_v231';
const defaultView=()=>({yaw:Math.PI*.22,zoom:1.0,top:false,panX:0,panY:0,full:false});
let items=[],selected=null,uid=0,view=defaultView(),scene=null,opener=null,undoStack=[],redoStack=[],drag=null,raf=0,family='base',migration='',gradeChoice={},styleChoice={},pendingKit=null;
try{const old=localStorage.getItem(STORE),raw=JSON.parse(old??localStorage.getItem('meow_assembly_v23')??localStorage.getItem('meow_assembly_v21')??localStorage.getItem('meow_assembly_v20')??'[]');const clean=A.sanitize(raw);if(P.valid(clean))items=clean;else{const result=P.repair(raw);items=result.items;if(result.skipped.length)migration='舊草稿有 '+result.skipped.length+' 件無法合理承接；舊草稿仍保留，請重新加入。';}}catch{}
uid=Math.max(0,...items.map(p=>p.id));
const active=()=>items.find(p=>p.id===selected),snapshot=()=>({items:items.map(p=>({...p})),selected});
function status(msg='',bad=false){pendingKit=null;$('#assemblyAssist').hidden=true;const s=$('#assemblyStatus');s.textContent=msg||'直接拖曳配件；鬆開時自動貼合承接面。';s.classList.toggle('is-error',bad)}
function save(){try{localStorage.setItem(STORE,JSON.stringify(items))}catch{}}
function remember(){undoStack.push(snapshot());if(undoStack.length>50)undoStack.shift();redoStack=[]}
function restore(s){items=s.items;selected=s.selected;refresh()}
function undo(){if(!undoStack.length)return;redoStack.push(snapshot());restore(undoStack.pop());status('已復原')}
function redo(){if(!redoStack.length)return;undoStack.push(snapshot());restore(redoStack.pop());status('已重做')}
function bounds(){return view.full?A.BOUNDS:{x:A.GRID_X,z:A.GRID_Z,y:2.9}}
function draw(){if(!dialog.open)return;scene=A.render(canvas,drag?.preview||items,view,selected,{bounds:bounds(),gridBounds:A.BOUNDS})}
function renderSoon(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
function mountText(p){const q=items.find(q=>q.id===p.parent),r=items.find(q=>q.id===p.parent2);return q&&r?'雙端接合：'+(items.indexOf(q)+1)+' 號、'+(items.indexOf(r)+1)+' 號'+(A.parts[p.type].family==='hammockPlatform'?'平台':'抓柱'):q?'卡接於 '+A.parts[q.type].name:'位於地面'}
function select(id){selected=id;status();updateSelection();renderSoon()}
function updateSelection(){
 const p=active();$('#assemblySelectionName').textContent=p?A.parts[p.type].name:'尚未選取配件';
 $('#assemblySelectionSpec').textContent=p?A.dimText(p.type)+' · '+A.parts[p.type].material:'點選模型或清單';
 $('#assemblySelectionMount').textContent=p?mountText(p):'';
 const styleSelect=$('#assemblySelectedStyle'),opts=p?A.styleOptions(p.type):[];
 styleSelect.disabled=opts.length<2;styleSelect.innerHTML=opts.length>1?opts.map(k=>'<option value="'+k+'"'+(A.parts[p.type].style===k?' selected':'')+'>'+A.styles[k].name+'</option>').join(''):'<option>不適用</option>';
 $$('[data-assembly-control]').forEach(b=>b.disabled=!p);
 $$('[data-select-assembly]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.selectAssembly===selected)));
 $('#assemblyUndo').disabled=!undoStack.length;$('#assemblyRedo').disabled=!redoStack.length;
}
function refresh(){
 $('#assemblyCount').textContent=items.length+' 件';$('#assemblyTotal').textContent=$('#assemblySideTotal').textContent=money(A.total(items));
 $('#assemblyEmpty').hidden=items.length>0;for(const id of ['assemblyBuy','assemblyExport','assemblyClear'])$('#'+id).disabled=!items.length;
 $('#assemblyList').innerHTML=items.length?items.map((p,i)=>'<div class="assembly-line"><button class="assembly-line-main" type="button" data-select-assembly="'+p.id+'" aria-pressed="'+(selected===p.id)+'"><span class="assembly-line-num">'+(i+1)+'</span><span><strong>'+A.parts[p.type].name+'</strong><small>'+A.dimText(p.type)+'</small><small>'+mountText(p)+'</small></span><b>'+money(A.parts[p.type].price)+'</b></button></div>').join(''):'<p class="assembly-list-empty">從底座開始組裝，或直接配置地面睡墊與貓窩。</p>';
 $$('[data-add-assembly]').forEach(b=>b.disabled=items.length>=A.LIMIT);
 updateSelection();save();renderSoon()
}
function add(type,copy=null){
 if(!A.parts[type]||items.length>=A.LIMIT)return;
 const p={id:uid+1,type,x:copy?.x??0,z:copy?.z??0,y:0,rot:copy?.rot??0,parent:null},c=P.bestNew(items,p,copy?.parent??selected);
 if(!c){
  if(A.bridgeFamilies.has(A.parts[type].family)){
   const f=A.parts[type].family,w=A.parts[type].width,platform=f==='hammockPlatform';status('需兩'+(platform?'個同高平台':'根同高抓柱')+'，內側跨距 '+w+'–'+(w+(f==='bowl'?5:9))+' cm。',true);
   const kit=P.bridgeKit(items,type,uid+1);if(kit){pendingKit=kit;const b=$('#assemblyAssist');b.textContent='建立相容支架＋配件 '+money(kit.price);b.hidden=false;}
  }else status(A.parts[type].family==='base'?'地面沒有足夠空間。':'沒有足夠的相容承接面，請先新增或移動較大的底座／平台。',true);
  return
 }
 remember();uid++;items=P.apply(items,p,c);selected=p.id;refresh();status('已加入 '+A.parts[type].name+'，'+mountText(active())+'。');
}
function remove(){const p=active();if(!p)return;const ids=P.descendants(items,p.id);if(ids.size>1){status('此配件連接 '+(ids.size-1)+' 件配件，請先拆下相連的吊床、太空艙或其他配件。',true);return}remember();items=items.filter(q=>q.id!==p.id);selected=p.parent;refresh();status('已移除配件')}
function rotate(){
 const p=active();if(!p)return;let best=null,score=Infinity;
 for(const c of P.candidates(items,p,(p.rot+1)%4)){if(c.parent!==p.parent||c.parent2!==p.parent2)continue;const n=Math.hypot(c.x-p.x,c.z-p.z);if(n<score){score=n;best=c}}
 if(!best||score>.30){status('附近沒有足夠空間旋轉，請先拖曳至空位。',true);return}remember();items=P.apply(items,p,best);refresh();status('已旋轉配件')
}
function showFamily(f){
 family=f;status(); const spec=A.families[f],grade=spec.economy?(gradeChoice[f]||'durable'):'shared';
 $$('[data-family]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.family===f)));
 const controls=$('#assemblyGrade'),base=A.typeFor(f,'m',grade),opts=A.styleOptions(base),chosen=opts.includes(styleChoice[f])?styleChoice[f]:'natural';
 controls.innerHTML=(spec.economy?['economy','durable'].map(g=>'<button type="button" data-grade="'+g+'" aria-pressed="'+(grade===g)+'">'+A.grades[g]+'</button>').join(''):'<span>共用固定規格</span>')+(opts.length>1?'<label class="assembly-style-label">顏色／主題 <select id="assemblyStyle" aria-label="顏色或主題">'+opts.map(k=>'<option value="'+k+'"'+(k===chosen?' selected':'')+'>'+A.styles[k].name+'</option>').join('')+'</select></label>':'');
 $('#assemblyVariants').innerHTML=Object.keys(A.sizes).map(size=>{const type=A.styledType(A.typeFor(f,size,grade),chosen),p=A.parts[type];return '<button type="button" class="assembly-variant" data-add-assembly="'+type+'" aria-label="新增'+p.name+' '+A.dimText(type)+' '+money(p.price)+'"><span><strong>'+p.sizeName+'款</strong><small>'+A.dimText(type)+'</small></span><b>'+money(p.price)+' <span>＋</span></b></button>'}).join('');
 const mat=A.parts[A.styledType(base,chosen)].material;$('#assemblyFamilyNote').textContent=mat+'｜'+spec.note;
 const thumb=$('[data-family="'+f+'"] canvas');if(thumb){thumb.dataset.partThumb=A.styledType(base,chosen);if(dialog.open)thumbnails()}
 $$('[data-add-assembly]').forEach(b=>b.disabled=items.length>=A.LIMIT);
}
function buildPalette(){
 $('#assemblyPalette').innerHTML=Object.entries(A.families).map(([f,p])=>'<button class="assembly-part" type="button" data-family="'+f+'" aria-pressed="false"><canvas data-part-thumb="'+f+'-m" width="90" height="50" aria-hidden="true"></canvas><strong>'+p.short+'</strong></button>').join('');
 showFamily(family)
}
function thumbnails(){$$('[data-part-thumb]').forEach(c=>{const type=c.dataset.partThumb,d=A.parts[type];A.render(c,[{id:1,type,x:0,z:0,y:0,rot:0,parent:null}],{yaw:.7,zoom:1.02},null,{dpr:1.3,grid:false,bounds:{x:d.w*.66,z:d.d*.66,y:d.h*1.12+.06},width:c.clientWidth||90,height:c.clientHeight||45})})}
function cardPreview(){const c=$('#assemblyCardPreview');if(c)A.render(c,A.sample,{yaw:.74,zoom:1.04},null,{grid:true,bounds:{x:2.85,z:2.0,y:3.55}})}
function open(trigger=null,layout=null){
 if(layout){remember();const clean=A.sanitize(layout);const result=P.valid(clean)?{items:clean,skipped:[]}:P.repair(clean);items=result.items;uid=Math.max(uid,...items.map(p=>p.id),0);selected=items.at(-1)?.id??null;status(result.skipped.length?'舊設計有 '+result.skipped.length+' 件無法承接；請重新加入。':'已載入購物車設計',!!result.skipped.length)}
 else status(migration,!!migration);
 migration='';opener=trigger||opener;if(!dialog.open){dialog.showModal();$('#assemblyClose').focus({preventScroll:true})}refresh();requestAnimationFrame(()=>{draw();thumbnails()});
}
function pointer(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
canvas.addEventListener('pointerdown',e=>{
 if((e.button!==0&&e.pointerType==='mouse')||!scene)return;
 const {x,y}=pointer(e),id=scene.hit(x,y),p=items.find(p=>p.id===id);
 if(!p){select(null);return}select(id);canvas.setPointerCapture(e.pointerId);const projection=scene.projection,h=A.parts[p.type].h;
 const a=projection.project([p.x,p.y+h/2,p.z]);
 drag={id:e.pointerId,p,x,y,ox:x-a[0],oy:y-a[1],moved:false,candidate:null,preview:null,candidates:(A.bridgeFamilies.has(A.parts[p.type].family)?[...P.candidates(items,p),...P.candidates(items,p,(p.rot+1)%4)]:P.candidates(items,p)).map(c=>({...c,screen:projection.project([c.x,c.y+h/2,c.z])})),projection};
 canvas.classList.add('dragging');e.preventDefault()
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const {x,y}=pointer(e);if(Math.hypot(x-drag.x,y-drag.y)>3)drag.moved=true;if(!drag.moved)return;
 let best=null,score=Infinity;for(const c of drag.candidates){const d=Math.hypot(c.screen[0]-(x-drag.ox),c.screen[1]-(y-drag.oy));const n=d+(c.parent===drag.p.parent?0:3);if(n<score){score=n;best=c}}
 const ok=best&&score<Math.max(20,drag.projection.sc*.42);
 drag.candidate=ok?best:null;drag.preview=ok?P.apply(items,drag.p,best):null;
 status(ok?'可放置 · 放開滑鼠自動接合':drag.candidates.length?'此處無相容承接點；放開會回原位。':'此配件與雙端支撐相連，先拆下吊床／太空艙再移動。',!ok);
 canvas.classList.toggle('blocked',!ok);renderSoon()
});
function release(e,cancel=false){
 if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;canvas.classList.remove('dragging','blocked');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
 if(!cancel&&d.moved&&d.candidate){const c=d.candidate;if(Math.hypot(c.x-d.p.x,c.z-d.p.z,c.y-d.p.y)>.0001||c.parent!==d.p.parent||c.parent2!==d.p.parent2||c.rot!==d.p.rot){remember();items=P.apply(items,d.p,c);refresh()}status('已貼合 '+(active()?mountText(active()):'承接面'))}
 else if(d.moved)status('未移動：已保留原配置。',true);
 renderSoon()
}
canvas.addEventListener('pointerup',e=>release(e));canvas.addEventListener('pointercancel',e=>release(e,true));canvas.addEventListener('lostpointercapture',e=>{if(drag)release(e,true)});
function exportImage(){
 if(!items.length)return;
 let b={x:1,z:1,y:1};for(const p of items){const d=A.footprint(p.type,p.rot);b.x=Math.max(b.x,Math.abs(p.x)+d.w/2+.3);b.z=Math.max(b.z,Math.abs(p.z)+d.d/2+.3);b.y=Math.max(b.y,p.y+d.h+.3)}
 const image=document.createElement('canvas');A.render(image,items,{...view,zoom:1,panX:0,panY:0},null,{width:1400,height:800,dpr:1,bounds:b});
 const output=document.createElement('canvas'),counts=Object.entries(A.quantities(items));output.width=1400;output.height=990+Math.ceil(counts.length/2)*63;
 const c=output.getContext('2d');c.fillStyle='#fffdf9';c.fillRect(0,0,output.width,output.height);c.fillStyle='#352e2a';c.font='bold 46px Microsoft JhengHei,sans-serif';c.fillText('Meow Space｜我的自由組裝設計',55,73);c.drawImage(image,0,100);c.font='bold 30px Microsoft JhengHei,sans-serif';c.fillStyle='#a95146';c.fillText('預估總價 '+money(A.total(items)),55,950);
 for(const [[type,n],i] of counts.map((v,i)=>[v,i])){const x=55+i%2*670,y=1000+Math.floor(i/2)*63;c.fillStyle='#352e2a';c.font='bold 24px Microsoft JhengHei,sans-serif';c.fillText(A.parts[type].name+' × '+n,x,y);c.fillStyle='#766b5f';c.font='20px Microsoft JhengHei,sans-serif';c.fillText(A.dimText(type),x,y+25)}
 c.fillStyle='#766b5f';c.font='18px Microsoft JhengHei,sans-serif';c.fillText('概念配置，非工程圖；尺寸、價格、接合與承重待確認。',55,output.height-15);
 output.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Meow-Space-我的配置圖.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)},'image/png')
}
document.addEventListener('click',e=>{
 const find=s=>e.target.closest(s),trigger=find('[data-assembly-open]'),fb=find('[data-family]'),ab=find('[data-add-assembly]'),sb=find('[data-select-assembly]'),rb=find('[data-restore-assembly]');
 if(trigger){e.preventDefault();open(trigger)}if(fb)showFamily(fb.dataset.family);const gb=find('[data-grade]');if(gb){gradeChoice[family]=gb.dataset.grade;showFamily(family)}if(ab)add(ab.dataset.addAssembly);if(sb)select(+sb.dataset.selectAssembly);
 if(rb){const line=cartLines[+rb.dataset.restoreAssembly];if(line?.kind==='custom'){if(cart.open)cart.close();open($('#assemblyCardButton'),line.layout)}}
 const v=find('[data-view-action]');if(v){const k=v.dataset.viewAction;if(k==='left')view.yaw-=Math.PI/4;if(k==='right')view.yaw+=Math.PI/4;if(k==='top')view.top=!view.top;if(k==='full'){view.full=!view.full;view.zoom=1.03}if(k==='zoom-in')view.zoom=Math.min(2,view.zoom+.15);if(k==='zoom-out')view.zoom=Math.max(.55,view.zoom-.15);if(k==='reset')view=defaultView();$('#assemblyTop').setAttribute('aria-pressed',String(view.top));$('#assemblyTop').textContent=view.top?'立體':'俯視';$('#assemblyFull').setAttribute('aria-pressed',String(view.full));renderSoon()}
});
document.addEventListener('change',e=>{if(e.target.id==='assemblyStyle'){styleChoice[family]=e.target.value;showFamily(family)}if(e.target.id==='assemblySelectedStyle'){const p=active(),type=p&&A.styledType(p.type,e.target.value);if(p&&A.parts[type]&&type!==p.type){remember();items=items.map(q=>q.id===p.id?{...q,type}:q);refresh();status('已更換配色，保留原位置與接合。')}}});
$('#assemblyAssist').onclick=()=>{if(!pendingKit)return;const k=pendingKit;remember();items=items.concat(k.items);uid=Math.max(uid,...k.items.map(q=>q.id));selected=k.selected;refresh();status('已建立相容雙端接合配置，共 '+k.items.length+' 件。可拖曳整組底座。')};
$('#assemblyUndo').onclick=undo;$('#assemblyRedo').onclick=redo;$('#assemblyClear').onclick=()=>{if(items.length){remember();items=[];selected=null;showFamily('base');refresh();status('已清空，可復原。')}};
$('#assemblyRotate').onclick=rotate;$('#assemblyDuplicate').onclick=()=>{const p=active();if(p)add(p.type,p)};$('#assemblyDelete').onclick=remove;
$('#assemblyExport').onclick=exportImage;
$('#assemblyBuy').onclick=()=>{if(!items.length||!P.valid(items))return;addCart({kind:'custom',layout:A.sanitize(items),qty:1});dialog.close();cart.showModal()};
dialog.addEventListener('close',()=>{if(location.hash==='#assembly')window.history.replaceState(null,'',location.pathname+location.search+'#products');if(opener?.getClientRects().length&&!cart.open)opener.focus({preventScroll:true})});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function handleHash(){if(location.hash==='#assembly')open()}
window.addEventListener('hashchange',handleHash);buildPalette();refresh();
const ro=new ResizeObserver(()=>{renderSoon();if(dialog.open)thumbnails();cardPreview()});ro.observe(canvas);ro.observe($('#assemblyCardPreview'));cardPreview();handleHash();
})();
