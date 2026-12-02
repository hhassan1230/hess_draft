/* ---------- the cast's fitted hats and hair, and the reach ----------
   Place of Sands' FIT (v60.1, index.html lines 21719 to 22148, its v42): every box hat, afro and locs on a rigged body is
   a mesh of its own, measured off that body's head and skinned to the Head bone inside the person's own mesh, hiding the
   hair it would cut through. Ported as it is, with Place of Sands' globals (NPCM, NPC_BONE) standing in for the body and
   the rig passed in. The reach (reach2) is Place of Sands' two-bone FIT.ik worked on three's bones. */
import * as THREE from 'three';

const NPCM = { bodies: {}, bindP: null };
let NPC_BONE = null;
function use(B, RIG) { NPC_BONE = RIG.BONE; NPCM.bindP = RIG.bindP; NPCM.bodies[B.key] = B; }

/* ---- Place of Sands' FIT, verbatim but for console (the asTuned turn-round, its own neighbors' tuning, is left out) ---- */
var FIT={};
/* ---------- v42: hats and hair that fit. Every box hat, afro and locs on a rigged neighbor is a mesh of its own, measured
   off that body's head at load and skinned to the Head bone inside the neighbor's own SkinnedMesh: it turns, nods and fades
   with the head (no pool boxes riding a frame), it is in the ink hull, and it costs no draw. A hat hides the hair it would
   cut through (the bun under a cap, a ponytail under a sun hat), never skin, eyes or brows. ---------- */
