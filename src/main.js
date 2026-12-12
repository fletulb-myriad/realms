import "./style.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { REALMS, MAPS } from "./realms.js";
import { SHAPES } from "./realm3-shapes.js";
const HUD_TOTAL = 9; // Realms I bis IX

/* ---- Zustand: Infofenster, Zoom auf ein Land ---- */
const panel=document.getElementById("panel"),backBtn=document.getElementById("back");
let panelMode=null; // "state" | "object" | "region" (Realm I) | null
let focus=null;     // aktuell herangezoomtes Land
let locked=false;   // Scrollen gesperrt (Zoom-Ansicht)

/* ---- Platzhalter-Karten per Zufall zeichnen ---- */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function blob(cx,cy,r,rand,n=14){
  const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=r*(.7+.5*rand());p.push([cx+Math.cos(a)*k*1.2,cy+Math.sin(a)*k*.9])}
  const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(p[0],p[1]),d=`M${s[0]},${s[1]}`;
  for(let i=1;i<=n;i++){const c=p[i%n],e=m(c,p[(i+1)%n]);d+=`Q${c[0]},${c[1]} ${e[0]},${e[1]}`}
  return d+"Z";
}
function buildRealm(R,idx){
  const rand=rng(R.seed||1);let h="",objs="";
  // Länder mit Shape: große zuerst, damit kleine darüberliegen und anklickbar bleiben
  const order=R.regions.map((g,j)=>[g,j]).sort((a,b)=>((SHAPES[b[0].id]||{}).area||0)-((SHAPES[a[0].id]||{}).area||0));
  order.forEach(([g,j])=>{
    const at=`class="region" data-r="${idx}" data-k="${j}" tabindex="0" role="button" aria-label="${g.n}"`;
    const sh=SHAPES[g.id];
    if(sh){
      const fs=g.fs||Math.round(Math.min(100,Math.max(42,3.6*sh.r/g.n.length)));
      h+=`<g ${at}><path class="shape" d="${sh.d}" fill="${sh.fill}" fill-rule="evenodd"/><text x="${g.lx??sh.lx}" y="${g.ly??sh.ly}" dy=".35em" style="--fs:${fs}">${g.n}</text></g>`;
      // Objekte (Siedlungen usw.): erscheinen nur, wenn das Land herangezoomt ist
      (g.objects||[]).forEach((o,oi)=>{
        objs+=`<g class="obj" data-r="${idx}" data-k="${j}" data-o="${oi}" data-region="${g.id}" transform="translate(${o.x},${o.y})" tabindex="-1" role="button" aria-label="${o.n}"><g class="mk"><circle r="8"/><text y="-16">${o.n}</text></g></g>`;
      });
    }else if(R.map){
      h+=`<g ${at} transform="translate(0,2274)"><ellipse class="hit" cx="${g.x}" cy="${g.y}" rx="${g.rx}" ry="${g.ry}"/><text x="${g.x}" y="${g.y+25}">${g.n}</text></g>`;
    }else{
      const col=R.colors[j%R.colors.length];
      let paths=`<path class="land" d="${blob(g.x,g.y,g.r,rand)}" fill="${col}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
      for(let k=0;k<2;k++) paths+=`<path class="land" d="${blob(g.x+(rand()-.5)*g.r*3,g.y+(rand()-.5)*g.r*2.4,g.r*.22,rand,8)}" fill="${col}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
      h+=`<g ${at} style="filter:drop-shadow(0 40px 28px rgba(20,40,80,.35))"><g filter="url(#rough)">${paths}</g><text x="${g.x}" y="${g.y+10}">${g.n}</text></g>`;
    }
  });
  const m=MAPS[R.id]||"",set=`${m.replace(".webp","-1024.webp")} 1024w, ${m} 2048w`;
  const big=m.replace(".webp","-3072.webp"); // größere Version nur für große Bildschirme mit Maus
  const img=R.map?`<picture><source media="(min-width:1100px) and (hover:hover)" srcset="${big}"><img src="${m}" srcset="${set}" sizes="min(100vw,160vh)" alt="" draggable="false" decoding="async"></picture>`:"";
  const shaped=R.regions.some(g=>SHAPES[g.id]);
  const extra=shaped?`<g class="details"></g><path class="selmark" d=""/><g class="objects">${objs}</g><defs class="clips"></defs>`:"";
  const svg=R.map?`<g class="shapes">${h}</g>${extra}`:`<g transform="translate(0,354) scale(3.4133)">${h}</g>`;
  document.getElementById(R.id).insertAdjacentHTML("beforeend",`<div class="world"><div class="cam">${img}<svg viewBox="0 0 4096 8000">${svg}</svg></div></div>`);
}
REALMS.forEach(buildRealm);

