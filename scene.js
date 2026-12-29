import * as THREE from 'three';
const HD=await(await fetch('./hands.json')).json();
const BD=await(await fetch('./body.json')).json();
import {makeSwing,V} from './kin.js';
export {THREE,V,makeSwing};
const v3=a=>new THREE.Vector3(a[0],a[1],a[2]);
export const COL={face:0xff7a1a,back:0x4aa8ff,down:0xffb020,thru:0xff5d5d,lead:0xf4f6f8,trail:0xd9976c};
const L={body:1,arms:2,shaft:3,head:4,fx:5,stub:6,ground:7,arrow:8};
export const LAYERS=L;
const geoCache={};
function handGeo(n){if(geoCache[n])return geoCache[n];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(HD[n].p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(HD[n].c,3));g.setIndex(HD[n].i);g.computeVertexNormals();return geoCache[n]=g}
const mat=(c,sh=30,sp=0x333333)=>new THREE.MeshPhongMaterial({color:c,shininess:sh,specular:sp});
function setLayer(o,l){o.traverse(m=>m.layers.set(l));return o}
function lathe(pts,m,seg=28){const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);return new THREE.Mesh(g,m)}
// limb: unit-length along +Y with radius profile
const limb=(prof,m)=>lathe(prof.map(p=>[p[0],p[1]]),m);
function place(mesh,a,b){const d=V.sub(b,a),l=V.len(d);mesh.position.set(...a);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v3(V.norm(d)));mesh.scale.set(1,l,1)}
function ik(a,b,l1,l2,pole){let d=V.sub(b,a),D=V.len(d);const u=V.norm(d);D=Math.min(D,(l1+l2)*.9995);const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=V.norm(V.sub(pole,V.mul(u,V.dot(pole,u))));return V.add(a,V.add(V.mul(u,x),V.mul(p,h)))}
const HS=1.18; // club head drawn slightly large so the face reads on a phone
function ringAt(h,x,y,z){const m=new THREE.MeshBasicMaterial({color:0xffffff}),t=new THREE.Mesh(new THREE.TorusGeometry(.0085,.0014,10,36),m),d=new THREE.Mesh(new THREE.SphereGeometry(.0022,12,10),m);t.position.set(x,y,z);d.position.set(x,y,z);t.name=d.name='ring';t.visible=d.visible=false;h.add(t,d)}
function clubHead(kind){
  const g=new THREE.Group(),steel=mat(0x9aa6b2,90,0xaaaaaa),dark=mat(0x2a3038,80,0x888888),face=new THREE.MeshPhongMaterial({color:COL.face,emissive:0x5a2400,shininess:40});
  const line=new THREE.MeshBasicMaterial({color:0x4a1c00});
  if(kind=='driver'||kind=='fairway'){const fair=kind=='fairway';
    const s=new THREE.SphereGeometry(1,56,40),p=s.attributes.position,lo=(fair?15:10.5)*Math.PI/180;
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      let X=-.050+x*.062,Y=.030+(y>0?y*.033:y*.030),Z=.040+z*.060;
      if(x>0){const k=.62;X=-.050+Math.min(x*1.35,k+(x-k)*.10)*.062/k*.78;}
      else{Z=.040+z*.060*(1-.10*x*x)}
      X-=(Y-.03)*Math.tan(lo)*(.3+.7*sm(-.25,.55,x));p.setXYZ(i,X,Y,Z)}
    s.computeVertexNormals();g.add(new THREE.Mesh(s,dark));
    const sh=new THREE.Shape();sh.absellipse(0,0,.047,.0245,0,Math.PI*2);
    const f=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.003,bevelEnabled:true,bevelSize:.002,bevelThickness:.0012,bevelSegments:3,curveSegments:40}),face);
    const h=new THREE.Group();h.add(f);for(let i=-3;i<=3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.05-Math.abs(i)*.006,.0011,.001),line);b.position.set(0,i*.0055,.0046);h.add(b)}
    h.rotation.order='YXZ';h.rotation.y=Math.PI/2;h.rotation.x=-lo;h.position.set(-.0030,.030,.042);g.add(h);ringAt(h,0,fair?-.001:.005,.0075);
  }else{
    const loft=(kind=='wedge'?52:32)*Math.PI/180,tall=kind=='wedge'?1.12:1;
    const o=[[-.004,.006],[.010,.001],[.035,-.001],[.060,.002],[.074,.010],[.081,.026],[.081,.044],[.076,.055],[.068,.058],[.045,.046],[.020,.034],[.006,.030],[-.006,.028]].map(p=>[p[0],p[1]*tall]);
    const mk=(pts,depth,m,bev)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),true,'catmullrom',.35).getPoints(90),sh=new THREE.Shape(c.map(q=>new THREE.Vector2(q.x,q.y)));
      return new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:3,curveSegments:1})};
    const bg=mk(o,.014,steel,.0015),p=bg.attributes.position;
    for(let i=0;i<p.count;i++){const z=p.getZ(i),y=p.getY(i);p.setZ(i,(z-.014)*(1.25-.85*Math.min(1,Math.max(0,y/.055))))}bg.computeVertexNormals();
    const c0=[.040,.026*tall],inn=o.slice(2,10).map(q=>[c0[0]+(q[0]-c0[0])*.86,c0[1]+(q[1]-c0[1])*.84]);inn.push([.016,.029*tall],[.013,.012*tall]);
    const fg=mk(inn,.0012,face,.0006);const h=new THREE.Group();h.add(new THREE.Mesh(bg,steel));const fm=new THREE.Mesh(fg,face);fm.position.z=.0012;h.add(fm);
    for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.044,.0010,.0008),line);b.position.set(.040,(.008+i*.0047)*tall,.0034);h.add(b)}
    ringAt(h,.040,(kind=='wedge'?.0165:.0185)*tall,.0055);
    // Shape X=toe(+out) , Y=up, Z=face normal -> frame (x=f,y=up,z=out): rotate so shapeX->z, shapeZ->x (mirror-free via scale)
    const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(-Math.sin(loft),Math.cos(loft),0),new THREE.Vector3(Math.cos(loft),Math.sin(loft),0));
    const w=new THREE.Group();h.traverse(q=>{if(q.isMesh){q.material=q.material.clone();q.material.side=THREE.DoubleSide}});w.matrixAutoUpdate=false;w.matrix.copy(m);w.add(h);g.add(w);
  }
  g.scale.setScalar(HS);if(kind=='driver')g.position.x=.020;if(kind=='fairway'){g.scale.set(HS*.86,HS*.70,HS*.90);g.position.x=.017}return g}
