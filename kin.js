// Swing kinematics. x=target, y=up, z=toward ball side. s = P-position 1..10
export const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
len:a=>Math.hypot(...a),norm:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const R=Math.PI/180;
function spline(xs,ys){ // non-uniform Catmull-Rom (C1)
  const n=xs.length,m=ys.map((y,i)=>{if(i==0)return(ys[1]-ys[0])/(xs[1]-xs[0])*0.4;if(i==n-1)return(ys[n-1]-ys[n-2])/(xs[n-1]-xs[n-2])*0.2;
    const h0=xs[i]-xs[i-1],h1=xs[i+1]-xs[i],d0=(ys[i]-ys[i-1])/h0,d1=(ys[i+1]-ys[i])/h1;return(d0*h1+d1*h0)/(h0+h1)});
  return x=>{x=Math.min(xs[n-1],Math.max(xs[0],x));let i=0;while(i<n-2&&x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,t2=t*t,t3=t2*t;
    return(2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*m[i+1]}}
const vspl=(xs,vs)=>{const f=[0,1,2].map(k=>spline(xs,vs.map(v=>v[k])));return x=>[f[0](x),f[1](x),f[2](x)]};
function rotAx(v,k,a){const c=Math.cos(a),s=Math.sin(a),kv=V.cross(k,v),kd=V.dot(k,v)*(1-c);return[0,1,2].map(i=>v[i]*c+kv[i]*s+k[i]*kd)}

export const CLUBS={
 iron:{name:'IRON',L:.94,plane:61,lean:7,low:.08,cx:-.06,st:.44,bz:-.065,dcx:0,h1:.03,
   a4:[-.62,.50,-.60],d4:[.90,.42,-.12],hp:[-.24,-.12,-.005,null,.165,.25],ball:[.026,.0214,.045]},
 driver:{name:'DRIVER',L:1.13,plane:53,lean:1,low:-.10,cx:-.22,st:.56,bz:-.345,dcx:-.05,h1:-.02,
   a4:[-.54,.55,-.64],d4:[.985,.10,-.10],hp:[-.36,-.24,-.115,null,.09,.19],ball:[.050,.062,.045]},
 fairway:{name:'FAIRWAY WOOD',L:1.08,plane:55.5,lean:3.5,low:.05,cx:-.145,st:.50,bz:-.285,dcx:-.02,h1:.015,
   a4:[-.55,.54,-.64],d4:[.98,.16,-.10],hp:[-.33,-.21,-.085,null,.115,.21],ball:[.044,.0214,.045]},
 wedge:{name:'WEDGE',L:.90,plane:63,lean:9,low:.075,cx:-.01,st:.34,bz:-.035,dcx:.02,h1:.035,
   a4:[-.76,.34,-.55],d4:[.66,.71,-.24],hp:[-.23,-.11,.005,null,.18,.26],ball:[.026,.0214,.045]}};
const P10=[1,2,3,4,5,6,7,8,9,10];
export function makeSwing(key0){const am=key0.endsWith('_am'),key=key0.replace('_am','');
  const c=CLUBS[key],wood=key=='driver'||key=='fairway',Le=c.L-.10,pl=c.plane*R,down=[0,-Math.sin(pl),Math.cos(pl)],N=[0,Math.cos(pl),Math.sin(pl)];
  const inP=ph=>[Math.sin(ph*R),down[1]*Math.cos(ph*R),down[2]*Math.cos(ph*R)];
  // body
  const w=key=='wedge'?.88:1;
  const chest=spline(P10,[4,-28*w,-66*w,-90*w,-50,-12,28,48,80,108].map(a=>a*R)),pelv=spline(P10,[2,-10,-28*w,-42*w,-12,18,40,55,78,95].map(a=>a*R));
  const cx=spline(P10,(am?[0,-.03,-.065,-.09,-.075,-.05,-.03,0,.05,.13]:[0,-.015,-.028,-.018,.012,.034,.034,.05,.11,.21]).map(v=>v+c.cx+c.dcx*1)),
   cy=spline(P10,[1.33,1.33,1.33,1.33,1.29,1.285,1.315,1.36,1.42,1.46]),cz=spline(P10,[-.51,-.51,-.51,-.51,-.51,-.51,-.52,-.54,-.57,-.62].map(v=>v+c.bz)),
   px=spline(P10,(am?[0,-.025,-.055,-.075,-.045,-.01,.02,.05,.08,.10]:[0,-.018,-.036,-.018,.022,.058,.105,.125,.15,.17]).map(v=>v+c.cx)),pz=spline(P10,[-.81,-.81,-.81,-.81,-.82,-.82,-.80,-.78,-.75,-.74].map(v=>v+c.bz)),
   py=spline(P10,[.945,.945,.945,.945,.915,.915,.945,.965,.975,.975]);
  const body=s=>{const C=[cx(s),cy(s),cz(s)],P=[px(s),py(s),pz(s)],up=V.norm(V.sub(C,P));
    const x0=V.norm(V.sub([1,0,0],V.mul(up,up[0]))),x=rotAx(x0,up,chest(s)),hu=V.norm([up[0]*.3,1,up[2]*.35]);
    const hx0=V.norm(V.sub([1,0,0],V.mul(hu,hu[0]))),hx=rotAx(hx0,hu,pelv(s));
    return{C,P,up,x,fw:V.cross(x,up),hu,hx,hf:V.cross(hx,hu),lS:V.add(C,V.add(V.mul(x,.185),V.mul(up,-.045))),tS:V.add(C,V.add(V.mul(x,-.185),V.mul(up,-.045)))}};
  // in-plane helper: hands x + shaft angle -> hands so the head rides its arc
  const Rb=1.115*c.L/.94*(wood?1.02:1),Ra=Rb*1.0;
  const hands=(hx,ph)=>{const u=hx+Le*Math.sin(ph*R)-c.low,r=u<0?Rb:Ra,h=r-Math.sqrt(Math.max(0,r*r-u*u)),v=-h-Le*Math.cos(ph*R); // up-plane coords
    return[hx,-v*0+ (h+Le*Math.cos(ph*R))*Math.sin(pl),-(h+Le*Math.cos(ph*R))*Math.cos(pl)]};
  const arc0=Rb-Math.sqrt(Rb*Rb-c.low*c.low); // head height above low point at ball
  const lift=(key=='driver'?.030:.0)-arc0; 
  const HH=(hx,ph)=>{const p=hands(hx,ph);return[p[0],p[1]+lift,p[2]]};
  const i7=Le*Math.sin(c.lean*R),K=[];
  const arm=(s,a,r=.565)=>V.add(body(s).lS,V.mul(V.norm(a),r));
  const dn=(p,k)=>[p[0],p[1]-k*Math.sin(pl),p[2]+k*Math.cos(pl)];
  const p1=HH(c.h1,-Math.asin(c.h1/Le)/R);p1[1]-=(key=='driver'?.028:0);
  K.push([1,p1,inP(-Math.asin(c.h1/Le)/R),0]);
  const h15=c.h1-.10;K.push([1.5,dn(HH(h15,-44),.016),inP(-44),13]);
  K.push([2,[c.hp[0]+.02,.805+(wood?.045:0),HH(0,0)[2]-.03],V.norm([-1,.02,-.02]),33]);
  K.push([3,arm(3,[-.985,.03,-.14]),V.norm(wood?[-.02,.88,-.47]:[.02,.91,-.41]),null]);
  K.push([4,arm(4,c.a4),V.norm(c.d4),null]);
  K.push([5,arm(5,[-.98,-.10,-.10]),V.norm(wood?[.24,.68,-.69]:[.16,.74,-.65]),null]);
  K.push([6,[c.hp[0],.835+(wood?.04:0),HH(0,0)[2]-.035],V.norm([-1,.0,-.03]),40]);
  K.push([6.35,dn(HH(c.hp[1],-60),.024),inP(-60),29]);K.push([6.68,HH(c.hp[2],-31),inP(-31),16]);
  K.push([7,HH(i7+c.ball[0]*0,-c.lean),inP(-c.lean),0]);
  K.push([7.3,HH(c.hp[4],30),inP(30),-15]);K.push([7.6,HH(c.hp[5],59),inP(59),-30]);
  K.push([8,[c.hp[5]+.12,.86+(wood?.04:0),HH(0,0)[2]-.05],V.norm([.98,.05,-.18]),-50]);
  const b9=body(9);K.push([9,V.add(b9.tS,V.mul(V.norm([.97,-.02,.0]),.60)),V.norm([.12,.84,-.53]),-85]);
  K.push([10,[c.cx+.27,1.60,-1.0+c.bz],V.norm([-.80,-.32,.42]),-115]);
  const fwd=d=>V.norm(V.cross(N,d));
  const sq=(d)=>{let b=0,m=9;const fw=fwd(d);for(let a=-12;a<=12;a+=.1){const f=rotAx(fw,d,-a*R);if(Math.abs(f[2])<m){m=Math.abs(f[2]);b=a}}return b}; // face truly at target
  for(const k of K)if(k[0]==1||k[0]==7)k[3]=sq(V.norm(k[2]));
  for(const k of K)if(k[3]===null){k[3]={3:72,4:80,5:74}[k[0]]}
  const xs=K.map(k=>k[0]),H0=vspl(xs,K.map(k=>k[1])),D0=vspl(xs,K.map(k=>k[2])),R0=spline(xs,K.map(k=>k[3]));
  // light low-pass away from address, top, and the impact zone
  const bw=s=>{const b=(a,m,e,k)=>s<=a||s>=e?0:s<m?k*Math.sin((s-a)/(m-a)*Math.PI/2)**2:k*Math.sin((e-s)/(e-m)*Math.PI/2)**2;return b(1,2.4,4,.36)+b(4,5.1,6.6,.46)+b(7.35,8.6,10,.42)};
  const G=[.06,.24,.40,.24,.06].map(a=>a),sm=(f,s)=>{const w=bw(s);if(w<1e-3)return f(s);let o=null;[-1,-.5,0,.5,1].forEach((k,i)=>{const v=f(s+k*w);if(Array.isArray(v))o=(o||[0,0,0]).map((q,j)=>q+v[j]*G[i]);else o=(o||0)+v*G[i]});return o};
  const Hs=s=>sm(H0,s),Ds=s=>sm(D0,s),Rs=s=>sm(R0,s);
  // foot anchors
  const fz=-.76+c.bz,lF=[c.cx+c.st/2,.0,fz],tF=[c.cx-c.st/2,0,fz];
  const g=JSON.parse(JSON.stringify(c.ball));
  const pose=s=>{
    const H=Hs(s),d=V.norm(Ds(s)),fw=fwd(d),roll=Rs(s),f=rotAx(fw,d,(FS*roll)*R),t=V.cross(d,f),b=body(s);
    return{s,H,d,f,t,fw,N,roll,b,head:V.add(H,V.mul(d,Le)),c,lF,tF,heel:Math.max(0,Math.min(1,(s-6)/3.2))}};
  let FS=1; // choose sign so that positive roll = open (faces +z at P2)
  {const p=pose(2);if(p.f[2]<0)FS=-1;}
  return{key,c,Le,plane:c.plane,N,pose,ball:c.ball,lF,tF};
}
// real-tempo clock (seconds) -> s
const T=[0,.24,.38,.55,.83,.96,1.03,1.08,1.115,1.17,1.60],S=[1,1.5,2,3,4,5,6,7,8,9,10];const tf=spline(T,S);
export const realS=t=>t<=0?1:t>=1.6?10:Math.max(1,Math.min(10,tf(t)));
