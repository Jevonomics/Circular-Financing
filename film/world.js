// The fountain: the stone and water built from the deals. layout.js says where every basin stands.
window.WORLD = (() => {
const V=(x,y,z)=>new THREE.Vector3(x,y,z), PI=Math.PI, G=9.81;
const K=.075, rad=b=>K*Math.sqrt(b);          // stream radius in metres: cross-section area is proportional to dollars, everywhere
// name: x, z, water level, basin radius. Every supplier stands lower than all of its customers (checked below).
const B=window.LAYOUT.B, ADJ=window.LAYOUT.adj;
const names=Object.keys(B), id=Object.fromEntries(names.map((n,i)=>[n,i])), D=window.DEALS;
const first={}; for(const d of D) for(const n of[d.s,d.c]) first[n]=Math.min(first[n]??9,d.step);
const basinStage=n=>n=='OpenAI'||n=='Microsoft'?0:first[n], dealStage=d=>d.s=='Microsoft'&&d.c=='OpenAI'?0:d.step;
const LOOP=['Nvidia','Anthropic','Nscale'], inLoop=d=>LOOP.includes(d.s)&&LOOP.includes(d.c), gB=n=>basinStage(n)+(LOOP.includes(n)?7:0);
const C=n=>V(B[n][0],B[n][2],B[n][1]), R=n=>B[n][3];
const bad=D.filter(d=>B[d.s][2]>=B[d.c][2]).map(d=>d.s+'>'+d.c); if(bad.length) console.error('supplier above customer',bad);

/* ---- every deal becomes up to four things ---- */
const items=[]; // {deal, side:'in'|'back', type:'jet'|'fall'|'canal'|'rib'|'grate', from, to, r, b}
D.forEach((d,i)=>{ const st=dealStage(d), add=(side,type,from,to,b)=>items.push({deal:i,side,type,from,to,b,r:rad(b||0),stage:st,gs:st+(inLoop(d)?7:0)});
  if(d.step<5){ if(d.inF) add('in','jet',d.s,d.c,d.inF); if(d.inS) add('in','rib',d.s,d.c,d.inS); if(!d.inF&&!d.inS) add('in','grate',d.s,d.c,0); }
  if(d.bF) add('back','fall',d.c,d.s,d.bF); if(d.bS) add('back','canal',d.c,d.s,d.bS); if(!d.bF&&!d.bS) add('back','grate',d.c,d.s,0); });
// openings round each rim, nudged apart so that none overlap
const ang=(a,b)=>Math.atan2(B[b][0]-B[a][0],B[b][1]-B[a][1]), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const n of names){ const o=items.filter(k=>k.from==n&&k.type!='jet'&&k.type!='rib'); o.forEach(k=>{k.a=ang(n,k.to);k.hw=(k.type=='grate'?1.15:k.r*1.22*1.35+.35)/(R(n)+.8);});
  for(let q=0;q<200;q++) for(const a of o) for(const b of o) if(a!==b){ const dl=wrap(b.a-a.a), need=a.hw+b.hw+.05; if(Math.abs(dl)<need){ const s=(dl>=0?1:-1)*(need-Math.abs(dl))*.25; a.a-=s; b.a+=s; } } }
const dirA=a=>V(Math.sin(a),0,Math.cos(a));
const land={}; for(const k of items) if(k.type=='jet'||k.type=='rib') k.n=land[k.to]=(land[k.to]||0)+1; // spread the landing points inside a basin
function build(k){ const A=C(k.from),Z=C(k.to),r=k.r,j=ADJ[k.type+' '+k.from+'>'+k.to]||[0,0]; const h=V(Z.x-A.x,0,Z.z-A.z).normalize(), hub=Math.min(1,R(k.from)/5), hz0=Math.min(1,R(k.to)/5);
  if(k.type=='jet'||k.type=='rib'){ const n=k.n; const side=V(h.z,0,-h.x),fr=rad(D[k.deal].bF||0)*1.25;
    const p0=A.clone().addScaledVector(h,-R(k.from)*(k.type=='rib'?-.45:.38)).addScaledVector(side,(k.type=='rib'?1.1+r*1.5:-(.5+r+fr))*hub+(j[1]||0)*.3); const p1=Z.clone().addScaledVector(h,-R(k.to)*(k.type=='rib'?1.02:.42)).addScaledVector(side,((k.type=='rib'?1.5:-1.)*(.5+r+(k.type=='rib'?0:fr))+((n*37)%5-2)*.28)*hz0+(j[1]||0)*.2);
    if(k.type=='rib'){p0.y+=.1;p1.y+=.55} const D0=Math.hypot(p1.x-p0.x,p1.z-p0.z), ap=Math.max(p0.y,p1.y)+(k.type=='jet'?2.4+D0*.10:1.8+D0*.055)+(j[0]||0); const u=Math.sqrt(2*G*(ap-p0.y)), T=u/G+Math.sqrt(2*(ap-p1.y)/G);
    k.p0=p0; k.v0=V((p1.x-p0.x)/T,u,(p1.z-p0.z)/T); k.T=T; k.p1=p1; }
  else if(k.type=='fall'){ const dep=r*1.286,w=r*2.443; k.w=w;k.d=dep; const a=A.clone().addScaledVector(dirA(k.a),R(k.from)-.5); const p1=Z.clone().addScaledVector(V(a.x-Z.x,0,a.z-Z.z).normalize(),R(k.to)*.28).addScaledVector(V(h.z,0,-h.x),(j[1]||0)*.3);
    const D0=Math.hypot(p1.x-a.x,p1.z-a.z), dh=V(p1.x-a.x,0,p1.z-a.z).normalize(); let L=Math.max(2.4+r*1.2,0); const H0=a.y-Z.y; L=Math.max(L,D0-((.34+.42*Math.min(1,Math.max(0,(D0-22)/16)))*H0+1.2)+(j[0]||0)); const slope=.05, y0=a.y-.06-dep; // channel floor
    k.fl=[V(a.x,y0,a.z),V(a.x+dh.x*L,y0-slope*(L-1.4),a.z+dh.z*L)]; const e=k.fl[1]; const p0=V(e.x,e.y+dep/2,e.z), H=p0.y-Z.y, T=Math.sqrt(2*H/G), F=D0-L; k.p0=p0; k.v0=dh.clone().multiplyScalar(F/T); k.T=T; k.p1=p1; }
  else if(k.type=='canal'){ const dep=r*1.286,w=r*2.443; k.w=w;k.d=dep; const a=A.clone().addScaledVector(dirA(k.a),R(k.from)+.55); a.y-=dep*.35+.2; const q=a.clone().lerp(Z,.5).addScaledVector(V(h.z,0,-h.x),(j[1]||0)*2).setY(0); const hz=V(q.x-Z.x,0,q.z-Z.z).normalize(); const z=Z.clone().addScaledVector(hz,R(k.to)-.2); z.y+=dep*.1+.75;
    const N=64,pts=[]; for(let i=0;i<=N;i++){const t=i/N; pts.push(V((1-t)*(1-t)*a.x+2*t*(1-t)*q.x+t*t*z.x,a.y+(z.y-a.y)*t+(j[0]||0)*4*t*(1-t),(1-t)*(1-t)*a.z+2*t*(1-t)*q.z+t*t*z.z));} k.pts=pts; }
  else { k.box=A.clone().addScaledVector(dirA(k.a),R(k.from)+1.55); }
  k.line=k.pts?k.pts.filter((_,i)=>i%2==0):k.type=='grate'?[k.box]:Array.from({length:33},(_,i)=>at(k,k.T*i/32)); if(k.type=='fall') k.line=[k.fl[0].clone().setY(k.p0.y),...k.line]; }
const at=(k,t)=>k.p0.clone().addScaledVector(k.v0,t).add(V(0,-.5*G*t*t,0));
items.forEach(build);

/* ---- stone ---- */
const P=[],Nn=[],I=[],Tx=[],Ix=[];
function grid(nu,nv,f,info,uv){ const g=[]; for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) g.push(f(i/nu,j/nv)); const o=P.length/3,W=nu+1,a=V(),b=V(),e=V(0,0,0);
  const same=g[0].distanceTo(g[nu])<1e-3&&nu>8; for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ const c=g[j*W+i]; const i0=i?i-1:same?nu-1:0,i1=i<nu?i+1:same?1:nu; a.subVectors(g[j*W+i1],g[j*W+i0]); b.subVectors(g[Math.min(j+1,nv)*W+i],g[Math.max(j-1,0)*W+i]); e.crossVectors(a,b).normalize(); P.push(c.x,c.y,c.z); Nn.push(e.x,e.y,e.z); I.push(...info); const t=uv?uv(i/nu,j/nv):[0,0]; Tx.push(t[0],t[1]); }
  for(let j=0;j<nv;j++) for(let i=0;i<nu;i++){const q=o+j*W+i; Ix.push(q,q+1,q+W,q+1,q+W+1,q+W);} }
