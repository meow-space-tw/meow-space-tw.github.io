(function(root){
'use strict';
const A=root.MeowAssembly;
const group=(id,family,grade,tile,desc,category)=>({id,family,grade,tile,photo:'accessory-materials.jpg',desc,category,variants:Object.keys(A.sizes).map(s=>A.typeFor(family,s,grade))});
const groups=[
 group('base','base','shared',6,'固定尺寸原木底板；兩個系列皆使用。','replacement'),
 group('post-e','post','economy',0,'瓦楞紙抓面；統一外徑 14 cm，僅高度不同，可單獨替換。','replacement'),
 group('post-d','post','durable',1,'劍麻繩抓面；統一外徑 14 cm，僅高度不同。','replacement'),
 {...group('cubby-e','cubby','economy',4,'瓦楞紙箱方形艙，正面圓入口、側邊大小圓孔採光與通風。','replacement'),photo:'accessory-connections.jpg'},
 {...group('cubby-d','cubby','durable',5,'加固布面方形艙，大小圓孔方便觀察外面及採光。','replacement'),photo:'accessory-connections.jpg'},
 group('pad-e','pad','economy',4,'棉布表層，清爽日常使用。','replacement'),
 group('pad-d','pad','durable',5,'柔軟法蘭絨表層，增加休息時的舒適感。','replacement'),
 group('shelf','shelf','shared',7,'固定大小的原木休息平台。','replacement'),
 {...group('connector','connector','shared',11,'快拆插接與防脫鎖定的概念配件；接合規格待確認。','replacement'),photo:'accessory-connections.jpg'},
 group('step','step','shared',7,'增加階梯式的活動平台。','upgrade'),
 {...group('hammock','hammock','shared',0,'兩端短織帶與鎖扣固定在兩根抓柱之間，吊布可拆洗。','upgrade'),photo:'accessory-connections.jpg'},
 {...group('hammock-platform','hammockPlatform','shared',1,'柔軟吊布連接同高的休息平台，兩端採專用卡扣。','upgrade'),photo:'accessory-connections.jpg'},
 {...group('hammock-mesh','hammockMesh','shared',2,'透氣網布與短織帶，需兩根相容抓柱支撐。','upgrade'),photo:'accessory-connections.jpg'},
 {...group('bowl','bowl','shared',3,'透明碗置於兩柱中間，木質承托環搭配雙端防脫卡扣。','upgrade'),photo:'accessory-connections.jpg'},
 {...group('mat-e','mat','economy',0,'獨立使用的棉布睡墊，也可放在合適的底板上。','sleep'),photo:'accessory-sleep.jpg',cols:2,rows:2},
 {...group('mat-d','mat','durable',1,'柔軟法蘭絨面的獨立睡墊，適合喜歡溫暖觸感的貓咪。','sleep'),photo:'accessory-sleep.jpg',cols:2,rows:2},
 {...group('bed-e','bed','economy',2,'棉布低邊貓窩，供日常躺臥。','sleep'),photo:'accessory-sleep.jpg',cols:2,rows:2},
 {...group('bed-d','bed','durable',3,'珊瑚絨包覆柔軟窩邊，提供獨立休息角落。','sleep'),photo:'accessory-sleep.jpg',cols:2,rows:2}
];
// Original seasonal concept collections, independent soft furnishings.
const seasons=[
 {id:'spring-flax',name:'春日亞麻睡墊',theme:'春季',material:'亞麻混棉',dims:'45 × 35 × 3 cm',price:329,desc:'淡鼠尾草綠與自然麻布紋理，清爽的春日居家感。',tile:0,line:'season'},
 {id:'summer-cool',name:'夏日涼感睡墊',theme:'夏季',material:'涼感機能布',dims:'50 × 40 × 3 cm',price:449,desc:'冰霧藍輕薄睡墊，規劃可拆洗枕套；涼感機能待測。',tile:1,line:'season'},
 {id:'autumn-cotton',name:'秋日磨毛棉睡墊',theme:'秋季',material:'磨毛棉質斜紋布',dims:'45 × 35 × 4 cm',price:399,desc:'焦糖與燕麥暖色，兼顧換季的柔軟與透氣感。',tile:2,line:'season'},
 {id:'winter-fleece',name:'冬日珊瑚絨暖窩',theme:'冬季',material:'珊瑚絨',dims:'50 × 40 × 15 cm',price:599,desc:'奶油白毛絨窩邊，適合冬日窩著休息。',tile:3,line:'season'},
 {id:'new-year',name:'迎新流金睡墊',theme:'元旦迎新',material:'棉質布面',dims:'45 × 35 × 3 cm',price:349,desc:'奶油白與低調金色幾何，陪伴嶄新一年的日常。',tile:4,line:'festival'},
 {id:'lunar-new-year',name:'新春紅金貓墊',theme:'農曆新年',material:'棉質布面',dims:'45 × 45 × 4 cm',price:399,desc:'紅色及簡約金色吉祥紋樣，不使用垂墜裝飾。',tile:5,line:'festival'},
 {id:'sakura',name:'櫻花花瓣睡墊',theme:'櫻花季',material:'棉質布面',dims:'50 × 50 × 5 cm',price:449,desc:'霧粉花瓣外型，在春日居家角落增添柔和色彩。',tile:6,line:'festival'},
 {id:'beach',name:'海岸假期涼墊',theme:'暑假海灘',material:'涼感機能布',dims:'50 × 40 × 3 cm',price:449,desc:'藍白條紋與海浪意象，涼感機能待測。',tile:7,line:'festival'},
 {id:'zhongyuan',name:'平安微光睡墊',theme:'中元節',material:'棉麻布面',dims:'45 × 35 × 3 cm',price:399,desc:'以平安祝福為設計出發點，柔和燈影幾何紋樣。',tile:8,line:'festival'},
 {id:'qixi',name:'星夜相伴睡墊',theme:'七夕情人節',material:'棉質布面',dims:'45 × 35 × 3 cm',price:399,desc:'深藍與粉色星夜圖案，平整織紋點綴。',tile:9,line:'festival'},
 {id:'halloween',name:'南瓜小窩墊',theme:'萬聖節',material:'刷毛棉布',dims:'45 × 45 × 6 cm',price:449,desc:'焦橙南瓜造型厚墊，沒有鬆脫小配件。',tile:10,line:'festival'},
 {id:'christmas',name:'冬青聖誕暖墊',theme:'聖誕節',material:'柔軟法蘭絨',dims:'50 × 40 × 4 cm',price:449,desc:'深綠、米白與織入星紋，保留溫暖自然的居家風格。',tile:11,line:'festival'}
].map(p=>({...p,category:'seasonal',photo:'accessory-seasonal.jpg',compat:p.material+'・'+p.dims+'・限定企劃'}));
const skus={};
for(const [type,p] of Object.entries(A.parts))skus['sku-'+type]={name:p.name,price:p.price,compat:p.material+'・'+A.dimText(type)+(p.style!=='natural'?'・'+A.styles[p.style].name:''),dims:A.dimText(type),sizeName:p.sizeName,style:p.style,category:'variant'};
for(const p of seasons){
 skus[p.id]=p;const [w,d,h]=p.dims.split(' × ').map(x=>parseInt(x,10));p.variants=['s','m','l'].map((size,i)=>{const id='limited-'+p.id+'-'+size,delta=[-10,0,10][i],dims=(w+delta)+' × '+(d+delta)+' × '+h+' cm',price=p.price+[-80,0,100][i];skus[id]={...p,id,name:p.name+'（'+A.sizes[size]+'）',sizeName:A.sizes[size],dims,price,compat:p.material+'・'+dims+'・限定企劃'};return id})
}
// Theme cards use the shared SKU catalog. Photos are coordinated collection concept shots.
const themedProducts=[];
for(const p of seasons){
 p.kind='mat';
 for(const [kind,family,label,grade] of [['bed','bed','柔軟貓窩','durable'],['hammock','hammock','雙柱吊床','shared'],['post','post','劍麻繩抓柱','durable']]){
   const style=A.styles[p.id],variants=Object.keys(A.sizes).map(k=>'sku-'+A.styledType(A.typeFor(family,k,grade),p.id));
   const first=skus[variants[0]];
   themedProducts.push({...p,id:'theme-'+kind+'-'+p.id,kind,name:style.name+'・'+label,material:A.parts[variants[0].slice(4)].material,variants,price:first.price,style:p.id,photo:'accessory-themed.jpg',desc:kind==='post'?'主題配色劍麻抓面；統一外徑 14 cm，僅高度不同，木質端部採卡接設計。':kind==='hammock'?'節日配色／圖案的可拆吊布，雙端固定於抓柱。':'主題配色／圖案的低邊貓窩，可獨立使用。'});
 }
}
const seasonalProducts=[...seasons,...themedProducts];
const categories={
 replacement:{name:'基本替換配件',desc:'先選材質系列，再選配件尺寸；共用底板固定為原木。'},
 upgrade:{name:'功能升級配件',desc:'依原有空間需求加裝踏板、吊床等模組。'},
 sleep:{name:'睡墊與貓窩',desc:'可獨立使用的舒適休息配件，也能與合適平台搭配。'},
 seasonal:{name:'季節與節日限定',desc:'按主題選購睡墊、貓窩、吊床及劍麻繩抓柱。'}
};
root.MeowShop={groups,seasons,seasonalProducts,skus,categories};
})(globalThis);
