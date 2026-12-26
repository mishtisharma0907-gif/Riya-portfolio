"use strict";
const CFG=window.PORTFOLIO;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const machine=$("#stage"), crane=$("#crane"), cargo=$("#cargo"), opened=$("#opened"), instruction=$("#instruction"), returnBox=$("#return-box");
const sections={
  welcome:{title:"HI! I AM RIYA.",subtitle:"WELCOME TO MY PORTFOLIO",dark:true},
  work:{title:"MY WORK",subtitle:""},
  about:{title:"ABOUT ME",subtitle:"",dark:true},
  multimedia:{title:"MULTIMEDIA",subtitle:"Motion graphics & video editing",dark:true},
  playlist:{title:"PLAYLIST",subtitle:""},
  game:{title:"GAME",subtitle:""},
  resume:{title:"RESUME",subtitle:""}
};
// Bounds and face outlines match the supplied perspective artwork.
const crates=[
 {id:"game", label:"Game",x:13,y:636,w:275,h:208,shape:"4% 13%,35% 0%,99% 45%,96% 79%,76% 100%,0 56%"},
 {id:"work",label:"My work",x:244,y:551,w:274,h:176,shape:"0 50%,10% 37%,88% 0%,100% 48%,16% 100%,10% 97%"},
 {id:"welcome",label:"Portfolio",x:530,y:500,w:240,h:158,shape:"0 28%,72% 0%,100% 14%,99% 70%,29% 100%,0 77%"},
 {id:"playlist",label:"Playlist",x:789,y:526,w:277,h:212,shape:"4% 17%,32% 0%,99% 43%,95% 85%,78% 100%,0 55%"},
 {id:"multimedia",label:"Multimedia",x:302,y:680,w:271,h:164,shape:"0 49%,15% 20%,85% 0%,100% 42%,90% 68%,89% 67%,89% 90%,74% 100%,13% 98%"},
 {id:"about",label:"About me",x:603,y:676,w:294,h:157,shape:"10% 3%,83% 14%,100% 42%,93% 100%,29% 100%,29% 74%,10% 74%,0 61%,0 53%"},
 {id:"resume",label:"Resume",x:918,y:697,w:272,h:147,shape:"0 41%,83% 0%,94% 3%,100% 66%,6% 100%"}
];
let selected=null, busy=false,current="home",fromContainer=null,craneX=622,craneY=340,grip=0,armWidth=158,oldScroll=0,toastTimer,routeToken=0,soundEnabled=false,videoSound=false,context=null;
let selectionTransform={x:0,y:0,s:1,r:0};
const sleep=ms=>new Promise(r=>setTimeout(r,reduce?Math.min(10,ms):ms));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a,b,t)=>a+(b-a)*t;
function animate(ms,fn,easing=ease){if(reduce){fn(1);return Promise.resolve()}return new Promise(resolve=>{let begin;function step(now){if(begin===undefined)begin=now;let t=Math.min(1,(now-begin)/ms);fn(easing(t),t);if(t<1)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)})}
function positionCrane(x,y,g=grip,w=armWidth){craneX=x;craneY=y;grip=g;armWidth=w;crane.style.left=x+"px";crane.style.setProperty("--drop",y+"px");crane.style.setProperty("--grip",g+"deg");crane.style.setProperty("--arm-width",w+"px")}
function moveCrane(x,y,g,ms,w=armWidth){const xx=craneX,yy=craneY,gg=grip,ww=armWidth;return animate(ms,t=>positionCrane(lerp(xx,x,t),lerp(yy,y,t),lerp(gg,g,t),lerp(ww,w,t)))}
function transformCrate(c,x,y,s=1,r=0){selectionTransform={x,y,s,r};c.el.style.transform="translate("+x+"px,"+y+"px) scale("+s+") rotate("+r+"deg)"}
function resize(){let scale=Math.min(innerWidth/1244,innerHeight/844);if(innerWidth<=700)scale=Math.min(innerWidth/1244,(innerHeight-140)/844);document.documentElement.style.setProperty("--stage-scale",Math.max(.15,scale));document.documentElement.style.setProperty("--stage-height",Math.max(.15,scale)*844+"px")}
addEventListener("resize",resize);resize();
const mobile=document.createElement("div");mobile.className="mobile-picker";$(".home").append(mobile);
for(const c of crates){
 const el=document.createElement("button");el.type="button";el.className="cargo";el.setAttribute("aria-label","Pick "+c.label+" container");el.dataset.crate=c.id;
 Object.assign(el.style,{left:c.x+"px",top:c.y+"px",width:c.w+"px",height:c.h+"px",backgroundPosition:-c.x+"px "+-c.y+"px",clipPath:"polygon("+c.shape+")"});
 cargo.append(el);c.el=el;el.addEventListener("click",()=>pick(c.id));const b=document.createElement("button");b.textContent=c.label+" ↗";b.addEventListener("click",()=>pick(c.id));mobile.append(b);
}
const texturesReady=ContainerGeometry.init(crates);
function setCratesDisabled(value){crates.forEach(c=>c.el.disabled=value);$$("button",mobile).forEach(b=>b.disabled=value)}
function setStatus(label){instruction.textContent=label;instruction.hidden=!label}
function sfx(kind){
 if(!soundEnabled)return;
 try{
  context ||=new (window.AudioContext||window.webkitAudioContext)();if(context.state==="suspended")context.resume();
  let dur=kind==="motor"?.26:kind==="click"?.07:.17;
  let b=context.createBuffer(1,Math.floor(context.sampleRate*dur),context.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<a.length;i++){let t=i/a.length;a[i]=(Math.random()*2-1)*(1-t)*(kind==="motor"?(.65+.35*Math.sin(t*35)):1)}
  let src=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();f.type=kind==="motor"?"lowpass":"bandpass";f.frequency.value=kind==="motor"?250:kind==="click"?1400:550;g.gain.value=kind==="motor"?.075:.1;src.buffer=b;src.connect(f).connect(g).connect(context.destination);src.start();
 }catch(e){}
}
function fillPreview(id){let q=sections[id];opened.classList.toggle("is-dark",q.dark===true);let p=$("#preview-content");p.replaceChildren();let h=document.createElement("h2");h.textContent=q.title;p.append(h);if(q.subtitle){let sub=document.createElement(id==="welcome"?"h2":"p");sub.textContent=q.subtitle;p.append(sub)}let ex=document.createElement("button");ex.innerHTML="EXPLORE <span aria-hidden='true'>↗</span>";ex.addEventListener("click",()=>enter(id));p.append(ex);mobileExplore.textContent="Explore "+crates.find(c=>c.id===id).label+" ↗";mobileExplore.hidden=true}
const mobileExplore=document.createElement("button");mobileExplore.className="mobile-explore";mobileExplore.hidden=true;mobileExplore.onclick=()=>selected&&enter(selected.id);$(".home").append(mobileExplore);
positionCrane(622,340,0);
const PRESENT_X=622,PRESENT_Y=235;
const smooth=ContainerGeometry.smooth;
function grabGeometry(c){return {center:c.x+c.w/2,y:c.y-29,w:c.w/2-8}}
function setPresentation(scale,top,opacity=1){opened.style.transform="translateY("+(top-225)+"px) scale("+scale+")";opened.style.opacity=String(opacity)}
function setPreviewVisible(value){$("#preview-content").style.opacity=String(value);const button=$("#preview-content button");if(button)button.disabled=value<.99}
function setOpenProgress(t){ContainerGeometry.setDoors(t);setPreviewVisible(smooth((t-.25)/.75))}
async function pick(id){
 if(busy||current!=="home")return;
 if(selected){if(selected.id===id)return;await restore(false);if(busy)return}
 const c=crates.find(q=>q.id===id);if(!c)return;
 busy=true;selected=c;setCratesDisabled(true);returnBox.hidden=true;setStatus("Picking up…");
 await texturesReady;
 const g=grabGeometry(c),startX=craneX,startY=craneY;
 sfx("motor");
 // One fluid approach: travel across the rail and begin descending while the
 // horizontal motion settles, rather than stopping at a series of waypoints.
 await animate(1120,(_,r)=>{
  const travel=smooth(r/.72),lower=smooth((r-.30)/.70);
  positionCrane(lerp(startX,g.center,travel),lerp(startY,g.y,lower),0,lerp(158,g.w+15,lower));
 },t=>t);
 await moveCrane(g.center,g.y,19,320,g.w);sfx("click");c.el.classList.add("selected");
 const dx=PRESENT_X-g.center,dy=PRESENT_Y-g.y;
 setStatus("Lifting…");sfx("motor");
 // Clear the surrounding containers first, then drift into the presentation
 // position. Both motions use the same clock so the gripped container follows.
 await animate(1110,(_,r)=>{
  const lift=smooth(r),travel=smooth((r-.12)/.88);
  const sway=Math.sin(r*Math.PI*2.5)*Math.sin(Math.PI*r)*1.8;
  positionCrane(g.center+dx*travel,g.y+dy*lift,19,g.w);
  transformCrate(c,dx*travel,dy*lift,1,sway);
 },t=>t);
 setStatus("Unpacking…");sfx("door");
 // The perspective sprite and the closed frontal housing now overlap. The
 // housing is visible BEFORE the perspective sprite disappears: no empty frame.
 fillPreview(id);setOpenProgress(0);
 const startTop=c.y+dy,startScale=Math.max(.34,c.w/706*1.05);
 setPresentation(startScale,startTop,0);opened.hidden=false;crane.style.zIndex="9";
 let presenting=false;
 await animate(680,(_,r)=>{
  const t=smooth(r),top=lerp(startTop,225,t),s=lerp(startScale,1,t);
  const incoming=smooth(r/.62),outgoing=1-smooth((r-.22)/.58);
  setPresentation(s,top,incoming);
  transformCrate(c,dx,dy+(top-startTop),lerp(1,1.18,t),0);
  c.el.style.opacity=String(outgoing);
  positionCrane(PRESENT_X,lerp(PRESENT_Y,214,t),lerp(19,0,t),lerp(g.w,158,t));
  if(!presenting&&r>.37){presenting=true;crane.classList.add("presenting")}
 },t=>t);
 crane.classList.add("presenting");
 c.el.classList.add("parked");c.el.style.opacity="";
 setPresentation(1,225,1);
 // Both door panels are already closed over the interior. Now their free
 // edges swing out around fixed hinges, revealing the text behind them.
 await animate(730,t=>setOpenProgress(t));
 opened.style.transform="";opened.style.opacity="";setOpenProgress(1);
 setStatus("Explore the container");returnBox.hidden=false;mobileExplore.hidden=false;
 busy=false;setCratesDisabled(false);c.el.disabled=true;
}
async function restore(leave=true){
 if(busy||!selected)return;
 busy=true;setCratesDisabled(true);returnBox.hidden=true;mobileExplore.hidden=true;
 const c=selected,g=grabGeometry(c),dx=PRESENT_X-g.center,dy=PRESENT_Y-g.y;
 const startTop=c.y+dy,startScale=Math.max(.34,c.w/706*1.05);
 setStatus("Closing container…");sfx("door");
 if(!opened.hidden){
  await animate(510,t=>setOpenProgress(1-t));
  // Reverse the same overlapping hand-off. Reintroduce the lifted sprite
  // before reducing the closed housing's visibility.
  c.el.classList.remove("parked");c.el.classList.add("selected");
  transformCrate(c,dx,dy+(225-startTop),1.18,0);c.el.style.opacity="0";
  await animate(570,(_,r)=>{
   const t=smooth(r),top=lerp(225,startTop,t),scale=lerp(1,startScale,t);
   const incoming=smooth(r/.57),outgoing=1-smooth((r-.28)/.62);
   setPresentation(scale,top,outgoing);
   transformCrate(c,dx,dy+(top-startTop),lerp(1.18,1,t),0);
   c.el.style.opacity=String(incoming);
   positionCrane(PRESENT_X,lerp(214,PRESENT_Y,t),lerp(0,19,t),lerp(158,g.w,t));
   if(r>.42)crane.classList.remove("presenting");
  },t=>t);
 }
 opened.hidden=true;crane.classList.remove("presenting");opened.style.transform="";opened.style.opacity="";
 c.el.classList.remove("parked");c.el.classList.add("selected");c.el.style.opacity="1";
 positionCrane(PRESENT_X,PRESENT_Y,19,g.w);transformCrate(c,dx,dy,1,0);
 setStatus("Putting it back…");sfx("motor");
 await animate(1060,(_,r)=>{
  const travel=smooth(r/.87),lower=smooth((r-.10)/.90);
  positionCrane(lerp(PRESENT_X,g.center,travel),lerp(PRESENT_Y,g.y,lower),19,g.w);
  transformCrate(c,dx*(1-travel),dy*(1-lower),1,Math.sin(r*Math.PI)*1.3);
 },t=>t);
 await moveCrane(g.center,g.y,0,260,g.w+15);sfx("click");
 c.el.classList.remove("selected");c.el.style.transform="";c.el.style.opacity="";
 await animate(900,(_,r)=>{
  const up=smooth(r/.66),travel=smooth((r-.33)/.67);
  positionCrane(lerp(g.center,PRESENT_X,travel),lerp(g.y,340,up),0,lerp(g.w+15,158,up));
 },t=>t);
 crane.style.zIndex="";selected=null;busy=false;setStatus("Pick a container");setCratesDisabled(false);
}
returnBox.addEventListener("click",()=>restore());
function updateNav(id){$$(".nav button").forEach(b=>{if(b.dataset.go===id)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
function route(id,scroll=true){
 if(!$("#"+id)?.classList.contains("page"))id="home";
 routeToken++;current=id;document.body.dataset.page=id;$$(".page").forEach(p=>{p.hidden=p.id!==id;p.classList.toggle("active",p.id===id)});
 updateNav(id);if(scroll){window.scrollTo(0,0)}if(id!=="about")$("#photo-trail").replaceChildren();if(id==="work"){refreshWork();setTimeout(revealCards,150)}if(id==="multimedia")startFilmCount(routeToken);if(id==="playlist")setupSpotify();if(id!=="multimedia")pauseFilms();if(id!=="game"&&$("#game-showcase iframe")){let frame=$("#game-showcase iframe");frame.remove();$("#game-showcase").classList.remove("playing");$("#load-game").disabled=false}
 if(location.hash!=="#"+id)history.replaceState(null,"","#"+id);closeContact();
}
async function enter(id){
 if(busy||selected?.id!==id)return;busy=true;returnBox.hidden=true;mobileExplore.hidden=true;setStatus("");sfx("door");
 await animate(650,t=>{opened.style.transform="scale("+lerp(1,3.1,t)+")";opened.style.opacity=String(1-Math.max(0,(t-.8)/.2));});
 fromContainer=id;opened.style.transform="";opened.style.opacity="";route(id);busy=false;
}
async function go(id){
 if(busy)return;
 if(id==="home"&&current!=="home"&&fromContainer&&selected){
  route("home");busy=true;opened.hidden=false;opened.style.transform="scale(3.1)";opened.style.opacity="0";setOpenProgress(1);
  await animate(570,t=>{opened.style.transform="scale("+lerp(3.1,1,t)+")";opened.style.opacity=String(t)});
  fromContainer=null;busy=false;await restore();return;
 }
 if(current==="home"&&selected&&id!=="home"){await restore();if(busy)return}
 if(id==="home"&&selected){await restore();return}
 route(id);if(id!=="home"&&fromContainer&&id!==fromContainer){/* keep the crate ready for the reverse transition */}
}
$$("[data-go]").forEach(x=>x.addEventListener("click",()=>go(x.dataset.go)));
$$("[data-scroll]").forEach(x=>x.addEventListener("click",()=>$("#"+x.dataset.scroll)?.scrollIntoView({behavior:reduce?"instant":"smooth"})));
addEventListener("hashchange",()=>{let id=location.hash.slice(1);if(id!==current)go(id)});
addEventListener("keydown",e=>{if(e.key==="Escape"){if($("#film-modal").open){$("#film-modal").close();return}if(current!=="home"||selected)go("home");closeContact()}});
function notify(msg){let t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3500)}
// Shared hover/focus menu, touch-friendly click fallback.
const contact=$("#contact"),talk=$("#talk"),menu=$("#contact-menu"),glide=$(".menu-glide");let contactClose;
function openContact(){clearTimeout(contactClose);menu.hidden=false;talk.setAttribute("aria-expanded","true")}
function closeContact(){clearTimeout(contactClose);menu.hidden=true;talk.setAttribute("aria-expanded","false");glide.style.opacity="0"}
contact.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch")openContact()});contact.addEventListener("pointerleave",()=>{contactClose=setTimeout(closeContact,160)});contact.addEventListener("focusin",openContact);contact.addEventListener("focusout",e=>{if(!contact.contains(e.relatedTarget))closeContact()});talk.addEventListener("click",()=>menu.hidden?openContact():closeContact());
$$("[data-contact]").forEach((b,i)=>{let glideTo=()=>{glide.style.transform="translateY("+b.offsetTop+"px)";glide.style.opacity="1";glide.style.top="0"};b.addEventListener("pointerenter",glideTo);b.addEventListener("focus",glideTo);b.addEventListener("click",()=>{const k=b.dataset.contact,url=CFG.contact[k];if(url){window.open(url,"_blank","noopener");closeContact()}else if(k==="booking"){go("booking")}else notify("This profile link hasn't been added yet.");})});menu.addEventListener("pointerleave",()=>glide.style.opacity="0");document.addEventListener("pointerdown",e=>{if(!contact.contains(e.target))closeContact()});
// Project collage. Real images and external work links are supplied in content.js.
const cards=$("#gallery-cards"),cycle=$("#work-cycle");let cycleIndex=0;
CFG.projects.forEach((p,i)=>{let el=document.createElement("button");el.type="button";el.className="project-card";el.setAttribute("aria-label","Explore "+p.title);let canvas=document.createElement("div");canvas.className="canvas";if(p.image){let im=new Image();im.src=p.image;im.alt=p.title;im.loading="lazy";canvas.append(im)}else{let placeholder=document.createElement("div");placeholder.className="empty-art";placeholder.textContent=p.title;canvas.append(placeholder)}let caption=document.createElement("div");caption.className="caption";let title=document.createElement("b");title.textContent=p.title;let label=document.createElement("span");label.textContent=p.category+" ↗";caption.append(title,label);el.append(canvas,caption);cards.append(el);el.addEventListener("click",()=>p.url?window.open(p.url,"_blank","noopener"):notify("Project link not added yet."));el.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")$("#explore-cursor").classList.add("visible")});el.addEventListener("pointerleave",()=>$("#explore-cursor").classList.remove("visible"))});
function updateCycle(){let p=CFG.projects[cycleIndex++%CFG.projects.length];if(!p)return;cycle.replaceChildren();if(p.image){let im=new Image();im.src=p.image;im.alt=p.title;cycle.append(im)}else{let span=document.createElement("span");span.textContent=p.category;span.style.padding="9px";span.style.textAlign="center";cycle.append(span)}}
function refreshWork(){updateCycle();$$(".project-card").forEach(c=>c.classList.remove("revealed"));revealCards()}
setInterval(()=>{if(current==="work")updateCycle()},1700);
function revealCards(){if(current!=="work")return;$$(".project-card").forEach((el,i)=>{let r=el.getBoundingClientRect();if(r.top<innerHeight*.95)el.classList.add("revealed");if(!reduce&&el.classList.contains("revealed")){let px=Math.max(-35,Math.min(35,(innerHeight/2-r.top)*.035*(i%2?1:-1)));el.style.setProperty("--parallax",px+"px")}})}
let scrollTick=false;addEventListener("scroll",()=>{if(!scrollTick){scrollTick=true;requestAnimationFrame(()=>{revealCards();scrollTick=false})}},{passive:true});
addEventListener("pointermove",e=>{let c=$("#explore-cursor");c.style.left=e.clientX+"px";c.style.top=e.clientY+"px"});
// About page cursor images are real photos supplied by Riya. They remain private in this preview.
let lastX=-999,lastY=-999,lastTrail=0,photoCounter=0;function spawnPhoto(x,y){if(!CFG.photos.length)return;let now=performance.now();if(now-lastTrail<90||Math.hypot(x-lastX,y-lastY)<65)return;lastX=x;lastY=y;lastTrail=now;let im=new Image();im.className="trail-photo";im.alt="";im.src=CFG.photos[photoCounter++%CFG.photos.length];im.style.left=x+"px";im.style.top=y+"px";im.style.setProperty("--r",((Math.random()-.5)*22)+"deg");$("#photo-trail").append(im);while($("#photo-trail").children.length>12)$("#photo-trail").firstChild.remove();setTimeout(()=>im.remove(),1900)}
$("#about").addEventListener("pointermove",e=>{if(current==="about"&&!reduce&&scrollY<innerHeight*.72&&e.pointerType!=="touch")spawnPhoto(e.clientX,e.clientY)});$("#about").addEventListener("pointerdown",e=>{if(e.pointerType==="touch"&&!reduce)spawnPhoto(e.clientX,e.clientY)});
function startFilmCount(token){let count=$("#motion-count");count.textContent="00";animate(780,t=>{if(routeToken===token)count.textContent=String(Math.ceil(t*100)).padStart(2,"0")}).then(()=>{if(routeToken===token&&current==="multimedia"&&scrollY<50&&!reduce)setTimeout(()=>{if(routeToken===token&&scrollY<50)$("#film-stack").scrollIntoView({behavior:"smooth"})},600)})}
const stack=$("#film-stack"),modal=$("#film-modal");
CFG.films.forEach((f,i)=>{let b=document.createElement("button");b.className="film-card";b.setAttribute("aria-label","View "+f.title);if(f.video){let v=document.createElement("video");Object.assign(v,{src:f.video,poster:f.poster||"",muted:true,loop:true,playsInline:true,preload:"metadata"});b.append(v)}else if(f.poster){let im=new Image();im.src=f.poster;im.alt=f.title;b.append(im)}else{let p=document.createElement("div");p.className="film-placeholder";let icon=document.createElement("b");icon.textContent="▶";let label=document.createElement("span");label.textContent=f.title;p.append(icon,label);b.append(p)}stack.append(b);b.onclick=()=>openFilm(f)});
function pauseFilms(){$$("video",stack).forEach(v=>v.pause())}
const filmObserver=new IntersectionObserver(es=>es.forEach(e=>{let v=$("video",e.target);if(v){if(e.isIntersecting&&current==="multimedia")v.play().catch(()=>{});else v.pause()}}),{threshold:.55});$$(".film-card").forEach(c=>filmObserver.observe(c));
function openFilm(f){oldScroll=scrollY;let container=$("#film-content");container.replaceChildren();if(f.video){let v=document.createElement("video");v.src=f.video;v.controls=true;v.autoplay=true;v.playsInline=true;v.muted=!videoSound;container.append(v)}else{let d=document.createElement("div");d.className="film-missing";let h=document.createElement("h2");h.textContent=f.title;let p=document.createElement("p");p.textContent="The MP4 for this project hasn't been added yet.";d.append(h,p);container.append(d)}modal.showModal();pauseFilms();if(soundEnabled)$("#ambient").pause()}
modal.addEventListener("close",()=>{let v=$("video",modal);if(v)v.pause();$("#film-content").replaceChildren();window.scrollTo(0,oldScroll);if(soundEnabled)$("#ambient").play().catch(()=>{});$$("video",stack).forEach(v=>{let r=v.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)v.play().catch(()=>{})})});$("#film-close").onclick=()=>modal.close();modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});
$("#video-sound").addEventListener("click",()=>{videoSound=!videoSound;$("#video-sound").textContent=videoSound?"◖ Sound on":"◖ Sound off";$$("video",stack).forEach(v=>v.muted=!videoSound);let v=$("video",modal);if(v)v.muted=!videoSound});
$(".game-layout a").href=CFG.game;
$("#load-game").onclick=()=>{let f=document.createElement("iframe");f.src=CFG.game;f.title="Paper World — interactive game";f.loading="lazy";f.allowFullscreen=true;$("#game-showcase").append(f);$("#game-showcase").classList.add("playing");$("#load-game").disabled=true;$("#game-showcase").scrollIntoView({behavior:"smooth",block:"center"})};
function setupSpotify(){if($("#spotify-player iframe"))return;try{let url=new URL(CFG.spotify);if(url.hostname==="open.spotify.com"&&url.pathname.startsWith("/playlist/")){let iframe=document.createElement("iframe");iframe.src="https://open.spotify.com/embed"+url.pathname+"?utm_source=generator";iframe.title="Riya's Spotify playlist";iframe.loading="lazy";iframe.allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";$("#spotify-player").append(iframe);$("#spotify-link").href=CFG.spotify}}catch(e){}}
const audio=$("#ambient"),toggle=$("#audio-toggle");audio.volume=.25;toggle.addEventListener("click",async()=>{soundEnabled=!soundEnabled;toggle.setAttribute("aria-pressed",String(soundEnabled));$("#audio-label").textContent=soundEnabled?"Sound on":"Sound off";toggle.setAttribute("aria-label",soundEnabled?"Disable ambient sound":"Enable ambient sound");if(soundEnabled){try{await audio.play()}catch(e){notify("Ambient audio couldn't play. Interaction sounds are enabled.")}sfx("click")}else audio.pause()});
// The heavy hero word is drawn from the geometry of Riya's Figma lettering,
// so its narrow counters and edge-to-edge silhouette match the reference.
function drawPortfolioWord(host,color){
 const cv=document.createElement("canvas");cv.width=2488;cv.height=328;cv.setAttribute("aria-hidden","true");const g=cv.getContext("2d");g.scale(2,2);g.fillStyle=color;
 const P="M0 4H88Q140 4 140 58Q140 114 88 114H63V159H0ZM60 55V66H77Q86 66 86 60.5Q86 55 77 55Z";
 const O="M73 0Q147 0 147 70V93Q147 161 73 161Q0 161 0 93V70Q0 0 73 0ZM67 57V106Q67 113 73 113Q79 113 79 106V57Q79 49 73 49Q67 49 67 57Z";
 const R="M0 4H87Q139 4 139 53Q139 92 114 103L141 159H73L58 115V159H0ZM57 53V64H75Q83 64 83 58.5Q83 53 75 53Z";
 const T="M0 4H144V64H104V159H40V64H0Z";
 const F="M0 4H122V59H65V75H110V119H65V159H0Z";
 const L="M0 4H64V100H124V159H0Z";const I="M0 4H64V159H0Z";
 [[P,0],[O,148],[R,303],[T,449],[F,601],[O,731],[L,886],[I,1018],[O,1090]].forEach(([p,x])=>{g.save();g.translate(x,0);g.fill(new Path2D(p),"evenodd");g.restore()});
 host.replaceChildren(cv);
}
drawPortfolioWord($(".hero-title"),"#fe79ab");drawPortfolioWord($(".gallery-word"),"#febdd3");
route(location.hash.slice(1)||"home");