const mix=(a,b,t)=>a+(b-a)*t;
function box(c,hx,hy,hz,dir,info,taper=1){ const s=V(dir.z,0,-dir.x),q=(a,b,e)=>V(c.x+(s.x*a*hx+dir.x*e*hz)*(b<0?taper:1),c.y+b*hy,c.z+(s.z*a*hx+dir.z*e*hz)*(b<0?taper:1)); const F=[[1,0],[-1,0],[0,1],[0,-1]]; for(const[a,e]of F) grid(1,Math.max(1,Math.ceil(hy/4)),(u,v)=>{const m=u*2-1;return q(a||m*(e||1),v*2-1,e||m*a)},info,(u,v)=>[c.x+c.z+(u-.5)*2*(a?hz:hx),0]); grid(1,1,(u,v)=>q(u*2-1,1,v*2-1),info); }
names.forEach((n,b)=>{ const c=C(n),r=R(n),st=gB(n),h=1.45+r*.17,depth=1.0+r*.13; const cuts=items.filter(k=>k.from==n&&(k.type=='fall'||k.type=='grate')).map(k=>({a:k.a,hw:(k.type=='fall'?k.w*.5+.05:.75)/(r+.4),y:k.type=='fall'?-.08-k.d:-.45,st:k.gs}));
  const seg=(pr,info,uv,cut)=>{ const nu=cut?(r>5.4?224:128):(r>5.4?88:48); grid(nu,pr.length-1,(u,v)=>{const p=pr[Math.round(v*(pr.length-1))],a=u*2*PI-PI; let y=p[1]; if(cut) for(const k of cuts) if(Math.abs(wrap(a-k.a))<k.hw) y=Math.min(y,k.y); return V(c.x+Math.sin(a)*p[0],c.y+y,c.z+Math.cos(a)*p[0]); },info,cut?(u,v)=>{const p=pr[Math.round(v*(pr.length-1))],a=u*2*PI-PI; for(const k of cuts) if(Math.abs(wrap(a-k.a))<k.hw&&p[1]>k.y) return [p[1]-k.y,k.st+1]; return [0,0];}:uv); };
  const arc=(x0,y0,x1,y1,m,bul)=>Array.from({length:m+1},(_,i)=>{const t=i/m,b2=Math.sin(t*PI)*bul;return[mix(x0,x1,t)+b2*(y1-y0),mix(y0,y1,t)-b2*(x1-x0)]});
  seg([[.01,-depth],[r*.35,-depth],[r*.68,-depth*.96],[r*.86,-depth*.75],[r*.95,-depth*.45],[r,-.1],[r+.02,.18]],[st,b,1,0],null,1);            // inside
  seg([[r+.02,.18],[r+.06,.30],[r+.16,.37],[r+.45,.40],[r+.72,.37],[r+.84,.29],[r+.87,.16],[r+.82,.03]],[st,b,.75,0],null,1);                   // rolled rim
  seg([[r+.82,.03],[r+.72,-.02],[r+.70,-.10]],[st,b,.5,0],null,1);
  seg([[r+.70,-.10],[r+.70,-.10-h*.5],[r+.70,-.10-h]],[st,b,.28,1],(u,v)=>{const T=2*PI/3; const a=u*2*PI-PI-.14; return [.5+a*(r+.7)/(16*h*.80),1-(v-.10)/.80];});              // carved band
  const y1=-.10-h; seg([[r+.70,y1],[r+.86,y1-.06],[r+.90,y1-.18],[r+.82,y1-.30],[r+.55,y1-.36]],[st,b,.6,0]);
  const nk=r*.34+.35,y2=y1-r*.62-.4; seg(arc(r+.55,y1-.36,nk,y2,9,-.20),[st,b,.55,0]);                                                         // bowl
  seg([[nk,y2],[nk+.34,y2-.12],[nk+.40,y2-.38],[nk+.30,y2-.62],[nk+.02,y2-.72]],[st,b,.5,0]);
  if(n=='OpenAI'){ const y0=25-c.y, x=nk+.6; // a second tier, carved where nothing crosses it
    seg([[x-.3,y0+2.1],[r+.2,y0+.75],[r+.8,y0+.62],[r+.9,y0+.40],[r+.80,y0+.10]],[st,b,.6,0]); seg([[r+.70,y0],[r+.70,y0-h*.5],[r+.70,y0-h]],[st,b,.28,1],(u,v)=>[.5+(u*2*PI-PI-.14)*(r+.7)/(16*h*.80),1-(v-.10)/.80]);
    seg([[r+.70,y0-h],[r+.88,y0-h-.08],[r+.88,y0-h-.3],[r+.5,y0-h-.45],...arc(r+.4,y0-h-.5,x,y0-h-3.4,8,-.2)],[st,b,.55,0]); }
  const base=-c.y, pr=[]; const m=Math.max(4,Math.round((c.y+y2)/4)); for(let i=0;i<=m;i++){const t=i/m; pr.push([nk*.92+t*t*r*.28+.10,mix(y2-.72,base,t)]);} seg(pr,[st,b,.42,0]);
  for(const f of[.38,.72]){ const y=mix(y2,base,f),x=nk*.92+f*f*r*.28+.1; if(c.y+y>3) seg([[x,y+.5],[x+.32,y+.36],[x+.36,y],[x+.32,y-.36],[x,y-.5]],[st,b,.5,0]); } });
