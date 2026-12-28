// All GLSL for the film. Distances are metres; a clear morning, sun high and to the front right.
window.GL = {};
GL.common = `
precision highp float; precision highp sampler2D;
uniform sampler2D uN; uniform vec3 uSun, uCam; uniform float uT; uniform float uRv[14];
const vec3 SUNC = vec3(3.9,3.30,2.45);
float sat(float x){return clamp(x,0.,1.);}
vec3 skyc(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,uSun),0.);
  float az=.5+.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz));
  vec3 hor=mix(vec3(.38,.62,.95),vec3(.58,.74,.94),az*az);
  vec3 zen=mix(vec3(.075,.25,.66),vec3(.12,.31,.70),az);
  vec3 c=mix(hor,zen,1.-exp(-h*3.6));
  c+=SUNC*(pow(s,7.)*.025+pow(s,60.)*.10);
  return c;
}
// colour of thick mist seen along d; lit = share of that mist standing in sunlight
vec3 fogc(vec3 d,float lit){
  float s=max(dot(d,uSun),0.);
  float az=.5+.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz));
  vec3 a=mix(vec3(.50,.76,1.12),vec3(.70,.86,1.06),az*az);
  return a*.60+SUNC*lit*(.022+.03*pow(s,5.));
}
float hill(float a,float s,float o1){ return textureLod(uN,vec2(a*s+o1,.37+o1),1.).r*.7+textureLod(uN,vec2(a*s*3.1+o1,.71),1.).r*.3; }
vec3 land(vec3 d){ vec3 s=skyc(d); vec2 q=d.xz/(abs(d.y)+.16); float cl=textureLod(uN,q*.06+uT*.0004,1.).r*.6+textureLod(uN,q*.17,1.).r*.4; s=mix(s,mix(vec3(.74,.80,.90),vec3(1.25,1.22,1.16),smoothstep(.50,.80,cl)),smoothstep(.47,.66,cl)*smoothstep(.03,.22,d.y)*.88);
  s+=SUNC*3.*smoothstep(.99985,.99994,dot(d,uSun)); float a=atan(d.x,-d.z)/6.2832+.5; vec3 f=fogc(d,1.); float y=d.y+clamp(uCam.y,0.,120.)/940.; // hills stand on the far edge of the lawn
  for(int i=0;i<3;i++){ float k=float(i); float h=.060-.014*k+(hill(a,1.+k,.13+k*.29)-.5)*(.095-.018*k); float m=smoothstep(h+.0025,h-.0025,y); vec3 hc=mix(vec3(.13,.25,.075)*(.70+.6*textureLod(uN,vec2(a*7.+k*.3,y*4.5),1.).g),f,.46-.16*k); hc=mix(mix(f,vec3(.15,.27,.055),.42),hc,smoothstep(-.06,.03,y)); s=mix(s,hc,m); }
  return mix(s,f,exp(-max(y,0.)*90.)*.45); }
float od(vec3 a,vec3 b){           // optical depth of height mist between two points
  float L=distance(a,b), H=7.5, dy=(b.y-a.y)/H; if(abs(dy)<1e-3) dy=1e-3;
  float e=exp(-max(a.y,-4.)/H)*(1.-exp(-clamp(dy,-30.,30.)))/dy;
  return L*(.0006+.0007*clamp(e,0.,3.));
}
`;
GL.fs = `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/* ---------- stone ---------- */
GL.stoneV = GL.common + `
in vec3 normal; in vec4 aI; in vec2 aT; out vec3 vP,vN; out vec4 vI; out vec2 vT; out float vRv;
void main(){ vec3 q=position; if(aI.w<.5&&aT.y>.5) q.y+=aT.x*(1.-uRv[int(aT.y-.5)]); vP=q; vN=normal; vI=aI; vT=aT; vRv=uRv[int(aI.x+.5)];
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); if(vRv<.004) gl_Position=vec4(2.,2.,2.,0.); }`;
GL.stoneF = GL.common + `
in vec3 vP,vN; in vec4 vI; in vec2 vT; in float vRv; out vec4 o;
uniform sampler2D uText, uSh, uTop; uniform mat4 uShM, uTopM; uniform float uTier; uniform sampler2D uImp; uniform vec4 uTx[61];
vec4 tri(vec3 p,vec3 n,float s){ vec3 w=pow(abs(n),vec3(4.)); w/=w.x+w.y+w.z;
  return texture(uN,p.zy*s)*w.x+texture(uN,p.xz*s)*w.y+texture(uN,p.xy*s)*w.z; }
float shadow(vec3 p,vec3 n){ vec4 q=uShM*vec4(p+n*.12,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c.xy,vec2(.004)))||any(greaterThan(c.xy,vec2(.996)))) return 1.; float s=0.;
  float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28; 
  int cnt=distance(uCam,p)>70.?4:8; for(int i=0;i<cnt;i++){ float r=sqrt((float(i)+.5)/float(cnt))*.0011; float t=a+float(i)*2.4; s+=step(c.z-.0012,texture(uSh,c.xy+vec2(cos(t),sin(t))*r).r);} vec2 ed=min(c.xy,1.-c.xy); return mix(1.,s/float(cnt),smoothstep(.004,.10,min(ed.x,ed.y))); }
float skyvis(vec3 p,vec3 n){ vec4 q=uTopM*vec4(p+n*.5,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c.xy,vec2(.004)))||any(greaterThan(c.xy,vec2(.996)))) return 1.; float s=0.; float a=fract(sin(dot(gl_FragCoord.xy,vec2(39.3,11.1)))*4758.5)*6.28;
  int cnt=distance(uCam,p)>70.?4:8; for(int i=0;i<cnt;i++){ float r=sqrt((float(i)+.5)/float(cnt))*.045; float t=a+float(i)*2.4; s+=step(c.z-.004,texture(uTop,c.xy+vec2(cos(t),sin(t))*r).r);} return s/float(cnt); }
