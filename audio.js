/* Sound engine: a small synthesized beat + UI sounds, plus an analyser the visuals read from.
   Nothing plays until the visitor turns sound on. */
(function(){
"use strict";
var ctx,master,comp,an,nb,timer,step=0,next=0,playing=false,mode="kenny";
var fd=null,sm={bass:0,mid:0,high:0,lvl:0},spec=new Float32Array(32),gains={};
var BPM=140;

function init(){
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw new Error("no audio");
  ctx=new AC();
  master=ctx.createGain();master.gain.value=.8;
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  an=ctx.createAnalyser();an.fftSize=256;an.smoothingTimeConstant=.72;
  master.connect(comp);comp.connect(an);an.connect(ctx.destination);
  fd=new Uint8Array(an.frequencyBinCount);
  ["drums","bass","hats","keys","ui"].forEach(function(n,i){
    var g=ctx.createGain();g.gain.value=[.56,.42,.25,.25,.5][i];g.connect(master);gains[n]=g;
  });
  nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  var d=nb.getChannelData(0);for(var j=0;j<d.length;j++)d[j]=Math.random()*2-1;
}
function env(g,t,p,dur){g.gain.setValueAtTime(p,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)}
function osc(type,f,t,dur,dest,p,fe){
  var o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(fe)o.frequency.exponentialRampToValueAtTime(fe,t+dur*.3);
  env(g,t,p,dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.02);
}
function nz(t,dur,dest,p,freq,type,q,sweepTo){
  var s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=nb;f.type=type||"highpass";f.frequency.setValueAtTime(freq,t);if(q)f.Q.value=q;
  if(sweepTo)f.frequency.exponentialRampToValueAtTime(sweepTo,t+dur);
  env(g,t,p,dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+.02);
}
function pluck(f,t,dest,p){
  var o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
  o.type="triangle";o2.type="sine";o.frequency.value=f;o2.frequency.value=f*2.01;
  lp.type="lowpass";lp.frequency.setValueAtTime(3600,t);lp.frequency.exponentialRampToValueAtTime(500,t+.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.7);
  o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(dest);o.start(t);o2.start(t);o.stop(t+.75);o2.stop(t+.75);
}
var PENT=[293.66,349.23,392,440,523.25,587.33];
var KAT_NOTES={2:1,5:3,7:2,11:4,13:0,14:3};
function sched(s,t){
  var k=mode==="kenny";
  if(s===0||s===6||s===10)osc("sine",150,t,.35,gains.drums,1,45);
  if(s===8)nz(t,.18,gains.drums,.6,1500);
  if(s%2===0||s===13||s===15)nz(t,.05,gains.hats,s%4===0?.5:.3,k?7000:9000);
  if(k){
    if(s===0)osc("sine",43.65,t,.9,gains.bass,.9);
    if(s===10)osc("sine",51.9,t,.7,gains.bass,.8);
    if(s===0)[174.6,207.7,261.6].forEach(function(f){osc("triangle",f,t,1.2,gains.keys,.18)});
    if(s===8)[155.6,196,233.1].forEach(function(f){osc("triangle",f,t,1.2,gains.keys,.18)});
  }else{
    if(s===0)osc("sine",36.71,t,1,gains.bass,.9);
    if(s===10)osc("sine",55,t,.7,gains.bass,.8);
    if(KAT_NOTES[s]!==undefined)pluck(PENT[KAT_NOTES[s]],t,gains.keys,.32);
    if(s===0)pluck(146.83,t,gains.keys,.3);
  }
}
function tick(){
  while(next<ctx.currentTime+.12){sched(step,next);next+=60/BPM/4;step=(step+1)%16}
}
function start(){
  if(!ctx)init();
  ctx.resume();
  step=0;next=ctx.currentTime+.06;
  timer=setInterval(tick,25);playing=true;
}
function stop(){clearInterval(timer);playing=false}

/* UI sounds only fire while sound is on */
var last=0;
function ui(kind){
  if(!playing||!ctx)return;
  var t=ctx.currentTime+.005,now=performance.now();
  if(kind==="hover"){if(now-last<70)return;last=now;osc("sine",mode==="kenny"?880:1320,t,.07,gains.ui,.07)}
  else if(kind==="click"){osc("triangle",mode==="kenny"?330:494,t,.12,gains.ui,.3,mode==="kenny"?200:700)}
  else if(kind==="reveal"){if(now-last<120)return;last=now;osc("sine",660,t,.05,gains.ui,.03)}
}
/* the switch sound: a katana "shing" going to Katana, a record rewind coming back */
function swoosh(toMode){
  if(!playing||!ctx)return;
  var t=ctx.currentTime+.01;
  if(toMode==="katana"){
    nz(t,.5,gains.ui,.9,2500,"bandpass",6,9500);
    nz(t+.02,.9,gains.ui,.35,7000,"highpass");
    [1,2.76,5.4].forEach(function(m,i){osc("sine",1180*m,t+.05,.9-i*.2,gains.ui,.16/(i+1))});
  }else{
    nz(t,.55,gains.ui,.8,3500,"bandpass",3,300);
    osc("sawtooth",320,t,.55,gains.ui,.14,60);
    osc("sine",110,t+.3,.5,gains.ui,.5,38);
  }
}

/* analyser read: called once per frame by the page */
function update(){
  if(!playing||!an){sm.bass*=.9;sm.mid*=.9;sm.high*=.9;sm.lvl*=.9;spec.fill(0);return null}
  an.getByteFrequencyData(fd);
  var i,b=0,m=0,h=0;
  for(i=1;i<5;i++)b+=fd[i];b/=4*255;
  for(i=5;i<30;i++)m+=fd[i];m/=25*255;
  for(i=30;i<90;i++)h+=fd[i];h/=60*255;
  var k=.35;
  sm.bass+=(b-sm.bass)*k;sm.mid+=(m-sm.mid)*k;sm.high+=(h-sm.high)*k;sm.lvl=(sm.bass+sm.mid+sm.high)/3*1.6;
  for(i=0;i<32;i++){
    var lo=Math.floor(Math.pow(i/32,1.6)*100)+1,hi=Math.max(lo+1,Math.floor(Math.pow((i+1)/32,1.6)*100)+1),s=0;
    for(var j=lo;j<hi&&j<fd.length;j++)s+=fd[j];
    spec[i]=s/((hi-lo)*255);
  }
  return sm;
}

window.KSAudio={
  isOn:function(){return playing},
  toggle:function(){
    if(playing){stop();return false}
    try{start();return true}catch(e){return false}
  },
  setMode:function(m){mode=m},
  ui:ui,swoosh:swoosh,update:update,
  levels:sm,spectrum:spec
};
})();