// open channel of width w and depth d (inner size) along a path of floor points
function channel(pts,w,d,st,kind,wet,arch,open){ const n=pts.length-1,t=.10+w*.13,S=[],U=[]; for(let i=0;i<=n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n,i+1)],T=b.clone().sub(a).normalize(); const s=V(T.z,0,-T.x).normalize(); if(s.lengthSq()<.1) s.set(1,0,0); S.push(s); U.push(new THREE.Vector3().crossVectors(T,s).normalize());} if(U[0].y<0) U.forEach(u=>u.negate());
  const len=[0]; for(let i=1;i<=n;i++) len.push(len[i-1]+pts[i].distanceTo(pts[i-1])); const L=len[n]; const und=i=>{ if(!arch) return t*1.2; const m=Math.max(1,Math.round(L/arch)),f=len[i]/L*m%1,x=2*f-1; return t*1.4+ (arch*.42)*(1-Math.sqrt(Math.max(0,1-x*x*.97))); };
  const q=(i,x,y)=>pts[i].clone().addScaledVector(S[i],x).addScaledVector(U[i],y), h=w/2, out=[st,30,wet,arch?5:0], inn=[st,30,wet,kind]; const uv=(u)=>[u*L,0];
  const strip=(fa,fb,info,m=2)=>grid(n,m,(u,v)=>{const i=Math.round(u*n);return fa(i).lerp(fb(i),v)},info,uv);
  for(const s of[-1,1]){ strip(i=>q(i,s*(h+t),d+.0),i=>q(i,s*(h+t),-und(i)),out,1); strip(i=>q(i,s*h,d),i=>q(i,s*(h+t),d),out,1); strip(i=>q(i,s*h,0),i=>q(i,s*h,d),inn,1); }
  strip(i=>q(i,-h,0),i=>q(i,h,0),inn,1); strip(i=>q(i,-h-t,-und(i)),i=>q(i,h+t,-und(i)),out,1);
  for(const i of[0,n]){ const u=und(i); for(const s of[-1,1]) grid(1,1,(a,b)=>q(i,s*mix(h,h+t,a),mix(-u,d,b)),out); grid(1,1,(a,b)=>q(i,mix(-h,h,a),mix(-u,0,b)),out); } return {L,len,S}; }