void main(){ float seen=1.; if(vRv<.999&&vI.w<5.5){ float th=vP.y/58.*.66+texture(uN,vP.xz*.012).r*.10+.02; seen=vRv*1.12-th; if(seen<0.) discard; seen=smoothstep(0.,.36,seen); if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>seen) discard; seen=.55+.45*seen; }
  vec3 V=normalize(uCam-vP); vec3 N=normalize(vN); if(vI.w<.5&&vT.y>.02) N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,V)<0.) N=-N; vec3 G=N;
  int kind=int(vI.w+.5); int b=int(vI.y+.5); float dist=distance(uCam,vP);
  bool veg=kind==7||kind==4; vec4 A=veg?texture(uN,vP.xz*.043):tri(vP,G,.043), B=veg?texture(uN,vP.xz*.27):tri(vP+7.,G,.27), C=vec4(.5); B=mix(B,vec4(.5,.5,.5,.3),smoothstep(80.,185.,dist)); if(dist<64.&&!veg) C=mix(C,tri(vP+3.,G,1.7),smoothstep(64.,50.,dist));
  float near=1.-smoothstep(8.,60.,dist);
  // masonry courses on piers and aqueducts
  float joint=0.; if(kind==0||kind==5){ float cy=vP.y/1.35; float row=floor(cy); float fy=abs(fract(cy)-.5)*2.; float ax=abs(G.x)>abs(G.z)?vP.z:vP.x; if(kind==5) ax=vT.x;
    float fx=abs(fract(ax/2.6+row*.5)-.5)*2.; float w=.035+dist*.0006; joint=max(smoothstep(1.-w,1.,fy),smoothstep(1.-w*.6,1.,fx))*(1.-smoothstep(60.,170.,dist))*step(abs(G.y),.7); }
  // surface relief from the same noise
  float e=.02; vec3 g=vec3(0.);
  if(dist<130.&&kind!=7&&kind!=4){ vec3 q=vP+7.; float h0=B.r*.6+B.b*.4; vec3 T1=normalize(cross(G,abs(G.y)<.9?vec3(0,1,0):vec3(1,0,0))),T2=cross(G,T1);
    vec4 a1=tri(q+T1*.12,G,.27),a2=tri(q+T2*.12,G,.27); g+=(T1*(a1.r*.6+a1.b*.4-h0)+T2*(a2.r*.6+a2.b*.4-h0))*(G.y>.8?.45:.95)*smoothstep(130.,95.,dist);
    if(near>0.){ vec4 c1=tri(vP+3.+T1*.02,G,1.7),c2=tri(vP+3.+T2*.02,G,1.7); g+=(T1*(c1.g-C.g)+T2*(c2.g-C.g))*.9*near; } }
  vec3 alb=mix(vec3(.52,.47,.395),vec3(.70,.645,.54),sat(A.r*1.5-.25))*(.72+.56*B.r)*(.86+.28*C.g);
  alb*=1.-.35*smoothstep(.70,.95,C.a)*near; // pits
  if(kind==0&&G.y>.8&&vP.y<8.){ vec2 q=(vP.xz-vec2(0.,-4.))/vec2(1.05,.86); float r=length(q),a=atan(q.x,q.y)/6.2832; float k=floor(r/2.9); float m=floor(6.2832*(k+.5)*2.9/4.5+1.); float g1=abs(fract(r/2.9)-.5)*2.,g2=abs(fract(a*m+k*.37)-.5)*2.; float jw=.04+dist*.0005; float jj=max(smoothstep(1.-jw,1.,g1),smoothstep(1.-jw,1.,g2))*(1.-smoothstep(90.,260.,dist)*.6); float id=fract(sin(floor(a*m+k*.37)*12.99+k*78.2)*43758.5); alb*=(.80+.36*id)*(1.-.5*jj)*vec3(.80,.66,.50); }
  float ink=0.;
  if(kind==1){ alb*=1.32; // fascia with the carved name
    vec2 t=vT; vec4 tr=uTx[b]; float pd=tr.w; t.x=.5+mod(t.x-.5+pd*.5,pd)-pd*.5; if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){ vec2 px=1./vec2(textureSize(uText,0)); vec2 q=vec2(tr.x+t.x*tr.z,tr.y+t.y*tr.z*128.*px.y);
      vec4 k=texture(uText,q); float s=2.2; float dx=texture(uText,q+vec2(px.x*s,0)).g-texture(uText,q-vec2(px.x*s,0)).g, dy=texture(uText,q+vec2(0,px.y*s)).g-texture(uText,q-vec2(0,px.y*s)).g;
      vec3 T=normalize(cross(vec3(0,1,0),G)); g+=(T*dx+vec3(0,1,0)*dy)*2.6; ink=k.r; } }
  N=normalize(N-g);
  // wetness: vertical runs below rims, spray round impacts
  float wet=vI.z; float run=veg?.5:tri(vec3(vP.x,vP.y*.06,vP.z),vec3(abs(G.x)+.001,0.,abs(G.z)+.001),.22).r; run=mix(run,A.r,smoothstep(.55,.85,abs(G.y)));
  if(kind!=2) wet=sat(wet*(.45+1.5*smoothstep(.35,.75,run)));
  float moss=smoothstep(.55,.8,A.b*.5+run*.5)*sat(wet*1.5)*step(float(kind),1.5)*.30; alb=mix(alb,vec3(.13,.16,.075)*(.6+B.g),moss*(1.-ink));
  if(kind==2){ alb=mix(vec3(.62,.56,.47),vec3(.72,.66,.56),B.r)*(.75+.5*C.g); wet=0.; // dry channel: bleached, silted, cracked
    float cr=smoothstep(.47,.5,B.b)*smoothstep(.56,.53,B.b); alb*=1.-.45*cr; alb*=mix(1.,.72,smoothstep(.35,.7,A.b)); }
  if(kind==6){ alb=vec3(.030,.042,.030)*(.5+B.r); wet=0.; }
  if(kind==3){ alb=vec3(.055,.048,.045)*(.6+B.r); wet=.55; }
  if(kind==7){ vec4 l1=tri(vP,G,.10),l2=tri(vP+5.,G,.42),l3=tri(vP,G,1.1); float lf=l1.r*.30+l2.g*.34+l3.g*.24+l2.a*.12; float rim=dot(G,V); if(rim<.42*smoothstep(.42,.72,l2.g*.6+l3.g*.4)+.06) discard;
    float tr=texture(uN,vP.xz*.008+.6).r; alb=mix(vec3(.020,.060,.014),mix(vec3(.115,.225,.040),vec3(.20,.27,.045),smoothstep(.45,.7,tr)),smoothstep(.22,.74,lf)); N=normalize(N+(l2.rgb-.5)*.55); wet=0.; }
  if(kind==4){ float mw=texture(uN,vP.xz*.0045).r; alb=mix(vec3(.075,.165,.030),vec3(.175,.275,.060),sat(A.r*.7+mw*.8-.3))*(.72+.5*B.g); wet=0.; // lawn, with drifts of wild flowers
    vec2 fc=vP.xz/.95,ci=floor(fc); float h1=fract(sin(dot(ci,vec2(12.99,78.23)))*43758.5),h2=fract(h1*91.7),h3=fract(h1*37.3); float dr=smoothstep(.50,.66,texture(uN,vP.xz*.011+.3).r); float sp=smoothstep(.34,.20,length(fract(fc)-.5-(vec2(h2,h3)-.5)*.4))*step(1.-.62*dr,h1)*(1.-smoothstep(150.,420.,dist)*.7); vec3 fl=h2<.34?vec3(.92,.66,.08):h2<.62?vec3(.90,.88,.82):h2<.84?vec3(.86,.32,.38):vec3(.46,.36,.80); alb=mix(alb,fl,sp*.9); }
  alb*=mix(1.,.50,wet); alb*=1.-joint*.55; alb*=1.-.80*ink;
  float ao=kind==7?sat(.45+.55*G.y+.25):kind==4&&length(vP.xz*vec2(1.,1.16))>112.?1.:skyvis(vP,G); ao=mix(.30,1.,ao)*(.62+.38*sat(G.y*.5+.75)); ao*=1.-.5*joint; ao*=1.-.55*ink;
  float sh=shadow(vP,G); float nl=max(dot(N,uSun),0.);
  vec3 amb=mix(vec3(.40,.38,.34),skyc(normalize(N+vec3(0.,.35,0.)))*.62,sat(N.y*.5+.62));
  vec3 bounce=vec3(.30,.19,.12)*max(dot(N,-vec3(uSun.x,-.3,uSun.z)),0.)*.35;
  vec3 c=alb*(amb*ao+bounce*ao+SUNC*nl*sh*.78);
  // wet sheen
  float rough=mix(.75,.16,wet); vec3 R=reflect(-V,N),H=normalize(V+uSun); float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);
  float nh=max(dot(N,H),0.),a2=rough*rough; a2*=a2; float D=a2/(3.14*pow(nh*nh*(a2-1.)+1.,2.));
  c+=SUNC*min(D*F*.25,6.)*nl*sh; c+=skyc(vec3(R.x,abs(R.y)+.02,R.z))*F*wet*ao*.8;
  o=vec4(c,seen);
}`;
GL.depthV = `in vec4 aI; uniform float uRv[14]; out float vR; out vec3 vP; void main(){vP=position;vR=uRv[int(aI.x+.5)];gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); if(vR<.004) gl_Position=vec4(2.,2.,2.,0.);}`;
GL.depthF = `precision highp float; uniform sampler2D uN; in float vR; in vec3 vP; out vec4 o; void main(){ if(vR<.999&&vR*1.12<vP.y/58.*.66+texture(uN,vP.xz*.012).r*.10+.02) discard; o=vec4(1.);}`;

/* ---------- mist light: how much of the air along each ray is sunlit ---------- */
GL.shaftF = GL.common + `
in vec2 vUv; out vec4 o; uniform sampler2D uD,uSh; uniform mat4 uIPV,uShM; uniform float uSteps;
void main(){ float z=texture(uD,vUv).r; vec4 p=uIPV*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 w=p.xyz/p.w; vec3 d=w-uCam; float L=min(length(d),260.); d=normalize(d);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float a=0.,s=0.;
  for(float i=0.;i<uSteps;i++){ float t=pow((i+j)/uSteps,1.6)*L; vec3 q=uCam+d*t; float den=exp(-max(q.y,0.)/9.)+.12;
    den*=.45+1.1*texture(uN,q.xz*.006+vec2(uT*.0012,q.y*.011)).r; den*=(i+1.);
    vec4 c=uShM*vec4(q,1.); vec3 e=c.xyz*.5+.5; float l=(any(lessThan(e.xy,vec2(0.)))||any(greaterThan(e.xy,vec2(1.))))?1.:step(e.z-.001,texture(uSh,e.xy).r); a+=den; s+=den*l; }
  o=vec4(s/a,0.,0.,1.); }`;
GL.blurF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uI; uniform vec2 uDir;
void main(){ vec4 c=texture(uI,vUv)*.2; c+=(texture(uI,vUv+uDir*1.4)+texture(uI,vUv-uDir*1.4))*.24; c+=(texture(uI,vUv+uDir*3.3)+texture(uI,vUv-uDir*3.3))*.16; o=c; }`;

