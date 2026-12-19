import * as T from 'three';
import {animate, createTimeline} from 'animejs';

/* ---------- signed distance modelling: the husky is sculpted in code, then meshed ----------
   v2: upright plush-mascot pose (big head, short legs, chubby arms), no collar, denser two-scale fur,
   movable brows, expressive face and gestures.
   v5: torso, head, both arms and the tail are ONE surface (smooth-unioned SDF), meshed once and bent at the
   neck, shoulders and tail root by per-vertex weights in the vertex shader, so no joint can open a seam. */
const H=Math.hypot, clamp=(v,a,b)=>v<a?a:v>b?b:v, step=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const k0=H(x/rx,y/ry,z/rz),k1=H(x/(rx*rx),y/(ry*ry),z/(rz*rz));return k1<1e-6?-Math.min(rx,ry,rz):k0*(k0-1)/k1};
const cone=(x,y,z,a,b,ra,rb)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return H(px-bx*t,py-by*t,pz-bz*t)-(ra+(rb-ra)*t)};
const su=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};

/* head: round skull, cheeks (no side tufts), muzzle, nose bridge, forehead peak and a chest ruff that carries the head into the body */
const headSDF=(x,y,z)=>{const ax=Math.abs(x);
 let d=ell(x,y,z,0,1.49,.05,.58,.50,.50);
 d=su(d,ell(ax,y,z,.34,1.30,.11,.30,.215,.28),.14);
 d=su(d,ell(x,y,z,0,1.28,.46,.225,.165,.215),.085);
 d=su(d,cone(x,y,z,[-.01,1.93,.19],[.045,2.035,.225],.062,.006),.07);
 d=su(d,ell(x,y,z,0,1.16,.30,.20,.11,.19),.09);
 d=su(d,ell(x,y,z,0,1.055,.10,.31,.17,.265),.18);
 return d};
const earSDF=s=>(x,y,z)=>{const q=(z-.02)*1.75+.02;return cone(x,y,q,[s*.31,1.80,.02],[s*.56,2.31,.02],.225,.032)*.65};

/* body: pear torso, belly, short legs, round feet with three toes each; bodySDF adds the shoulder caps */
const bodyCore=(x,y,z)=>{const ax=Math.abs(x);
 let d=ell(x,y,z,0,.70,-.02,.37,.43,.33);
 d=su(d,ell(x,y,z,0,.70,.13,.29,.31,.23),.14);
 d=su(d,ell(x,y,z,0,1.02,.06,.325,.24,.275),.2);
 d=su(d,cone(x,y,z,[0,1.02,.07],[0,1.25,.095],.24,.20),.13);
 d=su(d,cone(ax,y,z,[.18,.58,0],[.205,.15,.05],.175,.14),.10);
 d=su(d,ell(ax,y,z,.205,.09,.16,.165,.092,.25),.06);
 for(const [tx,k] of TOES)d=su(d,ell(ax,y,z,.205+tx,.072,.352,.044*k,.056*k,.066),.016);
 return d};
const bodySDF=(x,y,z)=>su(bodyCore(x,y,z),ell(Math.abs(x),y,z,.32,.98,.06,.16,.16,.16),.10);

const TOES=[[-.108,.88],[-.036,1],[.036,1],[.108,.88]],FINGERS=[[-.078,.86],[-.026,1],[.026,1],[.078,.86]];
/* arm: modelled hanging straight down from the shoulder joint at the origin, so it can swing around the joint
   without ever opening a seam. The shoulder ball is the same size as the cap on the body. */
const armSDF=(x,y,z)=>{let d=ell(x,y,z,0,0,0,.15,.15,.15);
 d=su(d,cone(x,y,z,[0,0,0],[0,-.33,.02],.125,.106),.08);
 d=su(d,ell(x,y,z,0,-.425,.03,.142,.132,.122),.07);
 for(const [px,k] of FINGERS)d=su(d,ell(x,y,z,px,-.522,.058,.043*k,.05*k,.054*k),.014);
 d=su(d,ell(x,y,z,-.118,-.41,.075,.046,.055,.046),.02);
 d=su(d,ell(x,y,z,0,-.44,.14,.06,.05,.02),.03);
 return d};

const TAIL=[[-.02,.50,-.17,.13],[-.07,.48,-.30,.13],[-.25,.50,-.42,.145],[-.45,.72,-.40,.165],[-.43,1.02,-.32,.135],[-.30,1.16,-.24,.07]];
const tailSDF=(x,y,z)=>{let d=9;for(let i=0;i<TAIL.length-1;i++){const a=TAIL[i],b=TAIL[i+1];d=su(d,cone(x,y,z,a,b,a[3],b[3]),.07)}return d};
const browSDF=(x,y,z)=>cone(x,y,z,[-.058,0,0],[.058,0,0],.036,.031);

/* colours sampled from the VK logo: slate glass coat (tile #55708A / #778BA0, desaturated so it reads grey-slate
   under the lights), dark tile slate saddle (#1B2632 lifted), frosted letter white, champagne glow #DFBE9D.
   No pink: cheeks, inner ears and pads are champagne. Lights repeat the tile: cool white top left, champagne bottom right. */
const C=h=>new T.Color(h);
const STEEL=C('#5F7286'),DARK=C('#2B3644'),CREAM=C('#DDE4EB'),PINK=C('#DFBE9D'),CHAMP=C('#DFBE9D');
const mix=(a,b,t)=>a.lerp(b,clamp(t,0,1));
const oval=(x,y,cx,cy,rx,ry,soft=.09)=>1-step(1-soft,1+soft,H((x-cx)/rx,(y-cy)/ry));
function headPaint(x,y,z,nx,ny){const ax=Math.abs(x),c=STEEL.clone();mix(c,DARK,step(1.52,1.92,y)+step(.05,-.3,z)*.5);
 const f=step(.02,.2,z);
 let m=Math.max(oval(ax,y,.225,1.385,.205,.215),oval(x,y,0,1.17,.56,.235),oval(x,y,0,.99,.50,.27,.12),oval(x,y,0,1.33,.25,.19),
   (1-step(.035,.065,ax-Math.max(0,1.52-y)*.14))*step(1.28,1.33,y)*(1-step(1.66,1.76,y)));
 m=Math.max(m*f,step(-.35,-.65,ny)*step(-.12,.12,z));
 mix(c,CREAM,m);
 mix(c,PINK,(1-step(.35,1.15,H((ax-.385)/.115,(y-1.265)/.075)))*.8*f);
 let fur=1;
 if(z>.2){fur=Math.min(.25+.75*step(.105,.19,H(ax-.215,(y-1.425)*.9)),.12+.88*step(.07,.2,H(x*.85,y-1.265)));fur=Math.min(fur,.75)}
 return [c,fur]}
const earPaint=s=>(x,y,z)=>{const c=STEEL.clone();mix(c,DARK,step(1.86,2.16,y));
 const t=clamp((y-1.80)/.51,0,1),cx=s*(.31+.25*t),w=.15*(1-t)+.008;
 const inner=(1-step(w*.65,w,Math.abs(x-cx)))*step(.03,.075,z)*step(1.80,1.9,y)*(1-step(2.17,2.23,y));
 mix(c,CREAM,Math.min(1,inner*1.6));mix(c,PINK,inner*inner*.55);mix(c,CHAMP,inner*.25);
 return [c,1-.7*inner]};
const SHADE=C('#9AA6B4');
function bodyPaint(x,y,z){const c=STEEL.clone();mix(c,DARK,step(-.1,-.4,z)*.9);
 const m=Math.max(oval(x,y,0,.80,.28,.58,.16)*step(.02,.2,z),step(.32,.2,y));
 mix(c,CREAM,m);let f=1;
 if(y<.2){const lx=Math.abs(x)-.205;f=.5+.5*step(.14,.2,y);
  /* creases between the toes, only on the top/front of the foot */
  let cr=0;for(const mx of[-.072,0,.072])cr=Math.max(cr,1-step(.008,.02,Math.abs(lx-mx)));cr*=step(.25,.31,z)*step(.04,.08,y);
  mix(c,SHADE,cr);f=Math.min(f,.5-.42*cr);
  /* sole: a big pad and four toe beans */
  let pd=Math.max(oval(lx,z,0,.13,.085,.07,.2),...TOES.map(([tx])=>oval(lx,z,tx,.31,.026,.03,.25)))*step(.035,.015,y);
  mix(c,CHAMP,pd);if(pd>.3)f=0;else if(y<.05)f=Math.min(f,.35)}
 return [c,f]}
function armPaint(x,y,z){const c=STEEL.clone();mix(c,CREAM,step(-.30,-.40,y));
 /* palm: a three-lobed main pad and four finger beans, bare and champagne */
 let p=Math.max(oval(x,y,0,-.44,.085,.068,.12),...FINGERS.map(([px])=>oval(x,y,px,-.52,.03,.034,.15)));
 p*=step(.06,.1,z);mix(c,PINK,p*.6);
 /* creases between the fingers on the back and tips of the paw */
 let cr=0;for(const mx of[-.052,0,.052])cr=Math.max(cr,1-step(.007,.018,Math.abs(x-mx)));cr*=step(-.46,-.49,y)*(1-p);
 mix(c,SHADE,cr);
 return [c,p>.2?0:(y<-.3?.42-.36*cr:1)]}
const tailPaint=(x,y,z)=>{const c=STEEL.clone();mix(c,DARK,step(.5,.8,y)*.6);mix(c,CREAM,1-step(.16,.31,H(x+.30,y-1.16,z+.24)));return [c,1.5]};
const browPaint=()=>[CREAM.clone(),.5];

/* ---------- one body: every part in a single field, plus skin weights ----------
   Arms are sculpted hanging from the origin and placed at their shoulder in a slightly raised bind pose (BIND),
   so the armpit does not fuse into the torso; the rest pose is reached by rotating them in the shader. */