const piers=[]; const blocked=(x,z,rr,skip)=>names.some(n=>!skip.includes(n)&&Math.hypot(B[n][0]-x,B[n][1]-z)<R(n)+1+rr);
for(const k of items){ const st=k.gs;
  if(k.type=='fall'){ const n=Math.max(6,Math.round(k.fl[0].distanceTo(k.fl[1])/1.2)),pts=Array.from({length:n+1},(_,i)=>k.fl[0].clone().lerp(k.fl[1],i/n)); const long=k.fl[0].distanceTo(k.fl[1])>9; channel(pts,k.w,k.d*1.12+.03,st,0,1,0);
    const m=Math.floor(k.fl[0].distanceTo(k.fl[1])/12); for(let i=1;i<=m;i++){const c=k.fl[0].clone().lerp(k.fl[1],i/(m+.35)); if(!blocked(c.x,c.z,.4,[])) piers.push([c,k.w*.5+.2,k.fl[1].clone().sub(k.fl[0]),st]);} }
  if(k.type=='canal'){ const L0=k.pts[0].distanceTo(k.pts[64]), ar=Math.max(8,Math.min(15,k.w*2.6+7)); channel(k.pts,k.w,k.d,st,2,.06,ar); const m=Math.max(1,Math.round(L0/ar)); const u=k.pts[1].clone().sub(k.pts[0]).setY(0).normalize();
    box(k.pts[0].clone().addScaledVector(u,.12+k.w*.04).add(V(0,k.d*.60,0)),k.w*.5,k.d*.66,.09+k.w*.035,u,[st,30,.35,3]); // closed sluice gate
    for(let i=1;i<m;i++){const j=Math.round(i/m*64),c=k.pts[j].clone(); if(!blocked(c.x,c.z,.3,[])) piers.push([c.add(V(0,-ar*.30,0)),k.w*.5+.16,k.pts[Math.min(64,j+1)].clone().sub(k.pts[j-1]),st]);} }
  if(k.type=='rib'){ const n=44,pts=Array.from({length:n+1},(_,i)=>at(k,k.T*i/n)); channel(pts,k.r*2.443,k.r*1.286,st,2,.05,0); }
  if(k.type=='grate'){ const c=k.box,u=dirA(k.a),s=V(u.z,0,-u.x),i3=[st,30,.5,3],i0=[st,30,.95,0]; const pt=(a,b,y)=>c.clone().addScaledVector(s,a).addScaledVector(u,b).add(V(0,y,0));
    for(const[a,b,hx,hz]of[[-.98,0,.16,1.14],[.98,0,.16,1.14],[0,1.0,.86,.15]]) box(pt(a,b,-.72),hx,1.02,hz,u,i0); box(pt(0,0,-1.75),1.14,.12,1.14,u,i0);
    for(let i=0;i<7;i++) box(pt(-.72+i*.24,-.06,.18),.035,.05,1.0,u,i3); for(const b of[-.75,.7]) box(pt(0,b,.24),.92,.045,.05,u,i3); box(pt(0,.25,-(c.y+1.8)/2-.9),.62,(c.y+1.8)/2-.9,.62,u,[st,30,.35,0]); } }
