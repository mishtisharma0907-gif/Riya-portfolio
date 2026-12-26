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
 {id:"game", label:"Game",x:13,y:636,w:275,h:208,outline:[[24,667],[108,636],[287,725],[276,818],[213,844],[14,754]]},
 {id:"work",label:"My work",x:244,y:551,w:274,h:176,outline:[[244,641],[270,615],[486,551],[517,637],[299,724],[272,726]]},
 {id:"welcome",label:"Portfolio",x:530,y:500,w:240,h:158,outline:[[530,542],[700,500],[769,525],[769,610],[591,658],[530,620]]},
 {id:"playlist",label:"Playlist",x:789,y:526,w:277,h:212,outline:[[800,553],[870,526],[1064,616],[1051,712],[1000,738],[789,645]]},
 {id:"multimedia",label:"Multimedia",x:302,y:680,w:271,h:164,outline:[[302,762],[347,715],[535,680],[573,752],[548,788],[545,805],[341,844]]},
 {id:"about",label:"About me",x:603,y:676,w:294,h:157,outline:[[632,681],[849,698],[896,742],[866,832],[641,818],[603,765]]},
 {id:"resume",label:"Resume",x:918,y:697,w:272,h:147,outline:[[918,757],[1133,697],[1170,703],[1189,792],[938,844]]}
];
let selected=null, busy=false,current="home",fromContainer=null,craneX=622,craneY=340,grip=0,armWidth=158,oldScroll=0,toastTimer,routeToken=0,soundEnabled=false,videoSound=false,context=null;
let selectionTransform={x:0,y:0,s:1,r:0};
let stageWidth=1244,PRESENT_X=622,crateScale=1;const PRESENT_Y=235;
// Enlarge gently relative to Figma's original scene on wider displays.
// Anchor the bottom edge at the original height and distribute the row across
// the available width. Animation uses the same geometry as the resting crate.
const layoutX=c=>c.x/(1244-c.w)*(stageWidth-c.w*crateScale);
const layoutY=c=>c.y+c.h*(1-crateScale);
function placeCrate(c){
 c.el.style.left=(layoutX(c)+(crateScale-1)*c.w/2)+"px";
 c.el.style.top=layoutY(c)+"px";
 c.el.style.transform="scale("+crateScale+")";
}
const sleep=ms=>new Promise(r=>setTimeout(r,reduce?Math.min(10,ms):ms));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a,b,t)=>a+(b-a)*t;
function animate(ms,fn,easing=ease){if(reduce){fn(1);return Promise.resolve()}return new Promise(resolve=>{let begin;function step(now){if(begin===undefined)begin=now;let t=Math.min(1,(now-begin)/ms);fn(easing(t),t);if(t<1)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)})}
function positionCrane(x,y,g=grip,w=armWidth){craneX=x;craneY=y;grip=g;armWidth=w;crane.style.left=x+"px";crane.style.setProperty("--drop",y+"px");crane.style.setProperty("--grip",g+"deg");crane.style.setProperty("--arm-width",w+"px")}
function moveCrane(x,y,g,ms,w=armWidth){const xx=craneX,yy=craneY,gg=grip,ww=armWidth;return animate(ms,t=>positionCrane(lerp(xx,x,t),lerp(yy,y,t),lerp(gg,g,t),lerp(ww,w,t)))}
function transformCrate(c,x,y,s=1,r=0){selectionTransform={x,y,s,r};c.el.style.transform="translate("+x+"px,"+y+"px) scale("+s*crateScale+") rotate("+r+"deg)"}
function resize(){
 let scale=Math.min(innerWidth/1244,innerHeight/844);
 if(innerWidth<=700)scale=Math.min(innerWidth/1244,(innerHeight-140)/844);
 scale=Math.max(.15,scale);
 // Keep the artwork's aspect ratio; widen the stage instead of stretching the crates.
 // While a crate is held, preserve the animation's coordinate system until it returns.
 if(!selected&&!busy){
  stageWidth=innerWidth<=700?1244:Math.max(1244,innerWidth/scale);
  PRESENT_X=stageWidth/2;
  crateScale=innerWidth<=700?1:1.025+Math.min(.115,Math.max(0,(stageWidth/1244-1)*.57));
  document.documentElement.style.setProperty("--scene-width",stageWidth+"px");
  for(const c of crates)if(c.el)placeCrate(c);
  positionCrane(PRESENT_X,340,0,158);
 }
 document.documentElement.style.setProperty("--stage-scale",scale);
 document.documentElement.style.setProperty("--stage-height",scale*844+"px");
}
addEventListener("resize",resize);resize();
const mobile=document.createElement("div");mobile.className="mobile-picker";$(".home").append(mobile);
for(const c of crates){
 const el=document.createElement("button");el.type="button";el.className="cargo";el.setAttribute("aria-label","Pick "+c.label+" container");el.dataset.crate=c.id;
 Object.assign(el.style,{width:c.w+"px",height:c.h+"px",backgroundPosition:-c.x+"px "+-c.y+"px",clipPath:"polygon("+c.outline.map(([x,y])=>(x-c.x)+"px "+(y-c.y)+"px").join(",")+")"});
 cargo.append(el);c.el=el;placeCrate(c);el.addEventListener("click",()=>pick(c.id));const b=document.createElement("button");b.textContent=c.label+" ↗";b.addEventListener("click",()=>pick(c.id));mobile.append(b);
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
positionCrane(PRESENT_X,340,0);
const smooth=ContainerGeometry.smooth;
function grabGeometry(c){return {center:layoutX(c)+c.w*crateScale/2,y:layoutY(c)-29,w:c.w*crateScale/2-8}}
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
 const startTop=layoutY(c)+dy,startScale=Math.max(.34,c.w*crateScale/706*1.05);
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
 const startTop=layoutY(c)+dy,startScale=Math.max(.34,c.w*crateScale/706*1.05);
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
 c.el.classList.remove("selected");placeCrate(c);c.el.style.opacity="";
 await animate(900,(_,r)=>{
  const up=smooth(r/.66),travel=smooth((r-.33)/.67);
  positionCrane(lerp(g.center,PRESENT_X,travel),lerp(g.y,340,up),0,lerp(g.w+15,158,up));
 },t=>t);
 crane.style.zIndex="";selected=null;busy=false;resize();setStatus("Pick a container");setCratesDisabled(false);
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
function revealCards(){if(current!=="work")return;$$(".project-card").forEach((el,i)=>{let r=el.getBoundingClientRect();if(r.top<innerHeight*.95)el.classList.add("revealed");if(!reduce&&el.classList.contains("revealed")){let px=Math.max(-18,Math.min(18,(innerHeight/2-r.top)*.022*(i%2?1:-1)));el.style.setProperty("--parallax",px+"px")}})}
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
// Outlined lettering based on Riya's original Figma title shapes.
// SVG paths stay sharp at any display size or pixel density.
const svgNS="http://www.w3.org/2000/svg";
function vectorWord(host,viewBox,parts,color,stretch=false,label=""){
 const svg=document.createElementNS(svgNS,"svg");
 svg.setAttribute("viewBox",viewBox);svg.setAttribute("preserveAspectRatio",stretch?"none":"xMidYMid meet");
 svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");svg.style.color=color;
 for(const [d,x,y=0] of parts){
  const p=document.createElementNS(svgNS,"path");p.setAttribute("d",d);
  p.setAttribute("transform","translate("+x+" "+y+")");p.setAttribute("fill","currentColor");p.setAttribute("fill-rule","evenodd");svg.append(p);
 }
 if(label)host.setAttribute("aria-label",label);
 host.replaceChildren(svg);
}
function drawPortfolioWord(host,color,stretch){
 const P="M0 4H88Q140 4 140 58Q140 114 88 114H63V159H0ZM60 55V66H77Q86 66 86 60.5Q86 55 77 55Z";
 const O="M73 0Q147 0 147 70V93Q147 161 73 161Q0 161 0 93V70Q0 0 73 0ZM67 57V106Q67 113 73 113Q79 113 79 106V57Q79 49 73 49Q67 49 67 57Z";
 const R="M0 4H87Q139 4 139 53Q139 92 114 103L141 159H73L58 115V159H0ZM57 53V64H75Q83 64 83 58.5Q83 53 75 53Z";
 const T="M0 4H144V64H104V159H40V64H0Z";
 const F="M0 4H122V59H65V75H110V119H65V159H0Z";
 const L="M0 4H64V100H124V159H0Z";const I="M0 4H64V159H0Z";
 vectorWord(host,"0 0 1244 164",[[P,0],[O,148],[R,303],[T,449],[F,601],[O,731],[L,886],[I,1018],[O,1090]],color,stretch);
}
const glyphs={
 R:[94,"M0 0H55C78 0 92 12 92 34C92 51 85 58 76 64L94 100H48L39 73V100H0ZM38 33V40H49Q55 40 55 36.5Q55 33 49 33Z"],
 I:[41,"M0 0H41V100H0Z"],
 Y:[94,"M0 0H42L48 44L55 0H94L68 73V100H27V73Z"],
 A:[105,"M26 0H80L105 100H63L61 88H43L41 100H0ZM49 39L47 51H57L55 39Z"],
 S:[95,"M95 5L90 42Q66 36 53 37Q47 37 47 39Q47 41 55 42C79 45 95 53 95 72C95 93 77 102 48 102Q21 102 0 96L5 58Q24 67 43 65Q50 65 49 62Q47 60 39 59C15 55 0 45 0 28C0 7 19 -2 48 -2Q73 -2 95 5Z"],
 H:[95,"M0 0H42V29H53V0H95V100H53V69H42V100H0Z"],
 M:[119,"M0 0H51L60 35L69 0H119V100H80L80 52L69 100H50L39 52V100H0Z"],
 W:[128,"M0 0H39L44 65L52 0H81L87 65L91 0H128L115 100H75L65 75L53 100H14Z"],
 O:[98,"M49 -1C82 -1 98 17 98 48V54C98 85 83 101 49 101C16 101 0 85 0 54V48C0 17 16 -1 49 -1ZM45 33V67Q45 71 49 71Q53 71 53 67V33Q53 29 49 29Q45 29 45 33Z"],
 K:[96,"M0 0H42V40L56 0H94L73 47L96 100H56L42 61V100H0Z"]
};
function outlinedTitle(host,word){
 let x=0,parts=[];for(const l of word){if(l===" "){x+=31;continue;}const [w,d]=glyphs[l];parts.push([d,x,2]);x+=w+4;}
 vectorWord(host,"0 0 "+(x-4)+" 104",parts,"var(--hot)",true,word);
}
drawPortfolioWord($(".hero-title"),"var(--hot)",true);
drawPortfolioWord($(".gallery-word"),"var(--pink)",true);
outlinedTitle($(".about-center h1"),"RIYA SHARMA");
outlinedTitle($(".my-work-title>span:first-child"),"MY");
outlinedTitle($(".my-work-title>span:last-child"),"WORK");
route(location.hash.slice(1)||"home");