/* ---------- opaque scene + mist + sky ---------- */
GL.compF = GL.common + `
in vec2 vUv; out vec4 o; uniform sampler2D uC,uD,uL; uniform mat4 uIPV;
void main(){ float z=texture(uD,vUv).r; vec4 p=uIPV*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 w=p.xyz/p.w; vec3 d=normalize(w-uCam); float lit=texture(uL,vUv).r; vec4 c=texture(uC,vUv);
  if(z>=1.){ o=vec4(land(d),1.); return; }
  float n=texture(uN,w.xz*.011+vec2(uT*.0021,-uT*.001)).r*.6+texture(uN,w.xz*.034-vec2(uT*.0031,0.)).r*.4;
  float t=exp(-od(uCam,w)*(.45+1.15*n)); vec3 f=fogc(d,lit); vec3 r=mix(f,mix(f,c.rgb,t),smoothstep(0.,1.,c.a)); float far=smoothstep(330.,640.,length(w-uCam)); if(far>0.) r=mix(r,land(d),far); o=vec4(r,1.); }`;

/* ---------- shared by all water ---------- */
GL.water = `
uniform sampler2D uC,uD,uL,uSh; uniform vec2 uRes; uniform mat4 uShM,uPV,uIPV; uniform float uTier;
float sunAt(vec3 p){ vec4 q=uShM*vec4(p,1.); vec3 c=q.xyz*.5+.5; float s=0.; for(int i=0;i<4;i++){ vec2 k=vec2(float(i&1)-.5,float(i>>1)-.5)*.0016; s+=step(c.z-.0014,texture(uSh,c.xy+k).r);} return s*.25; }
vec3 mist(vec3 c,vec3 p){ vec3 d=normalize(p-uCam); float lit=texture(uL,gl_FragCoord.xy/uRes).r; float n=texture(uN,p.xz*.011+vec2(uT*.0021,-uT*.001)).r*.6+texture(uN,p.xz*.034-vec2(uT*.0031,0.)).r*.4; return mix(fogc(d,lit),c,exp(-od(uCam,p)*(.45+1.15*n))); }
vec3 world(vec2 uv){ float z=texture(uD,uv).r; vec4 p=uIPV*vec4(uv*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
vec3 bg(vec2 uv){ vec3 w=world(uv),d=normalize(w-uCam); if(texture(uD,uv).r>=1.) return land(d); return mix(fogc(d,.8),texture(uC,uv).rgb,exp(-od(uCam,w))); }
float behind(){ return texture(uD,gl_FragCoord.xy/uRes).r; }
vec3 whitewater(float sh,vec3 V,float thick){ // aerated water: bright where the low sun shines through it
  float s=max(dot(-V,uSun),0.); vec3 a=vec3(.62,.72,.84); return a*(.70+.30*thick)+SUNC*sh*(.135+.10*pow(s,2.)+.16*pow(s,10.)); }
`;
GL.path = `vec3 pos(vec3 p0,vec3 v0,float t){return p0+v0*t-vec3(0.,4.905*t*t,0.);} vec3 vel(vec3 v0,float t){return v0-vec3(0.,9.81*t,0.);}`;