for(const[c,hw,d,st]of piers){ d.setY(0).normalize(); box(V(c.x,c.y/2-.2,c.z),hw,c.y/2,Math.max(.32,hw*.42),d,[st,30,.3,0],1.35); }
{ const pr=[]; const rs=[[64,6],[66.4,5.2],[68.8,4.4],[78,3.6],[80.4,2.8],[82.8,2.0],[93,1.2],[95.4,.4]]; let last=0; pr.push([.01,6]); for(const[r,y]of rs){pr.push([r,y]);pr.push([r,y-.8]);} for(let i=0;i<pr.length-1;i++){ const a=pr[i],b=pr[i+1]; grid(160,1,(u,v)=>{const t=u*2*PI;return V(Math.sin(t)*mix(a[0],b[0],v)*1.05,mix(a[1],b[1],v),-4+Math.cos(t)*mix(a[0],b[0],v)*.86)},[7,30,.45,0]); } }
{ let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647; // trees round the lawn, kept clear of the front where the camera stands
  for(let i=0;i<150;i++){ const a=rnd()*2*PI,m=1.17+rnd()*rnd()*1.9,x=Math.sin(a)*105*m,z=-4+Math.cos(a)*88*m,h=5+rnd()*6; if(z>78&&Math.abs(x)<z*.62) continue; const ph=rnd()*9;
    for(let k=0;k<3;k++){ const q=h*(k?.62:1),cx=x+(k?Math.cos(ph+k*2.4)*h*.62:0),cz=z+(k?Math.sin(ph+k*2.4)*h*.62:0),cy=q*.86; grid(30,18,(u,v)=>{const A=u*2*PI,E=(v-.5)*PI,X=Math.sin(A)*Math.cos(E),Y=Math.sin(E),Z=Math.cos(A)*Math.cos(E),w=1+.07*Math.sin(X*4+ph)*Math.sin(Y*5+k)+.05*Math.sin(Z*6+ph*2)*Math.cos(X*5+Y*4);return V(cx+X*q*w,cy+Y*q*w*.98,cz+Z*q*w)},[7,30,0,7]); } } }
