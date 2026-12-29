// Ball flight: drag + lift from backspin with a tilted axis. Metres. x downrange, y up, z right.
export const SHOT={ // typical club golfer (driver club speed about 94 mph)
 driver:{v:133,la:13,sp:2900,sl:14,fw:.85},fairway:{v:124,la:12.5,sp:3700,sl:17,fw:.80},
 iron:{v:103,la:18.5,sp:6000,sl:28,fw:.75},wedge:{v:80,la:27,sp:7800,sl:42,fw:.70}};
export function fly({v,la,sp,sl,fw},face=0,path=0){const R=Math.PI/180,r=.02135,m=.0459,k=.5*1.225*Math.PI*r*r/m;let V=v*.44704,w=sp*Math.PI/30;
 const dir=(face*fw+path*(1-fw))*R,ax=Math.atan((face-path)/sl);const l=la*R;
 let p=[0,0,0],u=[V*Math.cos(l)*Math.cos(dir),V*Math.sin(l),V*Math.cos(l)*Math.sin(dir)],pts=[[0,0,0]],h=0,t=0,dt=.01;
 while(t<12){const s=Math.hypot(...u),S=r*w/s,Cd=.20+.27*S,Cl=Math.min(.34,.055+1.15*S-1.05*S*S);
  const n=u.map(a=>a/s),rt=[-n[2],0,n[0]],q=Math.hypot(...rt);rt[0]/=q;rt[2]/=q;const up=[rt[1]*n[2]-rt[2]*n[1],rt[2]*n[0]-rt[0]*n[2],rt[0]*n[1]-rt[1]*n[0]];
  const L=[0,1,2].map(i=>up[i]*Math.cos(ax)+rt[i]*Math.sin(ax));
  u=u.map((a,i)=>a+dt*(k*s*s*(-Cd*n[i]+Cl*L[i])-(i==1?9.81:0)));p=p.map((a,i)=>a+u[i]*dt);w*=1-dt*.035;t+=dt;h=Math.max(h,p[1]);if(p[1]<0)break;pts.push(p)}
 return{pts,carry:Math.hypot(p[0],p[2]),h,t,side:p[2],land:Math.atan2(-u[1],Math.hypot(u[0],u[2]))/R,startZ:Math.tan(dir)*p[0]}}