/* ---------- falling and rising streams ---------- */
GL.streamV = GL.common + GL.path + `
in vec3 aP,aV; in vec4 aS,aQ; // aS: T, radius, stage, seed   aQ: width, depth, kind, shell
out vec3 vP,vN; out vec4 vK; out vec2 vC; out float vR,vRv,vA; uniform vec2 uRes; uniform float uPix;
float super(float a,vec2 h,float m){ vec2 d=vec2(cos(a),sin(a)); float r=pow(pow(abs(d.x)/h.x,m)+pow(abs(d.y)/h.y,m),-1./m); return r; }
vec3 pt(float u,float a,out float tau){ float T=aS.x,r=aS.y; tau=u*T*1.03; vec3 c=pos(aP,aV,tau),v=vel(aV,tau); vec3 t=normalize(v); vec3 s=normalize(cross(aV+vec3(0.,1e-3,0.),vec3(0.,1.,0.))); vec3 n=normalize(cross(s,t));
  float trav=length(v)*tau; float m=smoothstep(0.,5.,trav/r); // the stream leaves a square spout and rounds off as it falls
  float rad= aQ.z<.5 ? super(a,mix(vec2(aQ.x,aQ.y)*.5,vec2(r),m),mix(9.,2.,sqrt(m))) : r;
  float age=aQ.z<.5?.08+.92*(1.-exp(-tau*1.5)):.34+.66*(1.-exp(-tau*1.1)); float k=length(aV)/(25.*r/max(1.,floor(r*5.+1.))); float ph=(uT-tau)*k+aS.w;
  float n1=textureLod(uN,vec2(a/6.2832+aS.w,ph*.55),0.).r-.5, n2=textureLod(uN,vec2(a/6.2832*2.,ph*1.9+.3),0.).r-.5;
  rad*=1.+(n1*.62+n2*.30)*(.06+1.15*age)*(aQ.w>.5?1.5:1.); if(aQ.w>.5) rad*=1.10+.42*age;
  vec3 w=(textureLod(uN,vec2(aS.w*3.1,ph*.13),0.).rgb-.5)*r*1.0*age; // slow wander of the whole column
  float px=length(c-uCam)*uPix; rad=max(rad,px*.55);
  return c+w+(s*cos(a)+n*sin(a))*rad; }
void main(){ float u=position.y,a=position.x*6.2831853; float tau,t2; vec3 p=pt(u,a,tau); float du=.012; vec3 pu=pt(min(u+du,1.),a,t2)-pt(max(u-du,0.),a,t2), pa=pt(u,a+.14,t2)-pt(u,a-.14,t2);
  vN=normalize(cross(pa,pu)); vec3 c=pos(aP,aV,tau); if(dot(vN,p-c)<0.) vN=-vN; vP=p; vC=vec2(position.x,tau); vK=vec4(aS.x,length(aV),aQ.z,aQ.w); vR=aS.y; vRv=smoothstep(.62,1.,uRv[int(aS.z+.5)]);
  float px=length(c-uCam)*uPix; vA=min(1.,aS.y/(px*.55)); 
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(vRv<.004||vA<.05||(aQ.w>.5&&length(c-uCam)<13.)) gl_Position=vec4(2.,2.,2.,0.); }`;
GL.streamF = GL.common + GL.water + `
in vec3 vP,vN; in vec4 vK; in vec2 vC; in float vR,vRv,vA; out vec4 o; uniform float uPass;
void main(){ if(gl_FragCoord.z>behind()+1e-6) discard; vec3 V=normalize(uCam-vP),N=normalize(vN); if(!gl_FrontFacing&&vK.w<.5&&vA>.99) discard; if(dot(N,V)<0.) N=-N;
  float tau=vC.y,r=vR; float k=vK.y/(25.*r/max(1.,floor(r*5.+1.))), ph=(uT-tau)*k; float age=vK.z<.5?.06+.94*(1.-exp(-tau*1.5)):.50+.50*(1.-exp(-tau*1.1));
  float rep=max(1.,floor(r*5.+1.)); vec2 q=vec2(vC.x*rep,ph*1.0); vec4 wp=texture(uN,vec2(vC.x*rep*1.,ph*2.6)+.4); q+=(wp.rb-.5)*vec2(.055,.16)*age;
  vec4 a=texture(uN,q*vec2(1.,1.5)), b=texture(uN,q*vec2(2.,2.3)+.31), c=texture(uN,q*vec2(4.,4.6)+.67), f=texture(uN,q*vec2(8.,11.)+.13);
  float strands=a.r*.34+b.r*.30+c.r*.22+f.g*.14; // long threads, stretched along the fall
  float nv=dot(N,V); float foam=smoothstep(.62-.50*age,.86-.34*age,strands+.12*(1.-nv)*age);
  float edge=nv+(strands-.52)*2.3*age; float al=smoothstep(.04,.10+.34*age,edge);
  if(vK.w>.5){ float h=b.r*.45+c.r*.35+f.r*.20; al=smoothstep(.50,.74,h+.05*age)*age*smoothstep(.0,.55,nv)*mix(.28,.60,smoothstep(12.,40.,distance(uCam,vP))); foam=1.; if(uPass<.5) discard; } else if(uPass>.5) discard;
  float bump=.55; vec3 S=normalize(cross(N,vec3(0.,1.,.02))); vec3 T=cross(S,N); float e=.012; 
  float gx=texture(uN,(q+vec2(e,0.))*vec2(2.,2.3)+.31).r-b.r, gy=texture(uN,(q+vec2(0.,e))*vec2(2.,2.3)+.31).r-b.r; float hx=texture(uN,(q+vec2(e*.5,0.))*vec2(4.,4.6)+.67).r-c.r;
  N=normalize(N-S*(gx*2.4+hx*1.6)*bump*2.-T*gy*1.2*bump);
  float sh=sunAt(vP); vec2 uv=gl_FragCoord.xy/uRes; vec3 vn=mat3(viewMatrix)*N; vec2 off=vn.xy*min(.05,.35*r/distance(uCam,vP)); vec3 refr=bg(uv-off); 
  float thick=nv*r*2.; refr*=exp(-thick*vec3(.40,.25,.21)); refr+=vec3(.02,.09,.12)*(1.-exp(-thick));
  vec3 R=reflect(-V,N); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 clear=mix(refr,skyc(normalize(vec3(R.x,abs(R.y)*.8+.05,R.z))),F*.85);
  float sp=pow(max(dot(R,uSun),0.),90.); clear+=SUNC*sp*sh*1.6; float through=pow(max(dot(-V,uSun),0.),6.); clear+=SUNC*through*sh*.10*vec3(.8,1.,1.);
  vec3 w=whitewater(sh,V,strands)*mix(.50+.90*smoothstep(.25,.75,b.r*.4+c.r*.35+f.r*.25),.92,.45*smoothstep(26.,9.,distance(uCam,vP))); w*=.80+.20*N.y+.12;
  vec3 tint=vK.z>.5?vec3(1.16,.86,.40):vec3(.50,.82,1.12); vec3 col=mix(clear*mix(vec3(1.),tint,.55),w*tint,sat(foam)); col=mist(col,vP); al*=vRv*vA; if(al<.02) discard; o=vec4(col,al); }`;