grid(48,12,(u,v)=>{const a=u*2*PI,r=v*v*900;return V(Math.sin(a)*r,.12,Math.cos(a)*r)},[7,30,1,4]);
const stone=new THREE.BufferGeometry(); stone.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); stone.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3)); stone.setAttribute('aI',new THREE.Float32BufferAttribute(I,4)); stone.setAttribute('aT',new THREE.Float32BufferAttribute(Tx,2)); stone.setIndex(new THREE.Uint32BufferAttribute(Ix,1));

/* ---- water ---- */
const flows=items.filter(k=>k.type=='jet'||k.type=='fall');
function tubes(shell){ const p=[],a=[],v=[],s=[],q=[],ix=[]; flows.forEach((k,i)=>{ if(shell&&k.r<.09) return; const nv=k.r>.3?150:k.r>.1?110:80,nu=k.r>.3?36:k.r>.1?18:9,o=p.length/3; for(let j=0;j<=nv;j++) for(let e=0;e<=nu;e++){ p.push(e/nu,j/nv,0); a.push(k.p0.x,k.p0.y,k.p0.z); v.push(k.v0.x,k.v0.y,k.v0.z); s.push(k.T,k.r,k.gs,(i*.377)%1); q.push(k.w||0,k.d||0,k.type=='jet'?1:0,shell?1:0); }
    for(let j=0;j<nv;j++) for(let e=0;e<nu;e++){const w=o+j*(nu+1)+e; ix.push(w,w+1,w+nu+1,w+1,w+nu+2,w+nu+1);} });
  const g=new THREE.BufferGeometry(); const S=(n,x,c)=>g.setAttribute(n,new THREE.Float32BufferAttribute(x,c)); S('position',p,3);S('aP',a,3);S('aV',v,3);S('aS',s,4);S('aQ',q,4); g.setIndex(new THREE.Uint32BufferAttribute(ix,1)); return g; }