/* ---- HUD ---- */
const ROM=["I","II","III","IV","V","VI","VII","VIII","IX"],hud=document.getElementById("hud");
ROM.forEach((r,i)=>{const b=document.createElement("button");b.textContent=r;
  if(i>=REALMS.length){b.className="off";b.title="Noch nicht gebaut";b.disabled=true}
  else{
    let sx=0,sy=0,t0=0; // pointerup statt nur click: zuverlässiger auf Touch-Geräten mit normalizeScroll
    b.addEventListener("pointerdown",e=>{sx=e.clientX;sy=e.clientY});
    b.addEventListener("pointerup",e=>{if(Math.hypot(e.clientX-sx,e.clientY-sy)<10){t0=performance.now();goTo(i)}});
    b.addEventListener("click",()=>{if(performance.now()-t0>600)goTo(i)}); // z. B. Tastatur
  }
  hud.appendChild(b)});

/* ---- Scroll-Animation ---- */
  gsap.registerPlugin(ScrollTrigger,ScrollToPlugin);
  ScrollTrigger.config({ignoreMobileResize:true});
  if(ScrollTrigger.isTouch) ScrollTrigger.normalizeScroll(true); // verhindert das Ein-/Ausblenden der Safari-Leisten beim Scrollen
  const T_STOPS=[0,2.2,6]; // Zeitpunkt, an dem jeder Realm voll sichtbar ist
  /* Ein durchgehender Hintergrund (Meer, dunkle Tiefe, Blaugrau): Farbstopps je Scroll-Position */
  const BG=[[0,["#2a6f9a","#123552"]],[1.1,["#2a6f9a","#123552"]],[2.1,["#16363a","#07131a"]],[3.6,["#16363a","#07131a"]],[4.8,["#86b1c6","#6f9bb1"]],[6,["#86b1c6","#6f9bb1"]]];
  const bgEl=document.getElementById("bg");
  function paintBg(t){
    let i=0;while(i<BG.length-2&&t>BG[i+1][0])i++;
    const [a,[a1,a2]]=BG[i],[b,[b1,b2]]=BG[i+1],f=gsap.utils.clamp(0,1,(t-a)/(b-a));
    bgEl.style.setProperty("--c1",gsap.utils.interpolate(a1,b1,f));
    bgEl.style.setProperty("--c2",gsap.utils.interpolate(a2,b2,f));
  }
  const tl=gsap.timeline({defaults:{ease:"none"},scrollTrigger:{trigger:"#scroller",start:"top top",end:"bottom bottom",scrub:.8,
    onUpdate:s=>update(s.progress*6)}});
  /* Realm III scheint zuerst blass durch Realm I (Andeutung der ursprünglichen Landmasse). Danach: Realm I → II mit Aufwärtsbewegung, Realm III wird kräftiger, Realm II blendet spät aus und driftet dabei nach oben */
  tl.fromTo("#r3",{autoAlpha:0},{autoAlpha:.3,duration:.9},.2)
    .to("#r1",{autoAlpha:0,yPercent:-12,duration:1},1.1)
    .fromTo("#r2",{autoAlpha:0,yPercent:12},{autoAlpha:1,yPercent:0,duration:1},1.1)
    .to("#r3",{autoAlpha:1,duration:1.4},2.1)
    .to("#r2",{autoAlpha:0,yPercent:-12,duration:.8},3.8)
    .fromTo("#r3 .shape",{opacity:.55},{opacity:1,duration:1.2},3.4)
    .fromTo("#r3 .region text",{opacity:0},{opacity:1,duration:.8},3.8)
    .to({},{duration:1.2},4.8)
    .to("#hint",{opacity:0,duration:.25},0);
  window.goTo=i=>{if(focus)return;const st=tl.scrollTrigger;
    gsap.to(window,{scrollTo:{y:st.start+(st.end-st.start)*T_STOPS[i]/6,autoKill:true},duration:1.4,ease:"power2.inOut",overwrite:true})};
  var lastCur=-1,lastAct=-2;
  function update(t){
    paintBg(t);
    const cur=t<1.6?0:t<4.2?1:2;
    const act=t<1?0:t>3.4?2:-1;
    if(cur!==lastCur){lastCur=cur;const R=REALMS[cur];
      document.getElementById("title").innerHTML=`Realm ${R.num} – ${R.name}<small>${R.sub}</small>`;
      [...hud.children].forEach((b,i)=>b.classList.toggle("cur",i===cur))}
    if(act!==lastAct&&!focus){lastAct=act;
      REALMS.forEach((R,i)=>document.getElementById(R.id).classList.toggle("on",i===act));
      closePanel()}
  }
  update(0);

