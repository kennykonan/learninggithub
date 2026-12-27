(function(){
"use strict";
var D=document,H=D.documentElement;
function $(s,r){return (r||D).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
var reduced=window.matchMedia("(prefers-reduced-motion:reduce)").matches;
var fine=window.matchMedia("(hover:hover) and (pointer:fine)").matches;
var A=window.KSAudio;
var mode=H.dataset.mode==="katana"?"katana":"kenny";
var scene=null,busy=false;

/* ============ images: fall back to coloured placeholder ============ */
function imgFail(img){var a=img.closest(".art,.hero-photo");if(a)a.classList.add("noimg");else img.style.display="none"}
D.addEventListener("error",function(e){if(e.target&&e.target.tagName==="IMG")imgFail(e.target)},true);
$$("img").forEach(function(i){if(i.complete&&i.naturalWidth===0)imgFail(i)});

/* ============ text splitting ============ */
$$("[data-split]").forEach(function(el){
  var chars=el.dataset.split==="chars",n=0;
  $$(".ln",el).forEach(function(ln){
    var walk=function(node,out){
      Array.prototype.slice.call(node.childNodes).forEach(function(c){
        if(c.nodeType===3){
          var words=c.textContent.split(/(\s+)/);
          words.forEach(function(w){
            if(!w)return;
            if(/^\s+$/.test(w)){var sp=D.createElement("span");sp.className="sp";out.appendChild(sp);return}
            if(chars){
              var wrap=D.createElement("span");wrap.style.whiteSpace="nowrap";wrap.style.display="inline-block";
              w.split("").forEach(function(ch){var o=D.createElement("span");o.className="ch";var i=D.createElement("span");i.textContent=ch;i.style.setProperty("--i",n++);o.appendChild(i);wrap.appendChild(o)});
              out.appendChild(wrap);
            }else{
              var o=D.createElement("span");o.className="ch";var i=D.createElement("span");i.textContent=w;i.style.setProperty("--i",n++*2);o.appendChild(i);out.appendChild(o);
            }
          });
        }else if(c.nodeType===1){
          var clone=c.cloneNode(false);out.appendChild(clone);walk(c,clone);
        }
      });
    };
    var holder=D.createDocumentFragment();walk(ln,holder);
    ln.textContent="";ln.appendChild(holder);
  });
});
$$("[data-hero]").forEach(function(el,i){el.style.setProperty("--i",i)});

/* ============ hero entrance + role scramble ============ */
var rotorTimer=null;
function startRotor(){
  clearInterval(rotorTimer);
  var el=$(".rotor",$("#view-"+mode));if(!el)return;
  var words=el.dataset.words.split(","),idx=0,GL="▮▯/\\<>_-+=*#";
  if(reduced)return;
  rotorTimer=setInterval(function(){
    idx=(idx+1)%words.length;var to=words[idx],from=el.textContent,len=Math.max(from.length,to.length),f=0;
    var it=setInterval(function(){
      f++;var out="";
      for(var i=0;i<to.length;i++){out+=(f/14*to.length>i)?to[i]:(to[i]===" "?" ":GL[Math.floor(Math.random()*GL.length)])}
      el.textContent=out;
      if(f>=14){clearInterval(it);el.textContent=to}
    },34);
  },2600);
}
function enter(m){
  var v=$("#view-"+m);
  $$(".view").forEach(function(x){x.classList.remove("in")});
  void v.offsetWidth;
  requestAnimationFrame(function(){requestAnimationFrame(function(){v.classList.add("in")})});
  startRotor();
}

/* ============ reveal on scroll ============ */
var io=null;
function setupReveal(){
  var items=$$("[data-r]");
  if(!("IntersectionObserver" in window)||reduced){items.forEach(function(e){e.classList.add("vis")});return}
  io=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(e.isIntersecting){
        var sibs=$$("[data-r]",e.target.parentNode),k=sibs.indexOf(e.target);
        e.target.style.setProperty("--d",(Math.min(k,5)*.07)+"s");
        e.target.classList.add("vis");io.unobserve(e.target);
        if(A&&A.isOn())A.ui("reveal");
      }
    });
  },{threshold:.12,rootMargin:"0px 0px -6% 0px"});
  items.forEach(function(e){io.observe(e)});
}
function resetReveal(view){
  $$("[data-r]",view).forEach(function(e){e.classList.remove("vis");e.style.removeProperty("--d");if(io)io.observe(e)});
}