function arrow(len,r,color){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color});const a=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len*.78,14),m);a.position.y=len*.39;const b=new THREE.Mesh(new THREE.ConeGeometry(r*3,len*.24,20),m);b.position.y=len*.88;g.add(a,b);return g}

// one continuous skinned arm: shoulder -> elbow -> wrist -> into the hand
const NR=64,NS=30,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const PU=[[0,.030],[.35,.034],[.60,.0415],[.75,.0420],[1,.0385]],PF=[[0,.0395],[.10,.0425],[.25,.0440],[.45,.0400],[.65,.0335],[.85,.0275],[1,.0262]],ip=(P,x)=>{let i=0;while(i<P.length-2&&x>P[i+1][0])i++;const t=sm(P[i][0],P[i+1][0],x);return P[i][1]+(P[i+1][1]-P[i][1])*t};
class Arm extends THREE.Mesh{constructor(m,lead){const g=new THREE.BufferGeometry(),n=NR*(NS+1);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));const I=[];for(let i=0;i<NR-1;i++)for(let j=0;j<NS;j++){const a=i*(NS+1)+j,b=a+NS+1;I.push(a,a+1,b,b,a+1,b+1)}g.setIndex(I);super(g,m);this.material=m.clone();this.material.side=THREE.DoubleSide;this.lead=lead;this.frustumCulled=false}
 shape(S,E,W,hd,hn){ // hd: hand direction, hn: back-of-hand normal
  const u1=V.norm(V.sub(E,S)),u2=V.norm(V.sub(W,E)),l1=V.len(V.sub(E,S)),l2=V.len(V.sub(W,E)),be=.052,bw=.030,ext=.026,Lt=l1+l2+ext,pos=this.geometry.attributes.position,nor=this.geometry.attributes.normal,col=this.geometry.attributes.color;
  const q=(a,b,c,t)=>V.add(V.add(V.mul(a,(1-t)*(1-t)),V.mul(b,2*t*(1-t))),V.mul(c,t*t));
  const at=x=>{if(x<l1-be)return V.add(S,V.mul(u1,x));if(x<l1+be)return q(V.add(E,V.mul(u1,-be)),E,V.add(E,V.mul(u2,be)),(x-l1+be)/(2*be));if(x<l1+l2-bw)return V.add(E,V.mul(u2,x-l1));if(x<l1+l2+Math.min(bw,ext))return q(V.add(W,V.mul(u2,-bw)),W,V.add(W,V.mul(hd,Math.min(bw,ext))),(x-l1-l2+bw)/(bw+Math.min(bw,ext)));return V.add(W,V.mul(hd,x-l1-l2))};
  let out=V.sub(V.mul(u1,1),u2);const bend=V.len(out);out=bend>.02?V.norm(out):V.norm(V.sub(hn,V.mul(u1,V.dot(hn,u1))));
  const XS=[];for(let i=0;i<NR;i++)XS.push(Lt*i/(NR-1));if(this.lead){const xc=l1+l2*.865,k=XS.findIndex(q=>q>xc);XS[k-1]=xc-.0004;XS[k]=xc+.0004}
  const C=XS.map(at),T=[];for(let i=0;i<NR;i++)T.push(V.norm(V.sub(C[Math.min(NR-1,i+1)],C[Math.max(0,i-1)])));
  const P=[];for(let i=0;i<NR;i++){const x=XS[i],t=T[i],fx=(x-l1)/l2,k=sm(.15,.95,fx);let n=V.add(V.mul(out,1-k),V.mul(hn,k));n=V.norm(V.sub(n,V.mul(t,V.dot(n,t))));const w=V.cross(t,n);
   let r=x<l1?ip(PU,x/l1):ip(PF,Math.min(1,fx));const e=sm(.45,1,fx),a=r*(1+.17*e),b=r*(1-.22*e),hs=sm(.985,1.10,fx);const sh=1-.42*hs,el=Math.exp(-(((x-l1)/.030)**2)),cuff=this.lead?sm(.862,.868,fx)*(.0016+.0012*Math.exp(-(((fx-.875)/.012)**2))):0;
   for(let j=0;j<=NS;j++){const A=j/NS*Math.PI*2,c=Math.cos(A),s=Math.sin(A);let rr=1;rr+=el*.13*Math.max(0,c)**3*Math.min(1,.4+bend);rr+=.055*sm(.05,.25,fx)*(1-sm(.35,.7,fx))*Math.max(0,-c*.7+s*.7);
    rr+=.09*Math.exp(-(((fx-.955)/.035)**2))*Math.max(0,c*.55+s*.83)**6; // wrist bone
    const pp=V.add(C[i],V.add(V.mul(n,(b*c*rr)*sh+cuff*c),V.mul(w,(a*s*rr)*sh+cuff*s))),m=i*(NS+1)+j;pos.setXYZ(m,...pp);P.push(pp);
    if(this.lead&&fx>.865)col.setXYZ(m,1.30,2.97,6.2);else{const d=1-.10*el*Math.max(0,c)-.05*Math.max(0,-c);col.setXYZ(m,d,d*(1-.03*el),d*(1-.04*el))}}}
  for(let i=0;i<NR;i++)for(let j=0;j<=NS;j++){const J=NS+1,a=P[Math.min(NR-1,i+1)*J+j],b=P[Math.max(0,i-1)*J+j],c=P[i*J+(j+1)%NS],d=P[i*J+(j+NS-1)%NS];nor.setXYZ(i*J+j,...V.norm(V.cross(V.sub(a,b),V.sub(c,d))).map(v=>-v))}
  pos.needsUpdate=nor.needsUpdate=col.needsUpdate=true}}