FIT.HAIR={1:1,3:1,5:1,9:1,11:1};   /* regions a hat may hide: hair and what is tied in it */
FIT.ok=false;
/* the head of one body, measured in the head joint's frame at bind (x left, y up, z front) */
FIT.head=function(B){
  if(B.fitH) return B.fitH;
  var HB=NPC_BONE.Head, HJ=[NPCM.bindP[HB*3],NPCM.bindP[HB*3+1],NPCM.bindP[HB*3+2]];
  var P=B.geo.attributes.position.array, SI=B.geo.attributes.skinIndex.array, SW=B.geo.attributes.skinWeight.array;
  var n=B.n, idx=B.idx, cnt=B.body, reg=B.reg, i, t, j, q;
  var hw=new Float32Array(n);
  for(i=0;i<n;i++){ var w=0; if(SI[i*4]===HB) w+=SW[i*4]; if(SI[i*4+1]===HB) w+=SW[i*4+1]; hw[i]=w; }
  /* islands: vertices welded by position, joined through the head's triangles */
  var wid=new Int32Array(n), keys=new Map(), nk=0;
  for(i=0;i<n;i++){ if(hw[i]<0.5){ wid[i]=-1; continue; }
    var k=((Math.round(P[i*3]*2e3)+32768)*65536+(Math.round(P[i*3+1]*2e3)+32768))*65536+(Math.round(P[i*3+2]*2e3)+32768), v=keys.get(k);
    if(v===undefined){ v=nk++; keys.set(k,v); } wid[i]=v; }
  var par=new Int32Array(nk); for(i=0;i<nk;i++) par[i]=i;
  function root(x){ while(par[x]!==x){ par[x]=par[par[x]]; x=par[x]; } return x; }
  var tris=[];
  for(t=0;t<cnt;t+=3){ var a=idx[t], b=idx[t+1], c=idx[t+2];
    if(hw[a]>=0.5&&hw[b]>=0.5&&hw[c]>=0.5){ tris.push(t); var ra=root(wid[a]); par[root(wid[b])]=ra; par[root(wid[c])]=ra; } }
  var byRoot={}, isl=[];
  for(j=0;j<tris.length;j++){ t=tris[j]; var r=root(wid[idx[t]]), o=byRoot[r];
    if(!o){ o=byRoot[r]={tris:[],reg:{},lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],kind:""}; isl.push(o); }
    o.tris.push(t); var rg=reg[idx[t]]; o.reg[rg]=(o.reg[rg]||0)+1;
    for(q=0;q<3;q++){ var vi=idx[t+q]; for(var ax=0;ax<3;ax++){ var cc=P[vi*3+ax]-HJ[ax]; if(cc<o.lo[ax]) o.lo[ax]=cc; if(cc>o.hi[ax]) o.hi[ax]=cc; } } }
  isl.sort(function(a,b){ return b.tris.length-a.tris.length; });
  var main=isl[0], ey=B.eye-HJ[1], brow=-1e9, ear=-1e9;
  for(j=0;j<isl.length;j++){
    var o2=isl[j], mr=-1, mn=-1; for(var rr in o2.reg) if(o2.reg[rr]>mn){ mn=o2.reg[rr]; mr=+rr; }
    var cx=(o2.lo[0]+o2.hi[0])/2, cy=(o2.lo[1]+o2.hi[1])/2, cz=(o2.lo[2]+o2.hi[2])/2;
    o2.major=mr;
    if(o2===main) o2.kind="main";
    else if(mr===2) o2.kind="eye";
    else if(mr===0&&Math.abs(cx)>0.15&&o2.tris.length<main.tris.length*0.3){ o2.kind="ear"; ear=Math.max(ear,o2.hi[1]); }
    else if(mr===0) o2.kind="face";
    else if(mr===1&&cz>0.1&&o2.lo[1]>ey-0.12&&o2.hi[1]<ey+0.3&&o2.tris.length<400&&Math.abs(cx)>0.02&&o2.hi[0]-o2.lo[0]<0.3){ o2.kind="brow"; brow=Math.max(brow,o2.hi[1]); }
    else if(cz>0.1&&cy<ey) o2.kind="beard";
    else o2.kind="hair";
  }
  if(brow<-1e8) brow=ey+0.08;
  if(ear<-1e8) ear=brow-0.05;
  /* the skull: the main island above the brows */
  var C=[0,brow-0.02,(main.lo[2]+main.hi[2])/2], seen=new Uint8Array(n), cand=[], rad=[], skin=[];
  for(j=0;j<main.tris.length;j++) for(q=0;q<3;q++){ var vv=idx[main.tris[j]+q]; if(seen[vv]) continue; seen[vv]=1;
    var x=P[vv*3]-HJ[0], y=P[vv*3+1]-HJ[1], z=P[vv*3+2]-HJ[2]; if(y<brow-0.12) continue;
    cand.push(x-C[0],y-C[1],z-C[2]); rad.push(Math.sqrt((x-C[0])*(x-C[0])+(y-C[1])*(y-C[1])+(z-C[2])*(z-C[2]))); skin.push(reg[vv]===0); }
  /* two reaches: as it is (what sits on the hair: a visor, a band, a kippah, an afro), and with hair further out than the
     skull's usual reach pulled in to it (what a crown is fitted to: a bun or a quiff does not lift a cap, the cap hides it) */
  var srt=rad.slice().sort(function(a,b){ return a-b; }), med=srt[Math.floor(srt.length*0.4)]||0.3, lim=med*1.15, keep=[];
  for(j=0;j<rad.length;j++){ var kf=(!skin[j]&&rad[j]>lim)?lim/rad[j]:1; keep.push(cand[j*3]*kf,cand[j*3+1]*kf,cand[j*3+2]*kf); }
  var H={B:B,HJ:HJ,C:C,brow:brow,ear:ear,eye:ey,isl:isl,main:main,fit:FIT.extremes(keep),fitU:FIT.extremes(cand),med:med,extra:null};
  H.cur=H.fit;
  B.fitH=H; return H;
};
/* only the points that are the furthest out in some direction matter to a reach: keep those (a few dozen of a few hundred) */
FIT.extremes=function(a){
  var keep={}, out=[], i, j, k, n=a.length/3;
  for(j=0;j<32;j++) for(k=0;k<17;k++){ var th=j/32*Math.PI*2, ph=-Math.PI/2+Math.PI*k/16, c=Math.cos(ph), dx=Math.sin(th)*c, dy=Math.sin(ph), dz=Math.cos(th)*c, m=-1e9, bi=-1;
    for(i=0;i<n;i++){ var s=a[i*3]*dx+a[i*3+1]*dy+a[i*3+2]*dz; if(s>m){ m=s; bi=i; } }
    if(bi>=0&&!keep[bi]){ keep[bi]=1; out.push(a[bi*3],a[bi*3+1],a[bi*3+2]); } }
  return new Float32Array(out);
};
/* how far the head reaches from C in direction d (unit) */
FIT.sup=function(H,dx,dy,dz){
  var f=H.cur, m=-1e9, i;
  for(i=0;i<f.length;i+=3){ var s=f[i]*dx+f[i+1]*dy+f[i+2]*dz; if(s>m) m=s; }
  if(H.extra){ f=H.extra; for(i=0;i<f.length;i+=3){ var s2=f[i]*dx+f[i+1]*dy+f[i+2]*dz; if(s2>m) m=s2; } }
  return m;
};
/* how far the head reaches level at height y (a slice of it, +-0.06), toward azimuth th */
FIT.supH=function(H,th,y){
  var f=H.cur, dx=Math.sin(th), dz=Math.cos(th), yy=y-H.C[1], m=-1e9, i;
  for(i=0;i<f.length;i+=3){ if(Math.abs(f[i+1]-yy)>0.06) continue; var s=f[i]*dx+f[i+2]*dz; if(s>m) m=s; }
  return m>-1e8?m:FIT.sup(H,dx,0,dz);
};
FIT.dir=function(th,ph,o){ var c=Math.cos(ph); o[0]=Math.sin(th)*c; o[1]=Math.sin(ph); o[2]=Math.cos(th)*c; return o; };
/* the point on the head's reach (plus margin m) at azimuth th whose height is y: [x,y,z,phi], in the head frame */
FIT.at=function(H,th,y,m,lift){
  var d=[0,0,0], lo=-1.3, hi=1.55, ph=0, r=0;
  for(var it=0;it<15;it++){ ph=(lo+hi)/2; FIT.dir(th,ph,d); r=FIT.sup(H,d[0],d[1],d[2])+m+(lift?lift(ph):0);
    if(H.C[1]+d[1]*r<y) lo=ph; else hi=ph; }
  return [H.C[0]+d[0]*r,H.C[1]+d[1]*r,H.C[2]+d[2]*r,ph];
};
/* the same on the slice at y (for bands that go round the head level) */
FIT.atH=function(H,th,y,m){ var r=FIT.supH(H,th,y)+m; return [H.C[0]+Math.sin(th)*r,y,H.C[2]+Math.cos(th)*r,0]; };
FIT.surf=function(H,th,ph,m,lift){ var d=FIT.dir(th,ph,[0,0,0]), r=FIT.sup(H,d[0],d[1],d[2])+m+(lift?lift(ph):0); return [H.C[0]+d[0]*r,H.C[1]+d[1]*r,H.C[2]+d[2]*r]; };
/* where a hat's lower edge runs: yF over the brows, yB at the back, never down over the ears */
FIT.band=function(H,gF,gB){
  var yF=H.brow+gF, yB=H.brow+gB, ys=(yF+yB)/2, side=Math.max(0,H.ear+0.012-ys);
  return function(th){ var c=Math.cos(th), s=Math.sin(th); return yB+(yF-yB)*(1+c)/2+side*s*s; };
};
FIT.smooth=function(a,b,x){ var t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };

/* ---------- a little mesh builder (head frame), a region and a shade per vertex ---------- */
function FitMesh(){ this.p=[]; this.r=[]; this.s=[]; this.i=[]; }
FitMesh.prototype.v=function(p,r,s){ this.p.push(p[0],p[1],p[2]); this.r.push(r); this.s.push(s); return this.r.length-1; };
/* a triangle, turned so its normal points along out (a direction) or away from inn (a point) */
FitMesh.prototype.tri=function(a,b,c,out,inn){
  var P=this.p, ux=P[b*3]-P[a*3], uy=P[b*3+1]-P[a*3+1], uz=P[b*3+2]-P[a*3+2], vx=P[c*3]-P[a*3], vy=P[c*3+1]-P[a*3+1], vz=P[c*3+2]-P[a*3+2];
  var nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, dx, dy, dz;
  if(nx*nx+ny*ny+nz*nz<1e-14) return;
  if(out){ dx=out[0]; dy=out[1]; dz=out[2]; }
  else { dx=(P[a*3]+P[b*3]+P[c*3])/3-inn[0]; dy=(P[a*3+1]+P[b*3+1]+P[c*3+1])/3-inn[1]; dz=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3-inn[2]; }
  if(nx*dx+ny*dy+nz*dz<0) this.i.push(a,c,b); else this.i.push(a,b,c);
};
FitMesh.prototype.quad=function(a,b,c,d,out,inn){ this.tri(a,b,c,out,inn); this.tri(a,c,d,out,inn); };
FitMesh.prototype.strip=function(A,Bv,loop,out,inn){
  var n=A.length, e=loop?n:n-1;
  for(var j=0;j<e;j++){ var j2=(j+1)%n; this.quad(A[j],A[j2],Bv[j2],Bv[j],out,inn); }
};
FitMesh.prototype.quadIn=function(a,b,c,d,C){   /* a quad whose normal faces C */
  var P=this.p, gx=(P[a*3]+P[c*3])/2, gy=(P[a*3+1]+P[c*3+1])/2, gz=(P[a*3+2]+P[c*3+2])/2;
  this.quad(a,b,c,d,[C[0]-gx,C[1]-gy,C[2]-gz]);
};
FitMesh.prototype.copy=function(v,r,s){ return this.v([this.p[v*3],this.p[v*3+1],this.p[v*3+2]],r,s); };

/* ---------- the pieces ---------- */
/* a crown over the head from the band line up: rings of the head's reach pushed out by m (lift: more toward the top) */
FIT.crown=function(H,M,band,m,lift,S,K,reg,sh){
  var rings=[], th, j, k, C=H.C;
  for(j=0;j<S;j++){ th=j/S*Math.PI*2; var b=FIT.at(H,th,band(th),m,lift); rings.push([b]);
    for(k=1;k<=K;k++){ var ph=b[3]+(Math.PI/2-b[3])*k/(K+1); rings[j].push(FIT.surf(H,th,ph,m,lift)); } }
  var ids=[];
  for(k=0;k<=K;k++){ var row=[]; for(j=0;j<S;j++) row.push(M.v(rings[j][k],reg,sh)); ids.push(row); }
  for(k=0;k<K;k++) M.strip(ids[k],ids[k+1],true,null,C);
  var t=M.v(FIT.surf(H,0,Math.PI/2,m,lift),reg,sh); for(j=0;j<S;j++) M.tri(ids[K][j],ids[K][(j+1)%S],t,null,C);
};
/* a band round the head from the band line up by h, thick 0.012 (level: on the head's slice; else on its reach) */
FIT.strip=function(H,M,band,m,h,S,reg,sh,level){
  var lo=[], hi=[], loI=[], hiI=[], C=H.C, j, at=level?FIT.atH:FIT.at;
  var inw=function(p){ var dx=p[0]-C[0], dy=level?0:p[1]-C[1], dz=p[2]-C[2], l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1; return [p[0]-dx/l*0.012,p[1]-dy/l*0.012,p[2]-dz/l*0.012]; };
  for(j=0;j<S;j++){ var th=j/S*Math.PI*2, y=band(th), a=at(H,th,y,m), b=at(H,th,y+h,m);
    lo.push(M.v(a,reg,sh)); hi.push(M.v(b,reg,sh)); loI.push(M.v(inw(a),reg,sh*0.8)); hiI.push(M.v(inw(b),reg,sh*0.8)); }
  M.strip(lo,hi,true,null,C);                                            /* outside */
  for(j=0;j<S;j++){ var j2=(j+1)%S; M.quadIn(loI[j],loI[j2],hiI[j2],hiI[j],C); }   /* inside, seen from above */
  M.strip(hi,hiI,true,[0,1,0]); M.strip(lo,loI,true,[0,-1,0]);           /* its top and bottom edges */
};
/* a brim from the band line out: len at its middle (face: the azimuth it points at), span either side of it, tilted down
   by tilt (rad), its sides curved down by curve; a plate with a top, an underside and an edge */