/* ---------- pools, flowing channels ---------- */
GL.poolV = GL.common + `
in vec4 aB; in vec4 aF; out vec3 vP; flat out vec4 vB; out vec4 vF; out float vRv; uniform vec4 uDrop; uniform float uPatch; out float vH;
// a drop striking still water: crater, rising bead, then rings
float hdrop(vec2 p){ float t=uDrop.w; if(t<0.) return 0.; float d=length(p-uDrop.xz); float R=.42*sqrt(t)+.0; float env=exp(-t*.8);
  float cr=-.085*exp(-d*d/.006)*sin(min(t*4.2,3.1416))*step(t,.75); float j=.062*exp(-d*d/.0024)*sin(sat((t-.55)/.9)*3.1416);
  float w=0.; for(int i=0;i<4;i++){ float ti=t-float(i)*.42; if(ti>0.){ float x=(d-ti*.34)/(.035+.018*ti); w+=.017*exp(-x*x)*cos(x*1.7)*exp(-ti*.55)/(1.+d*3.)*(i==0?1.:.75);} }
  return (cr+j+w)*smoothstep(1.9,1.1,d); }
void main(){ vec3 p=position; vH=0.; if(aF.w>1.5){ if(uDrop.w<0.) p.y-=.03; else { float h=hdrop(p.xz); p.y+=h+.012*smoothstep(1.85,1.6,length(p.xz-uDrop.xz)); vH=h; } }
  vP=p; vB=aB; vF=aF; vRv=smoothstep(.55,.95,uRv[int(aB.w+.5)]); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(vRv<.004) gl_Position=vec4(2.,2.,2.,0.); }`;