class Skin extends THREE.Mesh{constructor(D,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(D.p.length),3));g.setAttribute('by',new THREE.BufferAttribute(new Float32Array(D.p.length).map((_,i)=>i<D.p.length/3?D.p[i*3+1]:0).slice(0,D.p.length/3),1));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(D.p.length),3));g.setIndex(D.i);super(g,m);this.D=D;this.frustumCulled=false}
 skin(B){const{p,b,w}=this.D,o=this.geometry.attributes.position.array,E=B.map(m=>m.elements);for(let i=0,n=p.length/3;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];let X=0,Y=0,Z=0;for(let k=0;k<4;k++){const q=w[i*4+k];if(!q)continue;const e=E[b[i*4+k]];X+=q*(e[0]*x+e[4]*y+e[8]*z+e[12]);Y+=q*(e[1]*x+e[5]*y+e[9]*z+e[13]);Z+=q*(e[2]*x+e[6]*y+e[10]*z+e[14])}o[i*3]=X;o[i*3+1]=Y;o[i*3+2]=Z}this.geometry.attributes.position.needsUpdate=true;this.geometry.computeVertexNormals()}}
const clothMat=()=>{const m=new THREE.MeshPhongMaterial({color:0xffffff,shininess:9,specular:0x111111,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float by;varying float vBy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBy=by;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vBy;').replace('#include <color_fragment>',`#include <color_fragment>\nvec3 sh=vec3(.050,.158,.388),tr=vec3(.584,.624,.680),bl=vec3(.014,.019,.027);float bt=${BD.belt.toFixed(4)};diffuseColor.rgb=vBy>bt+.015?sh:(vBy>bt-.017?bl:tr);`)};return m};
export class Golfer{
 constructor(kind){
  this.S=makeSwing(kind);kind=kind.replace('_am','');const S=this.S,c=S.c,g=this.g=new THREE.Group();
  const shirt=mat(0x3f6fa8,12,0x111111),pants=mat(0xc9ced6,8,0x111111),skin=mat(COL.trail,18,0x222222),glove=mat(COL.lead,18,0x222222),shoe=mat(0xf2f2f2,30),cap=mat(0xf4f6f8,10,0x111111);
  this.mats={shirt,pants,skin,glove};
  const add=(m,l,sh=true)=>{setLayer(m,l);m.traverse(q=>{q.castShadow=sh;});g.add(m);return m};
  const sph=(r,m,l)=>add(new THREE.Mesh(new THREE.SphereGeometry(r,28,20),m),l);
  // skinned human body (MakeHuman CC0 base), clothed
  this.cloth=add(new Skin(BD.cloth,clothMat()),L.body);this.headM=new THREE.Group();const hs=this.headS=new Skin(BD.head,new THREE.MeshPhongMaterial({color:COL.trail,shininess:20,specular:0x2a1a14}));this.headM.add(hs);
  const capG=this.capG=new THREE.Group();capG.matrixAutoUpdate=false;{const pr=new THREE.SphereGeometry(1,44,26,0,Math.PI*2,0,Math.PI*.52),m1=new THREE.Mesh(pr,cap);m1.scale.set(.0915,.088,.1165);m1.position.set(0,1.7255,.0400);m1.rotation.x=.10;capG.add(m1);
   const sh=new THREE.Shape();sh.moveTo(-.078,0);sh.bezierCurveTo(-.078,.055,-.045,.092,0,.092);sh.bezierCurveTo(.045,.092,.078,.055,.078,0);sh.bezierCurveTo(.045,.022,-.045,.022,-.078,0);const bg=new THREE.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,curveSegments:24}),p=bg.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i);p.setZ(i,p.getZ(i)+X*X*2.4)}bg.computeVertexNormals();const br=new THREE.Mesh(bg,cap);br.rotation.x=Math.PI/2+.16;br.position.set(0,1.728,.112);capG.add(br);
   for(const q of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.0125,18,14),mat(0xf5f3ee,60)),i=new THREE.Mesh(new THREE.SphereGeometry(.0062,14,10),mat(0x3a2a1e,80));e.position.set(q*BD.rest.eye[0],BD.rest.eye[1],BD.rest.eye[2]-.012);i.position.set(q*BD.rest.eye[0],BD.rest.eye[1]-.002,BD.rest.eye[2]-.0045);capG.add(e,i)}}
  this.headM.add(capG);add(this.headM,L.body);
  this.leg=[0,1].map(()=>({f:(()=>{const q=new THREE.Group(),el=(rx,ry,rz,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,40,26),m);o.scale.set(rx,ry,rz);return o};const a=el(.046,.040,.130,shoe);a.position.set(0,.040,.058);const t=el(.048,.030,.060,shoe);t.position.set(0,.032,.120);const so=el(.051,.015,.140,mat(0x30363e));so.position.set(0,.014,.058);const an=el(.045,.055,.055,shoe);an.position.set(0,.060,-.018);q.add(a,t,so,an);return add(q,L.body)})()}));
  // arms: sleeve + bare arm
  const up=[[0,-.04],[.050,0],[.049,.3],[.042,.75],[.038,1],[0,1.03]],sl=[[0,-.10],[.058,-.02],[.061,.15],[.058,.55],[.056,.56],[.045,.555]],fo=[[0,-.03],[.038,0],[.043,.18],[.039,.5],[.030,.85],[.0265,1],[0,1.03]];
  const skinV=new THREE.MeshPhongMaterial({color:COL.trail,vertexColors:true,shininess:22,specular:0x2a1a14}),gloveV=new THREE.MeshPhongMaterial({color:COL.lead,vertexColors:true,shininess:14,specular:0x222222});this.mats.skinV=skinV;this.mats.gloveV=gloveV;
  this.arm=[0,1].map(i=>({sl:new THREE.Object3D(),d:sph(.029,skin,L.arms),m:add(new Arm(skinV,i==0),L.arms)}));
  // forearm stripe: shows forearm rotation
  this.stripe=[0].map(()=>add(new THREE.Mesh(new THREE.CapsuleGeometry(.0075,1,6,14),new THREE.MeshBasicMaterial({color:0x35d0a5})),L.arms,false));
  // club
  this.club=new THREE.Group();g.add(this.club);
  const Le=S.Le,al=c.plane*Math.PI/180;
  const grip=lathe([[0,-.104],[.0150,-.102],[.0148,-.05],[.0115,.165],[0,.166]],mat(0x15181c,10));grip.rotation.x=Math.PI/2;
  const shaft=lathe([[.0082,.16],[.0052,Le-.05]],mat(0xcdd5dd,120,0xffffff),16);shaft.rotation.x=Math.PI/2;
  const stub=lathe([[.0052,Le-.26],[.0052,Le-.075],[.0085,Le-.074],[.0088,Le-(kind=='driver'?.030:kind=='fairway'?.018:.014)],[0,Le-(kind=='driver'?.030:kind=='fairway'?.018:.014)]],mat(0xcdd5dd,120,0xffffff),18);stub.rotation.x=Math.PI/2;
  this.club.add(setLayer(grip,L.arms),setLayer(shaft,L.shaft),setLayer(stub,L.head));
  const lh=new THREE.Mesh(handGeo('lead'),gloveV),th=new THREE.Mesh(handGeo('trail'),skinV);for(const h of[lh,th])h.material.side=THREE.DoubleSide;this.club.add(setLayer(lh,L.arms),setLayer(th,L.arms));
  this.club.traverse(m=>m.castShadow=true);
  const hd=this.hd=clubHead(kind),m=new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,Math.cos(al),-Math.sin(al)),new THREE.Vector3(0,Math.sin(al),Math.cos(al)));
  const hw=new THREE.Group();hw.matrixAutoUpdate=false;hw.matrix.copy(m).setPosition(0,0,Le);hw.add(hd);setLayer(hw,L.head);hw.traverse(q=>q.castShadow=true);this.club.add(hw);
  // face arrow
  this.fa=arrow(.30,.0065,COL.face);this.fa.rotation.z=-Math.PI/2;const fw=new THREE.Group();fw.position.set(.012,.045*Math.sin(al)+.03*Math.cos(al),Le-.03*Math.sin(al)+.045*Math.cos(al));fw.add(this.fa);setLayer(fw,L.arrow);this.club.add(fw);this.fw=fw;
  // traces
  this.tr={};const mk=(n,a,b,col,fn,r)=>{const N=220,pts=[];for(let i=0;i<=N;i++)pts.push(v3(fn(S.pose(a+(b-a)*i/N))));const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),N,r,7);
    // uniform s sampling: rebuild using explicit param
    const me=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.92}));me.userData={a,b,N,pts};setLayer(me,L.fx);g.add(me);this.tr[n]=me;
    // arclength lookup
    const len=[0];for(let i=1;i<=N;i++)len.push(len[i-1]+pts[i].distanceTo(pts[i-1]));me.userData.len=len.map(x=>x/len[N])};
  const hc=p=>V.add(p.head,V.mul(p.t,.03));
  mk('back',1,4,COL.back,hc,.0058);mk('down',4,7,COL.down,hc,.0058);mk('thru',7,10,COL.thru,hc,.0058);
  const hh=p=>V.add(p.H,V.mul(p.d,-.02));mk('hback',1,4,COL.back,hh,.0042);mk('hdown',4,7,COL.down,hh,.0042);mk('hthru',7,10,COL.thru,hh,.0042);
  // ball + tee
  this.ball=add(new THREE.Mesh(new THREE.SphereGeometry(.0214,28,20),mat(0xffffff,60)),L.ground);
  if(kind=='driver'){const t=add(new THREE.Mesh(new THREE.CylinderGeometry(.006,.003,.042,12),mat(0xffd34d)),L.ground);t.position.set(c.ball[0]+.004,.021,c.ball[2])}
  // setup guides + turf contact
  const gd=this.guide=new THREE.Group(),bar=(w,l,x,z,col,op=.9)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op}));q.rotation.x=-Math.PI/2;q.position.set(x,.004,z);gd.add(q)};
  {const fz=S.lF[2]+.17,bz=c.ball[2],bx=c.ball[0];bar(1.3,.014,c.cx,fz,0x5ce0a4);bar(.014,bz-fz+.30,bx,(bz+fz-.30)/2,0xffffff);bar(.012,.42,c.cx,fz-.18,0x4aa8ff,.8);bar(2.2,.012,.25,bz,0xff8a2a)}
  gd.visible=false;setLayer(gd,L.fx);g.add(gd);
  const tl={iron:[.03,.15,.045,0x6b4a2c,.95],wedge:[.03,.17,.05,0x6b4a2c,.95],fairway:[.02,.15,.055,0x9ccf7a,.75],driver:null}[kind];this.turf=new THREE.Group();
  if(tl){const q=new THREE.Mesh(new THREE.CircleGeometry(.5,40),new THREE.MeshBasicMaterial({color:tl[3],transparent:true,opacity:tl[4]}));q.rotation.x=-Math.PI/2;q.scale.set(tl[1],tl[2]*1.25,1);q.position.set(c.ball[0]+tl[0]+tl[1]/2,.003,c.ball[2]);this.turf.add(q)}
  this.turf.visible=false;setLayer(this.turf,L.fx);g.add(this.turf);
  this.rings=[];this.hd.traverse(q=>{if(q.name=='ring')this.rings.push(q)});
  const pm=this.plane=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.5),new THREE.MeshBasicMaterial({color:0x9fd8ff,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false}));
  {const N=v3(S.N),X=new THREE.Vector3(1,0,0),U=new THREE.Vector3().crossVectors(N,X);pm.applyMatrix4(new THREE.Matrix4().makeBasis(X,U,N).setPosition(0,U.y*1.25,U.z*1.25));pm.visible=false;setLayer(pm,L.fx);g.add(pm)}
  this.trace={head:true,hands:true};
 }
 set(s,o={}){const S=this.S,p=S.pose(s),b=p.b;
  if(o.lie||o.aim){const X=[1,0,0],th=-(o.lie||0)*Math.PI/180,rx=v=>[v[0],v[1]*Math.cos(th)-v[2]*Math.sin(th),v[1]*Math.sin(th)+v[2]*Math.cos(th)];
   const pv=[0,p.head[1],p.head[2]+((o.lie||0)<0?.085*HS:0)];p.d=rx(p.d);p.f=rx(p.f);p.t=rx(p.t);p.N=rx(p.N);p.H=V.add(pv,rx(V.sub(p.H,pv)));p.head=V.add(p.H,V.mul(p.d,S.Le));
   if(o.aim){const a=o.aim*Math.PI/180,g=new THREE.Vector3(...p.d);const ro=v=>new THREE.Vector3(...v).applyAxisAngle(g,-a*(S.sgn||1)).toArray();p.f=ro(p.f);p.t=ro(p.t)}}
  this.p=p;
  const M=(x,y,z,o)=>new THREE.Matrix4().makeBasis(v3(x),v3(y),v3(z)).setPosition(...o);
  const ap=(q,m)=>{m.decompose(q.position,q.quaternion,new THREE.Vector3())};
  this.S0=[];this.EL=[];this.LG=[];
  // head: watches the ball until after impact
  const k=Math.max(0,Math.min(1,(s-7.7)/1.9)),e=k*k*(3-2*k),hc=V.add(b.C,V.add(V.mul(b.up,.205),[s>7.7?.01*e:0,.02,.02*(1-e)]));
  const look=V.norm([ (S.c.ball[0]-hc[0])*(1-e)+2*e, (0.25-hc[1])*(1-e)+(-.1)*e, (S.c.ball[2]-hc[2])*(1-e)+0*e]),hu0=V.norm(V.sub(V.norm([b.up[0]*.6,b.up[1],b.up[2]*.6]),V.mul(look,V.dot(V.norm([b.up[0]*.6,b.up[1],b.up[2]*.6]),look))));
  const HR=M(V.cross(hu0,look),hu0,look,[0,0,0]);
  // legs
  [[1,p.lF,.30],[-1,p.tF,-.10]].forEach(([sd,F,fl],i)=>{const lg=this.leg[i],hj=V.add(b.P,V.add(V.mul(b.hx,sd*.107),V.mul(b.hu,-.055)));
    let yaw=fl,pitch=0,ank=[F[0],.080,F[2]];const toe=V.add(F,[0,0,.13]);
    if(i==1){const h=p.heel*p.heel*(3-2*p.heel);yaw=fl+h*1.15;pitch=h*1.05;const back=[-Math.sin(yaw)*.15,0,-Math.cos(yaw)*.15];const cp=Math.cos(pitch),sp=Math.sin(pitch);ank=[toe[0]+back[0]*cp-0*sp,.085*cp+.15*sp+.0,toe[2]+back[2]*cp];ank[0]+=Math.sin(yaw)*.085*sp;ank[2]+=Math.cos(yaw)*.085*sp;}
    lg.f.position.set(0,0,0);const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));lg.f.quaternion.copy(q);const o=new THREE.Vector3(0,.075,-.02).applyQuaternion(q);lg.f.position.set(ank[0]-o.x,ank[1]-o.y,ank[2]-o.z);
    const pole=V.norm(V.add(V.mul(b.hf,.5),[Math.sin(yaw)*.6+(i?.0:.05),0,Math.cos(yaw)*.6]));const kn=ik(hj,ank,.4527,.4543,pole);this.LG[i]=[hj,kn,ank,pole,q.clone()]});
  // club
  ap(this.club,M(p.f,p.t,p.d,p.H));const W=q=>V.add(p.H,V.add(V.mul(p.f,q[0]),V.add(V.mul(p.t,q[1]),V.mul(p.d,q[2]))));
  // arms
  const reach=[.510,.510];[[b.lS,W(HD.lw),1],[b.tS,W(HD.tw),-1]].forEach(([sh,wr,sd],i)=>{const a=this.arm[i],u=V.norm(V.sub(wr,sh)),D=V.len(V.sub(wr,sh));let S0=sh;
    if(D>reach[i]*.998)S0=V.add(sh,V.mul(u,D-reach[i]*.998));else if(i==0&&s<7.8){const w=s>7.4?(7.8-s)/.4:1;S0=V.add(sh,V.mul(u,-Math.min(.05,(reach[i]*.994-D))*w))}
    const fold=Math.max(0,Math.min(1,(s-8)/1.2));
    const pole=i==0?V.norm(V.add([0,-1,0],V.add(V.mul(b.x,.35*(1-fold)+.1),V.mul(b.fw,-.25)))):V.norm(V.add([0,-1,0],V.add(V.mul(b.x,-.25),V.mul(b.fw,-.35))));
    const el=ik(S0,wr,.270,.240,pole);this.S0[i]=S0;this.EL[i]=el;a.d.position.set(...S0);{const D3=q=>V.add(V.mul(p.f,q[0]),V.add(V.mul(p.t,q[1]),V.mul(p.d,q[2])));a.m.shape(S0,el,wr,D3(i?HD.td:HD.ld),D3(i?HD.tn:HD.ln))}
    if(i==0){const ax=V.norm(V.sub(wr,el));let n=V.sub(p.f,V.mul(ax,V.dot(p.f,ax)));n=V.norm(n);const c0=V.add(V.add(el,V.mul(ax,.240*.46)),V.mul(n,.0385));const st=this.stripe[0];ap(st,M(V.cross(ax,n),ax,n,c0));st.scale.set(1.2,.13,.55);this.leadAxis=ax;this.leadN=n}});
  this.pose(b,HR,M);
  // traces
  for(const[n,m]of Object.entries(this.tr)){const{a,b:bb,N,len}=m.userData,on=n[0]=='h'?this.trace.hands:this.trace.head;let q=(s-a)/(bb-a);m.visible=on&&q>0.002&&!(o.hideBack&&n.endsWith('back'));if(m.visible){q=Math.min(1,q);const i=Math.min(N-1,Math.floor(q*N)),fr=q*N-i,l=len[i]+(len[i+1]-len[i])*fr;m.geometry.setDrawRange(0,Math.floor(l*N)*7*6)}m.material.opacity=(n.endsWith('back')&&s>4.02)?.45:.92}
  // ball
  const bl=S.c.ball;let bp=[...bl];if(s>7){const h=p.head[0]-0,x=Math.max(0,h)*1.45+(s-7)*.5,la={iron:.30,driver:.22,wedge:.50,fairway:.20}[S.key];bp=[bl[0]+x*Math.cos(la),bl[1]+x*Math.sin(la),bl[2]]}
  this.ball.position.set(...bp);
  this.g.updateMatrixWorld(true);return p}
}
Golfer.prototype.pose=function(b,HR,M){const R=BD.rest,X4=THREE.Matrix4,Q=THREE.Quaternion,T=v=>new X4().makeTranslation(v[0],v[1],v[2]),mir=(v,i)=>i?[-v[0],v[1],v[2]]:v;
 const P0=[0,1.031,0],C0=[0,1.497,.02],rq=m=>new Q().setFromRotationMatrix(m),at=(m,v)=>new THREE.Vector3(...v).applyMatrix4(m).toArray(),mk=(pos,q,r)=>new X4().compose(new THREE.Vector3(...pos),q,new THREE.Vector3(1,1,1)).multiply(T(V.mul(r,-1)));
 const B=[];B[0]=M(b.hx,b.hu,b.hf,b.P).multiply(T(V.mul(P0,-1)));B[3]=M(b.x,b.up,b.fw,b.C).multiply(T(V.mul(C0,-1)));const q0=rq(M(b.hx,b.hu,b.hf,[0,0,0])),q3=rq(M(b.x,b.up,b.fw,[0,0,0])),qh=rq(HR);
 const mix=(a,b,t)=>V.add(V.mul(a,1-t),V.mul(b,t));for(const[k,r,t]of[[1,R.sp[1],.33],[2,R.sp[2],.67]])B[k]=mk(mix(at(B[0],r),at(B[3],r),t),q0.clone().slerp(q3,t),r);
 B[4]=mk(at(B[3],R.neck),q3.clone().slerp(qh,.5),R.neck);B[5]=mk(at(B[4],R.head),qh,R.head);
 const frame=(y,z)=>{const Y=V.norm(y),Z=V.norm(V.sub(z,V.mul(Y,V.dot(z,Y))));return rq(M(V.cross(Y,Z),Y,Z,[0,0,0]))};
 for(const i of[0,1]){const sh=mir(R.sh,i),el=mir(R.el,i),rd=new THREE.Vector3(...V.norm(V.sub(el,sh))).applyQuaternion(q3),d=new THREE.Vector3(...V.norm(V.sub(this.EL[i],this.S0[i]))),qa=new Q().setFromUnitVectors(rd,d).multiply(q3);B[8+i]=mk(this.S0[i],qa,sh);
  const cl=mir(R.clav,i);const c1=mk(at(B[3],cl),q3.clone().slerp(qa,.22),cl);B[6+i]=c1;const dv=V.sub(this.S0[i],at(c1,sh));c1.premultiply(T(V.mul(dv,.6)));
  const hp=mir(R.hip,i),kn=mir(R.knee,i),an=mir(R.ank,i),[H,K,A,pole,fq]=this.LG[i];const r1=frame(V.sub(kn,hp),[0,0,1]).invert(),r2=frame(V.sub(an,kn),[0,0,1]).invert();B[10+i]=mk(H,frame(V.sub(K,H),pole).multiply(r1),hp);B[12+i]=mk(K,frame(V.sub(A,K),pole).multiply(r2),kn);B[14+i]=mk(A,fq,an)}
 this.cloth.skin(B);this.headS.skin(B);this.capG.matrix.copy(B[5])};
