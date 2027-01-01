(function(root){
'use strict';
const A=root.MeowAssembly,E=.0001,STEP=.2;
const family=p=>A.parts[p.type].family,dim=p=>A.footprint(p.type,p.rot);
const flat=new Set(['base','shelf','step','connector']),ground=new Set(['base','mat','bed']);
const bridge=p=>A.bridgeFamilies.has(family(p));
function descendants(items,id){const set=new Set([id]);let changed=true;while(changed){changed=false;for(const p of items)if((set.has(p.parent)||set.has(p.parent2))&&!set.has(p.id)){set.add(p.id);changed=true}}return set}
function mounts(p,q){
 if(family(p)==='base'||bridge(p)||bridge(q))return null;
 const a=dim(p),b=dim(q),f=family(q),g=family(p);
 if(f==='post'&&(['shelf','step'].includes(g)||(g==='post'&&a.w<=b.w+E)))return {center:true,x:q.x,z:q.z};
 if(!flat.has(f)||a.w>b.w+E||a.d>b.d+E)return null;
 return{x:q.x,z:q.z,minX:q.x-(b.w-a.w)/2,maxX:q.x+(b.w-a.w)/2,minZ:q.z-(b.d-a.d)/2,maxZ:q.z+(b.d-a.d)/2};
}
function inside(p){const a=dim(p);return Math.abs(p.x)+a.w/2<=A.GRID_X+E&&Math.abs(p.z)+a.d/2<=A.GRID_Z+E&&p.y>=-E&&p.y+a.h<=A.MAX_Y+E}
function overlap(p,q){const a=dim(p),b=dim(q);return Math.abs(p.x-q.x)<(a.w+b.w)/2-E&&Math.abs(p.z-q.z)<(a.d+b.d)/2-E&&p.y+a.h>q.y+E&&q.y+b.h>p.y+E}
function pair(p,a,b){
 const f=family(p),need=f==='hammockPlatform'?['shelf','step']:['post'];
 if(!need.includes(family(a))||!need.includes(family(b))||a.id===b.id)return null;
 const d=dim(p),da=dim(a),db=dim(b),axis=p.rot%2?'z':'x',cross=axis==='x'?'z':'x',measure=axis==='x'?'w':'d';
 // Same-level mount points, not a support floating on or inside a column.
 const topA=a.y+da.h,topB=b.y+db.h;
 if(Math.abs(topA-topB)>E||Math.abs(a[cross]-b[cross])>E)return null;
 let lo=a[axis]<b[axis]?a:b,hi=lo===a?b:a;
 const low=lo[axis]+dim(lo)[measure]/2,high=hi[axis]-dim(hi)[measure]/2,gap=high-low,span=d[measure];
 // Short fixed-size strap/lock allowance; never stretch the actual furniture.
 if(gap<span-E||gap>span+(f==='bowl'?.20:.36)+E)return null;
 if(topA<d.h+E)return null;
 const sign=p.rot===2||p.rot===3?-1:1;
 return {x:axis==='x'?(low+high)/2:a.x,z:axis==='z'?(low+high)/2:a.z,y:topA-d.h,rot:p.rot,parent:sign>0?lo.id:hi.id,parent2:sign>0?hi.id:lo.id};
}
function legalMount(p,rest){
 if(bridge(p)){const a=rest.find(n=>n.id===p.parent),b=rest.find(n=>n.id===p.parent2);if(!a||!b)return false;const m=pair(p,a,b);return !!m&&Math.abs(p.x-m.x)<E&&Math.abs(p.z-m.z)<E&&Math.abs(p.y-m.y)<E&&p.parent===m.parent&&p.parent2===m.parent2}
 if(p.parent2)return false;
 if(!p.parent)return ground.has(family(p))&&Math.abs(p.y)<E;
 const q=rest.find(n=>n.id===p.parent);if(!q||Math.abs(p.y-q.y-dim(q).h)>E)return false;
 const m=mounts(p,q);return !!m&&(m.center?Math.abs(p.x-q.x)<E&&Math.abs(p.z-q.z)<E:p.x>=m.minX-E&&p.x<=m.maxX+E&&p.z>=m.minZ-E&&p.z<=m.maxZ+E)
}
function valid(items){const ids=new Set(items.map(p=>p.id));return ids.size===items.length&&items.every((p,i)=>inside(p)&&legalMount(p,items)&&!items.slice(i+1).some(q=>overlap(p,q)))}
function points(min,max,c,old){const s=new Set();for(const n of [min,max,c,old])if(Number.isFinite(n)&&n>=min-E&&n<=max+E)s.add(+n.toFixed(5));for(let n=Math.ceil((min-E)/STEP)*STEP;n<=max+E;n+=STEP)s.add(+n.toFixed(5));return Array.from(s)}
function candidates(items,p,rot=p.rot){
 const ids=descendants(items,p.id),rest=items.filter(q=>!ids.has(q.id)),group=items.filter(q=>ids.has(q.id));if(!group.length)group.push(p);
 // A bridge attached to a single moved support must first be removed/repositioned;
 // moving both supports together (e.g. whole base) preserves the attachment.
 if(group.some(q=>q.id!==p.id&&bridge(q)&&(!ids.has(q.parent)||!ids.has(q.parent2))))return [];
 const t=(rot-p.rot)*Math.PI/2,c=Math.round(Math.cos(t)),s=Math.round(Math.sin(t)),relative=group.map(q=>({...q,rx:(q.x-p.x)*c-(q.z-p.z)*s,rz:(q.x-p.x)*s+(q.z-p.z)*c,ry:q.y-p.y,rot:(q.rot+rot-p.rot+4)%4}));
 const rootP={...p,rot},a=dim(rootP),out=[];
 function add(x,z,y,parent,parent2=null){
   const cluster=relative.map(({rx,rz,ry,...q})=>({...q,x:x+rx,z:z+rz,y:y+ry,parent:q.id===p.id?parent:q.parent,parent2:q.id===p.id?parent2:q.parent2??null}));
   if(cluster.some(q=>!inside(q)||rest.some(r=>overlap(q,r))||!legalMount(q,[...rest,...cluster])))return;
   out.push({x,z,y,rot,parent,parent2,cluster});
 }
 function plane(m,y,parent){for(const x of points(m.minX,m.maxX,m.x,p.x))for(const z of points(m.minZ,m.maxZ,m.z,p.z))add(x,z,y,parent)}
 if(bridge(rootP)){for(let i=0;i<rest.length;i++)for(let j=i+1;j<rest.length;j++){const m=pair(rootP,rest[i],rest[j]);if(m)add(m.x,m.z,m.y,m.parent,m.parent2)}return out}
 if(ground.has(family(rootP))){plane({minX:-A.GRID_X+a.w/2,maxX:A.GRID_X-a.w/2,minZ:-A.GRID_Z+a.d/2,maxZ:A.GRID_Z-a.d/2,x:0,z:0},0,null)}
 if(family(rootP)!=='base')for(const q of rest){const m=mounts(rootP,q);if(!m)continue;const y=q.y+dim(q).h;if(m.center)add(m.x,m.z,y,q.id);else plane(m,y,q.id)}
 return out;
}
function apply(items,p,c){const ids=descendants(items,p.id),lookup=new Map(c.cluster.map(q=>[q.id,q]));const next=items.map(q=>ids.has(q.id)?lookup.get(q.id):q).filter(Boolean);return next.concat(c.cluster.filter(q=>!items.some(r=>r.id===q.id)))}
function bestNew(items,p,selected){
 let best=null,score=Infinity;
 const cs=bridge(p)?[...candidates(items,p,p.rot),...candidates(items,p,(p.rot+1)%4)]:candidates(items,p);
 for(const c of cs){
  const q=items.find(q=>q.id===c.parent),x=q?.x??0,z=q?.z??0;
  const prefer=(q?.id===selected||c.parent2===selected)?-100:((family(p)==='shelf'||family(p)==='step')&&q&&family(q)==='post'?-30:0);
  const n=prefer+Math.hypot(c.x-x,c.z-z)+(c.y*.07);
  if(n<score){best=c;score=n}
 }
 return best
}
function repair(raw){
 const source=A.sanitize(raw).sort((a,b)=>Number(bridge(a))-Number(bridge(b))||a.y-b.y||a.id-b.id),items=[],skipped=[];
 for(const p of source){const cs=(bridge(p)?[...candidates(items,p),...candidates(items,p,(p.rot+1)%4)]:candidates(items,p));let best=null,score=Infinity;for(const c of cs){const n=Math.hypot(c.x-p.x,c.z-p.z,(c.y-p.y)*2)+(p.parent&&p.parent!==c.parent?10:0)+(p.parent2&&p.parent2!==c.parent2?10:0);if(n<score){score=n;best=c}}if(best)items.push(best.cluster[0]);else skipped.push(p)}
 return {items,skipped}
}
function bridgeKit(items,type,startId){
 const f=A.parts[type]?.family;if(!A.bridgeFamilies.has(f))return null;
 const platform=f==='hammockPlatform',baseType='base-l',postType='post-m',shelfType='shelf-s',d=A.parts[type],base={id:startId,type:baseType,x:0,z:0,y:0,rot:0,parent:null,parent2:null};
 const cs=candidates(items,base).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
 const distance=d.w+(platform?A.parts[shelfType].w:A.parts[postType].w);
 for(const c of cs){
  const b=c.cluster[0],next=[b];let id=startId+1;const posts=[];
  for(const n of [-1,1]){const post={id:id++,type:postType,x:b.x+n*distance/2,z:b.z,y:b.y+A.parts[baseType].h,rot:0,parent:b.id,parent2:null};posts.push(post);next.push(post)}
  const supports=platform?posts.map(post=>({id:id++,type:shelfType,x:post.x,z:post.z,y:post.y+A.parts[postType].h,rot:0,parent:post.id,parent2:null})):posts;
  if(platform)next.push(...supports);
  const p={id:id++,type,x:b.x,z:b.z,y:0,rot:0,parent:null,parent2:null},m=pair(p,...supports);if(!m)continue;next.push({...p,...m});
  if(items.length+next.length<=A.LIMIT&&valid([...items,...next]))return {items:next,selected:id-1,price:A.total(next)};
 }
 return null;
}
root.MeowPlacement={bridgeKit,descendants,candidates,apply,bestNew,valid,repair,mounts,inside,overlap,pair};
})(globalThis);