/* ============ tilt, spotlight, magnetic buttons ============ */
if(fine&&!reduced){
  var tiltEl=null;
  D.addEventListener("pointermove",function(e){
    if(e.pointerType!=="mouse")return;
    var t=e.target.closest&&e.target.closest(".tilt");
    if(tiltEl&&tiltEl!==t){tiltEl.classList.add("rest");tiltEl.style.setProperty("--rx","0deg");tiltEl.style.setProperty("--ry","0deg")}
    tiltEl=t;
    if(t){
      t.classList.remove("rest");
      var r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      t.style.setProperty("--ry",((x-.5)*10).toFixed(2)+"deg");
      t.style.setProperty("--rx",((.5-y)*8).toFixed(2)+"deg");
      t.style.setProperty("--mx",(x*100)+"%");t.style.setProperty("--my",(y*100)+"%");
    }
    var c=e.target.closest&&e.target.closest(".c");
    if(c&&c!==t){var r2=c.getBoundingClientRect();c.style.setProperty("--mx",((e.clientX-r2.left)/r2.width*100)+"%");c.style.setProperty("--my",((e.clientY-r2.top)/r2.height*100)+"%")}
    /* magnetic buttons */
    var b=e.target.closest&&e.target.closest(".btn");
    if(b){var br=b.getBoundingClientRect();b.style.setProperty("--tx",((e.clientX-br.left-br.width/2)*.14).toFixed(1)+"px");b.style.setProperty("--ty",((e.clientY-br.top-br.height/2)*.22).toFixed(1)+"px")}
  },{passive:true});
  D.addEventListener("pointerout",function(e){
    var b=e.target.closest&&e.target.closest(".btn");
    if(b&&!b.contains(e.relatedTarget)){b.style.removeProperty("--tx");b.style.removeProperty("--ty")}
    var t=e.target.closest&&e.target.closest(".tilt");
    if(t&&!t.contains(e.relatedTarget)){t.classList.add("rest");t.style.setProperty("--rx","0deg");t.style.setProperty("--ry","0deg")}
  });
  /* cursor spotlight */
  var gl=$(".glow");
  D.addEventListener("pointermove",function(e){
    if(e.pointerType!=="mouse")return;
    H.style.setProperty("--gx",e.clientX+"px");H.style.setProperty("--gy",e.clientY+"px");gl.classList.add("on");
  },{passive:true});
  D.addEventListener("pointerleave",function(){gl.classList.remove("on")});
}

/* ============ header: stuck state, mobile menu, scroll progress ============ */
var top=$(".top"),mb=$(".menu-btn");
mb.addEventListener("click",function(){var o=top.classList.toggle("open");mb.setAttribute("aria-expanded",o)});
$$("#nav a").forEach(function(a){a.addEventListener("click",function(){top.classList.remove("open");mb.setAttribute("aria-expanded","false")})});
$(".brand").addEventListener("click",function(e){e.preventDefault();window.scrollTo({top:0,behavior:reduced?"auto":"smooth"})});
var sy=0,hp=0;
function onScroll(){
  sy=window.scrollY;
  top.classList.toggle("stuck",sy>20);
  var max=D.documentElement.scrollHeight-window.innerHeight;
  H.style.setProperty("--sp",max>0?clamp(sy/max,0,1).toFixed(4):0);
  hp=clamp(sy/Math.max(1,window.innerHeight*.8),0,1);
  H.style.setProperty("--hp",hp.toFixed(3));
}
window.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll);
onScroll();
/* active nav link */
var navIo=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
  es.forEach(function(e){if(e.isIntersecting){$$("#nav a").forEach(function(a){a.classList.toggle("on",a.getAttribute("href")==="#"+e.target.id)})}});
},{rootMargin:"-40% 0px -55% 0px"}):null;
if(navIo)$$(".sec[id],#contact,#get-in-touch").forEach(function(s){navIo.observe(s)});