/* ---- Infofenster ---- */
function showPanel(title,sub,txt,lore,mode){
  panel.querySelector("h2").textContent=title;
  panel.querySelector(".realm").textContent=sub;
  panel.querySelector(".txt").textContent=txt||"";
  const lo=panel.querySelector(".lore");
  if(lore){lo.href=lore;lo.hidden=false}else{lo.hidden=true;lo.removeAttribute("href")}
  panelMode=mode;panel.classList.add("open");
}
function showState(f){showPanel(f.g.n,`Realm ${f.R.num} – ${f.R.name}`,f.g.t,f.g.lore,"state")}
function closePanel(){
  if(panelMode==="object"&&focus){showState(focus);return} // Objekt-Info schließen: zurück zur Info des Landes
  panel.classList.remove("open");panelMode=null;
  document.querySelectorAll(".region.sel").forEach(e=>e.classList.remove("sel"));
}
// Realm I: einfache Klickflächen ohne Zoom
function openRegion(el){
  document.querySelectorAll(".region.sel").forEach(e=>e.classList.remove("sel"));
  el.classList.add("sel");
  const R=REALMS[+el.dataset.r],g=R.regions[+el.dataset.k];
  showPanel(g.n,`Realm ${R.num} – ${R.name}`,g.t,g.lore,"region");
}

/* ---- Scrollen sperren (Zoom-Ansicht) ---- */
function lockScroll(on){
  locked=on;
  document.documentElement.style.overflow=on?"hidden":"";
  if(ScrollTrigger.isTouch) ScrollTrigger.normalizeScroll(!on);
  hud.classList.toggle("locked",on);
}
window.addEventListener("wheel",e=>{if(locked)e.preventDefault()},{passive:false});
window.addEventListener("touchmove",e=>{if(locked)e.preventDefault()},{passive:false});
window.addEventListener("keydown",e=>{
  if(!locked)return;
  if(["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"].includes(e.key)||(e.key===" "&&e.target===document.body))e.preventDefault();
});

