/* Three.js layer.
   One fixed canvas behind the whole page. A single particle system morphs between a
   vinyl record (Kenny) and a katana (Katana Sounds). It reacts to the cursor, the scroll,
   the audio analyser, and fires a shockwave on every mode switch. Requires THREE (r128). */
(function(){
"use strict";
var T=window.THREE;
if(!T){window.KSScene=null;return}

var PALETTE={
  kenny:{c1:"#dcbd85",c2:"#4aa3d6",c3:"#fff3dc",ring:"#dcbd85"},
  katana:{c1:"#5ec2e8",c2:"#e6c690",c3:"#ffffff",ring:"#5ec2e8"}
};
var VERT=[
"uniform float uTime,uMix,uBass,uLvl,uScatter,uPR,uSize,uShock,uAlpha;",
"uniform vec2 uPtr;uniform vec3 uC1,uC2,uC3;",
"attribute vec3 aB;attribute vec4 aR;attribute vec2 aT;",
"varying vec3 vCol;varying float vA;",
"mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}",
"void main(){",
"  float m=clamp(uMix*1.7-aR.x*0.7,0.,1.);m=m*m*(3.-2.*m);",
"  vec3 a=position;a.xy=rot(uTime*.45)*a.xy;",
"  vec3 b=aB;b+=vec3(0.,sin(uTime*1.2+aR.y*6.2831)*.03,cos(uTime*.9+aR.z*6.2831)*.04);",
"  vec3 p=mix(a,b,m);",
"  float burst=sin(m*3.14159);",
"  p+=(aR.yzw-.5)*burst*5.;",
"  vec2 dir=normalize(p.xy+vec2(1e-4));",
"  p.xy+=dir*uBass*(.16+aR.z*.05)*(1.-m*.5);",
"  p.z+=(aR.w-.5)*uLvl*.8;",
"  vec2 d=p.xy-uPtr;float f=exp(-dot(d,d)*1.4);",
"  p.xy+=normalize(d+vec2(1e-4))*f*.45;p.z+=f*.6*(aR.y-.5);",
"  float q=(length(p.xy)-uShock*9.)*.9;float sh=exp(-q*q);",
"  p.z+=sh*1.6;p.xy+=dir*sh*.5;",
"  p+=(aR.wyz-.5)*uScatter*7.;",
"  vec4 mv=modelViewMatrix*vec4(p,1.);",
"  gl_Position=projectionMatrix*mv;",
"  gl_PointSize=uSize*uPR*(.55+aR.w*.9)*(1.+uBass*.9+sh*1.5)*(8./-mv.z);",
"  float tone=mix(aT.x,aT.y,m);",
"  vec3 col=mix(uC1*.9,uC2,smoothstep(.5,.62,tone));",
"  col=mix(col,uC3,smoothstep(.82,.92,tone));",
"  float sheen=pow(max(cos(2.*(atan(a.y,a.x+1e-5)-.9)),0.),12.)*(1.-m);",
"  col*=1.+sheen*2.2+uBass*.9+sh*1.2;",
"  vCol=col;vA=uAlpha*(.55+.45*aR.w);",
"}"
].join("\n");
var FRAG=[
"precision mediump float;",
"varying vec3 vCol;varying float vA;",
"void main(){",
"  float d=length(gl_PointCoord-.5);if(d>.5)discard;",
"  float a=smoothstep(.5,.0,d);a*=a;",
"  gl_FragColor=vec4(vCol*(.6+1.1*a),a*vA);",
"}"
].join("\n");

function rnd(a,b){return a+Math.random()*(b-a)}
function gauss(){return (Math.random()+Math.random()+Math.random()-1.5)/1.5}

/* ---- target shapes ------------------------------------------------------ */
function vinyl(n){
  var P=new Float32Array(n*3),Tn=new Float32Array(n);
  for(var i=0;i<n;i++){
    var u=Math.random(),r,tone,th=Math.random()*6.2832;
    if(u<.09){r=Math.sqrt(Math.random())*.55;tone=.7}                 /* label */
    else if(u<.14){r=rnd(2.42,2.5);tone=.95}                         /* rim */
    else{var ring=Math.floor(rnd(0,30));r=.85+ring*(1.55/30)+gauss()*.006;tone=.3+(ring%6===0?.35:0)}
    P[i*3]=Math.cos(th)*r;P[i*3+1]=Math.sin(th)*r;P[i*3+2]=gauss()*.015;Tn[i]=tone;
  }
  return {P:P,T:Tn};
}
function katana(n){
  var P=new Float32Array(n*3),Tn=new Float32Array(n),ANG=.5,ca=Math.cos(ANG),sa=Math.sin(ANG),OFF=-1.55;
  function put(i,x,y,z,t){
    x+=OFF;P[i*3]=x*ca-y*sa;P[i*3+1]=x*sa+y*ca;P[i*3+2]=z;Tn[i]=t;
  }
  for(var i=0;i<n;i++){
    var u=Math.random();
    if(u<.68){                                                          /* blade */
      var s=Math.pow(Math.random(),.92),L=4.7,w=.46*(1-.26*s);
      if(s>.93)w*=(1-s)/.07;
      var t=rnd(-1,1),curve=.2*Math.sin(Math.PI*s)-.05*s;
      var tone=.34;
      if(t<-.86)tone=.97;else if(Math.abs(t+.34+.1*Math.sin(s*38))<.05)tone=.78;
      put(i,s*L,w*t+curve,gauss()*.03*(1-Math.abs(t)),tone);
    }else if(u<.8){                                                    /* handle */
      var hx=rnd(-1.45,0),ph=Math.random()*6.2832,rr=.1+(hx<-1.3?.02:0);
      var lat=Math.sin(hx*26+ph*2)>.25;
      put(i,hx,Math.cos(ph)*rr,Math.sin(ph)*rr,lat?.7:.25);
    }else if(u<.87){                                                    /* guard */
      var pa=Math.random()*6.2832,pr=rnd(.3,.58);
      put(i,rnd(-.03,.03),Math.cos(pa)*pr*1.05,Math.sin(pa)*pr,.72);
    }else if(u<.9){                                                    /* pommel */
      var pb=Math.random()*6.2832;
      put(i,-1.5+rnd(-.04,.04),Math.cos(pb)*.16,Math.sin(pb)*.16,.9);
    }else{                                                              /* sparks */
      var sx=rnd(-1.5,4.8);
      put(i,sx,rnd(-1.4,1.4),rnd(-.9,.9),Math.random()<.3?.95:.4);
    }
  }
  return {P:P,T:Tn};
}

/* ---- scene ------------------------------------------------------------ */
var S={};
function init(canvas,opts){
  opts=opts||{};
  var renderer;
  try{
    renderer=new T.WebGLRenderer({canvas:canvas,antialias:false,alpha:true,powerPreference:"high-performance"});
  }catch(e){return false}
  var coarse=window.matchMedia("(pointer:coarse)").matches;
  var weak=(navigator.hardwareConcurrency||8)<=4;
  var N=coarse?6500:(weak?8500:14000);
  S.N=N;S.reduced=!!opts.reduced;
  renderer.setClearColor(0x000000,0);
  S.renderer=renderer;
  S.scene=new T.Scene();
  S.camera=new T.PerspectiveCamera(45,1,.1,100);S.camera.position.set(0,0,8);
  S.group=new T.Group();S.scene.add(S.group);

  var A=vinyl(N),B=katana(N);
  var g=new T.BufferGeometry();
  var R=new Float32Array(N*4),TT=new Float32Array(N*2);
  for(var i=0;i<N;i++){R[i*4]=Math.random();R[i*4+1]=Math.random();R[i*4+2]=Math.random();R[i*4+3]=Math.random();TT[i*2]=A.T[i];TT[i*2+1]=B.T[i]}
  g.setAttribute("position",new T.BufferAttribute(A.P,3));
  g.setAttribute("aB",new T.BufferAttribute(B.P,3));
  g.setAttribute("aR",new T.BufferAttribute(R,4));
  g.setAttribute("aT",new T.BufferAttribute(TT,2));
  var P0=PALETTE.kenny;
  S.U={
    uTime:{value:0},uMix:{value:0},uBass:{value:0},uLvl:{value:0},uScatter:{value:0},uPR:{value:1},
    uSize:{value:coarse?3.6:3.1},uShock:{value:10},uAlpha:{value:1},uPtr:{value:new T.Vector2(99,99)},
    uC1:{value:new T.Color(P0.c1)},uC2:{value:new T.Color(P0.c2)},uC3:{value:new T.Color(P0.c3)}
  };
  var mat=new T.ShaderMaterial({uniforms:S.U,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending});
  S.points=new T.Points(g,mat);S.points.frustumCulled=false;S.group.add(S.points);
  S.geo=g;

  /* audio ring: 96 bars around the object */
  var BARS=96,rp=new Float32Array(BARS*6),rg=new T.BufferGeometry();
  rg.setAttribute("position",new T.BufferAttribute(rp,3));
  S.ringMat=new T.LineBasicMaterial({color:new T.Color(P0.ring),transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,depthTest:false});
  S.ring=new T.LineSegments(rg,S.ringMat);S.ring.frustumCulled=false;S.group.add(S.ring);
  S.BARS=BARS;S.rp=rp;S.rg=rg;

  S.mode="kenny";S.tween=null;S.mix=0;S.shock=null;
  S.ptr={x:0,y:0,tx:0,ty:0,in:false};
  S.col={c1:new T.Color(P0.c1),c2:new T.Color(P0.c2),c3:new T.Color(P0.c3),ring:new T.Color(P0.ring)};
  S.colT={c1:new T.Color(P0.c1),c2:new T.Color(P0.c2),c3:new T.Color(P0.c3),ring:new T.Color(P0.ring)};
  S.layout={x:0,y:0,s:1,W:10,H:6};
  S.t0=performance.now();S.lastT=0;S.frames=0;S.slow=0;S.pr=1;
  canvas.addEventListener("webglcontextlost",function(e){e.preventDefault();S.lost=true});
  canvas.addEventListener("webglcontextrestored",function(){S.lost=false});
  resize();
  return true;
}

function resize(){
  if(!S.renderer)return;
  var w=window.innerWidth,h=window.innerHeight;
  var pr=Math.min(window.devicePixelRatio||1,S.slow>2?1:2);
  S.pr=pr;S.renderer.setPixelRatio(pr);S.renderer.setSize(w,h,false);
  S.U.uPR.value=pr;
  S.camera.aspect=w/h;S.camera.updateProjectionMatrix();
  var H=2*8*Math.tan(22.5*Math.PI/180),W=H*S.camera.aspect;
  var L=S.layout;L.W=W;L.H=H;
  if(S.camera.aspect>1.15){L.s=Math.min(1.05,W*.5/6.4);L.bx=W*.2;L.by=0}
  else{L.s=W*.92/6.4;L.bx=0;L.by=H*.27}
}

function setMode(m,instant){
  if(!S.renderer||m===S.mode)return;
  S.mode=m;
  var P=PALETTE[m];
  S.colT.c1.set(P.c1);S.colT.c2.set(P.c2);S.colT.c3.set(P.c3);S.colT.ring.set(P.ring);
  var to=m==="katana"?1:0;
  if(instant||S.reduced){S.mix=to;S.tween=null;S.col.c1.copy(S.colT.c1);S.col.c2.copy(S.colT.c2);S.col.c3.copy(S.colT.c3);S.col.ring.copy(S.colT.ring);return}
  S.tween={from:S.mix,to:to,t0:performance.now(),dur:1900};
  pulse();
}
function pulse(){if(S.reduced)return;S.shock={t0:performance.now(),dur:1500}}
function setPointer(nx,ny,inside){S.ptr.tx=nx;S.ptr.ty=ny;S.ptr.in=inside}

function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function sstep(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}

/* A = {bass,lvl,spec[32]}; scrollY in px */
function frame(t,A,scrollY){
  if(!S.renderer||S.lost)return;
  var now=performance.now(),dt=Math.min(.05,(t-S.lastT)||.016);S.lastT=t;
  var U=S.U,L=S.layout,slow=S.reduced?.25:1;
  /* adaptive quality: if the first second is slow, lower the load */
  S.frames++;
  if(S.frames>20&&S.frames<140){
    if(dt>.034)S.slow++;
    if(S.slow>40&&!S.cut){S.cut=true;S.geo.setDrawRange(0,Math.floor(S.N*.55));resize()}
  }
  /* mix tween */
  if(S.tween){
    var k=(now-S.tween.t0)/S.tween.dur;
    if(k>=1){S.mix=S.tween.to;S.tween=null}else S.mix=S.tween.from+(S.tween.to-S.tween.from)*ease(k);
  }
  U.uMix.value=S.mix;
  /* colours ease toward target */
  var cl=1-Math.exp(-dt*3);
  S.col.c1.lerp(S.colT.c1,cl);S.col.c2.lerp(S.colT.c2,cl);S.col.c3.lerp(S.colT.c3,cl);S.col.ring.lerp(S.colT.ring,cl);
  U.uC1.value.copy(S.col.c1);U.uC2.value.copy(S.col.c2);U.uC3.value.copy(S.col.c3);S.ringMat.color.copy(S.col.ring);
  /* shock */
  if(S.shock){var sk=(now-S.shock.t0)/S.shock.dur;if(sk>=1){S.shock=null;U.uShock.value=10}else U.uShock.value=sk*1.3}
  /* audio */
  var bass=A?A.bass:0,lvl=A?A.lvl:0;
  U.uBass.value+=(bass-U.uBass.value)*.5;U.uLvl.value+=(lvl-U.uLvl.value)*.4;
  U.uTime.value=t*slow;
  /* pointer */
  var P=S.ptr;P.x+=(P.tx-P.x)*(1-Math.exp(-dt*6));P.y+=(P.ty-P.y)*(1-Math.exp(-dt*6));
  var p=Math.min(1.6,scrollY/Math.max(1,window.innerHeight));
  var dim=sstep(0,.95,p);
  /* layout: hero position drifts out of the way as you scroll */
  var gx=L.bx+(L.bx>0?L.W*.12:0)*dim,gy=L.by+(L.bx>0?0:L.H*.08)*dim;
  var gs=L.s*(1-.22*dim);
  S.group.position.set(gx,gy+dim*(L.bx>0?0:-.3),-dim*1.5);
  S.group.scale.setScalar(gs);
  S.group.rotation.x=(-.78+.55*S.mix)+P.y*.22;
  S.group.rotation.y=Math.sin(t*.3*slow)*.22+P.x*.4+p*1.1;
  S.group.rotation.z=S.mix*.0+P.x*.04;
  U.uAlpha.value=(1-.68*dim)*(.58+.42*S.mix);
  U.uScatter.value=sstep(.25,1.6,p)*.32;
  /* pointer in object space (approx) */
  if(P.in){U.uPtr.value.set((P.x*L.W/2-gx)/gs,(P.y*L.H/2-gy)/gs)}else U.uPtr.value.set(99,99);
  /* ring */
  var rp=S.rp,B=S.BARS,R0=2.95+S.mix*.25,sp=A&&A.spec;
  for(var i=0;i<B;i++){
    var a=i/B*6.2832,c=Math.cos(a),s=Math.sin(a);
    var bi=Math.floor((i<B/2?i:B-1-i)/(B/2)*31);
    var v=sp?sp[bi]:0;
    var idle=.05+.04*Math.sin(t*2.1+i*.5)*Math.sin(t*.7+i*.13);
    var h=.08+(v*1.5+idle)*(.9+S.mix*.5);
    rp[i*6]=c*R0;rp[i*6+1]=s*R0;rp[i*6+2]=0;
    rp[i*6+3]=c*(R0+h);rp[i*6+4]=s*(R0+h);rp[i*6+5]=0;
  }
  S.rg.attributes.position.needsUpdate=true;
  S.ringMat.opacity=(.35+.4*Math.min(1,U.uBass.value*2+.3))*(1-.8*dim);
  S.renderer.render(S.scene,S.camera);
}

window.KSScene={init:init,resize:resize,setMode:setMode,pulse:pulse,setPointer:setPointer,frame:frame,
  /* exposed for tests */shaders:{vert:VERT,frag:FRAG}};
})();