/* ============ spectrum canvas (DJ card) ============ */
var spec=$(".spectrum"),sctx=spec&&spec.getContext("2d"),specVis=false;
if(spec&&"IntersectionObserver" in window){new IntersectionObserver(function(es){specVis=es[0].isIntersecting}).observe(spec)}
function sizeSpec(){if(!spec)return;var r=spec.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);if(!r.width)return;spec.width=r.width*d;spec.height=r.height*d}
window.addEventListener("resize",sizeSpec);
function drawSpec(t){
  if(!spec||!specVis||!spec.width)return;
  var w=spec.width,h=spec.height,n=32,bw=w/n,on=A&&A.isOn(),s=A?A.spectrum:null;
  sctx.clearRect(0,0,w,h);
  var cs=getComputedStyle(H).getPropertyValue("--accent").trim()||"#dcbd85";
  sctx.fillStyle=cs;
  for(var i=0;i<n;i++){
    var v=on&&s?s[i]*1.5:(.12+.1*Math.sin(t*1.6+i*.45)*Math.sin(t*.5+i*.2));
    var bh=Math.max(3,clamp(v,0,1)*h);
    sctx.globalAlpha=.4+.6*clamp(v,0,1);
    var rw=bw*.62,x=i*bw+(bw-rw)/2;
    sctx.beginPath();if(sctx.roundRect)sctx.roundRect(x,h-bh,rw,bh,rw/2);else sctx.rect(x,h-bh,rw,bh);sctx.fill();
  }
  sctx.globalAlpha=1;
}