/* ---- Heranzoomen auf ein Land ---- */
function camTarget(f){
  const wr=f.world.getBoundingClientRect(),k=wr.width/4096; // Pixel pro Karteneinheit bei Zoom 1
  const [x0,y0,x1,y1]=f.sh.fbox||f.sh.bbox,bw=(x1-x0+1)*k,bh=(y1-y0+1)*k;
  const strip=wr.width*0.03833;                       // Breite der Ornament-Leiste
  const L=Math.max(0,wr.left)+strip,R=Math.min(innerWidth,wr.right)-strip;
  const top=76,bottom=innerWidth<=600?200:160,pad=16; // Platz für Titel und Infofenster
  const availW=R-L-2*pad,availH=innerHeight-top-bottom;
  const s=Math.max(1.2,Math.min(availW/bw,availH/bh,5)); // Obergrenze 5-fach
  const cx=(x0+x1)/2*k,cy=(y0+y1)/2*k,tx=(L+R)/2,ty=top+availH/2;
  return {s,k,x:tx-wr.left-s*cx,y:ty-wr.top-s*cy};
}
function moveCam(f,slide,instant){
  const T=camTarget(f);
  f.cam.style.setProperty("--k",T.k);
  gsap.set(f.cam,{transformOrigin:"0 0"});
  if(instant){gsap.set(f.cam,{x:T.x,y:T.y,scale:T.s});f.cam.style.setProperty("--z",T.s);return}
  gsap.to(f.cam,{x:T.x,y:T.y,scale:T.s,duration:slide?1:1.2,ease:"power3.inOut",overwrite:true,
    onUpdate:()=>f.cam.style.setProperty("--z",gsap.getProperty(f.cam,"scale"))});
}
// Detailgrafiken (Topographie, Flüsse, Wege …) erst beim ersten Heranzoomen anlegen und laden
function ensureDetail(f){
  const id=f.g.id,list=f.g.detail||[];
  if(!list.length||f.svg.querySelector(`.detail[data-id="${id}"]`))return;
  const [x0,y0,x1,y1]=f.sh.fbox||f.sh.bbox,w=x1-x0+1,h=y1-y0+1; // gleicher Ausschnitt wie beim Zoom
  f.svg.querySelector(".clips").insertAdjacentHTML("beforeend",`<clipPath id="clip-${id}"><path d="${f.sh.d}" clip-rule="evenodd"/></clipPath>`);
  f.svg.querySelector(".details").insertAdjacentHTML("beforeend",
    `<g class="detail" data-id="${id}" clip-path="url(#clip-${id})">${list.map(n=>`<image href="/maps/detail/${id}/${n.includes(".")?n:n+".webp"}" x="${x0}" y="${y0}" width="${w}" height="${h}" preserveAspectRatio="none"/>`).join("")}</g>`);
}
function focusState(el){
  const ri=+el.dataset.r,k=+el.dataset.k,R=REALMS[ri],g=R.regions[k],sh=SHAPES[g.id];
  const was=focus;
  if(was&&was.ri===ri&&was.k===k){showState(was);return}
  const layer=document.getElementById(R.id),cam=layer.querySelector(".cam");
  const f=focus={ri,k,R,g,sh,layer,cam,world:layer.querySelector(".world"),svg:cam.querySelector("svg")};
  document.body.classList.add("zoomed");backBtn.hidden=false;
  if(!was)lockScroll(true);
  const sm=f.svg.querySelector(".selmark");sm.setAttribute("d",sh.d);sm.classList.add("on");
  layer.querySelectorAll(".region").forEach(x=>x.classList.toggle("focus",+x.dataset.k===k));
  ensureDetail(f);
  f.svg.querySelectorAll(".detail").forEach(d=>d.classList.toggle("on",d.dataset.id===g.id));
  f.svg.querySelectorAll(".obj").forEach(o=>{const on=o.dataset.region===g.id;o.classList.toggle("show",on);o.setAttribute("tabindex",on?"0":"-1")});
  moveCam(f,!!was);  // von Land zu Land: Kamera schiebt sich hinüber
  showState(f);
}
function exitZoom(){
  if(!focus)return;
  const f=focus;focus=null;
  document.body.classList.remove("zoomed");backBtn.hidden=true;
  f.svg.querySelector(".selmark").classList.remove("on");
  f.svg.querySelectorAll(".detail").forEach(d=>d.classList.remove("on"));
  f.svg.querySelectorAll(".obj").forEach(o=>{o.classList.remove("show");o.setAttribute("tabindex","-1")});
  f.layer.querySelectorAll(".region").forEach(x=>x.classList.remove("focus"));
  panel.classList.remove("open");panelMode=null;
  gsap.to(f.cam,{x:0,y:0,scale:1,duration:1.1,ease:"power3.inOut",overwrite:true,
    onUpdate:()=>f.cam.style.setProperty("--z",gsap.getProperty(f.cam,"scale")),
    onComplete:()=>{gsap.set(f.cam,{clearProps:"transform"});lockScroll(false)}});
}
function openObject(el){
  if(!focus)return;
  const o=focus.g.objects[+el.dataset.o];
  showPanel(o.n,`${focus.g.n}${o.type?" · "+o.type:""}`,o.t,o.lore,"object");
}
function activate(el){
  if(!el||!el.closest)return;
  const ob=el.closest(".obj");if(ob){openObject(ob);return}
  const g=el.closest(".region");if(!g)return;
  const R=REALMS[+g.dataset.r],reg=R.regions[+g.dataset.k];
  if(SHAPES[reg.id])focusState(g);else openRegion(g);
}
document.addEventListener("click",e=>activate(e.target));
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    if(panelMode==="object")closePanel();
    else if(focus)exitZoom();
    else closePanel();
  }
  if((e.key==="Enter"||e.key===" ")&&e.target.classList&&(e.target.classList.contains("region")||e.target.classList.contains("obj"))){e.preventDefault();activate(e.target)}
});
document.getElementById("close").onclick=closePanel;
backBtn.onclick=exitZoom;
addEventListener("resize",()=>{if(focus)moveCam(focus,false,true)});
