// Deterministic drawing instructions. Aseprite owns the editable cels and exports.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const ids=['brand-tree','producers','catalog','account','login','register','logout','recover','password','refresh','connection','add-product','edit','save','upload','move-up','remove-image','remove-product','review','administration','confirm-state','approve','reject','suspend','hide','previous','next','view'];
const labels=['Inicio','Explorar productores','Catálogo','Mi cuenta','Iniciar sesión','Crear cuenta','Cerrar sesión','Recuperar acceso','Nueva contraseña','Actualizar','Comprobar conexión','Nuevo producto','Editar','Guardar','Subir archivo','Reordenar imagen','Quitar imagen','Dar de baja','Revisar productor','Administración','Confirmar estado','Aprobar','Rechazar','Suspender','Ocultar','Anterior','Siguiente','Ver detalle'];
const asyncIds=new Set(['login','register','logout','recover','password','refresh','connection','save','upload','remove-product','confirm-state','approve','reject','suspend','hide']);
const palette={o:'#16392C',k:'#102C2B',d:'#28573C',g:'#518349',l:'#88AC60',h:'#C4D58B',t:'#51362F',b:'#8F6042',a:'#BA8955',y:'#D4AC65',w:'#FFF5DB',r:'#AE5545',v:'#D9E5BF'};
function canvas(){const a=Array.from({length:32},()=>Array(32).fill('.'));return{a,p(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<32&&y>=0&&y<32)a[y][x]=c;},rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.p(x+i,y+j,c);},line(x,y,u,v,c,w=1){const n=Math.max(Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=n;i++)this.rect(Math.round(x+(u-x)*(n?i/n:0)),Math.round(y+(v-y)*(n?i/n:0)),w,w,c);},ell(cx,cy,rx,ry,c){for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if(x*x/(rx*rx)+y*y/(ry*ry)<=1)this.p(cx+x,cy+y,c);},poly(ps,c){for(let y=Math.min(...ps.map(p=>p[1]));y<=Math.max(...ps.map(p=>p[1]));y++){const xs=[];for(let i=0,j=ps.length-1;i<ps.length;j=i++){const[x,v]=ps[i],[u,t]=ps[j];if((v>y)!=(t>y))xs.push(x+(y-v)*(u-x)/(t-v));}xs.sort((a,b)=>a-b);for(let i=0;i<xs.length;i+=2)for(let x=Math.ceil(xs[i]);x<=Math.floor(xs[i+1]);x++)this.p(x,y,c);}},rows(){return a.map(r=>r.join(''));}}}
function box(c,x=5,y=15){c.rect(x,y,22,13,'o');c.rect(x+2,y+2,18,9,'b');c.rect(x+3,y+2,16,2,'a');c.line(x+2,y+7,x+19,y+7,'t');c.rect(x+5,y+2,2,9,'t');c.rect(x+15,y+2,2,9,'t');c.line(x+2,y+10,x+18,y+10,'a');}
function leaf(c,x,y,dir=1,size=1){c.poly([[x,y],[x+dir*2,y-5*size],[x+dir*7*size,y-6*size],[x+dir*6*size,y-1],[x+dir*3,y+1]],'o');c.poly([[x+dir,y-1],[x+dir*3,y-4*size],[x+dir*6*size,y-5*size],[x+dir*4,y-1]],'g');c.line(x+dir*2,y-2,x+dir*5,y-4*size,'l');c.p(x+dir*4,y-4*size,'h');}
function sprout(c,x,y,phase=0){c.line(x,y,x,y-10,'o',2);leaf(c,x,y-5,-1);leaf(c,x+1,y-9-phase,1);c.p(x,y-2,'g');}
function sign(c,x,y,type,color='y'){if(type==='minus'||type==='plus')c.rect(x-3,y-1,7,2,color);if(type==='plus')c.rect(x-1,y-3,2,7,color);if(type==='check'){c.line(x-3,y,x-1,y+2,color,2);c.line(x-1,y+2,x+3,y-3,color,2);}if(type==='x'){c.line(x-3,y-3,x+3,y+3,color,2);c.line(x+3,y-3,x-3,y+3,color,2);}if(type==='pause'){c.rect(x-3,y-3,2,7,color);c.rect(x+1,y-3,2,7,color);}}
function shield(c){c.poly([[6,7],[16,3],[26,7],[25,20],[21,26],[16,29],[10,25],[7,19]],'o');c.poly([[8,9],[16,6],[24,9],[23,19],[19,24],[16,26],[12,23],[9,18]],'d');c.line(9,10,15,7,'l');c.line(9,11,10,18,'g');}
function picture(c,x=5,y=8){c.rect(x,y,22,18,'o');c.rect(x+2,y+2,18,14,'w');c.poly([[x+2,y+14],[x+8,y+7],[x+13,y+12],[x+16,y+8],[x+19,y+14]],'g');c.line(x+3,y+14,x+10,y+14,'l');c.rect(x+15,y+3,3,3,'y');}
function arrow(c,x,y,dir='up',col='y'){if(dir==='up'){c.line(x,y+4,x,y-4,col,2);c.line(x,y-4,x-4,y,col,2);c.line(x,y-4,x+4,y,col,2);}else{const d=dir==='left'?-1:1;c.line(x-d*5,y,x+d*4,y,col,3);c.line(x+d*4,y,x,y-4,col,2);c.line(x+d*4,y+1,x,y+5,col,2);}}
function glass(c,x=14,y=13,phase=0){x+=phase;c.ell(x,y,8,8,'o');c.ell(x,y,6,6,'w');c.ell(x,y,4,4,'l');c.line(x-3,y-3,x,y-4,'w');c.line(x+5,y+6,x+11,y+12,'o',4);c.line(x+6,y+6,x+10,y+10,'a',2);}
function door(c,shift=0){c.rect(5,4,17,25,'o');c.rect(7,6,13,21,'t');c.poly([[8,7],[18-shift,9],[18-shift,26],[8,27]],'b');c.line(9,8,16-shift,10,'a');c.rect(15-shift,17,2,2,'y');c.line(4,28,24,28,'o',2);}
function stamp(c,p=0){c.rect(12,5+p,8,6,'o');c.rect(14,6+p,4,5,'b');c.line(14,6+p,16,6+p,'a');c.poly([[11,11+p],[20,11+p],[23,15+p],[23,18+p],[8,18+p],[8,15+p]],'o');c.rect(10,15+p,11,2,'y');}
function draw(id,frame){const ls=[canvas(),canvas(),canvas()],[b,l,e]=ls;const interacting=frame>=2&&frame<=7;const phase=interacting?[0,1,2,2,1,0][frame-2]:0;const pending=frame>=8&&frame<=11;const success=frame===12;const failure=frame===13;
 switch(id){
 case 'brand-tree':{b.poly([[11,29],[14,24],[14,19],[11,15],[15,16],[17,13],[18,15],[17,22],[18,26],[23,29],[18,28],[16,26],[13,29]],'t');b.line(14,25,12,28,'a');b.line(15,20,15,25,'b');for(const[x,y,rx,ry]of[[9,15,6,6],[12,9,6,5],[20,9,7,6],[24,16,5,6],[16,16,8,7]]){const dx=x>17?Math.min(phase,1):0;l.ell(x+dx,y,rx,ry,'o');l.ell(x+dx-1,y-1,rx-1,ry-1,'d');l.ell(x+dx-2,y-2,Math.max(1,rx-2),Math.max(1,ry-2),'g');l.line(x-3+dx,y-3,x+dx,y-4,'l');l.p(x-1+dx,y-3,'h');}break;}
 case 'producers':b.line(4,25,27,25,'t',2);b.line(6,29,25,29,'b');b.line(7,22,24,22,'a');sprout(l,10,23,phase>1?1:0);sprout(l,22,23,phase===1?1:0);break;
 case 'catalog':box(b);leaf(l,13,14,-1);leaf(l,18,12-phase,1);break;
 case 'account':b.ell(15,11,6,7,'o');b.ell(15,10,4,5,'b');b.line(12,7,15,6,'a');b.poly([[5,27],[6,22],[11,18],[19,18],[25,22],[26,28]],'o');b.poly([[8,25],[10,21],[15,20],[22,23],[23,26]],'d');leaf(l,23,22-phase,1,.8);break;
 case 'login':door(b,phase);arrow(l,24,18,'right','l');break;
 case 'logout':door(b);arrow(l,22+Math.min(phase,1),18,'right','y');break;
 case 'register':b.ell(13,27,10,2,'t');sprout(l,13,26,phase);sign(e,25,8,'plus',phase>1?'h':'y');break;
 case 'recover':b.rect(4,10,24,17,'o');b.rect(6,12,20,13,'a');b.poly([[6,12],[16,21],[25,12]],'t');b.line(6,24,12,19,'y');b.line(25,24,20,19,'b');l.poly([[5,10],[15,4-phase],[26,10],[16,18-phase]],'o');l.poly([[8,10],[15,7-phase],[23,10],[16,15-phase]],'w');leaf(e,17,12-phase,1,.7);break;
 case 'password':b.ell(11,13,7,7,'o');b.ell(11,13,5,5,'y');b.ell(11,13,2,2,'t');b.line(16,17,25,26,'o',4);b.line(16,18,25,27,'a',2);b.line(21,22,24,19,'y',2);leaf(l,24,8-phase,-1,.7);break;
 case 'refresh':{sprout(b,15,23,0);const angle=phase*.16;for(const offset of[0,Math.PI]){const pts=[];for(let j=0;j<9;j++){const a=offset+angle+j*.22;pts.push([16+Math.cos(a)*11,16+Math.sin(a)*11]);}for(let j=1;j<pts.length;j++)l.line(...pts[j-1],...pts[j],'a',2);const[x,y]=pts.at(-1);l.rect(Math.round(x)-2,Math.round(y)-2,4,4,'y');}break;}
 case 'connection':sprout(b,10,25,0);sprout(b,22,25,0);b.line(10,25,22,25,'d');for(let i=0;i<3;i++)l.rect(12+i*3,17-((i+phase)%3===0?2:0),2,2,i===phase?'h':'y');break;
 case 'add-product':box(b,5,16);leaf(l,13,14,-1);leaf(l,17,12-phase,1);sign(e,25,7,'plus');break;
 case 'edit':b.poly([[5,25],[7,18],[21,4],[28,11],[14,25]],'o');b.poly([[8,23],[9,19],[21,7],[25,11],[13,23]],'y');b.line(11,20,22,9,'a',2);b.poly([[7,25],[8,21],[11,24]],'w');b.p(6,26,'t');if(interacting)e.line(17,27,19+phase*2,27,'g');break;
 case 'save':box(b,5,17);stamp(l,Math.min(phase,1));break;
 case 'upload':picture(b,4,11);arrow(l,17,9-phase,'up','o');arrow(e,16,8-phase,'up','y');break;
 case 'move-up':picture(b,4,12);l.rect(9,4-phase,13,7,'o');l.rect(11,6-phase,9,3,'l');arrow(e,25,9-phase,'up','y');break;
 case 'remove-image':picture(b);l.ell(24,23,6,6,'o');sign(e,24,23,'minus','y');break;
 case 'remove-product':box(b);l.ell(24,11,6,6,'o');sign(e,24,11,'minus','y');break;
 case 'review':b.rect(4,5,17,23,'o');b.rect(6,7,13,19,'w');b.line(8,11,16,11,'g');b.line(8,15,13,15,'l');glass(l,14,13,Math.min(phase,1));break;
 case 'view':glass(b,13,13,Math.min(phase,1));leaf(l,12+Math.min(phase,1),16,1,.7);break;
 case 'administration':shield(b);leaf(l,14,20,1);l.line(15,20,15,12,'g');break;
 case 'confirm-state':b.rect(6,24,20,4,'o');b.rect(8,25,16,2,'b');stamp(l,phase);break;
 case 'approve':shield(b);leaf(l,14,20,1,.8);sign(e,25,6,'plus');break;
 case 'reject':shield(b);sign(l,16,16,'minus','y');break;
 case 'suspend':shield(b);sign(l,16,16,'pause','y');break;
 case 'hide':if(success){b.line(5,15,10,19,'o',2);b.line(10,19,21,19,'o',2);b.line(21,19,27,14,'o',2);}else{b.poly([[3,16],[7,10],[15,7],[23,10],[29,16],[24,22],[16,25],[8,22]],'o');b.poly([[6,16],[10,12],[16,10],[22,12],[26,16],[22,20],[16,22],[10,20]],'w');b.ell(16,16,5,5,'g');b.ell(16,16,2,3,'k');}l.line(6,26,26,6,'o',3);l.line(7,26,27,6,'y');break;
 case 'previous':case 'next':{const dir=id==='previous'?'left':'right';const dx=(dir==='left'?-1:1)*Math.min(phase,1);arrow(b,16+dx,15,dir,'o');arrow(l,15+dx,14,dir,'y');b.line(8,25,24,25,'d');break;}
 default:throw Error(id);
 }
 // A light sweep belongs to the icon, not the button box or text.
 if(interacting&&phase>0&&['account','picture','review','administration','approve','reject','suspend','hide','confirm-state','remove-image','remove-product','view','save','edit'].includes(id)){e.p(5+phase,5,'h');e.p(5+phase,6,'y');}
 if(pending){for(let i=0;i<3;i++)e.rect(12+i*4,29,2,2,i===(frame-8)%3?'y':'g');}
 if(success){e.ell(24,24,6,6,'o');e.ell(24,24,5,5,'d');sign(e,24,24,id==='reject'?'x':id==='suspend'?'pause':'check',id==='reject'?'y':'h');}
 if(failure){e.ell(24,24,6,6,'o');e.ell(24,24,5,5,'r');e.rect(24,20,1,5,'w');e.p(24,27,'w');}
 return ls.map(c=>c.rows());
}
const jobs=[];
for(let i=0;i<ids.length;i++)for(const variant of['on-light','on-dark']){const id=ids[i],async=asyncIds.has(id),count=async?13:7;const colors=variant==='on-light'?palette:{...palette,o:'#DFEAC6',g:'#6B9651',l:'#A9C67A',d:'#3C6744'};const tags=[{name:'idle',from:1,to:1},{name:'interact',from:2,to:7},...(async?[{name:'pending',from:8,to:11},{name:'success',from:12,to:12},{name:'error',from:13,to:13}]:[])];jobs.push({id,label:labels[i],variant,palette:colors,tags,frames:Array.from({length:count},(_,f)=>draw(id,f+1))});}
fs.writeFileSync(path.join(base,'drawing-data.json'),JSON.stringify({jobs}));
fs.writeFileSync(path.join(base,'manifest.json'),JSON.stringify({version:1,approvedDirection:'tree-corner-v3; user response 2026-11-05: Ok me gusta continua',status:'new icon kit awaiting visual review',size:32,palette,assets:ids.map((id,i)=>({id,label:labels[i],variants:jobs.filter(j=>j.id===id).map(j=>({name:j.variant,source:`icons/${id}-${j.variant}.aseprite`,static:`exports/${id}-${j.variant}.png`,sheet:`exports/${id}-${j.variant}.sheet.png`,metadata:`exports/${id}-${j.variant}.json`,frames:j.frames.length,tags:j.tags}))}))},null,2));
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));
manifest.mobileTree={source:'tree-corner-mobile.aseprite',width:96,height:80,frames:13,static:'exports/tree-corner-mobile.png',sheet:'exports/tree-corner-mobile.sheet.png',metadata:'exports/tree-corner-mobile.json',derivation:'Layer-aware simplification from approved tree-corner-v3; preserve wooden roots and remove isolated foliage highlights'};
fs.writeFileSync(path.join(base,'manifest.json'),JSON.stringify(manifest,null,2));
fs.writeFileSync(path.join(base,'review/data.js'),`window.PIXEL_KIT=${JSON.stringify(manifest)};\n`);
console.log(`Prepared ${ids.length} families / ${jobs.length} variants for Aseprite`);