/* ============ mode switch ============ */
var sw=$("#mode"),wipe=$(".wipe"),panel=$(".wipe-panel"),slash=$(".wipe-slash");
var COLORS={kenny:{bg:"#0a0b0f",glow:"rgba(220,189,133,.6)",meta:"#0a0b0f"},katana:{bg:"#0b1a24",glow:"rgba(94,194,232,.6)",meta:"#0b1a24"}};
function syncUI(m){
  sw.setAttribute("aria-checked",m==="katana");
  D.title=m==="katana"?"Katana Sounds Kenya | Where music meets the edge":"Kenny Konan | Creative Director, Producer, Videographer, Audio Engineer, DJ";
  var meta=$('meta[name="theme-color"]');if(meta)meta.content=COLORS[m].meta;
  try{var u=new URL(location.href);u.searchParams.set("site",m);history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}
  if(A)A.setMode(m);
}
function apply(m){
  mode=m;H.dataset.mode=m;syncUI(m);
  window.scrollTo(0,0);onScroll();
  resetReveal($("#view-"+m));
  $$("#nav a").forEach(function(a){a.classList.remove("on")});
  top.classList.remove("open");mb.setAttribute("aria-expanded","false");
  sizeSpec();enter(m);
}
function switchTo(m){
  if(m===mode||busy)return;
  if(window.__fbLog)window.__fbLog("site_switch",{to:m});
  if(A&&A.isOn())A.swoosh(m);
  if(reduced||!wipe.animate){apply(m);if(scene)scene.setMode(m,true);var h=$("#view-"+m+" h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}return}
  busy=true;
  wipe.style.setProperty("--wipe",COLORS[m].bg);wipe.style.setProperty("--wipe-glow",COLORS[m].glow);
  wipe.classList.add("run");
  var dir=m==="katana"?1:-1;
  /* the leading edge is slanted; cover left to right going to Katana, right to left coming back */
  var kin=dir>0?
   [{clipPath:"polygon(-30% 0,-30% 0,-50% 100%,-50% 100%)"},{clipPath:"polygon(-30% 0,130% 0,110% 100%,-50% 100%)"}]:
   [{clipPath:"polygon(130% 0,130% 0,150% 100%,150% 100%)"},{clipPath:"polygon(-30% 0,130% 0,150% 100%,-10% 100%)"}];
  var kout=dir>0?
   [{clipPath:"polygon(-30% 0,130% 0,110% 100%,-50% 100%)"},{clipPath:"polygon(130% 0,130% 0,110% 100%,110% 100%)"}]:
   [{clipPath:"polygon(-30% 0,130% 0,150% 100%,-10% 100%)"},{clipPath:"polygon(-30% 0,-30% 0,-10% 100%,-10% 100%)"}];
  slash.animate([{opacity:0,transform:"rotate("+(-24*dir)+"deg) translateX("+(-45*dir)+"%)"},{opacity:1,offset:.25},{opacity:1,offset:.7},{opacity:0,transform:"rotate("+(-24*dir)+"deg) translateX("+(45*dir)+"%)"}],{duration:900,easing:"cubic-bezier(.7,0,.2,1)"});
  var a1=panel.animate(kin,{duration:560,easing:"cubic-bezier(.7,0,.2,1)",fill:"forwards"});
  a1.onfinish=function(){
    apply(m);
    if(scene)scene.setMode(m);
    var h=$("#view-"+m+" h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}
    var a2=panel.animate(kout,{duration:620,easing:"cubic-bezier(.7,0,.2,1)",fill:"forwards",delay:120});
    a2.onfinish=function(){a1.cancel();a2.cancel();wipe.classList.remove("run");busy=false};
  };
}
sw.addEventListener("click",function(){switchTo(mode==="kenny"?"katana":"kenny")});
D.addEventListener("click",function(e){
  var b=e.target.closest("[data-switch]");if(b){e.preventDefault();switchTo(b.dataset.switch)}
});

/* ============ sound toggle + UI sfx ============ */
function syncSnd(on){
  $$("[data-snd]").forEach(function(b){
    b.setAttribute("aria-pressed",on);
    var t=$(".snd-txt",b);if(t)t.textContent=on?"Sound on":"Turn the sound on";
  });
}
D.addEventListener("click",function(e){
  var b=e.target.closest("[data-snd]");
  if(b&&A){var on=A.toggle();syncSnd(on);if(on&&scene)scene.pulse();return}
  if(A&&A.isOn()&&e.target.closest(".btn,.switch,.nav a,.chip-btn"))A.ui("click");
});
if(fine)D.addEventListener("pointerover",function(e){
  if(!A||!A.isOn())return;
  var t=e.target.closest&&e.target.closest(".btn,.switch,.nav a,.snd,.chip-btn,.rel,.svc");
  if(t&&!t.contains(e.relatedTarget))A.ui("hover");
});

/* ============ embedded YouTube ============ */
$$(".yt-frame").forEach(function(f){
  f.querySelector(".yt-play").addEventListener("click",function(){
    var src=f.dataset.id||(f.dataset.list?"videoseries?list="+f.dataset.list:"");
    if(!src){window.open(f.dataset.fallback||"https://www.youtube.com","_blank","noopener");return}
    var i=D.createElement("iframe");
    i.src="https://www.youtube-nocookie.com/embed/"+src+(src.indexOf("?")>-1?"&":"?")+"autoplay=1&rel=0";
    i.title=f.dataset.title||"YouTube video";
    i.allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
    i.allowFullscreen=true;f.innerHTML="";f.appendChild(i);
  });
});

/* ============ embedded SoundCloud (loads only when tapped) ============ */
$$(".sc-frame").forEach(function(f){
  f.querySelector(".yt-play").addEventListener("click",function(){
    var i=D.createElement("iframe");
    i.src="https://w.soundcloud.com/player/?url="+encodeURIComponent(f.dataset.sc)+"&color=%23ff5500&auto_play=true&hide_related=true&show_comments=false&show_reposts=false&visual=true";
    i.title=f.dataset.title||"SoundCloud player";i.allow="autoplay";i.loading="lazy";
    f.innerHTML="";f.appendChild(i);
  });
});

/* ============ merch + cart ============ */
var M=[
  {n:"Katana Sounds Tee",s:1,i:"images/tee.jpg",g:["#2c6a8a","#0d1e29"],d:"Black tee, gold logo print"},
  {n:"Katana Crewneck Sweatshirt",s:1,i:"images/sweatshirt.jpg",g:["#3b7d98","#10222d"],d:"Heather grey crewneck, gold logo print"},
  {n:"Katana Cap",s:0,i:"images/cap.jpg",g:["#b9904f","#2a1d0c"],d:"Black cap, gold embroidered logo"}
  /* ,{n:"Katana Sweatpants",s:1,i:"images/sweatpants.jpg",g:["#4a4f5a","#0b0c10"],d:"Sweatpants"}  (add a photo, then remove the comment marks) */
],cart=[];
var WA="254722433192",EMAIL="kennykonan@gmail.com";
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var shop=$("#shop");
M.forEach(function(m,i){
  shop.insertAdjacentHTML("beforeend",'<div class="c s2 prod tilt" data-r><div class="art" style="--g1:'+m.g[0]+';--g2:'+m.g[1]+'"><img decoding="async" width="900" height="900" src="'+m.i+'" alt="'+esc(m.n)+' with the Katana Sounds Kenya logo" loading="lazy"><span class="ph">'+esc(m.n)+'</span></div><h3>'+esc(m.n)+'</h3><p class="pd">'+esc(m.d)+'</p><div class="row">'+(m.s?'<label>Size <select id="sz'+i+'"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select></label>':'<span class="one">One size</span>')+'<button class="btn" type="button" data-i="'+i+'">Add to order</button></div></div>');
});
shop.addEventListener("click",function(e){
  var b=e.target.closest("button[data-i]");if(!b)return;
  var i=+b.dataset.i,z=D.getElementById("sz"+i);cart.push({i:i,z:z?z.value:""});draw();
  var old=b.textContent;b.textContent="Added \u2713";setTimeout(function(){b.textContent=old},1100);
  if(scene)scene.pulse();
});
function draw(){
  var ul=$("#items"),lines=[];ul.innerHTML="";
  cart.forEach(function(c,k){
    var m=M[c.i],l="1 x "+m.n+(c.z?" ("+c.z+")":"");lines.push(l);
    var li=D.createElement("li");li.innerHTML="<span></span><button type=\"button\">Remove</button>";li.firstChild.textContent=l;
    li.lastChild.onclick=function(){cart.splice(k,1);draw()};ul.appendChild(li);
  });
  if(!cart.length)ul.innerHTML="<li><span>Nothing here yet. Add something above.</span></li>";
  var on=cart.length,wa=$("#order-wa"),em=$("#order");
  [wa,em].forEach(function(o){o.style.opacity=on?1:.4;o.style.pointerEvents=on?"auto":"none";o.setAttribute("aria-disabled",on?"false":"true")});
  var msg="Hi Kenny, I'd like to order:\n"+lines.join("\n")+"\n\nName:\nDelivery location:";
  wa.href="https://wa.me/"+WA+"?text="+encodeURIComponent(msg);
  em.href="mailto:"+EMAIL+"?subject="+encodeURIComponent("Merch order")+"&body="+encodeURIComponent(msg);
}
draw();

/* ============ Katana: video grid (optional) + contact form ============ */
/* Paste individual YouTube links here (newest first) to show a grid under the playlist player.
   Any normal link works: watch?v=..., youtu.be/..., or the 11-character ID. */
var VIDEOS=[
  // "https://www.youtube.com/watch?v=XXXXXXXXXXX",
];
(function(){
  var grid=$("#music-grid");if(!grid)return;
  function getId(u){var m=String(u).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m?m[1]:(/^[\w-]{11}$/.test(u)?u:null)}
  var ids=VIDEOS.map(getId).filter(Boolean).slice(0,24);
  if(!ids.length)return;
  grid.hidden=false;
  ids.forEach(function(id){
    var url="https://www.youtube.com/watch?v="+id;
    var a=D.createElement("a");a.className="c card tilt";a.href=url;a.target="_blank";a.rel="noopener";a.setAttribute("data-r","");
    a.innerHTML='<div class="art" style="aspect-ratio:16/10;margin-bottom:.8rem"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/'+id+'/hqdefault.jpg"><span class="ph">&#9654;</span></div><h3 style="font-size:1.1rem">Loading...</h3><p>Katana Sounds Kenya</p>';
    grid.appendChild(a);
    fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent(url)).then(function(r){if(!r.ok)throw 0;return r.json()})
      .then(function(d){$("h3",a).textContent=d.title;if(d.author_name)$("p",a).textContent=d.author_name})
      .catch(function(){$("h3",a).textContent="Watch on YouTube"});
  });
})();
/* ============ Firebase (optional) ============
   Nothing runs until firebase-config.js contains a real config. See README.md. */
var FB=null,FB_VER="10.14.1";
function fbLoad(){
  var cfg=window.FIREBASE_CONFIG;
  if(!cfg||!cfg.projectId)return Promise.resolve(null);
  if(FB)return FB;
  var base="https://www.gstatic.com/firebasejs/"+FB_VER+"/";
  FB=Promise.all([import(base+"firebase-app.js"),import(base+"firebase-firestore.js")]).then(function(m){
    var app=m[0].initializeApp(cfg),db=m[1].getFirestore(app);
    if(cfg.measurementId){import(base+"firebase-analytics.js").then(function(a){window.__fbLog=function(n,p){try{a.logEvent(a.getAnalytics(app),n,p)}catch(e){}};window.__fbLog("page_view")}).catch(function(){})}
    return {db:db,fs:m[1]};
  }).catch(function(){FB=null;return null});
  return FB;
}
var kf=$("#kform");
if(kf)kf.addEventListener("submit",function(e){
  e.preventDefault();
  var f=new FormData(kf),btn=$("button[type=submit]",kf),ok=$("#kok");
  var rec={name:String(f.get("name")).slice(0,120),email:String(f.get("email")).slice(0,200),topic:String(f.get("topic")).slice(0,80),message:String(f.get("msg")).slice(0,3000)};
  function viaMail(){
    var body="Name: "+rec.name+"\nEmail: "+rec.email+"\nInterested in: "+rec.topic+"\n\n"+rec.message;
    ok.textContent="Opening your email app with the message ready to send.";ok.hidden=false;
    location.href="mailto:kennykonan@gmail.com?subject="+encodeURIComponent("Katana Sounds enquiry: "+rec.topic)+"&body="+encodeURIComponent(body);
  }
  var p=fbLoad();
  if(!p){viaMail();return}
  btn.disabled=true;
  p.then(function(x){
    if(!x)throw 0;
    return x.fs.addDoc(x.fs.collection(x.db,"enquiries"),{name:rec.name,email:rec.email,topic:rec.topic,message:rec.message,site:"katana",createdAt:x.fs.serverTimestamp()});
  }).then(function(){
    ok.textContent="Thanks, your message is in. We'll get back to you soon.";ok.hidden=false;kf.reset();
    if(window.__fbLog)window.__fbLog("generate_lead",{topic:rec.topic});
  }).catch(viaMail).then(function(){btn.disabled=false});
});
if(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.projectId)fbLoad();

/* ============ pointer for the 3D scene ============ */
var pdown=false;
window.addEventListener("pointermove",function(e){
  if(!scene)return;
  scene.setPointer((e.clientX/window.innerWidth)*2-1,-((e.clientY/window.innerHeight)*2-1),sy<window.innerHeight*1.2);
},{passive:true});
D.addEventListener("pointerleave",function(){if(scene)scene.setPointer(0,0,false)});
/* tap / click on the hero area sends a shockwave through the object */
D.addEventListener("pointerdown",function(e){
  if(!scene||e.target.closest("a,button,input,select,textarea,.c,header"))return;
  if(sy<window.innerHeight)scene.pulse();
});

/* ============ main loop ============ */
var t0=performance.now(),running=true,fake={bass:0,lvl:0,spec:new Float32Array(32)};
D.addEventListener("visibilitychange",function(){running=!D.hidden;if(running)requestAnimationFrame(loop)});
function loop(){
  if(!running)return;
  var t=(performance.now()-t0)/1000,on=A&&A.isOn(),lv=null;
  if(A){A.update();lv=A.levels}
  var bass,lvl,sp;
  if(on&&lv){bass=lv.bass*1.25;lvl=lv.lvl;sp=A.spectrum}
  else{
    /* idle breathing at about 70 bpm so the scene never looks dead */
    var ph=(t*1.17)%1;bass=.1*Math.pow(1-ph,3)+.03;lvl=.08;sp=null;
  }
  fake.bass=clamp(bass,0,1);fake.lvl=clamp(lvl,0,1.2);fake.spec=sp;
  H.style.setProperty("--beat",(on?clamp(bass*1.4,0,1):clamp(bass*2.5,0,.35)).toFixed(3));
  if(scene)scene.frame(t,{bass:fake.bass,lvl:fake.lvl,spec:sp},sy);
  drawSpec(t);
  requestAnimationFrame(loop);
}

/* ============ load Three.js, then the scene ============ */
function loadScript(src,ok,fail){var s=D.createElement("script");s.src=src;s.async=true;s.onload=ok;s.onerror=function(){s.remove();fail&&fail()};D.head.appendChild(s)}
function bootScene(){
  loadScript("scene.js",function(){
    var S=window.KSScene;
    if(S&&S.init($("#gl"),{reduced:reduced})){
      scene=S;
      if(mode==="katana")S.setMode("katana",true);
      $("#gl").classList.add("on");
      window.addEventListener("resize",function(){S.resize()});
    }else H.classList.add("no-gl");
  },function(){H.classList.add("no-gl")});
}
function loadThree(){
  var urls=["https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js","https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js","vendor/three.min.js"];
  (function next(i){
    if(window.THREE)return bootScene();
    if(i>=urls.length){H.classList.add("no-gl");return}
    loadScript(urls[i],bootScene,function(){next(i+1)});
  })(0);
}

/* ============ go ============ */
syncUI(mode);
setupReveal();
sizeSpec();
enter(mode);
requestAnimationFrame(loop);
loadThree();
/* a hash like #merch on first load should land in the right mode */
(function(){
  var h=location.hash.slice(1);if(!h)return;
  var el=D.getElementById(h);
  if(el&&!el.closest("#view-"+mode)){var other=mode==="kenny"?"katana":"kenny";if(el.closest("#view-"+other)){apply(other);if(scene)scene.setMode(other,true);setTimeout(function(){el.scrollIntoView()},50)}}
})();
})();