FIT.brim=function(H,M,band,m,face,span,len,tilt,curve,thick,reg,shT,shB,S,level){
  var C=H.C, top=[], bot=[], eT=[], eB=[], j, at=level?FIT.atH:FIT.at;
  for(j=0;j<=S;j++){
    var u=j/S*2-1, th=face+u*span, p=at(H,th,band(th),m), p1=at(H,th+0.02,band(th+0.02),m), p0=at(H,th-0.02,band(th-0.02),m);
    var tx=p1[0]-p0[0], tz=p1[2]-p0[2], nx=tz, nz=-tx, l=Math.sqrt(nx*nx+nz*nz)||1; nx/=l; nz/=l;
    if(nx*(p[0]-C[0])+nz*(p[2]-C[2])<0){ nx=-nx; nz=-nz; }
    var L=len*Math.pow(Math.max(0,Math.cos(u*Math.PI/2)),0.55), dy=-L*Math.tan(tilt)-curve*u*u*len;
    var ix=p[0]-nx*0.014, iz=p[2]-nz*0.014, iy=p[1]+0.004, ox=p[0]+nx*L, oz=p[2]+nz*L, oy=p[1]+dy;
    top.push(M.v([ix,iy+thick/2,iz],reg,shT)); bot.push(M.v([ix,iy-thick/2,iz],reg,shB));
    eT.push(M.v([ox,oy+thick/2,oz],reg,shT)); eB.push(M.v([ox,oy-thick/2,oz],reg,shB));
  }
  M.strip(top,eT,false,[0,1,0]); M.strip(bot,eB,false,[0,-1,0]);
  var a=[], b=[]; for(j=0;j<=S;j++){ a.push(M.copy(eT[j],reg,shT*0.92)); b.push(M.copy(eB[j],reg,shB)); }   /* its edge, shaded apart */
  M.strip(a,b,false,null,[C[0],C[1]-0.05,C[2]]);
};
/* a round brim all the way round (a sun hat's) */
FIT.ringBrim=function(H,M,band,m,len,droop,thick,reg,shT,shB,S,wave){
  var C=H.C, top=[], bot=[], eT=[], eB=[], j;
  for(j=0;j<S;j++){
    var th=j/S*Math.PI*2, p=FIT.at(H,th,band(th),m), dx=p[0]-C[0], dz=p[2]-C[2], l=Math.sqrt(dx*dx+dz*dz)||1, nx=dx/l, nz=dz/l;
    var L=len*(1+(wave||0)*Math.sin(th*3+0.6)), dy=-L*Math.tan(droop);
    var ix=p[0]-nx*0.014, iz=p[2]-nz*0.014, iy=p[1]+0.004, ox=p[0]+nx*L, oz=p[2]+nz*L, oy=p[1]+dy;
    top.push(M.v([ix,iy+thick/2,iz],reg,shT)); bot.push(M.v([ix,iy-thick/2,iz],reg,shB));
    eT.push(M.v([ox,oy+thick/2,oz],reg,shT)); eB.push(M.v([ox,oy-thick/2,oz],reg,shB));
  }
  M.strip(top,eT,true,[0,1,0]); M.strip(bot,eB,true,[0,-1,0]);
  var a=[], b=[]; for(j=0;j<S;j++){ a.push(M.copy(eT[j],reg,shT*0.92)); b.push(M.copy(eB[j],reg,shB)); }
  M.strip(a,b,true,null,[C[0],C[1]-0.05,C[2]]);
};
/* a squashed ball (a knot, a button), low-poly */
FIT.ball=function(M,c,rx,ry,rz,reg,sh,S,R){
  var rows=[], j, k;
  for(k=1;k<R;k++){ var ph=-Math.PI/2+Math.PI*k/R, row=[]; for(j=0;j<S;j++){ var th=j/S*Math.PI*2;
    row.push(M.v([c[0]+Math.sin(th)*Math.cos(ph)*rx,c[1]+Math.sin(ph)*ry,c[2]+Math.cos(th)*Math.cos(ph)*rz],reg,sh)); } rows.push(row); }
  for(k=0;k<rows.length-1;k++) M.strip(rows[k],rows[k+1],true,null,c);
  var b=M.v([c[0],c[1]-ry,c[2]],reg,sh), t=M.v([c[0],c[1]+ry,c[2]],reg,sh), last=rows[rows.length-1];
  for(j=0;j<S;j++){ M.tri(rows[0][j],rows[0][(j+1)%S],b,null,c); M.tri(last[j],last[(j+1)%S],t,null,c); }
};
/* the crowns: where each one's band runs (over the brows, at the back), its margin off the head, and how it rises */
FIT.CROWN={
  cap:{gF:0.04,gB:-0.085,m:0.022,lift:function(ph){ return 0.012*Math.pow(Math.max(0,Math.sin(ph)),3); }},
  sun:{gF:0.075,gB:-0.035,m:0.03,lift:function(ph){ return 0.05*Math.pow(Math.max(0,Math.sin(ph)),2); }},
  beanie:{gF:0.015,gB:-0.12,m:0.018,lift:function(ph){ return 0.035*Math.pow(Math.max(0,Math.sin(ph)),6); }},
  wrap:{gF:0.075,gB:-0.2,m:0.032,lift:function(ph){ return 0.1*Math.pow(Math.max(0,Math.sin(ph)),2); }}
};
FIT.CROWN.capback=FIT.CROWN.cap;
/* the afro: a puff round the head, its front dived in under the face, the face and the neck left clear; under a crown
   (sq: a cap, a beanie...) it is pressed in under the crown and puffs out below its band */