const NECK=[0,1.12,.04],RISE=.11,SH=[.32,.98,.06],TAILP=[-.03,.50,-.24],BIND={a:.7,f:.12,i:0,t:1.35};
const _XA=new T.Vector3(1,0,0),_YA=new T.Vector3(0,1,0),_ZA=new T.Vector3(0,0,1),_q1=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion();
/* the arm's orientation for a pose o, identical to the order used by the old arm groups */
function armQ(s,o,br,out){br=br||0;out=out||new T.Quaternion();
 out.setFromAxisAngle(_YA,-s*o.i);_q1.setFromAxisAngle(_ZA,s*(o.a+br*.015));_q2.setFromAxisAngle(_XA,-o.f);_q3.setFromAxisAngle(_YA,-s*o.t);
 return out.multiply(_q1).multiply(_q2).multiply(_q3)}
const QBI=[1,-1].map(s=>armQ(s,BIND).invert()),_v=new T.Vector3();
const armLocal=(s,x,y,z)=>{_v.set(x-s*SH[0],y-SH[1],z-SH[2]).applyQuaternion(QBI[s>0?0:1]);return [_v.x*s,_v.y,_v.z]};
const KNECK=.115,KARM=.055,KTAIL=.09,TAU=.034;
/* cheap bounds: a part farther than its bounding sphere reports a big positive distance and skips its real field
   (safe because every bound exceeds the blend radius; meshing cost stays close to the old per-part meshes) */
const FAR=[9,9,9],bnd=(x,y,z,c,r)=>H(x-c[0],y-c[1],z-c[2])>r;
const BH=[0,1.55,.08],BA=[.46,.70,.08],BT=[-.27,.82,-.36];
function parts(x,y,z){const aR=bnd(x,y,z,[BA[0],BA[1],BA[2]],.62)?FAR:armLocal(1,x,y,z),aL=bnd(x,y,z,[-BA[0],BA[1],BA[2]],.62)?FAR:armLocal(-1,x,y,z);
 return {d:[y>1.55||bnd(x,y,z,[0,.62,.05],1.0)?3:bodySDF(x,y,z),bnd(x,y,z,BH,1.05)?3:headSDF(x,y-RISE,z),aR===FAR?3:armSDF(aR[0],aR[1],aR[2]),aL===FAR?3:armSDF(aL[0],aL[1],aL[2]),bnd(x,y,z,BT,.75)?3:tailSDF(x,y,z)],aR,aL}}
const huskySDF=(x,y,z)=>{const d=parts(x,y,z).d;return su(su(su(su(d[0],d[1],KNECK),d[2],KARM),d[3],KARM),d[4],KTAIL)};
/* soft-min weights: 1 deep inside a part's own region, blending across a ~0.1 wide band at each joint */
function skinW(x,y,z,d,aR,aL){const m=Math.min(d[0],d[1],d[2],d[3],d[4]);const w=d.map(v=>Math.exp(-(v-m)/TAU));
 /* the arm hangs close to the torso, so soft-min alone leaves the upper arm half on the body and it would stretch when raised:
    anything clearly on an arm below the shoulder ball belongs to that arm fully */
 const own=(l,da)=>l===FAR?0:step(-.03,-.13,l[1])*(1-step(-.012,.03,da-d[0]));
 const sum=w.reduce((a,b)=>a+b,0);for(let i=0;i<5;i++)w[i]/=sum;
 for(const [i,l] of [[2,aR],[3,aL]]){const o=own(l,d[i]);if(o>w[i]){const k=(1-o)/Math.max(1e-6,1-w[i]);for(let j=0;j<5;j++)if(j!==i)w[j]*=k;w[i]=o}}
 /* the tail bends progressively: its root stays with the rump, the tip follows fully */
 const g=step(.04,.30,H(x-TAILP[0],y-TAILP[1],z-TAILP[2]));w[0]+=w[4]*(1-g);w[4]*=g;
 const s=w[0]+w[1]+w[2]+w[3]+w[4];return w.map(v=>v/s)}
/* outfit regions, as signed distances (negative inside): the same regions cut the clothes and hide the fur under them */
const REG={
 torso:(x,y,z)=>Math.max(.47-y,y-1.06),
 vest:(x,y,z)=>{const ax=Math.abs(x),arm=.16-H((ax-.36)*1.05,(y-.95)*.95,(z-.05)*.9),vn=Math.min(z-.12,(y-.93)-ax*1.15);return Math.max(.48-y,y-1.07,arm,vn)},
 sleeve:l=>Math.max(l[1]-.32,-.33-l[1]),
 sash:(x,y,z)=>Math.max(Math.abs(.668*x+.745*(y-.76))-.072,.44-y,y-1.1),
 neck:(x,y,z)=>Math.min(Math.max(1.03-y,y-1.12),Math.max(.80-y,Math.abs(x)-(y-.80)*1.05,.12-z,y-1.07))};
const inside=r=>1-step(-.035,0,r);
function huskyPaint(x,y,z,nx,ny,nz){const P=parts(x,y,z),w=skinW(x,y,z,P.d,P.aR,P.aL);
 const c=new T.Color(0,0,0);let f=0;
 const acc=(wi,pair)=>{c.r+=pair[0].r*wi;c.g+=pair[0].g*wi;c.b+=pair[0].b*wi;f+=pair[1]*wi};
 if(w[0]>1e-4)acc(w[0],bodyPaint(x,y,z));
 if(w[1]>1e-4)acc(w[1],headPaint(x,y-RISE,z,nx,ny));
 if(w[2]>1e-4)acc(w[2],armPaint(...P.aR));
 if(w[3]>1e-4)acc(w[3],armPaint(...P.aL));
 if(w[4]>1e-4)acc(w[4],tailPaint(x,y,z));
 const aw=Math.max(w[2],w[3]),body=(1-step(.45,.75,aw))*(1-step(.45,.7,w[1]))*step(-.03,.01,P.d[4]-P.d[0]);
 const cov=[inside(REG.vest(x,y,z))*body,Math.max(inside(REG.sleeve(P.aR))*step(.08,.3,w[2]),inside(REG.sleeve(P.aL))*step(.08,.3,w[3]),inside(REG.torso(x,y,z))*body),
  inside(REG.sash(x,y,z))*body,inside(REG.neck(x,y,z))*(1-step(.35,.65,aw))*step(-.03,.01,P.d[4]-P.d[0])];
 return [c,f,[w[1],w[2],w[3],w[4]],cov]}

/* surface nets */
function mesh(sdf,paint,min,max,cell){cell*=Q;
 const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/cell)+1),[X,Y,Z]=n,v=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)v[id(i,j,k)]=sdf(min[0]+i*cell,min[1]+j*cell,min[2]+k*cell);
 const vi=new Int32Array(X*Y*Z).fill(-1),pos=[],nor=[],col=[],fur=[],bw=[],cv=[],ind=[];
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],c=new Float32Array(8),e=.004;
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
  let m=0;for(let q=0;q<8;q++){c[q]=v[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];if(c[q]<0)m|=1<<q}
  if(!m||m===255)continue;
  let sx=0,sy=0,sz=0,s=0;for(const[a,b]of E){if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2&1)+((b>>2&1)-(a>>2&1))*t;s++}
  let x=min[0]+(i+sx/s)*cell,y=min[1]+(j+sy/s)*cell,z=min[2]+(k+sz/s)*cell,gx,gy,gz;
  for(let it=0;it<2;it++){gx=sdf(x+e,y,z)-sdf(x-e,y,z);gy=sdf(x,y+e,z)-sdf(x,y-e,z);gz=sdf(x,y,z+e)-sdf(x,y,z-e);const l=H(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;if(it===0){const d=sdf(x,y,z);x-=gx*d;y-=gy*d;z-=gz*d}}
  vi[id(i,j,k)]=pos.length/3;pos.push(x,y,z);nor.push(gx,gy,gz);const[cc,f,sw,cw]=paint(x,y,z,gx,gy,gz);col.push(cc.r,cc.g,cc.b);fur.push(f);if(sw)bw.push(...sw);if(cw)cv.push(...cw)}
 const quad=(a,b,c2,d,flip)=>{if(a<0||b<0||c2<0||d<0)return;if(flip)ind.push(a,c2,b,b,c2,d);else ind.push(a,b,c2,b,d,c2)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const a=v[id(i,j,k)]<0;
  if(i<X-1&&a!==(v[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j-1,k)],vi[id(i,j,k)],!a);
  if(j<Y-1&&a!==(v[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k-1)],vi[id(i,j,k)],!a);
  if(k<Z-1&&a!==(v[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i-1,j,k)],vi[id(i,j,k)],!a)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('fur',new T.Float32BufferAttribute(fur,1));if(bw.length)g.setAttribute('bw',new T.Float32BufferAttribute(bw,4));if(cv.length)g.setAttribute('cov',new T.Float32BufferAttribute(cv,4));g.setIndex(ind);return g}

/* plush fur: the surface is redrawn in thin shells, each keeping only the strand tips.
   Two scales of noise: single strands (dense, tapering, each with its own length and tint) and tufts
   (clumps of longer hair), plus gravity droop, a faint breeze, darker roots and sunlit tips. */
const SHELLS=14,FUR=.088,Q=1.13;
/* "rich" fur tier (ported from the 3d-gpu-fur-simulation app): Kajiya-Kay/Marschner R + TRT lobes, Beer-Lambert self-shadow,
   back-light transmission and a spring-driven secondary motion. Mutable uniforms are allocated per createHusky() instance. */