export function makeWorld(kinds,{shadow=2048}={}){
  const sc=new THREE.Scene(),A=(o)=>{o.layers.enableAll();sc.add(o);return o};
  A(new THREE.HemisphereLight(0xdfeaff,0x3a5a48,1.55));const k=A(new THREE.DirectionalLight(0xffffff,2.1));k.position.set(1.4,4.2,3.2);k.castShadow=true;k.shadow.mapSize.set(shadow,shadow);Object.assign(k.shadow.camera,{left:-1.9,right:1.9,top:2.2,bottom:-1.6,near:.5,far:9});k.shadow.bias=-.0006;k.shadow.normalBias=.012;k.shadow.radius=3;k.shadow.camera.layers.enableAll();
  const r=A(new THREE.DirectionalLight(0x9cc4ff,.9));r.position.set(-3,2.5,-2.5);
  const cv=document.createElement('canvas');cv.width=cv.height=1024;const x=cv.getContext('2d'),gr=x.createRadialGradient(512,512,40,512,512,512);gr.addColorStop(0,'#3f7f58');gr.addColorStop(.45,'#2c5f44');gr.addColorStop(1,'#10231d');x.fillStyle=gr;x.fillRect(0,0,1024,1024);
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<26000;i++){x.fillStyle=rnd()>.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.05)';x.fillRect(rnd()*1024,rnd()*1024,1.5,3+rnd()*4)}
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const gd=new THREE.Mesh(new THREE.CircleGeometry(4.6,72),new THREE.MeshPhongMaterial({map:tx,shininess:2,specular:0}));gd.rotation.x=-Math.PI/2;gd.receiveShadow=true;setLayer(gd,L.ground);sc.add(gd);
  const tl=new THREE.Mesh(new THREE.PlaneGeometry(8,.010),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.45}));tl.rotation.x=-Math.PI/2;tl.position.set(0,.002,.045);setLayer(tl,L.ground);sc.add(tl);
  sc.background=new THREE.Color(0x10231d);sc.fog=null;
  const G={};for(const n of kinds){G[n]=new Golfer(n);sc.add(G[n].g)}
  return{sc,G,key:k}}
export const useLayers=(cam,ls)=>{cam.layers.disableAll();ls.forEach(l=>cam.layers.enable(l))};