const DROP=V(3.1,36,3.0);
function pools(){ const p=[],b=[],f=[],ix=[]; const add=(pts,W,H,bi,fl)=>{const o=p.length/3; pts.forEach(c=>{p.push(c.x,c.y,c.z);b.push(...bi);f.push(...fl)}); for(let j=0;j<H;j++) for(let i=0;i<W;i++){const q=o+j*(W+1)+i; ix.push(q,q+1,q+W+1,q+1,q+W+2,q+W+1);} };
  names.forEach((n,i)=>{const c=C(n),pts=[]; for(let j=0;j<=6;j++) for(let e=0;e<=64;e++){const a=e/64*2*PI,r=j/6*(R(n)+.03); pts.push(V(c.x+Math.sin(a)*r,c.y,c.z+Math.cos(a)*r));} add(pts,64,6,[i,R(n),0,gB(n)],[0,0,0,0]); });
  for(const k of items){ if(k.type=='fall'){ const u=k.fl[1].clone().sub(k.fl[0]).setY(0).normalize(),s=V(u.z,0,-u.x),pts=[]; for(let j=0;j<=10;j++) for(let e=0;e<=4;e++){const c=k.fl[0].clone().lerp(k.fl[1],j/10); c.addScaledVector(s,(e/4-.5)*k.w); c.y+=k.d; pts.push(c);} add(pts,4,10,[id[k.from],0,0,k.gs],[u.x,u.z,2.6+k.r*1.5,1]); }
    if(k.type=='grate'){ const u=dirA(k.a),s=V(u.z,0,-u.x),pts=[]; for(let j=0;j<=1;j++) for(let e=0;e<=1;e++) pts.push(k.box.clone().addScaledVector(s,(e-.5)*1.7).addScaledVector(u,j*2.4-1.5).add(V(0,-.10-j*.12,0))); add(pts,1,1,[id[k.from],0,0,k.gs],[u.x,u.z,2.2,1]); } }
  { const pts=[]; for(let j=0;j<=200;j++) for(let e=0;e<=96;e++){const a=e/96*2*PI,r=Math.pow(j/200,1.35)*1.86; pts.push(V(DROP.x+Math.sin(a)*r,DROP.y,DROP.z+Math.cos(a)*r));} add(pts,96,200,[id.Microsoft,0,0,0],[0,0,0,2]); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('aB',new THREE.Float32BufferAttribute(b,4)); g.setAttribute('aF',new THREE.Float32BufferAttribute(f,4)); g.setIndex(new THREE.Uint32BufferAttribute(ix,1)); return g; }
const imp=new Float32Array(8*names.length*4); { const c={}; for(const k of [...flows].sort((a,b)=>b.r-a.r)) for(const[n,p,r]of[[k.to,k.p1,k.r],...(k.type=='jet'?[[k.from,k.p0,k.r*.6]]:[])]){ const j=c[n]=(c[n]??-1)+1; if(j<8) imp.set([p.x,p.z,Math.max(r,.02),k.gs],(id[n]*8+j)*4); } }
function sprites(kind){ const a=[],v=[],s=[],r=[],e=[]; let x=11; const rnd=()=>(x=(x*48271)%2147483647)/2147483647; flows.forEach((k,i)=>{ const n=kind=='puff'?Math.round(3+k.r*13):Math.round(Math.min(1300,60+k.r*1500*(k.T/2))); for(let j=0;j<n;j++){ a.push(k.p0.x,k.p0.y,k.p0.z);v.push(k.v0.x,k.v0.y,k.v0.z);s.push(k.T,k.r,k.gs,0);r.push(rnd(),rnd(),rnd(),rnd()); e.push(rnd()<.42?1:0);} });
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); const S=(n,q,c)=>g.setAttribute(n,new THREE.InstancedBufferAttribute(new Float32Array(q),c)); S('aP',a,3);S('aV',v,3);S('aS',s,4);S('aR',r,4);S('aK',e,1); g.instanceCount=e.length; return g; }

/* ---- does any stream or channel pass through a basin or another pier? ---- */
function collisions(){ const out=[]; for(const k of items) if(k.type!='grate') k.line.forEach((p,i)=>{ for(const n of names){ if((n==k.from||n==k.to)&&(i<6||i>k.line.length-6)) continue; const d=Math.hypot(p.x-B[n][0],p.z-B[n][1]),top=B[n][2]+.4,rr=k.r*1.3; const rb=p.y>B[n][2]-3-R(n)*.62?R(n)+.9:R(n)*.34+1.2+R(n)*.28; if(p.y-rr<top&&d<rb+rr) out.push(`${k.type} ${k.from}>${k.to} hits ${n} at ${i} y${p.y.toFixed(0)}`); } });
  for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++){ const a=items[i],b=items[j]; if(a.type=='grate'||b.type=='grate') continue; let m=9,w; a.line.forEach((p,u)=>b.line.forEach((q,v)=>{const near=(u<4||u>a.line.length-5)&&(v<4||v>b.line.length-5); const e=p.distanceTo(q)-1.3*(a.r+b.r); if(!near&&e<m){m=e;w=[u,v]}})); if(m<.15&&a.r+b.r>.12) out.push(`${a.type} ${a.from}>${a.to} meets ${b.type} ${b.from}>${b.to} gap ${m.toFixed(2)} at ${w}`); } return [...new Set(out)]; }
return {LOOP,inLoop,B,names,id,items,flows,C,R,stone,tubes,pools,imp,sprites,DROP,at,basinStage,dealStage,collisions,V,rad};
})();
