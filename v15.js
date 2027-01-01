'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const money=n=>'NT$ '+n.toLocaleString('zh-TW');
const plans={basic:{name:'基本套組',price:1199,photo:'basic.jpg'},deluxe:{name:'豪華套組',price:2499,photo:'deluxe.jpg'}};
const modules=[{id:'step',name:'擴充踏板',desc:'增加一處階梯式跳躍空間',price:399},{id:'post',name:'替換耐磨抓柱',desc:'更換一根既有抓柱（不增加高度）',price:399},{id:'cubby',name:'加裝休息艙',desc:'增加一處躲藏、休憩的空間',price:699},{id:'hammock',name:'舒適吊床',desc:'雙端固定於相容抓柱／平台之間',price:499}];
const catalog={
 connector:{name:'連接配件組',price:199,category:'replacement',position:'100% 100%',desc:'用於配件更換與組裝',compat:'基本／豪華・規格待確認'},
 pad:{name:'替換休息軟墊',price:249,category:'replacement',position:'100% 47%',desc:'更換磨損或需清潔的軟墊',compat:'基本／豪華・依平台尺寸'},
 shelf:{name:'原木替換踏板',price:299,category:'replacement',position:'0% 100%',desc:'替換原有休息平台',compat:'基本／豪華・規格待確認'},
 post:{name:'替換耐磨抓柱',price:399,category:'replacement',position:'0% 0%',desc:'磨損時更換整根抓柱',compat:'基本／豪華・依柱徑高度'},
 step:{name:'擴充踏板',price:399,category:'upgrade',position:'0% 100%',desc:'增加不同高度的活動平台',compat:'基本／豪華・配置待確認'},
 hammock:{name:'舒適吊床',price:499,category:'upgrade',position:'100% 0%',desc:'可規劃獨立休息位置',compat:'基本／豪華・需確認支撐'},
 cubby:{name:'木質休息艙',price:699,category:'upgrade',position:'0% 0%',desc:'打造安靜的躲藏空間',compat:'基本／豪華・配置待確認'},
 bowl:{name:'透明太空艙',price:799,category:'upgrade',position:'100% 100%',desc:'透明碗型休息模組',compat:'豪華／擴充配置・待確認'},
 spring:{name:'春日花朵軟墊',price:329,category:'seasonal',position:'0% 100%',desc:'柔和花朵造型，春季企劃',compat:'依平台尺寸・季節企劃'},
 summer:{name:'夏日輕薄睡墊',price:349,category:'seasonal',position:'100% 100%',desc:'輕薄可替換的夏日軟墊',compat:'依平台尺寸・季節企劃'},
 autumn:{name:'秋季南瓜靠墊',price:399,category:'seasonal',position:'60% 43%',desc:'秋季暖調造型配件',compat:'獨立擺放・季節企劃'},
 winter:{name:'冬日毛絨暖墊',price:399,category:'seasonal',position:'100% 28%',desc:'柔軟毛絨材質的冬日企劃',compat:'依平台尺寸・季節企劃'}
};
Object.assign(catalog,MeowShop.skus);
const categories=MeowShop.categories;
let plan='basic', selected=new Set(), category='replacement', shopGrade='economy', seasonCollection='season', seasonTheme='all', seasonKind='mat';
const cart=$('#cartDialog'),inquiry=$('#inquiryDialog'),configDialog=$('#configDialog'); let configOpener=null,returnToConfig=false; let previewing=false,cartLines=[];
const clamp=n=>Math.max(1,Math.min(99,parseInt(n,10)||1));
function cleanLine(x){if(!x||typeof x!=='object')return null;if(x.kind==='config'&&plans[x.plan]){let opts=modules.filter(m=>Array.isArray(x.options)&&x.options.includes(m.id)).map(m=>m.id);return {kind:'config',plan:x.plan,options:opts,qty:clamp(x.qty)}}if(x.kind==='custom'){const layout=MeowAssembly.sanitize(x.layout);return layout.length?{kind:'custom',layout,qty:clamp(x.qty)}:null}if(x.kind==='part'&&catalog[x.product])return {kind:'part',product:x.product,qty:clamp(x.qty)};return null}
function itemInfo(x){if(x.kind==='custom')return {name:'自由組裝・我的設計',price:MeowAssembly.total(x.layout),detail:MeowAssembly.detail(x.layout),key:'custom:'+MeowAssembly.designKey(x.layout)};if(x.kind==='part'){const p=catalog[x.product];return {name:p.name,price:p.price,detail:p.compat,key:'part:'+x.product}}const p=plans[x.plan],mods=modules.filter(m=>x.options.includes(m.id));return {name:p.name,price:p.price+mods.reduce((s,m)=>s+m.price,0),detail:mods.length?mods.map(m=>m.name).join('、'):'原始套組',key:'config:'+x.plan+':'+mods.map(m=>m.id).join(',')}}
try{const stored=localStorage.getItem('meow_cart_v15');if(stored){let data=JSON.parse(stored);if(Array.isArray(data))cartLines=data.map(cleanLine).filter(Boolean)}else{const old=Math.max(0,Math.min(99,parseInt(localStorage.getItem('meow_cart')||0,10)||0));if(old)cartLines=[{kind:'config',plan:'basic',options:[],qty:old}]}}catch(e){}
const totalCart=()=>cartLines.reduce((s,x)=>s+itemInfo(x).price*x.qty,0);
let toastTimer;function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2800)}
function updateCart(){previewing=false;try{localStorage.setItem('meow_cart_v15',JSON.stringify(cartLines));localStorage.removeItem('meow_cart')}catch(e){}$('#cartCount').textContent=cartLines.reduce((n,x)=>n+x.qty,0);$('#cartContent').innerHTML=cartLines.length?cartLines.map((x,i)=>{let a=itemInfo(x);return `<div class="cart-line"><div><strong>${a.name}</strong><small>${a.detail}</small>${x.kind==='custom'?`<button type="button" class="cart-design-link" data-restore-assembly="${i}">載入這份設計</button>`:''}<small>${money(a.price)} / 件</small><button class="remove-line" data-remove="${i}" type="button">移除</button></div><div class="qty"><button type="button" data-cart-index="${i}" data-qty="-1" aria-label="減少${a.name}數量">−</button><strong>${x.qty}</strong><button type="button" data-cart-index="${i}" data-qty="1" aria-label="增加${a.name}數量">＋</button></div><strong>${money(a.price*x.qty)}</strong></div>`}).join('')+`<div class="total"><span>商品小計</span><span>${money(totalCart())}</span></div>`:'<p style="padding:15px 0;color:#71645c">購物車目前是空的。</p>';$('#previewOrder').disabled=!cartLines.length;$('#previewOrder').style.opacity=cartLines.length?1:.45;$('#previewOrder').textContent='查看選購摘要';}
function addCart(item){const safe=cleanLine(item);if(!safe)return;const info=itemInfo(safe);const found=cartLines.find(x=>itemInfo(x).key===info.key);if(found)found.qty=Math.min(99,found.qty+safe.qty);else cartLines.push(safe);updateCart();toast('已加入購物車：'+info.name)}
$('#cartButton').onclick=()=>{updateCart();cart.showModal()};$('#previewOrder').onclick=()=>{if(previewing){cart.close();toast('已完成選購流程展示');updateCart();return}if(!cartLines.length)return;previewing=true;$('#cartContent').innerHTML='<div class="notice cart-order-summary" role="status"><strong>選購摘要</strong>'+cartLines.map(x=>{const a=itemInfo(x);return `<div><strong>${a.name} × ${x.qty}</strong><small>${a.detail}</small><span>${money(a.price*x.qty)}</span></div>`}).join('')+`<p><strong>商品小計：${money(totalCart())}</strong>運費、付款及正式訂單服務尚未設定。</p></div>`;$('#previewOrder').textContent='完成（展示）'};
function renderConfig(){const p=plans[plan];$('input[name="plan"][value="'+plan+'"]').checked=true;$('#configPhoto').src=p.photo;$('#configPhoto').alt=p.name+'居家商品概念照';$('#previewName').textContent=p.name;$('#configDescription').textContent=plan==='basic'?'底座、抓柱、休息平台及連接配件，適合小坪數單貓家庭。':'多層平台、抓柱與休憩艙的擴充配置，適合需要更多活動空間的家庭。';$('#configTotal').textContent=money(p.price+modules.reduce((s,m)=>s+(selected.has(m.id)?m.price:0),0));$('#previewChips').innerHTML='<span>'+p.name+'</span>'+modules.filter(m=>selected.has(m.id)).map(m=>'<span>＋ '+m.name+'</span>').join('');$$('[data-module]').forEach(el=>el.checked=selected.has(el.dataset.module));drawPreview();}
$('#configOptions').innerHTML=modules.map(m=>`<label class="config-option"><input type="checkbox" data-module="${m.id}"><span><strong>${m.name}</strong><small>${m.desc}</small></span><span class="opt-price">+ ${money(m.price)}</span></label>`).join('');
$$('input[name="plan"]').forEach(el=>el.addEventListener('change',()=>{plan=el.value;renderConfig()}));$('#configOptions').addEventListener('change',e=>{if(e.target.matches('[data-module]')){e.target.checked?selected.add(e.target.dataset.module):selected.delete(e.target.dataset.module);renderConfig()}});$('#resetConfig').onclick=()=>{selected.clear();renderConfig()};$('#addConfig').onclick=()=>{addCart({kind:'config',plan,options:[...selected],qty:1});configDialog.close()};
function imageStyle(p){
 if(Number.isInteger(p.tile)){const cols=p.cols||4,rows=p.rows||3;return 'background-image:url('+p.photo+');background-size:'+cols*100+'% '+rows*100+'%;background-position:'+(p.tile%cols)*100/(cols-1)+'% '+Math.floor(p.tile/cols)*100/(rows-1)+'%'}
 return 'background-image:url('+p.photo+');background-position:'+(p.position||'50% 50%')+';background-size:230% auto'
}
function variantCard(g){
 const A=MeowAssembly,p=A.parts[g.variants[0]],title=A.families[g.family].name,grade=A.grades[g.grade],styles=A.styleOptions(p.type);
 const choices=styles.length>1?'<label class="shop-size-label">顏色／主題<select data-shop-style="'+g.id+'" aria-label="'+title+'顏色或主題">'+styles.map(k=>'<option value="'+k+'">'+A.styles[k].name+'</option>').join('')+'</select></label><span class="style-preview" data-style-preview="'+g.id+'" hidden></span>':'';
 return '<article class="accessory-card" data-shop-card="'+g.id+'" ><div class="accessory-pic catalog-photo" role="img" aria-label="'+grade+' '+title+'商品概念圖" style="'+imageStyle(g)+'"></div><div class="accessory-info"><span class="shop-grade-label">'+grade+' · '+p.material+'</span><h4>'+title+'</h4><p>'+g.desc+'</p>'+choices+'<label class="shop-size-label">固定尺寸<select data-shop-size="'+g.id+'" aria-label="'+grade+' '+title+'尺寸">'+g.variants.map(t=>{const v=MeowAssembly.parts[t];return '<option value="sku-'+t+'">'+v.sizeName+'款｜'+MeowAssembly.dimText(t)+'</option>'}).join('')+'</select></label><span class="compat" data-shop-spec="'+g.id+'">'+p.material+' · '+MeowAssembly.dimText(p.type)+'</span><div class="price" data-shop-price="'+g.id+'">'+money(p.price)+'</div><div class="accessory-buy"><select aria-label="'+title+'數量" data-quantity="'+g.id+'">'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select><button type="button" class="btn small" data-part="'+g.id+'">加入購物車</button></div></div></article>'
}
function limitedCard(p){
 const v=catalog[p.variants[0]],style=MeowAssembly.styles[p.style],swatch=style?'<span class="style-preview"><i style="background:rgb('+style.rgb.join(',')+')"></i><i style="background:rgb('+style.accent.join(',')+')"></i>'+style.name+' · 搭配示意｜單件販售</span>':'';
 return '<article class="accessory-card"><div class="accessory-pic catalog-photo" role="img" aria-label="'+p.name+'概念照片" style="'+imageStyle(p)+'"></div><div class="accessory-info"><span class="shop-grade-label">'+p.theme+'限定 · '+p.material+'</span><h4>'+p.name+'</h4><p>'+p.desc+'</p>'+swatch+'<label class="shop-size-label">固定尺寸<select data-shop-size="'+p.id+'" aria-label="'+p.name+'尺寸">'+p.variants.map(id=>{const k=catalog[id];return '<option value="'+id+'">'+k.sizeName+'款｜'+k.dims+'</option>'}).join('')+'</select></label><span class="compat" data-shop-spec="'+p.id+'">'+v.compat+'</span><div class="price" data-shop-price="'+p.id+'">'+money(v.price)+'</div><div class="accessory-buy"><select aria-label="'+p.name+'數量" data-quantity="'+p.id+'">'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select><button type="button" class="btn small" data-part="'+p.id+'">加入購物車</button></div></div></article>'
}
function selectCategory(next){
 if(!categories[next])return;category=next;
 $$('[data-category]').forEach(b=>{const active=b.dataset.category===category;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 const c=categories[category];$('#categoryTitle').textContent=c.name;$('#categoryDesc').textContent=c.desc;
 const filters=$('#shopFilters'),grid=$('#accessoryGrid');
 if(category==='replacement'){
  filters.hidden=false;filters.innerHTML='<div class="material-series" role="group" aria-label="材質系列"><button type="button" data-shop-grade="economy" aria-pressed="'+(shopGrade==='economy')+'"><strong>經濟款</strong><small>瓦楞紙抓柱・圓孔紙箱艙・棉布</small></button><button type="button" data-shop-grade="durable" aria-pressed="'+(shopGrade==='durable')+'"><strong>耐用款</strong><small>劍麻繩抓柱・圓孔布面艙・法蘭絨</small></button></div><p class="shop-help">兩系列共用原木底板；結構零件優先以插接、防脫鎖扣設計。實際接頭、相容性、承重及紙箱抓面芯件待確認。</p>';
  const list=MeowShop.groups.filter(p=>p.category===category&&[shopGrade,'shared'].includes(p.grade));
  // Start with the material-specific items, followed by shared structural parts.
  list.sort((a,b)=>(a.grade==='shared')-(b.grade==='shared'));
  grid.innerHTML=list.map(variantCard).join('');
 }else if(category==='seasonal'){
  const list=MeowShop.seasonalProducts.filter(p=>p.line===seasonCollection&&p.kind===seasonKind),themes=[...new Set(list.map(p=>p.theme))];
  filters.hidden=false;filters.innerHTML='<div class="season-filter"><div class="shop-tabs" role="group" aria-label="限定系列"><button type="button" data-season-collection="season" aria-pressed="'+(seasonCollection==='season')+'">四季系列</button><button type="button" data-season-collection="festival" aria-pressed="'+(seasonCollection==='festival')+'">節日限定</button></div><label>主題 <select id="seasonTheme"><option value="all">全部'+(seasonCollection==='season'?'季節':'節日')+'</option>'+themes.map(t=>'<option'+(seasonTheme===t?' selected':'')+'>'+t+'</option>').join('')+'</select></label><label>商品 <select id="seasonKind">'+[['mat','睡墊／軟裝'],['bed','貓窩'],['hammock','吊床'],['post','貓抓柱']].map(([k,n])=>'<option value="'+k+'"'+(seasonKind===k?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div>';
  grid.innerHTML=list.filter(p=>seasonTheme==='all'||p.theme===seasonTheme).map(limitedCard).join('');if(seasonKind!=='mat')filters.innerHTML+='<p class="shop-help">系列照片包含搭配展示，價格為所選單件，不含其他配件。抓柱底板仍為木質。圖案與材質為概念示意。</p>';
 }else{filters.hidden=true;filters.innerHTML='';grid.innerHTML=MeowShop.groups.filter(p=>p.category===category).map(variantCard).join('')}
}
document.addEventListener('change',e=>{
 const t=e.target;if(t.matches('[data-shop-size]')){const card=t.dataset.shopSize,p=catalog[t.value];if(p){$('[data-shop-price="'+card+'"]').textContent=money(p.price);$('[data-shop-spec="'+card+'"]').textContent=p.compat}}
 if(t.matches('[data-shop-style]')){
  const id=t.dataset.shopStyle,g=MeowShop.groups.find(k=>k.id===id),size=$('[data-shop-size="'+id+'"]'),idx=size.selectedIndex,style=MeowAssembly.styles[t.value],preview=$('[data-style-preview="'+id+'"]');
  size.innerHTML=g.variants.map(base=>{const type=MeowAssembly.styledType(base,t.value),v=MeowAssembly.parts[type];return '<option value="sku-'+type+'">'+v.sizeName+'款｜'+MeowAssembly.dimText(type)+'</option>'}).join('');size.selectedIndex=idx;
  const photo=$('[data-shop-card="'+id+'"] .catalog-photo'),theme=MeowShop.seasons.find(p=>p.id===t.value),colorIndex=['cream','rose','sage','slate'].indexOf(t.value),row=g.family==='mat'||g.family==='pad'?0:g.family==='bed'?1:g.family==='hammock'?2:-1;
  if(theme&&['post','bed','hammock','hammockPlatform','hammockMesh'].includes(g.family)){photo.setAttribute('style',imageStyle({photo:'accessory-themed.jpg',tile:theme.tile}));photo.setAttribute('aria-label',theme.theme+'系列搭配示意')}
  else if(theme&&['mat','pad'].includes(g.family)){photo.setAttribute('style',imageStyle(theme));photo.setAttribute('aria-label',theme.theme+'睡墊主題概念圖')}
  else if(colorIndex>=0&&row>=0){photo.setAttribute('style',imageStyle({photo:'accessory-colors.jpg',tile:row*4+colorIndex}));photo.setAttribute('aria-label',style.name+'商品配色示意')}
  else {photo.setAttribute('style',imageStyle(g));photo.setAttribute('aria-label',MeowAssembly.families[g.family].name+'商品概念圖')}
  const p=catalog[size.value];$('[data-shop-price="'+id+'"]').textContent=money(p.price);$('[data-shop-spec="'+id+'"]').textContent=p.compat;
  preview.hidden=!style.rgb;preview.innerHTML=style.rgb?'<i style="background:rgb('+style.rgb.join(',')+')"></i>'+(style.accent?'<i style="background:rgb('+style.accent.join(',')+')"></i>':'')+style.name+' · 配色示意':'';
 }
 if(t.id==='seasonKind'){seasonKind=t.value;selectCategory('seasonal')}
 if(t.id==='seasonTheme'){seasonTheme=t.value;selectCategory('seasonal')}
});
document.addEventListener('click',e=>{
 const g=e.target.closest('[data-shop-grade]'),c=e.target.closest('[data-season-collection]');
 if(g){shopGrade=g.dataset.shopGrade;selectCategory('replacement')}
 if(c){seasonCollection=c.dataset.seasonCollection;seasonTheme='all';selectCategory('seasonal')}
});
document.addEventListener('click',e=>{const config=e.target.closest('[data-config]'),part=e.target.closest('[data-part]'),cat=e.target.closest('[data-category]'),season=e.target.closest('[data-show-seasonal]'),close=e.target.closest('[data-close]'),change=e.target.closest('[data-cart-index]'),remove=e.target.closest('[data-remove]'),ask=e.target.closest('[data-inquiry]');if(config){e.preventDefault();openConfig(config.dataset.config,config)}const configOpen=e.target.closest('[data-config-open]');if(configOpen){e.preventDefault();openConfig(null,configOpen)}if(cat)selectCategory(cat.dataset.category);if(season){selectCategory('seasonal');$('#categoryTitle').scrollIntoView({behavior:'smooth',block:'start'})}if(part){const id=part.dataset.part,variant=$('[data-shop-size="'+id+'"]');addCart({kind:'part',product:variant?variant.value:id,qty:Number($('[data-quantity="'+id+'"]').value)})}if(close)close.closest('dialog').close();if(change){const i=Number(change.dataset.cartIndex);if(cartLines[i]){cartLines[i].qty=Math.min(99,cartLines[i].qty+Number(change.dataset.qty));if(cartLines[i].qty<=0)cartLines.splice(i,1);updateCart()}}if(remove){cartLines.splice(Number(remove.dataset.remove),1);updateCart()}if(ask){if(configDialog.open){returnToConfig=true;configDialog.close()}$('#needs').value=ask.dataset.inquiry;showInquiryFields();inquiry.showModal()}});
function showInquiryFields(){$('#inquiryFields').hidden=false;$('#inquiryResult').hidden=true;$('#copyStatus').textContent='';inquiry.scrollTop=0}
let summaryText='';$('#inquiryForm').onsubmit=e=>{e.preventDefault();const needs=$('#needs').value,cats=$('#cats').value,space=$('#space').value.trim()||'未填寫';$('#summaryNeeds').textContent=needs;$('#summaryCats').textContent=cats;$('#summarySpace').textContent=space;summaryText=['Meow Space 選購諮詢摘要','選購方案：'+needs,'貓咪數量：'+cats,'空間需求：'+space].join('\n');$('#inquiryFields').hidden=true;$('#inquiryResult').hidden=false;$('#copyStatus').textContent='';inquiry.scrollTop=0;$('#inquiryResult').focus({preventScroll:true})};$('#editInquiry').onclick=()=>{showInquiryFields();$('#needs').focus({preventScroll:true})};$('#copyInquiry').onclick=async()=>{try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(summaryText);$('#copyStatus').textContent='已複製諮詢摘要。'}catch(e){$('#copyStatus').textContent='瀏覽器無法自動複製，請選取上方文字手動複製。'}};
$('#menuToggle').onclick=()=>{const open=$('#links').classList.toggle('open');$('#menuToggle').setAttribute('aria-expanded',String(open))};$$('#links a').forEach(a=>a.addEventListener('click',()=>{$('#links').classList.remove('open');$('#menuToggle').setAttribute('aria-expanded','false')}));

// Original ray-traced 3D previews: 16 tiles per plan, all using the same geometry,
// camera angle and studio lighting. No reliance on live image generation or WebGL.
const previewImages={};
for(const key of ['basic','deluxe']){
  const im=new Image();previewImages[key]=im;
  im.onload=()=>{if(plan===key)drawPreview()};
  im.onerror=()=>{if(plan===key)drawPreview()};
  im.src='preview-'+key+'.jpg';
}
function drawPreview(){
  const canvas=$('#configCanvas'),c=canvas.getContext('2d'),w=640,h=464;
  const active=modules.filter(m=>selected.has(m.id));
  const mask=modules.reduce((bits,m,i)=>bits|(selected.has(m.id)?1<<i:0),0);
  const im=previewImages[plan];
  c.clearRect(0,0,w,h);
  if(im&&im.complete&&im.naturalWidth===2560&&im.naturalHeight===1856){
    c.drawImage(im,(mask%4)*w,Math.floor(mask/4)*h,w,h,0,0,w,h);
  }else{
    c.fillStyle='#f1ece2';c.fillRect(0,0,w,h);c.fillStyle='#71645c';c.font='600 20px "Microsoft JhengHei",sans-serif';c.textAlign='center';
    c.fillText(im&&im.complete?'配置圖暫時無法載入':'正在載入 3D 配置圖…',w/2,h/2);c.textAlign='start';
  }
  canvas.setAttribute('aria-label',plans[plan].name+'3D 配置概念示意'+(active.length?'，已選 '+active.map(m=>m.name).join('、'):'，無加購配件'));
}

// One shared configuration dialog: product cards and navigation open it in place.
function openConfig(next,opener=null){
  if(next&&plans[next]){plan=next;selected.clear()}
  if(opener)configOpener=opener;
  renderConfig();
  if(!configDialog.open){configDialog.showModal();$('#configDialogBody').scrollTop=0;$('#configControls').scrollTop=0;configDialog.querySelector('.config-close').focus({preventScroll:true})}
}
configDialog.addEventListener('close',()=>{
  if(returnToConfig)return;
  if(location.hash==='#configure')history.replaceState(null,'',location.pathname+location.search+'#products');
  if(configOpener&&configOpener.getClientRects().length)configOpener.focus({preventScroll:true});
});
configDialog.addEventListener('click',e=>{if(e.target===configDialog)configDialog.close()});
inquiry.addEventListener('close',()=>{if(returnToConfig){returnToConfig=false;openConfig(null);$('.config-help').focus({preventScroll:true})}});
$('#jumpConfigPreview').onclick=()=>$('#configDialogBody').scrollTo({top:0,behavior:'smooth'});
function handleConfigLink(){if(location.hash==='#configure')openConfig(null)}
window.addEventListener('hashchange',handleConfigLink);

selectCategory('replacement');renderConfig();updateCart();handleConfigLink();
