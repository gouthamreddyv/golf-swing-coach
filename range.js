// Driving range drawn in 2D from real metres. x downrange, y up, z right.
export function proj(b,cam){const[px,py,w,h]=b,p=cam.pitch,c=Math.cos(p),s=Math.sin(p),f=h/2/Math.tan(cam.fov*Math.PI/360);
 return q=>{const X=q[0]-cam.p[0],Y=q[1]-cam.p[1],Z=q[2]-cam.p[2],d=X*c+Y*s,u=Y*c-X*s;return d<.5?null:[px+w/2+Z/d*f,py+h/2-u/d*f,d]}}
export function drawRange(x,b,shots,u,o={}){const[px,py,w,h]=b,cam=o.cam||{p:[-34,26,0],pitch:-.10,fov:33*Math.max(1,.95*h/w)},P=proj(b,cam);const k=o.k||1;
 x.save();x.beginPath();x.rect(...b);x.clip();const hz=P([4000,0,0])[1];
 let g=x.createLinearGradient(0,py,0,hz);g.addColorStop(0,'#0d1b2a');g.addColorStop(1,'#35566b');x.fillStyle=g;x.fillRect(px,py,w,hz-py+2);
 x.fillStyle='#14302a';x.beginPath();x.moveTo(px,hz);for(let i=0;i<=60;i++)x.lineTo(px+w*i/60,hz-k*(10+9*Math.abs(Math.sin(i*1.7)+.6*Math.sin(i*.63+1))));x.lineTo(px+w,hz);x.fill();
 g=x.createLinearGradient(0,hz,0,py+h);g.addColorStop(0,'#1d4634');g.addColorStop(1,'#235a40');x.fillStyle=g;x.fillRect(px,hz,w,py+h-hz);
 const quad=(a,c,z,col)=>{const q=[[a,0,-z],[c,0,-z],[c,0,z],[a,0,z]].map(P);if(q.some(v=>!v))return;x.fillStyle=col;x.beginPath();q.forEach((v,i)=>i?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1]));x.fill()};
 for(let i=0;i<12;i++)quad(i?i*20:-12,i*20+20,17,i%2?'#3a8159':'#327350');
 x.font=`600 ${24*k}px Inter,sans-serif`;x.textAlign='right';for(const m of[50,100,150,200]){const a=P([m,0,-17]),c=P([m,0,17]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2*k;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(c[0],c[1]);x.stroke();x.fillStyle='#e8f2ec';x.fillText(m+' m',a[0]-10*k,a[1]+7*k)}
 const t0=P([0,0,0]),t1=P([230,0,0]);x.strokeStyle='rgba(255,255,255,.35)';x.setLineDash([8*k,8*k]);x.beginPath();x.moveTo(t0[0],t0[1]);x.lineTo(t1[0],t1[1]);x.stroke();x.setLineDash([]);
 const fl=P([210,0,0]),ft=P([210,9,0]);x.strokeStyle='#fff';x.lineWidth=2.5*k;x.beginPath();x.moveTo(fl[0],fl[1]);x.lineTo(ft[0],ft[1]);x.stroke();x.fillStyle='#ff5d5d';x.beginPath();x.moveTo(ft[0],ft[1]);x.lineTo(ft[0]+20*k,ft[1]+6*k);x.lineTo(ft[0],ft[1]+12*k);x.fill();
 for(const s of shots){const uu=Math.max(0,Math.min(1,(u-(s.t0||0))/(1-(s.t0||0)))),n=Math.max(1,Math.floor(uu*(s.f.pts.length-1)));if(uu<=0)continue;
  const line=(m,col,lw)=>{x.strokeStyle=col;x.lineWidth=lw;x.lineJoin=x.lineCap='round';x.beginPath();let st=0;for(let i=0;i<=n;i+=4){const v=P(m(s.f.pts[Math.min(i,n)]));if(!v)continue;st++?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1])}const e=P(m(s.f.pts[n]));x.lineTo(e[0],e[1]);x.stroke();return e};
  line(q=>[q[0],0,q[2]],'rgba(0,0,0,.35)',5*k);const e=line(q=>q,s.col,6*k);x.fillStyle='#fff';x.beginPath();x.arc(e[0],e[1],(uu<1?9:7)*k,0,7);x.fill();
  if(uu>=1&&s.label){x.font=`700 ${26*k}px Inter,sans-serif`;x.textAlign='center';const y=e[1]+(s.dy||36)*k;x.lineWidth=6*k;x.strokeStyle='rgba(8,20,16,.85)';x.strokeText(s.label,e[0],y);x.fillStyle=s.col;x.fillText(s.label,e[0],y)}}
 x.restore()}