GL.poolF = GL.common + GL.water + `
in vec3 vP; flat in vec4 vB; in vec4 vF; in float vRv,vH; out vec4 o; uniform sampler2D uImp; uniform vec4 uDrop;
float hdrop(vec2 p){ float t=uDrop.w; if(t<0.) return 0.; float d=length(p-uDrop.xz); float w=0.;
  float cr=-.085*exp(-d*d/.006)*sin(min(t*4.2,3.1416))*step(t,.75); float j=.062*exp(-d*d/.0024)*sin(sat((t-.55)/.9)*3.1416);
  for(int i=0;i<4;i++){ float ti=t-float(i)*.42; if(ti>0.){ float x=(d-ti*.34)/(.035+.018*ti); w+=.017*exp(-x*x)*cos(x*1.7)*exp(-ti*.55)/(1.+d*3.)*(i==0?1.:.75);} } return (cr+j+w)*smoothstep(1.9,1.1,d); }
float hgt(vec2 p,out float foam,bool full){ float h=(texture(uN,p*.045+uT*vec2(.006,.004)).r-.5)*.16+(texture(uN,p*.13-uT*vec2(.011,.006)).r-.5)*.055+(texture(uN,p*.42+uT*vec2(.02,-.017)).g-.5)*.012; foam=0.;
  int b=int(vB.x+.5); for(int i=0;i<8;i++){ vec4 m=texelFetch(uImp,ivec2(i,b),0); if(m.z<=0.) break; float on=smoothstep(.62,1.,uRv[int(m.w+.5)]); if(on<.01) continue; float d=length(p-m.xy),r=m.z; float x=d/r;
    float w=min(r,.8); h+=on*w*.16*exp(-x*.42)*sin(d*5.2/sqrt(w+.1)-uT*8.5/sqrt(w+.15)+texture(uN,p*.07).r*5.)*smoothstep(.0,1.5,x);
    if(!full||x>7.5) continue; vec2 dr=(p-m.xy)/(d+.05); float n=0.; for(int e=0;e<2;e++){ float ph=fract(uT*.42+float(e)*.5+float(i)*.21); vec2 o2=p-dr*(ph-.5)*(1.1+w*1.6); float wt=1.-abs(ph*2.-1.); n+=wt*(texture(uN,o2*.17+float(e)*.37+float(i)*.3).r*.40+texture(uN,o2*.52+float(e)*.21).r*.32+texture(uN,o2*1.3).b*.28); }
    foam=max(foam,on*smoothstep(.30,.72,n+.95*exp(-x*.40)-.40)*smoothstep(7.,1.,x)); } return h; }
void main(){ if(gl_FragCoord.z>behind()+1e-6) discard; vec2 p=vP.xz; if(vF.w<.5&&uDrop.w>=0.&&int(vB.x+.5)==int(vB.x+.5)&&length(p-uDrop.xz)<1.8&&abs(vP.y-uDrop.y)<.4) discard;
  vec3 V=normalize(uCam-vP); float dist=distance(uCam,vP); float fo,f1; vec3 N; float e=clamp(dist*.004,.004,.25);
  if(vF.w>.5&&vF.w<1.5){ vec2 d=normalize(vF.xy+1e-5),s=vec2(-d.y,d.x); float u=dot(p,d),w=dot(p,s); float t=uT*vF.z; vec2 q=vec2(w*.35,(u-t)*.07);
    float a=texture(uN,q).r,b=texture(uN,q*3.1).r; float ax=texture(uN,q+vec2(.02,0.)).r-a,ay=texture(uN,q+vec2(0.,.02)).r-a; float bx=texture(uN,q*3.1+vec2(.02,0.)).r-b; vec2 g=s*(ax*1.6+bx*1.3)+d*ay*.7; N=normalize(vec3(-g.x,1.,-g.y)); fo=smoothstep(.62,.78,a*.5+b*.5)*.7; }
  else { float h=hgt(p,fo,true); N=normalize(vec3(-(hgt(p+vec2(e,0.),f1,false)-h)/e,1.,-(hgt(p+vec2(0.,e),f1,false)-h)/e));
    if(uDrop.w>=0.&&vF.w>1.5){ float k=.004; float a=hdrop(p); N=normalize(N+vec3(-(hdrop(p+vec2(k,0.))-a)/k,0.,-(hdrop(p+vec2(0.,k))-a)/k)); } }
  N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(40.,190.,dist)*.6)); if(dot(N,V)<.02) N=normalize(N+V*(.04-dot(N,V)));
  vec2 uv=gl_FragCoord.xy/uRes; vec3 vn=mat3(viewMatrix)*(N-vec3(0.,1.,0.)); vec2 r2=uv+vn.xy*clamp(1.4/dist,0.,.10); vec3 w=world(r2); if(w.y>vP.y+.05){r2=uv;w=world(uv);} vec3 bed=bg(r2); float dep=max(vP.y-w.y,0.)*1.0+distance(w,vP)*.35;
  // sunlight gathered on the floor of the basin
  float ca=texture(uN,w.xz*.23+uT*.013).b*texture(uN,w.xz*.19-uT*.016).b; float sh=sunAt(vP); bed*=1.+sh*1.5*smoothstep(.20,.46,ca); 
  vec3 body=bed*exp(-dep*vec3(.55,.37,.34))+vec3(.012,.105,.135)*(1.-exp(-dep*.9))*(1.+1.5*sh);
  vec3 R=reflect(-V,N); R.y=sqrt(R.y*R.y+.021); R=normalize(R); vec3 rf=skyc(R);
  if(uTier>.5&&dot(N,V)<.75){ float st=.5+dist*.012; vec3 q=vP; for(int i=0;i<12;i++){ q+=R*st; st*=1.38; vec4 c=uPV*vec4(q,1.); vec2 u=c.xy/c.w*.5+.5; if(c.w<0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) break; float zz=texture(uD,u).r, zq=c.z/c.w*.5+.5; if(zq>zz){ vec3 hit=world(u); if(distance(hit,q)<st*2.2+.6){ float ed=smoothstep(0.,.08,min(min(u.x,1.-u.x),min(u.y,1.-u.y))); rf=mix(rf,bg(u),ed);} break; } } }
  float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 col=mix(body,rf,F); vec3 H=normalize(V+uSun); col+=SUNC*pow(max(dot(N,H),0.),420.)*sh*3.5;
  vec3 wh=whitewater(sh,V,.7)*.86; col=mix(col,wh,sat(fo)*.88); col=mist(col,vP); o=vec4(col,vRv); }`;