FIT.afroR=function(H,sq){
  H.afros=H.afros||{}; if(H.afros[sq||""]) return H.afros[sq||""];
  var cur=H.cur; H.cur=H.fitU;
  var C=H.C, sx=FIT.sup(H,1,0,0), sy=FIT.sup(H,0,1,0), sf=FIT.sup(H,0,0,1), sb=FIT.sup(H,0,0,-1);
  H.cur=cur;
  var A={c:[C[0],C[1]+0.03,C[2]-0.04],ax:sx+0.12,ay:sy+0.1,az:Math.max(sf,sb)+0.08,phF:Math.atan2((H.eye-0.01)-C[1],sf),H:H};
  A.w=function(th,ph){   /* how much of the face (or the neck) is here: 1 = leave it clear */
    var a=Math.abs(Math.atan2(Math.sin(th),Math.cos(th))), dt=a/1.2, dp=(ph-A.phF)/(ph>A.phF?0.66:1.4);
    var fw=1-FIT.smooth(0.82,1.05,Math.sqrt(dt*dt+dp*dp));
    var low=-0.42-0.25*(1-Math.cos(th))/2, bw=1-FIT.smooth(low-0.16,low,ph);
    return Math.max(fw,bw);
  };
  var CR=sq?FIT.CROWN[sq]:null, band=CR?FIT.band(H,CR.gF,CR.gB):null, NB=48, phb=null;
  if(CR){ phb=new Float32Array(NB+1); H.cur=H.fit; for(var j=0;j<=NB;j++){ var tj=j/NB*Math.PI*2; phb[j]=FIT.at(H,tj,band(tj),CR.m,CR.lift)[3]; } H.cur=cur; }
  A.r=function(th,ph){   /* its reach from A.c */
    var d=FIT.dir(th,ph,[0,0,0]), e=Math.sqrt(Math.pow(d[0]/A.ax,2)+Math.pow(d[1]/A.ay,2)+Math.pow(d[2]/A.az,2)), r=1/e;
    r*=1+0.035*Math.sin(5*th+1.3)*Math.cos(3*ph)+0.025*Math.sin(3*th-0.7+2*ph);
    var w=A.w(th,ph), c2=H.cur;
    if(w>0){ H.cur=H.fitU; var inner=0.55*FIT.sup(H,d[0],d[1],d[2]); H.cur=c2; r=r+(inner-r)*w; }
    if(CR){   /* under the crown: no further out than its skin, less a little */
      H.cur=H.fit;
      for(var it=0;it<4;it++){ var qx=A.c[0]+d[0]*r-C[0], qy=A.c[1]+d[1]*r-C[1], qz=A.c[2]+d[2]*r-C[2], ql=Math.sqrt(qx*qx+qy*qy+qz*qz)||1e-6;
        var te=Math.atan2(qx,qz); if(te<0) te+=Math.PI*2; var pe=Math.asin(Math.max(-1,Math.min(1,qy/ql))), f=te/(Math.PI*2)*NB, f0=Math.floor(f), pb=phb[f0]+(phb[Math.min(NB,f0+1)]-phb[f0])*(f-f0);
        if(pe<pb+0.04) break;
        var R=FIT.sup(H,qx/ql,qy/ql,qz/ql)+CR.m+CR.lift(pe)-0.014; if(ql<=R) break; r*=R/ql; }
      H.cur=c2;
    }
    return r;
  };
  H.afros[sq||""]=A; return A;
};
FIT.afro=function(H,M,reg,sh,sq){
  var A=FIT.afroR(H,sq), S=18, R=12, rows=[], j, k;
  for(k=1;k<R;k++){ var ph=-1.25+(Math.PI/2+1.25)*k/R, row=[];
    for(j=0;j<S;j++){ var th=j/S*Math.PI*2, d=FIT.dir(th,ph,[0,0,0]), r=A.r(th,ph);
      row.push(M.v([A.c[0]+d[0]*r,A.c[1]+d[1]*r,A.c[2]+d[2]*r],reg,sh)); } rows.push(row); }
  for(k=0;k<rows.length-1;k++) M.strip(rows[k],rows[k+1],true,null,A.c);
  var t=M.v([A.c[0],A.c[1]+A.r(0,Math.PI/2),A.c[2]],reg,sh), last=rows[rows.length-1];
  for(j=0;j<S;j++) M.tri(last[j],last[(j+1)%S],t,null,A.c);
  var b=M.v([A.c[0],A.c[1]-0.2,A.c[2]],reg,sh);
  for(j=0;j<S;j++) M.tri(rows[0][j],rows[0][(j+1)%S],b,null,A.c);
};
/* locs: hanging from the hairline round the sides and the back, a few more over the crown */
FIT.locs=function(H,M,reg,sh){
  var C=H.C, list=[], j, cur=H.cur; H.cur=H.fitU;
  for(j=0;j<11;j++){ var th=Math.PI*(0.36+1.28*j/10); list.push([th,H.brow-0.02-0.05*Math.abs(Math.cos(th)),0.2+0.12*(1-Math.abs(Math.cos(th/2+Math.PI/2)))]); }
  for(j=0;j<4;j++){ var t2=Math.PI*(0.75+0.5*j/3); list.push([t2,H.brow+0.14,0.27]); }
  for(j=0;j<list.length;j++){
    var th2=list[j][0], p=FIT.at(H,th2,list[j][1],-0.004), dx=p[0]-C[0], dz=p[2]-C[2], l=Math.sqrt(dx*dx+dz*dz)||1, nx=dx/l, nz=dz/l;
    var len=list[j][2]*(0.9+0.2*((j*7)%5)/4), segs=3, pts=[p], s, k;
    for(s=1;s<=segs;s++){ var f=s/segs; pts.push([p[0]+nx*len*0.35*Math.sin(f*1.4),p[1]-len*f,p[2]+nz*len*0.35*Math.sin(f*1.4)]); }
    var rings=[];
    for(s=0;s<=segs;s++){ var r=0.034*(1-0.4*s/segs), q=pts[s], ring=[];
      for(k=0;k<4;k++){ var a=k/4*Math.PI*2+Math.PI/4, ca=Math.cos(a)*r, sa=Math.sin(a)*r;
        ring.push(M.v([q[0]-nz*ca+nx*sa,q[1],q[2]+nx*ca+nz*sa],reg,sh*(0.85+0.15*(k%2)))); }
      rings.push(ring); }
    for(s=0;s<segs;s++){ var cs=pts[s], ce=pts[s+1]; M.strip(rings[s],rings[s+1],true,null,[(cs[0]+ce[0])/2,(cs[1]+ce[1])/2,(cs[2]+ce[2])/2]); }
    var e=pts[segs], tip=M.v([e[0],e[1]-0.02,e[2]],reg,sh); for(k=0;k<4;k++) M.tri(rings[segs][k],rings[segs][(k+1)%4],tip,null,[e[0],e[1]+0.05,e[2]]);
  }
  H.cur=cur;
};
/* the kippah: a little dome on the crown, toward the back, on the hair as it is */
FIT.kippah=function(H,M,reg,sh){
  var cur=H.cur; H.cur=H.fitU;
  var cd=FIT.dir(Math.PI,1.12,[0,0,0]), ex=[cd[2],0,-cd[0]], el=Math.sqrt(ex[0]*ex[0]+ex[2]*ex[2])||1; ex=[ex[0]/el,0,ex[2]/el];
  var ey=[cd[1]*ex[2]-cd[2]*ex[1],cd[2]*ex[0]-cd[0]*ex[2],cd[0]*ex[1]-cd[1]*ex[0]], rows=[], j, k, C=H.C;
  for(k=0;k<=3;k++){ var a=0.5*k/3, row=[];
    for(j=0;j<(k?12:1);j++){ var az=j/12*Math.PI*2, ca=Math.cos(az), sa=Math.sin(az), s=Math.sin(a), c=Math.cos(a);
      var dd=[cd[0]*c+(ex[0]*ca+ey[0]*sa)*s,cd[1]*c+(ex[1]*ca+ey[1]*sa)*s,cd[2]*c+(ex[2]*ca+ey[2]*sa)*s];
      var rr=FIT.sup(H,dd[0],dd[1],dd[2])+0.008+0.01*(1-k/3);
      row.push(M.v([C[0]+dd[0]*rr,C[1]+dd[1]*rr,C[2]+dd[2]*rr],reg,sh)); }
    rows.push(row); }
  for(j=0;j<12;j++) M.tri(rows[0][0],rows[1][j],rows[1][(j+1)%12],null,C);
  for(k=1;k<3;k++) M.strip(rows[k],rows[k+1],true,null,C);
  var rim=[], low=[];
  for(j=0;j<12;j++){ var v=rows[3][j], px=M.p[v*3]-C[0], py=M.p[v*3+1]-C[1], pz=M.p[v*3+2]-C[2], pl=Math.sqrt(px*px+py*py+pz*pz);
    rim.push(M.copy(v,reg,sh*0.7)); low.push(M.v([M.p[v*3]-px/pl*0.016,M.p[v*3+1]-py/pl*0.016,M.p[v*3+2]-pz/pl*0.016],reg,sh*0.7)); }
  M.strip(rim,low,true,null,C);
  H.cur=cur;
};
/* ---------- one piece for one head: its mesh, and the crown (if any) whose hair it hides ---------- */
FIT.SH=64;
FIT.build=function(H,style,onAfro,sq){
  var M=new FitMesh(), k=H.B.headW/0.6, R=9, S=FIT.SH, band, CR=FIT.CROWN[style], res={mesh:M,cover:null,coverAfro:null};
  H.cur=H.fit; H.extra=null;
  if(onAfro){   /* on an afro (a band, a visor, a kippah): fitted to the head and the afro together */
    var T=new FitMesh(); FIT.afro(H,T,1,S); var ex=new Float32Array(T.p.length);
    for(var i=0;i<T.p.length;i+=3){ ex[i]=T.p[i]-H.C[0]; ex[i+1]=T.p[i+1]-H.C[1]; ex[i+2]=T.p[i+2]-H.C[2]; }
    H.extra=ex;
  }
  if(CR){ band=FIT.band(H,CR.gF,CR.gB); res.cover={band:band,m:CR.m,lift:CR.lift}; }
  switch(style){
  case "cap": case "capback":
    FIT.crown(H,M,band,CR.m,CR.lift,20,6,R,S);
    FIT.ball(M,FIT.surf(H,0,Math.PI/2,CR.m+0.012,CR.lift),0.03,0.012,0.03,R,S*0.8,6,3);   /* the button */
    if(style==="cap") FIT.brim(H,M,band,CR.m,0,0.95,0.22*k,0.17,0.08,0.02,R,S*0.94,S*0.62,10);
    else FIT.brim(H,M,band,CR.m,Math.PI,0.95,0.19*k,-0.03,0.07,0.02,R,S*0.94,S*0.62,10);
    break;
  case "sun":
    FIT.crown(H,M,band,CR.m,CR.lift,20,5,R,S);
    FIT.strip(H,M,band,CR.m+0.008,0.045,20,R,S*0.62);   /* the ribbon */
    FIT.ringBrim(H,M,band,CR.m,0.19*k,0.17,0.018,R,S*0.96,S*0.66,22,0.04);
    break;
  case "beanie":
    FIT.crown(H,M,band,CR.m,CR.lift,20,6,R,S);
    FIT.strip(H,M,band,CR.m+0.016,0.075,20,R,S*0.88);   /* the cuff */
    break;
  case "wrap":
    FIT.crown(H,M,band,CR.m,CR.lift,20,6,R,S);
    var kp=FIT.surf(H,0,0.9,CR.m+0.018,CR.lift);   /* the knot, up front */
    FIT.ball(M,[kp[0]-0.06,kp[1]+0.015,kp[2]-0.01],0.08,0.055,0.06,R,S*0.86,7,4);
    FIT.ball(M,[kp[0]+0.06,kp[1]+0.015,kp[2]-0.01],0.08,0.055,0.06,R,S*0.86,7,4);
    FIT.ball(M,[kp[0],kp[1]+0.01,kp[2]+0.02],0.048,0.042,0.042,R,S*0.74,6,3);
    break;
  case "visor":
    if(!onAfro) H.cur=H.fitU; band=FIT.band(H,0.065,0.005);
    FIT.strip(H,M,band,0.014,0.05,20,R,S,true);
    FIT.brim(H,M,band,0.014,0,0.9,0.18*k,0.09,0.08,0.018,R,S*0.94,S*0.62,10,true);
    break;
  case "band":
    if(!onAfro) H.cur=H.fitU; band=FIT.band(H,0.05,0.0);
    FIT.strip(H,M,band,0.012,0.042,20,R,S,true);
    break;
  case "kippah":
    FIT.kippah(H,M,R,S);
    break;
  case "afro":
    FIT.afro(H,M,1,S,sq); res.coverAfro=FIT.afroR(H,sq);
    break;
  case "locs":
    FIT.locs(H,M,1,S*0.92);
    break;
  }
  res.extra=H.extra; H.cur=H.fit; H.extra=null;
  return res;
};
/* ---------- what of the body's own hair a piece hides: hair that would poke out of it (a bun through a cap, the ponytail
   under a sun hat); hair out of its reach (below a cap's band, on the face) is never touched ---------- */