export function drawSide(x,b,shots,u,k=1){const[px,py,w,h]=b;x.save();x.beginPath();x.rect(...b);x.clip();x.fillStyle='#13241e';x.fillRect(...b);
 const gx=px+34*k,sc=(w-80*k)/215,base=py+h-54*k,vs=Math.min((h-150*k)/27,sc*2.4);x.strokeStyle='#4f7a64';x.lineWidth=3*k;x.beginPath();x.moveTo(gx,base);x.lineTo(px+w-24*k,base);x.stroke();
 x.font=`600 ${23*k}px Inter,sans-serif`;x.fillStyle='#a9bdb3';x.textAlign='center';for(const m of[50,100,150,200]){x.fillText(m+' m',gx+m*sc,base+34*k);x.fillRect(gx+m*sc-1,base-5*k,2*k,10*k)}
 for(const s of shots){const uu=Math.max(0,Math.min(1,(u-(s.t0||0))/(1-(s.t0||0)))),n=Math.floor(uu*(s.f.pts.length-1));if(uu<=0)continue;x.strokeStyle=s.col;x.lineWidth=5*k;x.lineJoin='round';x.beginPath();for(let i=0;i<=n;i+=3){const q=s.f.pts[i];x[i?'lineTo':'moveTo'](gx+q[0]*sc,base-q[1]*vs)}x.stroke();const q=s.f.pts[n];x.fillStyle='#fff';x.beginPath();x.arc(gx+q[0]*sc,base-q[1]*vs,7*k,0,7);x.fill()}
 x.restore()}
export function drawFacePath(x,b,face,path,k=1){const[px,py,w,h]=b;x.save();x.beginPath();x.rect(...b);x.clip();x.fillStyle='#13241e';x.fillRect(...b);const cx=px+w/2,cy=py+h*.60,A=3; // angles exaggerated x3
 x.strokeStyle='rgba(255,255,255,.4)';x.setLineDash([10*k,9*k]);x.lineWidth=3*k;x.beginPath();x.moveTo(cx,py+20*k);x.lineTo(cx,py+h-12*k);x.stroke();x.setLineDash([]);
 const ar=(an,l0,l1,col)=>{const a=an*A*Math.PI/180,s=Math.sin(a),c=-Math.cos(a);x.strokeStyle=x.fillStyle=col;x.lineWidth=9*k;x.lineCap='round';x.beginPath();x.moveTo(cx+s*l0,cy+c*l0);x.lineTo(cx+s*l1,cy+c*l1);x.stroke();const t=Math.atan2(c,s),X=cx+s*(l1+26*k),Y=cy+c*(l1+26*k);x.beginPath();x.moveTo(X,Y);for(const d of[2.5,-2.5])x.lineTo(X+Math.cos(t+d)*34*k,Y+Math.sin(t+d)*34*k);x.fill()};
 ar(path,-h*.30,h*.30,'#4aa8ff');ar(face,20*k,h*.44,'#ff8a2a');const a=face*A*Math.PI/180;x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle='#c4cdd6';x.beginPath();x.roundRect(-62*k,8*k,124*k,26*k,8*k);x.fill();x.fillStyle='#ff7a1a';x.fillRect(-56*k,4*k,112*k,8*k);x.restore();x.fillStyle='#fff';x.beginPath();x.arc(cx,cy-14*k,15*k,0,7);x.fill();
 x.font=`700 ${27*k}px Inter,sans-serif`;x.textAlign='left';x.fillStyle='#ff8a2a';x.fillText('Face',px+24*k,py+h-62*k);x.fillStyle='#4aa8ff';x.fillText('Swing path',px+24*k,py+h-24*k);x.restore()}
