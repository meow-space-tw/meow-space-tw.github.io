(function(root){
'use strict';
const A=root.MeowAssembly, E=.0001, STEP=.2;
const family=p=>A.parts[p.type].family, dim=p=>A.footprint(p.type,p.rot);
const flat=new Set(['base','shelf','step','connector']);
const ground=new Set(['base','mat','bed']);
function descendants(items,id){const set=new Set([id]);let changed=true;while(changed){changed=false;for(const p of items)if(set.has(p.parent)&&!set.has(p.id)){set.add(p.id);changed=true}}return set}
function mounts(p,q){
  if(family(p)==='base')return null;
  const a=dim(p),b=dim(q),f=family(q),g=family(p);
  if(f==='post'&&(['shelf','step'].includes(g)||(g==='post'&&a.w<=b.w+E)))return {center:true,x:q.x,z:q.z};
  if(!flat.has(f)||a.w>b.w+E||a.d>b.d+E)return null;
  return{x:q.x,z:q.z,minX:q.x-(b.w-a.w)/2,maxX:q.x+(b.w-a.w)/2,minZ:q.z-(b.d-a.d)/2,maxZ:q.z+(b.d-a.d)/2};
}
function inside(p){const a=dim(p);return Math.abs(p.x)+a.w/2<=A.GRID_X+E&&Math.abs(p.z)+a.d/2<=A.GRID_Z+E&&p.y>=-E&&p.y+a.h<=A.MAX_Y+E}
function overlap(p,q){const a=dim(p),b=dim(q);return Math.abs(p.x-q.x)<(a.w+b.w)/2-E&&Math.abs(p.z-q.z)<(a.d+b.d)/2-E&&p.y+a.h>q.y+E&&q.y+b.h>p.y+E}
function legalMount(p,rest){if(!p.parent)return ground.has(family(p))&&Math.abs(p.y)<E;const q=rest.find(n=>n.id===p.parent);if(!q||Math.abs(p.y-q.y-dim(q).h)>E)return false;const m=mounts(p,q);return !!m&&(m.center?Math.abs(p.x-q.x)<E&&Math.abs(p.z-q.z)<E:p.x>=m.minX-E&&p.x<=m.maxX+E&&p.z>=m.minZ-E&&p.z<=m.maxZ+E)}
function valid(items){const ids=new Set(items.map(p=>p.id));return ids.size===items.length&&items.every((p,i)=>inside(p)&&legalMount(p,items)&&!items.slice(i+1).some(q=>overlap(p,q)))}
function points(min,max,c,old){const s=new Set();for(const n of [min,max,c,old])if(Number.isFinite(n)&&n>=min-E&&n<=max+E)s.add(+n.toFixed(5));for(let n=Math.ceil((min-E)/STEP)*STEP;n<=max+E;n+=STEP)s.add(+n.toFixed(5));return Array.from(s)}
function candidates(items,p,rot=p.rot){
 const ids=descendants(items,p.id),rest=items.filter(q=>!ids.has(q.id)),group=items.filter(q=>ids.has(q.id));if(!group.length)group.push(p);
 const t=(rot-p.rot)*Math.PI/2,c=Math.round(Math.cos(t)),s=Math.round(Math.sin(t)),relative=group.map(q=>({...q,rx:(q.x-p.x)*c-(q.z-p.z)*s,rz:(q.x-p.x)*s+(q.z-p.z)*c,ry:q.y-p.y,rot:(q.rot+rot-p.rot+4)%4}));
 const rootP={...p,rot},a=dim(rootP),out=[];
 function add(x,z,y,parent){
   let cluster=relative.map(({rx,rz,ry,...q})=>({...q,x:x+rx,z:z+rz,y:y+ry,parent:q.id===p.id?parent:q.parent}));
   if(cluster.some(q=>!inside(q)||rest.some(r=>overlap(q,r))))return;
   out.push({x,z,y,rot,parent,cluster});
 }
 function plane(m,y,parent){for(const x of points(m.minX,m.maxX,m.x,p.x))for(const z of points(m.minZ,m.maxZ,m.z,p.z))add(x,z,y,parent)}
 if(ground.has(family(rootP))){plane({minX:-A.GRID_X+a.w/2,maxX:A.GRID_X-a.w/2,minZ:-A.GRID_Z+a.d/2,maxZ:A.GRID_Z-a.d/2,x:0,z:0},0,null)}
 if(family(rootP)!=='base')for(const q of rest){const m=mounts(rootP,q);if(!m)continue;const y=q.y+dim(q).h;if(m.center)add(m.x,m.z,y,q.id);else plane(m,y,q.id)}
 return out;
}
function apply(items,p,c){const ids=descendants(items,p.id),lookup=new Map(c.cluster.map(q=>[q.id,q]));const next=items.map(q=>ids.has(q.id)?lookup.get(q.id):q).filter(Boolean);return next.concat(c.cluster.filter(q=>!items.some(r=>r.id===q.id)))}
function bestNew(items,p,selected){
 let best=null,score=Infinity;
 for(const c of candidates(items,p)){
  const q=items.find(q=>q.id===c.parent),x=q?.x??0,z=q?.z??0;
  const prefer=q?.id===selected?-100:((family(p)==='shelf'||family(p)==='step')&&q&&family(q)==='post'?-30:0);
  const n=prefer+Math.hypot(c.x-x,c.z-z)+(c.y*.07);
  if(n<score){best=c;score=n}
 }
 return best
}
function repair(raw){
 const source=A.sanitize(raw).sort((a,b)=>a.y-b.y||a.id-b.id),items=[],skipped=[];
 for(const p of source){const cs=candidates(items,p);let best=null,score=Infinity;for(const c of cs){const n=Math.hypot(c.x-p.x,c.z-p.z,(c.y-p.y)*2)+(p.parent&&p.parent!==c.parent?10:0);if(n<score){score=n;best=c}}if(best)items.push(best.cluster[0]);else skipped.push(p)}
 return {items,skipped}
}
root.MeowPlacement={descendants,candidates,apply,bestNew,valid,repair,mounts,inside,overlap};
})(globalThis);