/* ---------- droplets and drifting spray ---------- */
GL.dropV = GL.common + GL.path + `
in vec3 aP,aV; in vec4 aS,aR; in float aK; out vec2 vU; out vec3 vP; out float vA,vRv; uniform float uPix;
void main(){ float T=aS.x,r=aS.y; vec3 p,v; float life; 
  if(aK<.5){ float x=fract(aR.x+uT/T*(.94+.12*aR.y)); float tau=x*T; v=vel(aV,tau); vec3 s=normalize(cross(aV+vec3(0.,1e-3,0.),vec3(0.,1.,0.))); vec3 n=normalize(cross(s,normalize(v))); float a=aR.y*6.2832+floor(aR.x*9.);
    p=pos(aP,aV,tau)+(s*cos(a)+n*sin(a))*r*(1.02+aR.z*aR.z*tau*.95); life=smoothstep(0.,.25,x)*smoothstep(1.,.94,x); }
  else { float L=.55+.75*aR.z*min(1.6,.6+r); float x=fract(aR.x+uT/L); float tau=x*L; vec3 e=pos(aP,aV,T); vec3 iv=vel(aV,T); float a=aR.y*6.2832; float up=(1.2+3.6*aR.w)*sqrt(r+.12)*1.5; vec3 v0=vec3(cos(a),0.,sin(a))*(.7+2.*aR.z)*sqrt(r+.1)*1.35+vec3(iv.x,0.,iv.z)*.10+vec3(0.,up,0.); v=v0-vec3(0.,9.81*tau,0.); p=e+vec3(cos(a),0.,sin(a))*r*aR.w+v0*tau-vec3(0.,4.905*tau*tau,0.); life=smoothstep(1.,.7,x)*step(e.y-.05,p.y); }
  float d=distance(p,uCam); float sz=(.007+.024*aR.w*aR.w*aR.w)*(.7+.8*min(r,1.)); float px=d*uPix; vA=life*min(1.,1.3*sz/(px*.8)); sz=max(sz,px*.8);
  vec3 F=normalize(p-uCam); vec3 along=v-F*dot(v,F); float sp=length(along); vec3 A=along/max(sp,1e-3), B=normalize(cross(A,F)); vec2 q=position.xy; vU=q; float str=min(sp*.009,sz*4.);
  p+=A*q.y*(sz+str)+B*q.x*sz; vP=p; vRv=smoothstep(.62,1.,uRv[int(aS.z+.5)]); vA*=mix(1.,.55,sat(str/(sz*4.))); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(vRv<.004||vA<.02||d<.5) gl_Position=vec4(2.,2.,2.,0.); }`;
GL.dropF = GL.common + GL.water + `in vec2 vU; in vec3 vP; in float vA,vRv; out vec4 o;
void main(){ float r=dot(vU,vU); if(r>1.||gl_FragCoord.z>behind()) discard; vec3 V=normalize(uCam-vP); float sh=sunAt(vP); vec3 c=whitewater(sh,V,1.)*1.15; o=vec4(mist(c,vP),(1.-r)*vA*vRv*.85); }`;
GL.puffV = GL.common + GL.path + `
in vec3 aP,aV; in vec4 aS,aR; out vec2 vU; out vec3 vP; out float vA,vRv,vS; flat out float vZ;
void main(){ float r=aS.y; float L=5.+4.*aR.z; float x=fract(aR.x+uT/L); vec3 e=pos(aP,aV,aS.x); vec3 iv=vel(aV,aS.x); float a=aR.y*6.2832; float R=.5+r*2.; vec3 p=e+vec3(cos(a),0.,sin(a))*R*(.35+1.5*x)*aR.w+vec3(.5,.0,.12)*x*x*3.*R+vec3(0.,R*(.15+1.5*x*(.4+aR.z)),0.);
  float s=R*(.8+1.9*x); vA=smoothstep(0.,.18,x)*pow(1.-x,1.5)*min(.34,.10+.22*r); vec3 F=normalize(p-uCam),B=normalize(cross(F,vec3(0.,1.,0.))),U=cross(B,F); vU=position.xy; vP=p+(B*vU.x+U*vU.y)*s; vS=s; vZ=aR.x*7.+aR.y; vRv=smoothstep(.62,1.,uRv[int(aS.z+.5)]);
  vA*=smoothstep(s*.6,s*2.2,distance(p,uCam)); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); if(vRv<.004) gl_Position=vec4(2.,2.,2.,0.); }`;
GL.puffF = GL.common + GL.water + `in vec2 vU; in vec3 vP; in float vA,vRv,vS; flat in float vZ; out vec4 o;
void main(){ float r=length(vU); if(r>1.) discard; float n=texture(uN,vU*.16+vZ+uT*.006).r*.65+texture(uN,vU*.42+vZ*1.7-uT*.01).r*.35; float a=smoothstep(1.,.1,r+(n-.5)*.9)*smoothstep(.25,.7,n+.18); vec3 w=world(gl_FragCoord.xy/uRes); float dz=distance(w,uCam)-distance(vP,uCam); a*=smoothstep(0.,vS*.6,dz)*vA*vRv; if(a<.003) discard; vec3 V=normalize(uCam-vP); o=vec4(mist(whitewater(sunAt(vP),V,.9)*.95,vP),a); }`;