const KEYD={value:new T.Vector3(-1.8,2.6,2.6).normalize()},RIMD={value:new T.Vector3(-2.6,1.8,-1.6).normalize()};
const SKIN_GLSL=`#ifdef HK_SKIN
attribute vec4 bw;uniform vec4 uQ[4];uniform vec3 uP[4];
vec3 hkRot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void hkSkin(inout vec3 p,inout vec3 n){for(int i=0;i<4;i++){float w=bw[i];if(w<.002)continue;vec4 q=uQ[i];
 float a=acos(clamp(q.w,-1.,1.)),sa=sin(a);if(sa<1e-5)continue;float b=a*w;vec4 r=vec4(q.xyz/sa*sin(b),cos(b));
 p=uP[i]+hkRot(r,p-uP[i]);n=hkRot(r,n);}}
#endif
`;
function furMaterial(h,skin,U){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,transparent:h>0});
 if(skin)m.defines={HK_SKIN:''};
 m.onBeforeCompile=s=>{s.uniforms.uH={value:h};s.uniforms.uT=U.TIME;s.uniforms.uR=U.RICH;s.uniforms.uI=U.INERT;s.uniforms.uKey=KEYD;s.uniforms.uRim=RIMD;s.uniforms.uQ=U.SKQ;s.uniforms.uP=U.SKP;
  s.uniforms.uCov=U.COV;s.vertexShader='attribute float fur;uniform float uH;uniform float uT;uniform float uR;uniform vec3 uI;varying vec3 vRest;varying float vFur;varying vec3 vHT;\n#ifdef HK_SKIN\nattribute vec4 cov;uniform vec4 uCov;\n#endif\n'+SKIN_GLSL+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  vec3 skP=position;
  #ifdef HK_SKIN
  hkSkin(skP,objectNormal);
  #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed=skP;vec3 fN=normalize(objectNormal);
  float fr=fur;
  #ifdef HK_SKIN
  fr*=1.-max(max(cov.x*uCov.x,cov.y*uCov.y),max(cov.z*uCov.z,cov.w*uCov.w));
  #endif
  vRest=position;vFur=fr;float L=${FUR.toFixed(4)}*fr*uH;transformed+=fN*L;transformed.y-=L*uH*.5;transformed.x+=sin(uT*1.6+position.y*4.+position.z*2.)*L*uH*.1;
  mat3 wl=transpose(mat3(modelMatrix));vHT=normalMatrix*normalize(fN+wl*vec3(0.,-1.,0.)*.4*uH);
  if(uR>.5){vec3 li=wl*uI;li-=fN*min(0.,dot(li,fN));transformed+=li*L*uH;}`);
  s.fragmentShader='uniform float uH;uniform float uR;uniform vec3 uKey;uniform vec3 uRim;varying vec3 vRest;varying float vFur;varying vec3 vHT;\nfloat hsp(vec3 T,vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(L+V);float d=clamp(dot(T,H),-1.,1.);float sn=sqrt(max(1e-5,1.-d*d));float e=mix(220.,10.,r*r);return smoothstep(-.25,.15,dot(N,L))*pow(sn,e)*(e+2.)/8.*.095;}\nfloat hs(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float sv=1.;
  if(uH>0.){if(vFur<.06)discard;vec3 g=vRest*96.;vec3 c=floor(g);vec3 f=fract(g)-.5;float r=hs(c);sv=hs(c+5.);float tuft=hs(floor(vRest*20.)+3.);
   float len=clamp(.30+.70*pow(r,.8)*(.58+.64*tuft),0.,1.);float vis=smoothstep(uH-.06,uH+.02,len);float th=.96*(1.-uH*.68);
   float cov=vis*(1.-smoothstep(th-.22,th+.1,length(f)))*(1.-uH*.25);if(cov<.05)discard;diffuseColor.a=cov;}
  float mott=hs(floor(vRest*7.)+9.);
  diffuseColor.rgb*=(.7+.4*uH)*(.94+.12*mott)*(.9+.2*sv*uH);diffuseColor.rgb+=vec3(.05,.035,.02)*uH*uH*sv;`).replace('#include <opaque_fragment>',`float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);outgoingLight+=rim*vec3(.28,.31,.36)*(.35+.65*uH);
  if(uR>.5&&uH>.04){vec3 N=normalize(normal),V=normalize(vViewPosition),T=normalize(vHT);
   vec3 L=normalize((viewMatrix*vec4(uKey,0.)).xyz),B=normalize((viewMatrix*vec4(uRim,0.)).xyz);
   float od=(1.-uH)*.95/max(.22,dot(N,L)*.5+.55),ds=exp(-od*1.45);outgoingLight*=.66+.34*ds;
   float gl=.75+.5*sin(sv*62.83);
   float sR=hsp(normalize(T+N*(-.16+(sv-.5)*.05)),N,V,L,.6),sT=hsp(normalize(T+N*(.24+(sv-.5)*.08)),N,V,L,.8)*.85*gl;
   outgoingLight+=(vec3(1.,.95,.88)*sR+diffuseColor.rgb*vec3(1.1,1.05,1.)*sT*1.6)*(.25+.75*uH)*ds*.55;
   float fw=pow(clamp(dot(V,-B+N*.4),0.,1.),2.4);outgoingLight+=fw*diffuseColor.rgb*vec3(.55,.75,1.)*.5*(.3+.7*uH);}
  #include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'vkfur5'+(h>0)+(skin?'s':'');return m}

/* ---------- clothes: the body's own surface pushed out a little and cut by a region, skinned like the body ---------- */
function clothMaterial(U){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});m.defines={HK_SKIN:''};
 m.onBeforeCompile=s=>{s.uniforms.uQ=U.SKQ;s.uniforms.uP=U.SKP;
  s.vertexShader='varying vec3 vCl;\n'+SKIN_GLSL+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 skP=position;hkSkin(skP,objectNormal);').replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=skP;vCl=position;');
  s.fragmentShader='varying vec3 vCl;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float kn=sin(vCl.x*260.+sin(vCl.y*90.)*2.)*sin(vCl.y*240.);diffuseColor.rgb*=.95+.05*kn;').replace('#include <opaque_fragment>','float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.4);outgoingLight+=rim*vec3(.22,.24,.28)*.6;\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'vkcloth1';return m}
const fBody=(x,y,z)=>su(bodySDF(x,y,z),headSDF(x,y-RISE,z),KNECK);
const fCore=(x,y,z)=>su(bodyCore(x,y,z),headSDF(x,y-RISE,z),KNECK);
function cloth(field,region,thick,paint,min,max,withArms,weights){
 const sdf=(x,y,z)=>{const d=field(x,y,z)-thick,r=region(x,y,z),k=.05,h=Math.max(k-Math.abs(d-r),0)/k;return Math.max(d,r)+h*h*k*.25};
 /* each cloth vertex bends with the fur right under it: project onto the body surface, then take that point's skin weights */
 const proj=(x,y,z)=>{const e=.002;for(let i=0;i<3;i++){const d=huskySDF(x,y,z);let gx=huskySDF(x+e,y,z)-huskySDF(x-e,y,z),gy=huskySDF(x,y+e,z)-huskySDF(x,y-e,z),gz=huskySDF(x,y,z+e)-huskySDF(x,y,z-e);const l=H(gx,gy,gz)||1;x-=gx/l*d;y-=gy/l*d;z-=gz/l*d}return [x,y,z]};
 return mesh(sdf,(x,y,z)=>{if(weights)return [paint(x,y,z,parts(x,y,z)),0,weights(x,y,z)];const q=proj(x,y,z),P=parts(...q),w=skinW(q[0],q[1],q[2],P.d,P.aR,P.aL);return [paint(x,y,z,parts(x,y,z)),0,withArms?[w[1],w[2],w[3],w[4]]:[w[1],0,0,w[4]]]},min,max,.022)}
const dots=(x,y,z,n,r)=>{const fx=x*n-Math.floor(x*n)-.5,fy=y*n-Math.floor(y*n)-.5,fz=z*n-Math.floor(z*n)-.5;return H(fx,fy,fz)<r};

/* face presets: every value is animated, so any expression blends smoothly into any other */
const F=o=>Object.assign({brow:0,browT:0,browL:0,mouth:0,mw:1,smile:.8,joy:0,eyeBig:1,earOut:0,pupil:1},o);
const E={
 neutral:F({}),
 happy:F({brow:.3,mouth:.5,mw:1.15,smile:1.25,eyeBig:1.05,pupil:1.12}),
 joy:F({brow:.5,mouth:.7,mw:1.2,smile:1.3,joy:1}),
 wow:F({brow:1,mouth:.85,mw:.6,smile:.2,eyeBig:1.22,earOut:-.14,pupil:1.3}),
 think:F({brow:.2,browT:-.25,browL:.6,mw:.8,smile:.4,earOut:.05,pupil:.94}),
 oops:F({brow:.35,browT:.8,mouth:.18,mw:.8,smile:-.25,eyeBig:1.04,earOut:.55,pupil:.88}),
 wink:F({brow:.3,mouth:.35,mw:1.1,smile:1.2,eyeBig:1.04,pupil:1.1}),
 sniff:F({brow:.45,browT:-.1,mw:.9,smile:.95,eyeBig:1.04,earOut:-.1,pupil:1.1}),
 yawn:F({brow:.65,browT:.2,mouth:1,mw:.85,smile:.3,earOut:.2}),
 sleepy:F({brow:-.2,smile:.7,eyeBig:.98,earOut:.32,pupil:.95})};
const REST=()=>({a:.2,f:.12,i:0,t:1.35});

export function createHusky(opts){
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return null}
 /* software renderers (SwiftShader, llvmpipe, GPU blocklisted) would stall the whole page: no 3D there, the chat still works */
 const soft=(opts&&opts.glVerified)?false:(()=>{try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return !!x&&/swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)))}catch(e){return false}})();
 if(soft&&!(opts&&opts.software)){renderer.dispose();return null}
 const TIME={value:0},RICH={value:0},INERT={value:new T.Vector3()};
 const SKQ={value:[0,1,2,3].map(()=>new T.Vector4(0,0,0,1))},SKP={value:[NECK,SH,[-SH[0],SH[1],SH[2]],TAILP].map(p=>new T.Vector3(...p))};
 const COV={value:new T.Vector4(0,0,0,0)},U={TIME,RICH,INERT,SKQ,SKP,COV};
 const reduce=opts&&opts.reduce,t0=performance.now();if(opts&&opts.fur==='rich')RICH.value=1;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.02;
 const cv=renderer.domElement;cv.className='hk-cv';cv.setAttribute('role','img');cv.setAttribute('aria-label','A fluffy 3D husky puppy standing and waving');
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,40);
 scene.add(new T.HemisphereLight(0xe6e9ee,0x8a7a68,1.6));
 const dl=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)};
 dl(0xf4f4f2,1.8,-1.8,2.6,2.6);dl(0xdfbe9d,1.5,2.3,.35,2.1);dl(0x9aa8b8,2.0,-2.6,1.8,-1.6);dl(0xdfbe9d,1.8,2.6,.9,-1.4);
 const root=new T.Group(),squash=new T.Group();scene.add(root);root.add(squash);
 function shell(g,n,skin){const grp=new T.Group();for(let i=0;i<=n;i++){const m=new T.Mesh(g,furMaterial(i/n,skin,U));m.renderOrder=i;m.frustumCulled=false;grp.add(m)}return grp}
 const furry=(sdf,paint,min,max,cell,n)=>shell(mesh(sdf,paint,min,max,cell),n||SHELLS);
 function part(parent,pivot,child){const p=new T.Group();p.position.set(...pivot);child.position.set(-pivot[0],-pivot[1],-pivot[2]);p.add(child);parent.add(p);return p}
 /* one continuous furry body; the head group only carries the face, ears and brows, and turns about the same
    NECK pivot the skin uses, so they stay glued to the fur */
 squash.add(shell(mesh(huskySDF,huskyPaint,[-.92,-.04,-.74],[.92,2.30,.84],.03),SHELLS,true));
 const head=new T.Group();head.position.set(...NECK);squash.add(head);
 /* palm beans: real glossy pads in the arm's own space; the group gets the same rotation the skin gives the hand */
 const hands=[1,-1].map(s=>{const g=new T.Group();g.position.set(s*SH[0],SH[1],SH[2]);g.scale.x=s;squash.add(g);return g});
 {const padM=new T.MeshPhysicalMaterial({color:0xE2C2A2,roughness:.5,clearcoat:.25,clearcoatRoughness:.4}),geo=new T.SphereGeometry(1,20,14),Z=new T.Vector3(0,0,1),nn=new T.Vector3();
  const az=(x,y)=>{let z=.45;for(let i=0;i<80;i++){const d=armSDF(x,y,z);if(d<.0006)break;z-=Math.max(d*.8,.0008)}return z};
  const beans=[[0,-.445,.05,.04,.015],[-.03,-.418,.026,.026,.013],[.03,-.418,.026,.026,.013],...FINGERS.map(([px])=>[px,-.521,.02,.023,.012])];
  hands.forEach(g=>beans.forEach(([x,y,rx,ry,rz])=>{const z=az(x,y),e=.002;
   nn.set(armSDF(x+e,y,z)-armSDF(x-e,y,z),armSDF(x,y+e,z)-armSDF(x,y-e,z),armSDF(x,y,z+e)-armSDF(x,y,z-e)).normalize();
   const m=new T.Mesh(geo,padM);m.scale.set(rx,ry,rz);m.quaternion.setFromUnitVectors(Z,nn);m.position.set(x,y,z).addScaledVector(nn,rz*.25);g.add(m)}))}
 const hin=new T.Group();hin.position.set(-NECK[0],-NECK[1]+RISE,-NECK[2]);head.add(hin);
 const ears=[-1,1].map(s=>part(hin,[s*.31,1.82,.02],furry(earSDF(s),earPaint(s),s<0?[-.68,1.54,-.14]:[.04,1.54,-.14],s<0?[-.04,2.38,.18]:[.68,2.38,.18],.022,10)));
 const surf=(x,y)=>{let z=1.3;for(let i=0;i<90;i++){const d=headSDF(x,y,z);if(d<.001)break;z-=Math.max(d*.8,.002)}return z};
 const gloss=c=>new T.MeshPhysicalMaterial({color:c,roughness:.16,clearcoat:1,clearcoatRoughness:.06});
 const ball=(r,m,x,y,z,sx=1,sy=1,sz=1,p=hin)=>{const o=new T.Mesh(new T.SphereGeometry(r,28,20),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
 const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const dark=new T.MeshStandardMaterial({color:0x1c2532,roughness:.6});
 /* eyes: big, glossy, with two highlights; a squinting arc takes over for joy */
 const eyes=[-1,1].map(s=>{const g=new T.Group(),x=s*.225,y=1.425;g.position.set(x,y,surf(x,y)-.03);hin.add(g);
  const inner=new T.Group();g.add(inner);
  ball(.112,gloss(0x2a3542),0,0,0,1,1.13,.66,inner);const pu=ball(.076,new T.MeshBasicMaterial({color:0x070b10}),0,.004,.03,1,1.12,.66,inner);
  ball(.036,white,.034,.046,.078,1,1,.45,inner);ball(.016,white,-.036,-.038,.076,1,1,.45,inner);
  const arc=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.085,-.03],[-.05,.02],[0,.045],[.05,.02],[.085,-.03]].map(([a,b])=>new T.Vector3(a,b,.085))),20,.017,8),dark);arc.visible=false;g.add(arc);
  return {g,inner,arc,s,pu}});
 const nz=surf(0,1.335),nose=ball(.086,gloss(0x141a22),0,1.338,nz+.002,1.08,.74,.66);ball(.02,new T.MeshBasicMaterial({color:0xb9c6d4}),-.022,1.366,nz+.054,1.5,.65,.35);
 const tube=(g,pts,z0,r)=>{const c=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,surf(x,y)+.012-z0)));g.add(new T.Mesh(new T.TubeGeometry(c,28,r,8),dark))};
 tube(hin,[[0,1.282],[0,1.255],[0,1.228]].map(([x,y])=>[x,y]),0,.0085);
 /* mouth: a bold "w" line that can widen, deepen or flip into a frown, plus an open mouth with tongue */
 const MY=1.225,mz=surf(0,MY),mouthG=new T.Group();mouthG.position.set(0,MY,mz);hin.add(mouthG);
 {const pts=[[-.115,.03],[-.085,-.012],[-.05,-.03],[-.02,-.015],[0,.004],[.02,-.015],[.05,-.03],[.085,-.012],[.115,.03]];
  const c=new T.CatmullRomCurve3(pts.map(([x,dy])=>new T.Vector3(x,dy,surf(x,MY+dy)+.012-mz)));mouthG.add(new T.Mesh(new T.TubeGeometry(c,32,.0085,8),dark))}
 const maw=ball(.07,dark,0,1.19,surf(0,1.19)-.004,1,.2,.42),tongue=ball(.05,new T.MeshStandardMaterial({color:0xef7f86,roughness:.5}),0,1.17,surf(0,1.17)+.004,1,.5,.5);
 /* brows: tiny cream tufts that lift, tilt and squash for emotion */
 const brows=[-1,1].map(s=>{const g=new T.Group(),x=s*.215,y=1.71,z=surf(x,y)+.034;g.position.set(x,y,z);g.add(furry(browSDF,browPaint,[-.14,-.09,-.09],[.14,.09,.09],.016,7));hin.add(g);return {g,x,y,z,s}});
 const sc=document.createElement('canvas');sc.width=sc.height=128;const x2=sc.getContext('2d'),gr=x2.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(5,10,16,.62)');gr.addColorStop(.55,'rgba(5,10,16,.28)');gr.addColorStop(1,'rgba(5,10,16,0)');x2.fillStyle=gr;x2.fillRect(0,0,128,128);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.7,.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.002,.12);scene.add(shadow);
 /* little hearts and stars that float up on happy moments */
 const mk=d=>{const c=document.createElement('canvas');c.width=c.height=64;d(c.getContext('2d'));return new T.CanvasTexture(c)};
 const FXT={heart:mk(g=>{g.fillStyle='#ff7096';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(4,36,6,10,24,10);g.bezierCurveTo(30,10,32,16,32,18);g.bezierCurveTo(32,16,34,10,40,10);g.bezierCurveTo(58,10,60,36,32,56);g.fill()}),
  zzz:mk(g=>{g.fillStyle='#E6EDF5';g.font='bold 46px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('z',32,34)}),
  star:mk(g=>{g.fillStyle='#ffd36b';g.beginPath();for(let i=0;i<10;i++){const r=i%2?13:29,a=-Math.PI/2+i*Math.PI/5;g.lineTo(32+Math.cos(a)*r,34+Math.sin(a)*r)}g.closePath();g.fill()})};
 const fx=[];
 function burst(kind,n){if(reduce)return;if(kind==='zzz'){const sp=new T.Sprite(new T.SpriteMaterial({map:FXT.zzz,transparent:true,depthTest:false,toneMapped:false,opacity:0}));sp.scale.setScalar(.16);sp.position.set(.42,2.05,.3);scene.add(sp);fx.push({sp,t:0,vx:.09,vy:.22,life:2.2});return}
 for(let i=0;i<n;i++){const side=i%2?1:-1,sp=new T.Sprite(new T.SpriteMaterial({map:FXT[kind],transparent:true,depthTest:false,toneMapped:false,opacity:0}));sp.scale.setScalar(.2+Math.random()*.1);sp.position.set(side*(.5+Math.random()*.4),1.7+Math.random()*.4,.35);scene.add(sp);fx.push({sp,t:-i*.1,vx:side*(.06+Math.random()*.14),vy:.45+Math.random()*.3,life:1.25})}}

 /* ---------- animation state ---------- */
 const qa=new T.Quaternion(),tq=new T.Quaternion(),te=new T.Euler();
 const setQ=(i,q)=>{const v=SKQ.value[i];v.set(q.x,q.y,q.z,q.w);if(v.w<0)v.multiplyScalar(-1)};
 const S=Object.assign({R:REST(),L:REST(),y:0,sy:1,lean:0,tilt:0,nod:0,spin:0,lid:1,lidL:1,ear:0,wag:1,headY:0,shake:0,sniff:0,sleep:0,wig:0},E.neutral);
 let tx=0,ty=0,cx=0,cy=0,lastLook=-1e5,talkUntil=0,raf=0,visible=true,tl=null,busyUntil=0,nextBlink=1800,nextEar=3200,nextIdle=5200,w=0,h=0,lastT=0;
 /* secondary motion: small damped springs driven by how fast the head turns and the body rises or falls */
 const sp=()=>({x:0,v:0}),earS=sp(),earF=sp(),tailS=sp(),tailL=sp(),armS=sp(),sqS=sp();
 const spring=(o,to,k,c,dt)=>{const n=Math.max(1,Math.ceil(dt/.016)),h=dt/n;for(let i=0;i<n;i++){o.v+=(k*(to-o.x)-c*o.v)*h;o.x+=o.v*h}};
 const hs=x=>{const v=Math.sin(x*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const AR={a:0,f:0,i:0,t:0},SLEEP_MS=30000;
 let ex=0,ey=0,sx=0,sy2=0,nextSacc=0,pYaw=0,pY=0,pVy=0,bph=0,sleeping=false,nextZ=0,lastAct=performance.now();
 /* idle moments he plays on his own are not activity: only real input (look, tap, chat) and gestures the page asks for reset the doze timer */
 let auto=false;
 function wake(){if(!auto)lastAct=performance.now();if(!sleeping)return false;sleeping=false;animate(S,Object.assign({sleep:0,duration:450,ease:'outQuad'},E.neutral));return true}
 /* a gesture cut short must not leave a shake, sniff, wiggle or half-closed lid behind */
 const run=ms=>{wake();if(tl)tl.pause();animate(S,{shake:0,sniff:0,wig:0,lid:1,lidL:1,duration:140,ease:'outQuad'});busyUntil=performance.now()+ms;return tl=createTimeline()};
 const face=(t,at,p,ms)=>t.add(S,Object.assign({duration:ms||260,ease:'outQuad'},p),at);
 const armTo=(t,o,at,p,ms,ease)=>t.add(o,Object.assign({duration:ms,ease:ease||'inOutCubic'},p),at);
 const relax=(t,at,ms)=>{armTo(t,S.R,at,REST(),ms);armTo(t,S.L,at,REST(),ms);t.add(S,{tilt:0,nod:0,lean:0,y:0,sy:1,duration:ms,ease:'inOutCubic'},at);face(t,at,E.neutral,ms)};
 const vq=new T.Vector3(),pP=new T.Vector3(),vv=new T.Vector3(),fo=new T.Vector3(),vd=new T.Vector3(),vs=new T.Vector3(),HP=new T.Vector3(0,1.35,.55),SPRING_GAIN=6;let hasP=false;
 function frame(now){
  const t=(now-t0)/1000,dt=Math.min(.1,Math.max(0,t-lastT));lastT=t;TIME.value=t;
  const idle=now-lastLook>2600;
  /* eyes lead, the head follows: the eyes chase the gaze target fast, the head slowly; idle gaze makes small saccades */
  if(idle&&now>nextSacc){nextSacc=now+900+Math.random()*1800;sx=(Math.random()-.5)*.6;sy2=(Math.random()-.5)*.25}
  const gx=idle?Math.sin(t*.55)*.3+sx*.5:tx,gy=idle?Math.sin(t*.37)*.1+sy2*.5:ty;
  ex+=(gx-ex)*(reduce?1:.34);ey+=(gy-ey)*(reduce?1:.34);
  cx+=(gx-cx)*(reduce?1:.06);cy+=(gy-cy)*(reduce?1:.06);
  if(!reduce){
   if(now-t0>nextBlink&&now>busyUntil&&S.sleep<.3){nextBlink=now-t0+2200+Math.random()*2800;animate(S,{lid:[{to:.08,duration:80},{to:1,duration:130}]})}
   if(now-t0>nextEar&&S.sleep<.3){nextEar=now-t0+3500+Math.random()*4000;animate(S,{ear:[{to:1,duration:90},{to:0,duration:260,ease:'outBack'}]})}
   if(now>busyUntil&&now-t0>nextIdle&&!sleeping){nextIdle=now-t0+6500+Math.random()*6000;const k=Math.random();auto=true;
    if(k<.15)api.tilt();else if(k<.27)api.hop();else if(k<.37)api.wave(1400);else if(k<.55)api.sniff();else if(k<.67)api.shake();else if(k<.77)api.yawn();else if(k<.9)api.wiggle();else api.wink();auto=false}
   /* nobody around for a while: he dozes off; a look, a tap or any gesture wakes him up */
   if(!sleeping&&now>busyUntil&&now-lastLook>SLEEP_MS&&now-lastAct>SLEEP_MS){sleeping=true;if(tl)tl.pause();animate(S,Object.assign({sleep:1,duration:2600,ease:'inOutSine'},E.sleepy))}
   if(sleeping&&S.sleep>.85&&now>nextZ){nextZ=now+2300;burst('zzz',1)}
  }
  bph+=dt*(2.1-1.15*S.sleep);
  const br=reduce?0:Math.sin(bph)*(1+S.sleep*.9),sway=reduce?0:Math.sin(t*.8)*(1-S.sleep*.7),sh=S.shake,wg=S.wig;
  /* follow-through: ears and tail lag behind head turns and spins, arms and ears lag behind hops, landings squash */
  const yaw=cx*.42+S.headY+S.spin,hv=dt>0?(yaw-pYaw)/dt:0,vy=dt>0?(S.y-pY)/dt:0;pYaw=yaw;pY=S.y;
  if(!reduce&&dt>0){if(pVy<-.7&&vy>-.15)sqS.v-=Math.min(2.2,-pVy)*.9;pVy=vy;
   spring(earS,clamp(-hv*.05,-.45,.45),170,11,dt);spring(earF,clamp(-vy*.22,-.4,.4),150,9,dt);
   spring(tailS,clamp(-hv*.07,-.55,.55),80,7,dt);spring(tailL,clamp(vy*.18,-.35,.35),90,8,dt);
   spring(armS,clamp(-vy*.4,-.55,.55),120,9,dt);spring(sqS,0,260,13,dt)}
  root.position.y=S.y;root.position.x=Math.sin(t*14)*.035*wg;
  root.rotation.y=cx*.2+S.spin+Math.sin(t*30+1)*.08*sh;root.rotation.z=S.lean+sway*.012+Math.sin(t*14+.5)*.08*wg;
  const q=sqS.x;squash.scale.set(1+(1-S.sy)*.55-q*.45,S.sy+br*.008+q,1+(1-S.sy)*.55-q*.45+br*.006);
  /* talking: syllables of random length and loudness, each with its own mouth width (oo / ee / ah) */
  const talking=now<talkUntil;let open=S.mouth,tw=1,bob=0;
  if(talking){const k=t*7.5,i=Math.floor(k),f=k-i,e=f*f*(3-2*f),a=hs(i)+(hs(i+1)-hs(i))*e;
   open=Math.max(open,.1+.6*a*(.5+.5*Math.sin(f*Math.PI)));tw=.76+.44*(hs(i*3.1)+(hs(i*3.1+3.1)-hs(i*3.1))*e);bob=Math.sin(t*9)*.016}
  const sn=S.sniff*Math.max(0,Math.sin(t*22));
  head.rotation.set(cy*.24+br*.012+S.nod+bob+S.sleep*(.16+Math.sin(bph*.5)*.035)+sn*.035,cx*.42+S.headY+Math.sin(t*30+.6)*.2*sh,S.tilt-cx*.07+Math.sin(t*30)*.34*sh);
  setQ(0,head.quaternion);
  [S.R,S.L].forEach((o,i)=>{AR.a=o.a+armS.x+S.sleep*-.06;AR.f=o.f+armS.x*.3;AR.i=o.i;AR.t=o.t;armQ(i?-1:1,AR,br,qa);hands[i].quaternion.copy(qa);setQ(1+i,qa.multiply(QBI[i]))});
  const wag=S.wag*(1-S.sleep*.85)*(1+wg*1.4);
  te.set(tailL.x,(reduce?0:Math.sin(t*6.2*(1+wg*.6))*.22*wag)+tailS.x,reduce?0:Math.sin(t*6.2+1)*.04*wag);setQ(3,tq.setFromEuler(te));
  ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=-s*S.earOut+(i?-S.ear*.05:S.ear*.2)+earS.x+Math.sin(t*30+i*1.7)*.38*sh;e.rotation.x=earF.x+S.sleep*.22});
  nose.scale.set(1.08*(1+.05*sn),.74*(1+.12*sn),.66);
  /* eyes and brows */
  const joy=clamp(S.joy,0,1);
  const lids=S.lid*(1-.66*clamp(S.sleep,0,1))*(1-.8*sh);
  eyes.forEach(e=>{const lid=e.s<0?S.lidL:1;e.inner.scale.set(S.eyeBig,Math.max(.001,lids*lid*S.eyeBig),S.eyeBig);e.inner.visible=joy<.5;e.arc.visible=joy>=.5;
   e.inner.rotation.set(-ey*.2-(ey-cy)*.55,ex*.2+(ex-cx)*.55,0);e.pu.scale.set(S.pupil,1.12*S.pupil,.66)});
  brows.forEach(b=>{const lift=S.brow*.075+(b.s<0?S.browL*.06:0)-(1-S.lid)*.022;b.g.position.set(b.x,b.y+lift,b.z-lift*.9);b.g.rotation.set(-lift*1.4,0,-b.s*(S.browT*.5+.1));b.g.scale.set(1+S.brow*.1,1+S.brow*.2,1)});
  /* mouth */
  mouthG.scale.set(S.mw,S.smile,1);mouthG.visible=open<.28;
  maw.visible=tongue.visible=open>=.12;maw.scale.set(S.mw*tw*1.05,.1+open*.95,.42);maw.position.y=1.19-open*.01;
  tongue.scale.set(S.mw*tw,.35+open*.5,.5);tongue.position.y=1.172-open*.028;tongue.visible=open>.3;
  shadow.scale.setScalar(clamp(1-S.y*.22,.4,1));
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;if(f.t<0)continue;const p=f.t/f.life;if(p>=1){scene.remove(f.sp);f.sp.material.dispose();fx.splice(i,1);continue}f.sp.position.x+=f.vx*dt;f.sp.position.y+=f.vy*dt;f.sp.material.opacity=Math.min(1,Math.sin(p*Math.PI)*1.6);f.sp.scale.setScalar(f.sp.scale.x*(1+dt*.25))}
  if(RICH.value>.5){scene.updateMatrixWorld();hin.localToWorld(vq.copy(HP));
   if(hasP&&dt>0&&dt<.1)vv.subVectors(vq,pP).divideScalar(dt);else vv.set(0,0,0);pP.copy(vq);hasP=true;
   const d=Math.min(dt,.033);fo.copy(vd).multiplyScalar(-26).addScaledVector(vv,-SPRING_GAIN);vs.addScaledVector(fo,d).multiplyScalar(Math.exp(-5.2*d));vd.addScaledVector(vs,d);
   if(vd.length()>.9)vd.setLength(.9);INERT.value.copy(vd)}
  renderer.render(scene,cam)}
 /* performance guard: the page's frame cadence is sampled while the helper is on screen. Under about 26 fps it drops to
    12 fps at pixel ratio 1 (and back to the lite fur); under about 9 fps (software WebGL) it stops animating and keeps a still pose. */
 let last=0,calmUntil=0,gap=31,pr=0,ema=16,nf=0,mode='full',paused=false,disposed=false;
 const onScroll=()=>{calmUntil=performance.now()+140};
 const onVis=()=>{if(document.hidden)stop();else{pr=0;kick()}};
 const onLost=e=>e.preventDefault();
 addEventListener('scroll',onScroll,{passive:true});
 document.addEventListener('visibilitychange',onVis);
 function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
 function kick(){if(reduce||disposed||paused||!visible||document.hidden||mode==='static'||raf)return;raf=requestAnimationFrame(loop)}
 function guard(now){const prev=pr;pr=now;if(!prev||now-prev>1000||!visible||document.hidden||now<calmUntil)return;ema=ema*.9+(now-prev)*.1;
  if(++nf%30)return;
  if(mode==='full'&&ema>38){mode='reduced';gap=83;renderer.setPixelRatio(1);api.fur('lite');ema=16;resize()}
  else if(mode==='reduced'&&ema>110){mode='static';stop();cv.dispatchEvent(new Event('husky-static'));return true}}
 function loop(now){raf=0;if(disposed||paused||!visible||document.hidden||!cv.isConnected||mode==='static')return;if(guard(now))return;raf=requestAnimationFrame(loop);if(!w||now<calmUntil||now-last<gap)return;last=now;frame(now)}
 function resize(){if(disposed)return;const p=cv.parentElement;if(!p)return;const nw=p.clientWidth,nh=p.clientHeight;if(!nw||!nh)return;w=nw;h=nh;renderer.setSize(w,h,false);
  const a=w/h,t=Math.tan(12*Math.PI/180),d=Math.max(1.40/t,1.0/(t*a))+.05;cam.aspect=a;cam.position.set(0,1.44,d);cam.lookAt(0,1.24,0);cam.updateProjectionMatrix();frame(performance.now());kick()}
 const ro=window.ResizeObserver?new ResizeObserver(resize):null,io=window.IntersectionObserver?new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;if(visible){pr=0;resize();kick()}else stop()}):null;
 if(io)io.observe(cv);

 /* ---------- gestures ---------- */
 const api={canvas:cv,
  mount(el){if(disposed)return;if(ro){ro.disconnect();ro.observe(el)}el.appendChild(cv);visible=true;pr=0;resize();kick()},
  pause(){paused=true;stop()},
  resume(){if(disposed)return;paused=false;pr=0;kick()},
  isPaused(){return paused},
  dispose(){if(disposed)return;disposed=true;paused=true;stop();if(tl)tl.pause();if(ro)ro.disconnect();if(io)io.disconnect();
   removeEventListener('scroll',onScroll);document.removeEventListener('visibilitychange',onVis);cv.removeEventListener('webglcontextlost',onLost);
   const geos=new Set(),mats=new Set([CM]);scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m))});
   geos.forEach(g=>g.dispose());mats.forEach(m=>{if(m.map)m.map.dispose();m.dispose()});Object.values(FXT).forEach(t=>t.dispose());renderer.dispose()},
  look(x,y){if(disposed)return;tx=clamp(x,-1,1);ty=clamp(y,-1,1);lastLook=performance.now();if(sleeping&&wake()&&!reduce)setTimeout(()=>{if(!disposed)api.shake()},380)},
  expr(name,ms){if(reduce)return;animate(S,Object.assign({duration:ms||260,ease:'outQuad'},E[name]||E.neutral))},
  /* hello wave: arm lifts, waves, comes back down. ms is the whole thing (default 2.4 s) */
  wave(ms){if(reduce)return;ms=Math.max(1100,ms||2400);const t=run(ms),R=S.R,n=Math.max(2,Math.round((ms-380-480)/340));
   armTo(t,R,0,{a:2.0,f:.3,i:0,t:0},380,'outBack');armTo(t,S.L,0,{a:.14,f:.08,i:0,t:1.35},380);t.add(S,{tilt:.14,duration:380,ease:'outBack'},0);face(t,0,E.happy,300);
   let at=380;for(let i=0;i<n;i++){armTo(t,R,at,{a:2.42},170,'inOutSine');armTo(t,R,at+170,{a:1.9},170,'inOutSine');at+=340}
   armTo(t,R,at,REST(),480);t.add(S,{tilt:0,duration:480,ease:'inOutCubic'},at);face(t,at,E.neutral,400);
   t.add(S,{wag:[{to:2.2,duration:200},{to:2.2,duration:Math.max(100,ms-900)},{to:1,duration:500}]},0)},
  /* both arms up, hop, stars */
  cheer(){if(reduce)return;const t=run(1700);
   [S.R,S.L].forEach(o=>{armTo(t,o,0,{a:2.5,f:.55,i:0,t:0},300,'outBack');armTo(t,o,420,{a:2.2},180,'inOutSine');armTo(t,o,600,{a:2.6},180,'inOutSine');armTo(t,o,780,{a:2.2},180,'inOutSine')});
   face(t,0,E.joy,200);
   t.add(S,{sy:[{to:.86,duration:110},{to:1.05,duration:150},{to:.92,duration:90}],y:[{to:0,duration:110},{to:.13,duration:200,ease:'outQuad'},{to:0,duration:200,ease:'inQuad'}]},120);
   t.add(S,{sy:[{to:.88,duration:100},{to:1.04,duration:140},{to:1,duration:120}],y:[{to:.1,duration:200,ease:'outQuad'},{to:0,duration:190,ease:'inQuad'}]},760);
   t.add(S,{wag:[{to:2.6,duration:200},{to:2.6,duration:1000},{to:1,duration:400}]},0);
   relax(t,1180,500);setTimeout(()=>{if(!disposed)burst('star',6)},180)},
  /* proud double nod */
  nod(){if(reduce)return;const t=run(1100);face(t,0,E.happy,160);
   t.add(S,{nod:[{to:.3,duration:150},{to:-.02,duration:150},{to:.3,duration:150},{to:0,duration:200}],ear:[{to:1,duration:120},{to:0,duration:300}]},0);
   armTo(t,S.R,0,{a:.5,f:.35},300);armTo(t,S.L,0,{a:.5,f:.35},300);relax(t,640,450)},
  /* curious head tilt with one brow up */
  tilt(){if(reduce)return;const t=run(1500);face(t,0,E.think,260);t.add(S,{tilt:.2,nod:-.05,duration:300,ease:'outBack'},0);
   t.add(S,{ear:[{to:1,duration:120},{to:0,duration:300}]},300);relax(t,1000,450)},
  /* sustained "thinking" while a reply is on its way; the next gesture releases it */
  think(){if(reduce)return;wake();if(tl)tl.pause();busyUntil=performance.now()+4000;animate(S,Object.assign({tilt:.16,nod:-.07,duration:300,ease:'outBack'},E.think))},
  /* three happy claps */
  clap(){if(reduce)return;const t=run(1300);face(t,0,E.happy,160);
   [S.R,S.L].forEach(o=>{armTo(t,o,0,{a:.5,f:1.25,i:.55,t:0},260,'outBack');for(let k=0;k<3;k++){armTo(t,o,280+k*220,{i:.18},100,'inQuad');armTo(t,o,380+k*220,{i:.6},120,'outQuad')}});
   t.add(S,{sy:[{to:.94,duration:120},{to:1,duration:150}]},280);t.add(S,{wag:[{to:2.4,duration:200},{to:2.4,duration:700},{to:1,duration:300}]},0);relax(t,960,340)},
  /* sheepish shrug when it has no answer */
  oops(){if(reduce)return;const t=run(1500);face(t,0,E.oops,240);
   [S.R,S.L].forEach(o=>armTo(t,o,0,{a:.95,f:.1,i:0,t:.5},320,'outBack'));
   t.add(S,{sy:[{to:.95,duration:200},{to:1,duration:300}],tilt:.18,duration:300},0);
   t.add(S,{tilt:[{to:-.14,duration:280},{to:.14,duration:280},{to:0,duration:260}]},340);relax(t,1050,420)},
  /* hearts and a happy sway */
  love(){if(reduce)return;const t=run(1700);face(t,0,E.joy,200);
   [S.R,S.L].forEach(o=>armTo(t,o,0,{a:.85,f:.5,i:.35,t:.2},320,'outBack'));
   t.add(S,{lean:[{to:.07,duration:260},{to:-.07,duration:420},{to:.07,duration:420},{to:0,duration:260}],tilt:.12},0);
   t.add(S,{wag:[{to:2.4,duration:200},{to:2.4,duration:1200},{to:1,duration:300}]},0);relax(t,1300,400);setTimeout(()=>{if(!disposed)burst('heart',5)},160)},
  /* turn 180 degrees to show the tail, glance back over the shoulder, then spin round again */
  turn(){if(reduce)return;const t=run(3000),P=Math.PI;
   [S.R,S.L].forEach(o=>armTo(t,o,0,{a:.55,f:.1,i:0,t:1.0},500));
   t.add(S,{spin:P,duration:700,ease:'inOutCubic'},0);face(t,0,E.happy,300);
   t.add(S,{headY:-1.15,duration:450,ease:'outBack'},620);
   t.add(S,{wag:[{to:3,duration:200},{to:3,duration:1800},{to:1,duration:400}]},400);
   t.add(S,{sy:[{to:.9,duration:110},{to:1.04,duration:160},{to:1,duration:120}],y:[{to:0,duration:110},{to:.1,duration:180,ease:'outQuad'},{to:0,duration:190,ease:'inQuad'}]},1500);
   t.add(S,{lean:[{to:.05,duration:260},{to:-.05,duration:420},{to:0,duration:260}]},1100);
   t.add(S,{headY:0,duration:380,ease:'inOutCubic'},2050);
   t.add(S,{spin:2*P,duration:700,ease:'inOutCubic'},2150);
   relax(t,2500,450);setTimeout(()=>{if(!disposed&&S.spin>6)S.spin=0},3050)},
  wink(){if(reduce)return;const t=run(1000);face(t,0,E.wink,140);t.add(S,{lidL:[{to:.05,duration:130},{to:.05,duration:380},{to:1,duration:140}],tilt:.1},0);relax(t,700,300)},
  hop(){if(reduce)return;const t=run(700);face(t,0,E.happy,120);
   t.add(S,{sy:[{to:.88,duration:100},{to:1.04,duration:140},{to:.94,duration:90},{to:1,duration:130}],y:[{to:0,duration:100},{to:.12,duration:190,ease:'outQuad'},{to:0,duration:200,ease:'inQuad'}],wag:[{to:2.4,duration:150},{to:2.4,duration:400},{to:1,duration:200}]},0);
   [S.R,S.L].forEach(o=>{armTo(t,o,100,{a:.9,f:.2},200);armTo(t,o,420,REST(),240)});face(t,480,E.neutral,200)},
  jump(){if(reduce)return;api.hop()},
  /* landing: drops in from below with a half spin, 0.8 s */
  pop(){if(reduce)return;S.y=-3.2;S.sy=1.1;S.spin=-1.4;face(run(900),0,E.happy,500);animate(S,{y:[{to:.12,duration:430,ease:'outCubic'},{to:0,duration:190,ease:'inCubic'}],sy:[{to:1.05,duration:430},{to:.86,duration:170},{to:1.06,duration:130},{to:1,duration:170}],spin:{to:0,duration:760,ease:'outBack'}})},
  talk(ms){wake();talkUntil=performance.now()+(reduce?0:ms)},
  /* husky shake: fast head and ear flap, eyes squeezed shut, then a happy face */
  shake(){if(reduce)return;const t=run(1300);t.add(S,{shake:[{to:1,duration:180},{to:1,duration:640},{to:0,duration:280}]},0);
   t.add(S,{sy:[{to:.95,duration:180},{to:1,duration:300}]},0);face(t,980,E.happy,200);t.add(S,{wag:[{to:2.6,duration:200},{to:2.6,duration:800},{to:1,duration:300}]},0);relax(t,1100,200)},
  /* sniffs the air: little nose twitches and nods, ears forward */
  sniff(){if(reduce)return;const t=run(1700);face(t,0,E.sniff,220);
   t.add(S,{sniff:[{to:1,duration:200},{to:1,duration:950},{to:0,duration:250}],nod:[{to:.1,duration:300},{to:.1,duration:850},{to:0,duration:300}]},0);
   t.add(S,{ear:[{to:1,duration:120},{to:0,duration:300}]},700);face(t,1250,E.happy,200);relax(t,1400,300)},
  /* big yawn and a stretch */
  yawn(){if(reduce)return;const t=run(2500);face(t,0,E.yawn,500);
   t.add(S,{lid:[{to:.12,duration:450},{to:.12,duration:950},{to:1,duration:300}],nod:[{to:-.24,duration:500},{to:-.24,duration:900},{to:0,duration:450}],sy:[{to:1.04,duration:600},{to:1.04,duration:700},{to:1,duration:400}]},0);
   [S.R,S.L].forEach(o=>{armTo(t,o,150,{a:1.25,f:.95,i:.2,t:.4},650,'outCubic');armTo(t,o,1450,REST(),600)});
   face(t,1450,E.neutral,450);relax(t,1950,450)},
  /* happy wiggle: hips sway, tail goes fast */
  wiggle(){if(reduce)return;const t=run(1500);face(t,0,E.joy,200);
   t.add(S,{wig:[{to:1,duration:200},{to:1,duration:900},{to:0,duration:300}],wag:[{to:2.6,duration:200},{to:2.6,duration:900},{to:1,duration:300}]},0);
   [S.R,S.L].forEach(o=>armTo(t,o,0,{a:.6,f:.35},300,'outBack'));relax(t,1150,350)},
  /* doze off now (normally after 30 s with nobody around) and wake up again */
  sleep(){if(reduce||sleeping)return;sleeping=true;if(tl)tl.pause();busyUntil=0;animate(S,Object.assign({sleep:1,duration:1800,ease:'inOutSine'},E.sleepy))},
  wake(){if(!disposed&&wake()&&!reduce)setTimeout(()=>{if(!disposed)api.shake()},380)},
  /* pick the gesture that fits a mood: 'cheer' | 'nod' | 'oops' | 'love' | 'clap' | 'wave' | 'tilt' | 'wink' | 'shake' | 'sniff' | 'yawn' | 'wiggle' */
  react(k){if(disposed)return;const f=api[k];if(typeof f==='function')f()},
  /* fur tier: 'lite' (default) or 'rich' (hair lobes + spring motion); flips a uniform, no recompile */
  fur(m){if(m==='rich'||m==='lite'){RICH.value=m==='rich'?1:0;if(!RICH.value){INERT.value.set(0,0,0);vd.set(0,0,0);vs.set(0,0,0);hasP=false}}return RICH.value?'rich':'lite'},
  /* outfits: 'none' | 'captain' | 'dev' | 'hermes' | 'engineer'. Built on first use, then just shown or hidden. */
  outfit(n){if(disposed)return current;if(n!==undefined){if(n==='cowboy')n='captain';if(!OUT[n])n='none';for(const k in built)built[k].forEach(o=>o.visible=k===n);
    if(n!=='none'&&!built[n])built[n]=OUT[n]();COV.value.set(...(COVS[n]||[0,0,0,0]));current=n;frame(performance.now())}return current},
  refresh:resize,preset:n=>E[n],
  pose(v){if(disposed)return;for(const k in v){if(v[k]&&typeof v[k]==='object')Object.assign(S[k],v[k]);else S[k]=v[k]}frame(performance.now())},
  /* 'full' | 'reduced' | 'static' (see the performance guard) */
  perf(){return mode},
  info(){return renderer.info.render}};
 /* ---------- outfit builders ---------- */
 const STD=(c,r,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.6:r},o||{})),PHY=(c,r,o)=>new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:r,clearcoat:.4,clearcoatRoughness:.3},o||{}));
 const ICE=0xF1F4F8,SLD=0x2B3644,CHP=0xDFBE9D,GOLD=0xD8B68C,INK=0x141a22;
 const add=(par,geo,mat,pos,rot,sc)=>{const m=new T.Mesh(geo,mat);if(pos)m.position.set(...pos);if(rot)m.rotation.set(...rot);if(sc)m.scale.set(...sc);par.add(m);return m};
 const grp=(par,pos,rot)=>{const g=new T.Group();if(pos)g.position.set(...pos);if(rot)g.rotation.set(...rot);par.add(g);return g};
 const lathe=pts=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),48);
 const tubeP=(pts,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(24,pts.length*8),r,10);
 const front=(x,y,fn)=>{const f=fn||huskySDF;let z=.9;for(let i=0;i<200;i++){const d=f(x,y,z);if(d<.001)break;z-=Math.min(Math.max(d*.8,.002),.04)}return z};
 const CM=clothMaterial(U);
 const wear=g=>{const m=new T.Mesh(g,CM);m.frustumCulled=false;squash.add(m);return m};
 const TB=[[-.62,.40,-.52],[.62,1.16,.56]];
 const sleeves=paint=>[1,-1].map(s=>wear(cloth((x,y,z)=>{const l=armLocal(s,x,y,z);return armSDF(l[0],l[1],l[2])},(x,y,z)=>REG.sleeve(armLocal(s,x,y,z)),.038,(x,y,z,P)=>paint(s>0?P.aR:P.aL),
   s>0?[.05,.30,-.40]:[-.95,.30,-.40],s>0?[.95,1.35,.45]:[-.05,1.35,.45],true,
   /* the sleeve's top is a dome on the shoulder ball (a sphere, so half a turn keeps it in place); below it the sleeve rides its arm rigidly */
   (x,y,z)=>{const w=1-.5*step(-.09,-.01,armLocal(s,x,y,z)[1]);return s>0?[0,w,0,0]:[0,0,w,0]})));
 const OUT={
  /* captain: white peaked cap with a slate band, black visor and a champagne badge; slate neckerchief with frosted dots */
  /* captain, cowboy style: warm brown leather hat (dented crown, brim curled up at the sides, rolled edge, slate band,
     champagne buckle) and a champagne neckerchief with slate dots */
  captain(){const h=grp(hin,[0,1.84,.03],[-.14,0,.09]),lea=STD(0x8A5A36,.58,{side:T.DoubleSide}),edge=STD(0x6F4628,.6);
   const cr=grp(h,null,null);cr.scale.set(.94,1.32,1.06);
   add(cr,lathe([[0,0],[.45,0],[.44,.03],[.425,.12],[.405,.22],[.375,.29],[.30,.315],[.15,.29],[0,.275]]),lea);
   add(cr,new T.CylinderGeometry(.437,.447,.065,56,1,true),STD(SLD,.7,{side:T.DoubleSide}),[0,.045,0]);
   add(cr,new T.BoxGeometry(.075,.05,.014),PHY(GOLD,.28,{metalness:.65}),[0,.045,.452]);
   add(cr,new T.BoxGeometry(.045,.022,.016),STD(SLD,.7),[0,.045,.458]);
   /* brim: a flat ring bent up at the sides and dipped a little at the front */
   const R0=.43,R1=.78,bend=(x,z)=>.2*Math.pow(Math.min(1,Math.abs(x)/R1),3)-.035*Math.pow(Math.max(0,z)/R1,2);
   const bg=new T.RingGeometry(R0,R1,72,4);bg.rotateX(-Math.PI/2);const bp=bg.attributes.position;
   for(let k=0;k<bp.count;k++){const x=bp.getX(k),z=bp.getZ(k)*1.08;bp.setZ(k,z);bp.setY(k,bend(x,z))}bg.computeVertexNormals();
   add(h,bg,lea);
   const rim=[];for(let k=0;k<=96;k++){const a=k/96*Math.PI*2,x=Math.cos(a)*R1,z=Math.sin(a)*R1*1.08;rim.push(new T.Vector3(x,bend(x,z),z))}
   add(h,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),192,.016,8,true),edge);
   const nk=wear(cloth(fCore,REG.neck,.044,(x,y,z)=>{const c=new T.Color(CHP);if(dots(x,y,z,16,.15))c.set(SLD);return c},[-.46,.76,-.40],[.46,1.18,.54],false));
   const b=grp(squash);add(b,new T.SphereGeometry(.05,20,14),STD(CHP,.8),[0,1.055,front(0,1.055,fCore)+.04],null,[1.15,.9,.8]);
   return [h,nk,b]},
  /* developer: charcoal hoodie with sleeves, champagne drawstrings, over-ear headphones and round glasses */
  dev(){const HD=0x3E4B5C,dark=new T.Color(HD),rib=new T.Color(0x334050),seam=new T.Color(0x53627A);
   const body=wear(cloth(fBody,REG.torso,.055,(x,y,z)=>{const c=dark.clone();
     if(z>.1&&Math.abs(x)<.21&&y>.55&&y<.73)c.copy(seam).lerp(dark,1-step(.0,.012,Math.min(.21-Math.abs(x),.73-y)));
     if(y<.52)c.copy(rib);return c},...TB));
   const sl=sleeves(l=>l[1]<-.25?rib.clone():dark.clone());
   const b=grp(squash);
   add(b,new T.TorusGeometry(.27,.085,14,40,Math.PI*1.25),STD(HD,.85),[0,1.08,-.05],[Math.PI/2-.35,0,Math.PI*.875+Math.PI/2]);
   const zf=front(.07,1.0);for(const sx of[-1,1]){add(b,tubeP([[sx*.075,1.0,zf+.04],[sx*.082,.93,front(.08,.93)+.05],[sx*.09,.85,front(.09,.85)+.05]],.012),STD(CHP,.6));add(b,new T.CylinderGeometry(.016,.016,.04,12),STD(ICE,.4),[sx*.09,.83,front(.09,.85)+.05])}
   const h=grp(hin);const hm=PHY(SLD,.35);
   add(h,tubeP(Array.from({length:17},(_,i)=>{const a=Math.PI*(1-i/16),sa=Math.sin(a);return [Math.cos(a)*.65,1.47+sa*.58,.08+sa*.11]}),.036),hm);
   for(const sx of[-1,1]){const g=grp(h,[sx*.65,1.47,.08],[0,-sx*.14,Math.PI/2]);
    add(g,new T.CylinderGeometry(.15,.15,.095,32),hm);add(g,new T.TorusGeometry(.125,.022,10,32),STD(CHP,.5),[0,-sx*.048,0],[Math.PI/2,0,0]);
    add(g,new T.TorusGeometry(.12,.042,12,32),STD(0x1d232c,.9),[0,sx*.05,0],[Math.PI/2,0,0])}
   const fr=PHY(0x1a2029,.25),gl=new T.MeshPhysicalMaterial({color:0xdfe8f2,roughness:.05,transparent:true,opacity:.14,depthWrite:false});
   for(const sx of[-1,1]){const x=sx*.225,y=1.43,z=surf(x,y)+.075;add(h,new T.TorusGeometry(.14,.013,10,48),fr,[x,y,z]);add(h,new T.CircleGeometry(.135,40),gl,[x,y,z]);
    add(h,tubeP([[sx*.362,1.44,z-.02],[sx*.5,1.46,surf(sx*.5,1.46)+.03],[sx*.6,1.46,.06]],.011),fr)}
   add(h,tubeP([[-.088,1.45,surf(-.088,1.45)+.07],[0,1.475,surf(0,1.475)+.06],[.088,1.45,surf(.088,1.45)+.07]],.012),fr);
   return [body,...sl,b,h]},
  /* Hermes: champagne-gold winged helmet, frosted white sash with a champagne trim and a gold brooch */
  hermes(){const h=grp(hin),gm=PHY(0xDDB988,.24,{metalness:.65});
   add(h,new T.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI*.37),gm,[0,1.47,.05],null,[.65,.66,.63]);
   add(h,new T.TorusGeometry(1,.04,12,64),gm,[0,1.47+.66*Math.cos(Math.PI*.37),.05],[Math.PI/2,0,0],[.65*Math.sin(Math.PI*.37),.63*Math.sin(Math.PI*.37),.6]);
   const fm=STD(0xEEF2F7,.55,{side:T.DoubleSide});
   for(const sx of[-1,1]){const w=grp(h,[sx*.6,1.8,-.02],[0,sx*.55,0]);
    for(let i=0;i<4;i++){const a=.35+i*.32,len=.27-i*.035;add(w,new T.SphereGeometry(1,20,12),fm,[sx*Math.sin(a)*len*.9,Math.cos(a)*len*.9,-i*.01],[0,0,-sx*a],[.045,len,.014])}}
   const band=wear(cloth(fBody,REG.sash,.05,(x,y,z)=>{const d=Math.abs(.668*x+.745*(y-.76));const c=new T.Color(0xEEF2F7);if(d>.05)c.set(CHP);return c},...TB));
   const b=grp(squash);add(b,new T.SphereGeometry(.042,20,14),gm,[-.2,.96,front(-.2,.96)+.05],null,[1,1,.6]);add(b,new T.TorusGeometry(.05,.012,10,28),gm,[-.2,.96,front(-.2,.96)+.05]);
   return [h,band,b]},
  /* homelab engineer: champagne hard hat with a headlamp, champagne vest with frosted reflective stripes, a cable coiled over the shoulder */
  engineer(){const h=grp(hin,[0,1.80,.05],[-.1,0,0]),hm=PHY(0xD4A56C,.38);
   add(h,lathe([[0,.31],[.16,.30],[.31,.26],[.41,.18],[.47,.08],[.49,0],[.58,-.008],[.60,-.035],[.47,-.04],[0,-.04]].reverse()),hm);
   add(h,new T.TorusGeometry(.37,.026,8,48,Math.PI),hm,[0,-.06,0],[0,Math.PI/2,0]);
   add(h,new T.CylinderGeometry(.06,.066,.07,24),STD(SLD,.5),[0,.13,.455],[Math.PI/2-.3,0,0]);
   add(h,new T.CircleGeometry(.05,24),new T.MeshBasicMaterial({color:0xF4F8FF,toneMapped:false}),[0,.142,.492],[-.3,0,0]);
   const V=new T.Color(CHP),ref=new T.Color(0xEEF2F7),pk=new T.Color(0xC2996E),zp=new T.Color(SLD);
   const vest=wear(cloth(fCore,REG.vest,.044,(x,y,z)=>{const c=V.clone(),ax=Math.abs(x);
     if(((y>.63&&y<.675)||(y>.775&&y<.82))&&(z<.1||ax>.022))c.copy(ref);
     if(z>.1&&y>.82&&ax>.145&&ax<.19)c.copy(ref);
     if(z>.1&&ax>.08&&ax<.22&&y>.51&&y<.605)c.copy(pk);
     if(z>.1&&ax>.08&&ax<.22&&y>=.595&&y<.615)c.copy(zp);
     if(z>.1&&ax<.018&&y<.93)c.copy(zp);return c},...TB));
   const b=grp(squash),cm=STD(0x94ABC3,.45),back=(x,y)=>{let z=-.9;for(let i=0;i<200;i++){const d=fCore(x,y,z);if(d<.001)break;z+=Math.min(Math.max(d*.8,.002),.04)}return z};
   /* crisp 3D front zipper seam + pull tab */
   add(b,tubeP([[0,.50,front(0,.50,fCore)+.046],[0,.64,front(0,.64,fCore)+.048],[0,.78,front(0,.78,fCore)+.048],[0,.92,front(0,.92,fCore)+.046]],.01),STD(SLD,.65));
   add(b,new T.BoxGeometry(.024,.036,.014),PHY(GOLD,.3,{metalness:.65}),[0,.895,front(0,.895,fCore)+.056]);
   const pts=[[-.12,.79,front(-.12,.79,fCore)+.062],[-.155,.92,front(-.155,.92,fCore)+.06],[-.195,1.03,front(-.195,1.03,fCore)+.054],[-.235,1.09,.04],[-.18,1.10,back(-.18,1.10)-.025],[0,1.10,back(0,1.10)-.028],[.18,1.10,back(.18,1.10)-.025],[.235,1.09,.04],[.195,1.03,front(.195,1.03,fCore)+.054],[.155,.92,front(.155,.92,fCore)+.06],[.12,.77,front(.12,.77,fCore)+.062]];
   add(b,tubeP(pts,.018),cm);
   const plug=new T.MeshPhysicalMaterial({color:0xeef4fa,roughness:.08,transparent:true,opacity:.75}),pin=PHY(GOLD,.3,{metalness:.7});
   for(const e of[pts[0],pts[pts.length-1]]){add(b,new T.BoxGeometry(.048,.066,.038),plug,[e[0],e[1]-.042,e[2]]);add(b,new T.BoxGeometry(.032,.012,.028),pin,[e[0],e[1]-.078,e[2]])}
   return [h,vest,b]}};
 const COVS={none:[0,0,0,0],captain:[0,0,0,1],dev:[1,1,0,0],hermes:[0,0,1,0],engineer:[1,0,0,0]},built={};let current='none';
 cv.addEventListener('webglcontextlost',onLost);
 if(opts&&opts.outfit)api.outfit(opts.outfit);
 kick();
 return api}
window.createHusky=createHusky;