FIT.hide=function(H,res,drop){
  var B=H.B, P=B.geo.attributes.position.array, I=B.idx, HJ=H.HJ, reg=B.reg, C=H.C, n=B.n, i, j, t, test=null;
  H.cur=H.fit; H.extra=res.extra||null;
  if(res.cover){   /* a crown: above its band, outside its skin (less what its facets cut off) */
    var cv=res.cover, NB=40, phb=new Float32Array(NB+1);
    for(j=0;j<=NB;j++){ var th=j/NB*Math.PI*2; phb[j]=FIT.at(H,th,cv.band(th),cv.m,cv.lift)[3]; }
    test=function(x,y,z){ var dx=x-C[0], dy=y-C[1], dz=z-C[2], r=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6, th=Math.atan2(dx,dz); if(th<0) th+=Math.PI*2;
      var f=th/(Math.PI*2)*NB, f0=Math.floor(f), pb=phb[f0]+(phb[Math.min(NB,f0+1)]-phb[f0])*(f-f0), ph=Math.asin(Math.max(-1,Math.min(1,dy/r)));
      if(ph<pb+0.03) return false;
      return r>FIT.sup(H,dx/r,dy/r,dz/r)+cv.m+(cv.lift?cv.lift(ph):0)-0.008; };
  } else if(res.coverAfro){
    var A=res.coverAfro;
    test=function(x,y,z){ var dx=x-A.c[0], dy=y-A.c[1], dz=z-A.c[2], r=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6, th=Math.atan2(dx,dz), ph=Math.asin(Math.max(-1,Math.min(1,dy/r)));
      if(A.w(th,ph)>0.5) return false; return r>A.r(th,ph)-0.006; };
  }
  if(test){
    var pk=new Int8Array(n);   /* per vertex: 0 untested, 1 pokes out, -1 inside */
    var pokes=function(v){ if(!pk[v]) pk[v]=test(P[v*3]-HJ[0],P[v*3+1]-HJ[1],P[v*3+2]-HJ[2])?1:-1; return pk[v]>0; };
    for(i=0;i<H.isl.length;i++){
      var o=H.isl[i]; if(o.kind!=="main"&&o.kind!=="hair") continue;
      var nd=0;
      for(j=0;j<o.tris.length;j++){ t=o.tris[j];
        if(!FIT.HAIR[reg[I[t]]]||!FIT.HAIR[reg[I[t+1]]]||!FIT.HAIR[reg[I[t+2]]]) continue;
        if(pokes(I[t])||pokes(I[t+1])||pokes(I[t+2])){ drop[t/3]=1; nd++; } }
      if(o.kind==="hair"&&nd>=o.tris.length*0.25) for(j=0;j<o.tris.length;j++) drop[o.tris[j]/3]=1;
    }
  }
  H.extra=null;
};
/* ---------- a body's vertices with its pieces after them (one set per body, holding every piece its neighbors wear) ---------- */
FIT.STYLES={cap:1,capback:1,visor:1,sun:1,beanie:1,wrap:1,band:1,kippah:1};
FIT.ext={}; FIT.pieces={}; FIT.combos={};
FIT.spec=function(key,look){
  var B=NPCM.bodies[key], keep=!!look.hat&&B.hat>0&&(key==="m_hat"||look.hat==="cap"||look.hat==="visor"), pieces=[];
  var afro=look.hair==="afro", hat=(look.hat&&!keep&&FIT.STYLES[look.hat])?look.hat:null;
  if(afro) pieces.push(hat&&FIT.CROWN[hat]?"afro~"+hat:"afro");   /* under a crown the afro is pressed in under it */
  if(look.hair==="locs") pieces.push("locs");
  if(hat) pieces.push(hat+(afro&&!FIT.CROWN[hat]?"@afro":""));   /* a band, a visor or a kippah sits on the afro */
  return {pieces:pieces,keep:keep,sig:key+"|"+pieces.join("+")+(keep?"|own":"")};
};
/* one piece on one body, made once: its mesh in the head frame, its normals, and the hair it hides */
FIT.piece=function(key,pk){
  var id=key+"|"+pk; if(FIT.pieces[id]) return FIT.pieces[id];
  var B=NPCM.bodies[key], H=FIT.head(B), parts=pk.split("@"), sq=parts[0].split("~"), res=FIT.build(H,sq[0],parts[1]==="afro",sq[1]);
  var M=res.mesh, nv=M.r.length, nrm=new Float32Array(nv*3), p=M.p, I=M.i, i;
  for(i=0;i<I.length;i+=3){ var a=I[i], b=I[i+1], c=I[i+2];
    var ux=p[b*3]-p[a*3], uy=p[b*3+1]-p[a*3+1], uz=p[b*3+2]-p[a*3+2], vx=p[c*3]-p[a*3], vy=p[c*3+1]-p[a*3+1], vz=p[c*3+2]-p[a*3+2];
    var fx=uy*vz-uz*vy, fy=uz*vx-ux*vz, fz=ux*vy-uy*vx; nrm[a*3]+=fx; nrm[a*3+1]+=fy; nrm[a*3+2]+=fz; nrm[b*3]+=fx; nrm[b*3+1]+=fy; nrm[b*3+2]+=fz; nrm[c*3]+=fx; nrm[c*3+1]+=fy; nrm[c*3+2]+=fz; }
  for(i=0;i<nv;i++){ var l=Math.sqrt(nrm[i*3]*nrm[i*3]+nrm[i*3+1]*nrm[i*3+1]+nrm[i*3+2]*nrm[i*3+2])||1; nrm[i*3]/=l; nrm[i*3+1]/=l; nrm[i*3+2]/=l; }
  var drop=new Uint8Array(B.body/3); FIT.hide(H,res,drop);
  var o={mesh:M,nrm:nrm,drop:drop,nv:nv};
  FIT.pieces[id]=o; return o;
};
/* the body's vertex set with these pieces after its own (built again, bigger, if a later look needs one more) */
FIT.extend=function(key,list){
  var E=FIT.ext[key], need=[], i, j;
  if(E){ for(i=0;i<list.length;i++) if(!(list[i] in E.at)) need.push(list[i]); if(!need.length) return E; need=Object.keys(E.at).concat(need); }
  else need=list.slice();
  var B=NPCM.bodies[key], H=FIT.head(B), HB=NPC_BONE.Head, HJ=H.HJ, n=B.n, at={};
  for(i=0;i<need.length;i++){ var pc=FIT.piece(key,need[i]); at[need[i]]=n; n+=pc.nv; }
  if(n>65535) return null;
  var g=B.geo.attributes, pos=new Float32Array(n*3), nrm=new Float32Array(n*3), si=new Float32Array(n*4), sw=new Float32Array(n*4), hp=new Float32Array(n*3);
  var reg=new Uint8Array(n), sh=new Uint8Array(n), si8=new Uint8Array(n*2);
  pos.set(g.position.array); nrm.set(g.normal.array); si.set(g.skinIndex.array); sw.set(g.skinWeight.array); hp.set(B.hullPos.array);
  reg.set(B.reg); sh.set(B.sh); si8.set(B.si);
  var cx=B.sphere.center.x, cy=B.sphere.center.y, cz=B.sphere.center.z, r2=B.sphere.radius*B.sphere.radius;
  for(i=0;i<need.length;i++){ var pc2=FIT.piece(key,need[i]), M=pc2.mesh, v0=at[need[i]];
    for(j=0;j<pc2.nv;j++){ var v=v0+j, x=M.p[j*3]+HJ[0], y=M.p[j*3+1]+HJ[1], z=M.p[j*3+2]+HJ[2];
      pos[v*3]=x; pos[v*3+1]=y; pos[v*3+2]=z; nrm[v*3]=pc2.nrm[j*3]; nrm[v*3+1]=pc2.nrm[j*3+1]; nrm[v*3+2]=pc2.nrm[j*3+2];
      hp[v*3]=x+pc2.nrm[j*3]*0.016; hp[v*3+1]=y+pc2.nrm[j*3+1]*0.016; hp[v*3+2]=z+pc2.nrm[j*3+2]*0.016;
      si[v*4]=HB; sw[v*4]=1; reg[v]=M.r[j]; sh[v]=Math.max(0,Math.min(255,Math.round(M.s[j]))); si8[v*2]=HB; si8[v*2+1]=HB;
      var d2=(x-cx)*(x-cx)+(y-cy)*(y-cy)+(z-cz)*(z-cz); if(d2>r2) r2=d2; } }
  E={key:key,n:n,at:at,pos:new THREE.BufferAttribute(pos,3),nrm:new THREE.BufferAttribute(nrm,3),si:new THREE.BufferAttribute(si,4),sw:new THREE.BufferAttribute(sw,4),
    hull:new THREE.BufferAttribute(hp,3),reg:reg,sh:sh,si8:si8,sphere:new THREE.Sphere(B.sphere.center.clone(),Math.sqrt(r2))};
  FIT.ext[key]=E; return E;
};
/* the body a neighbor wears: its own, or its own with the pieces their look asks for (one draw either way) */
FIT.body=function(key,look){
  var B=NPCM.bodies[key];
  if(!FIT.ok||!B) return B;
  try{
    var sp=FIT.spec(key,look); if(!sp.pieces.length) return B;
    if(FIT.combos[sp.sig]) return FIT.combos[sp.sig];
    var E=FIT.extend(key,sp.pieces); if(!E) return B;
    var drop=new Uint8Array(B.body/3), i, j, t, list=[];
    for(i=0;i<sp.pieces.length;i++){ var d=FIT.piece(key,sp.pieces[i]).drop; for(j=0;j<d.length;j++) if(d[j]) drop[j]=1; }
    for(t=0;t<B.body;t+=3) if(!drop[t/3]) list.push(B.idx[t],B.idx[t+1],B.idx[t+2]);
    if(sp.keep) for(t=B.body;t<B.body+B.hat;t++) list.push(B.idx[t]);
    for(i=0;i<sp.pieces.length;i++){ var pc=FIT.piece(key,sp.pieces[i]), v0=E.at[sp.pieces[i]]; for(j=0;j<pc.mesh.i.length;j++) list.push(pc.mesh.i[j]+v0); }
    var ix=new Uint16Array(list), geo=new THREE.BufferGeometry();
    geo.setAttribute("position",E.pos); geo.setAttribute("normal",E.nrm); geo.setAttribute("skinIndex",E.si); geo.setAttribute("skinWeight",E.sw);
    geo.setIndex(new THREE.BufferAttribute(ix,1));
    var X=Object.create(B);
    X.geo=geo; X.n=E.n; X.idx=ix; X.body=ix.length; X.hat=0; X.reg=E.reg; X.sh=E.sh; X.si=E.si8; X.hullPos=E.hull; X.sphere=E.sphere; X.fit=sp;
    FIT.combos[sp.sig]=X; return X;
  }catch(e){ if(console) console.warn("v42: a fitted hat failed, this neighbor goes without it",key,e); return B; }
};
FIT.ok = true;