/* ---------- the single drop ---------- */
GL.beadV = GL.common + `out vec3 vN,vP; uniform vec3 uBP; uniform vec4 uBS; void main(){ vec3 q=position; float y=q.y; // slow wobble as it falls
  float w=1.+uBS.y*(1.5*y*y-.5); q*=w; q.xz*=1.-uBS.z*smoothstep(-.2,1.2,y); vN=normalize(position*vec3(1.+uBS.y*.7,1.-uBS.y,1.+uBS.y*.7)); vP=uBP+q*uBS.x; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
GL.beadF = GL.common + GL.water + `in vec3 vN,vP; out vec4 o; uniform vec3 uBP; uniform vec4 uBS;
vec3 world2(vec3 d){ vec3 s=land(d); vec4 c=uPV*vec4(vP+d*30.,1.); vec2 u=c.xy/c.w*.5+.5; if(c.w>0.&&d.y>0.){ float m=smoothstep(.0,.12,min(min(u.x,1.-u.x),min(u.y,1.-u.y))); u=clamp(u,0.,1.); if(texture(uD,u).r<1.) s=mix(s,bg(u),m*.92); }
  vec2 o2=vP.xz-vec2(2.,-1.),h=d.xz; float A=dot(h,h)+1e-5,B=dot(o2,h),C=dot(o2,o2)-5.62*5.62; float tc=(-B+sqrt(max(B*B-A*C,0.)))/A; float yr=vP.y+d.y*tc; float rk=texture(uN,vec2(atan(d.x,d.z)*2.,yr*.6)).r;
  vec3 rim=mix(vec3(.10,.09,.085)*(.6+rk),SUNC*vec3(.075,.07,.06),smoothstep(36.30,36.42,yr)*smoothstep(.35,.7,rk)*.7); s=mix(s,rim,smoothstep(36.46,36.41,yr));
  if(yr<36.){ float t=(36.-vP.y)/d.y; vec3 p=vP+d*t; vec2 w=(texture(uN,p.xz*.17+uT*.01).rg-.5)*.26; vec3 n=normalize(vec3(w.x,1.,w.y)); vec3 r=reflect(d,n); r.y=abs(r.y)+.03; float f=.02+.98*pow(1.-max(dot(-d,n),0.),5.); s=mix(vec3(.03,.16,.19)*(.6+texture(uN,p.xz*.35).r),skyc(normalize(r)),f); }
  return s; }
void main(){ vec3 V=normalize(uCam-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.); vec3 t=refract(-V,N,.752); float b=-dot(t,N); vec3 p2=vP+t*2.*b*uBS.x; vec3 n2=normalize(p2-uBP); vec3 e; vec3 c=vec3(0.);
  for(int i=0;i<3;i++){ float eta=1.325+.006*float(i); e=refract(t,-n2,eta); if(dot(e,e)<.01) e=reflect(t,-n2); c[i]=world2(normalize(e))[i]; }
  c*=mix(vec3(.80,.90,.93),vec3(1.),nv); float F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); vec3 s=skyc(vec3(R.x,abs(R.y),R.z))*(R.y<0.?.35:1.)+SUNC*14.*pow(max(dot(R,uSun),0.),1500.); c=mix(c,s,F)+SUNC*8.*pow(max(dot(R,uSun),0.),1400.)*.25; 
  c*=mix(.5,1.,smoothstep(0.,.33,nv)); o=vec4(c,1.); }`;

/* ---------- lens ---------- */
GL.cocF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uI,uD,uDW; uniform mat4 uIP; uniform vec4 uLens; // focus, aperture, aspect
float lin(float z){ vec4 p=uIP*vec4(0.,0.,z*2.-1.,1.); return -p.z/p.w; }
void main(){ float z=lin(min(texture(uD,vUv).r,texture(uDW,vUv).r)); float c=clamp((1./uLens.x-1./z)*uLens.y,-1.,1.); vec3 k=texture(uI,vUv).rgb; o=vec4(min(k,vec3(9.)),c); }`;
GL.dofF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uI; uniform vec4 uLens; uniform float uTaps;
void main(){ vec4 c=texture(uI,vUv); float R=.022; float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.2832; vec3 s=c.rgb; float w=1., cov=abs(c.a);
  for(float i=0.;i<uTaps;i++){ float r=sqrt((i+.5)/uTaps); float t=a+i*2.39996; vec2 d=vec2(cos(t)/uLens.z,sin(t))*r*R; vec4 q=texture(uI,vUv+d); float k=abs(q.a); if(q.a>c.a) k=min(k,max(abs(c.a),0.)+0.); // far blur never bleeds over a sharp foreground
    float m=smoothstep(r-.12,r+.02,k); s+=q.rgb*m; w+=m; cov=max(cov,m*k*(q.a<c.a?1.:0.)*.8); } o=vec4(s/w,cov); }`;
GL.brightF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uI; void main(){ vec3 c=min(texture(uI,vUv).rgb,vec3(12.)); float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.75,2.4,l),1.); }`;
GL.finF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uI,uB,uB1,uB2; uniform vec2 uRes; uniform float uG,uExp,uDof;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uI,vUv).rgb; if(uDof>.5){ vec4 b=texture(uB,vUv); c=mix(c,b.rgb,smoothstep(.02,.09,b.a)); } c+=texture(uB1,vUv).rgb*.10+texture(uB2,vUv).rgb*.13;
  c*=uExp; vec2 q=vUv-.5; c*=1.-dot(q,q)*.26; c=aces(c); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.30); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.16);
  float g=fract(sin(dot(gl_FragCoord.xy+uG,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+g*.022,1.); }`;