/* one piece (a style, 'afro~<crown>' or '<style>@afro') on one body: { mesh: { p, r, s, i }, nrm, drop, nv } */
export function fitPiece(B, piece, RIG) { use(B, RIG); return FIT.piece(B.key, piece); }
/* the body a look wears: B itself when it wears nothing fitted, else B with the pieces' vertices after its own and
   .fit = { pieces, keep, sig } (B again, with one warning, if a piece fails) */
export function fitBody(B, look, RIG) { use(B, RIG); return FIT.body(B.key, look); }

/* ---- the reach: Place of Sands' FIT.ik, on three's bones in the world. side is the pack's own ('L' or 'R'); T is
   where the fist (the item slot) should be; pole is the way the elbow points; w eases the target in from where the
   fist is. The upper arm turns so the elbow lands where the triangle puts it, then the forearm turns onto the target. */
const V = () => new THREE.Vector3();
const _pA = V(), _pF = V(), _pE = V(), _t = V(), _u = V(), _p = V(), _e = V(), _a = V(), _b = V();
const _q = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function turnWorld(bone, q) {
  bone.getWorldQuaternion(_qw); _qw.premultiply(q);
  if (bone.parent) { bone.parent.getWorldQuaternion(_qp); bone.quaternion.copy(_qp.invert().multiply(_qw)); } else bone.quaternion.copy(_qw);
  bone.updateMatrixWorld(true);
}
export function reach2(bones, RIG, side, T, pole, w) {
  const A = bones[RIG.BONE['Arm.' + side]], F = bones[RIG.BONE['ForeArm.' + side]], E = bones[RIG.BONE['IteamSlot.' + side]];
  _pA.setFromMatrixPosition(A.matrixWorld); _pF.setFromMatrixPosition(F.matrixWorld); _pE.setFromMatrixPosition(E.matrixWorld);
  const a = _pA.distanceTo(_pF), b = _pF.distanceTo(_pE);
  _t.copy(_pE).lerp(T, w);
  _u.copy(_t).sub(_pA); const d = _u.length() || 1e-6; _u.divideScalar(d);
  const dd = Math.max(Math.abs(a - b) + 1e-4, Math.min(a + b - 1e-4, d));
  const ca = (a * a + dd * dd - b * b) / (2 * a * dd), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  _p.copy(pole).addScaledVector(_u, -pole.dot(_u));
  if (_p.length() < 1e-5) { _p.copy(_pF).sub(_pA); _p.addScaledVector(_u, -_p.dot(_u)); }
  _p.normalize();
  _e.copy(_pA).addScaledVector(_u, a * ca).addScaledVector(_p, a * sa);
  _q.setFromUnitVectors(_a.copy(_pF).sub(_pA).normalize(), _b.copy(_e).sub(_pA).normalize());
  turnWorld(A, _q);                                               /* the upper arm to the elbow's place */
  _pF.setFromMatrixPosition(F.matrixWorld); _pE.setFromMatrixPosition(E.matrixWorld);
  _q.setFromUnitVectors(_a.copy(_pE).sub(_pF).normalize(), _b.copy(_t).sub(_pF).normalize());
  turnWorld(F, _q);                                               /* the forearm to the target */
}
