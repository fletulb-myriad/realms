import "./style.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { REALMS, MAPS } from "./realms.js";
import { SHAPES } from "./realm3-shapes.js";
const HUD_TOTAL = 9; // Realms I bis IX

/* ---- Platzhalter-Karten per Zufall zeichnen ---- */
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function blob(cx,cy,r,rand,n=14){
  const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=r*(.7+.5*rand());p.push([cx+Math.cos(a)*k*1.2,cy+Math.sin(a)*k*.9])}
  const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let s=m(p[0],p[1]),d=`M${s[0]},${s[1]}`;
  for(let i=1;i<=n;i++){const c=p[i%n],e=m(c,p[(i+1)%n]);d+=`Q${c[0]},${c[1]} ${e[0]},${e[1]}`}
  return d+"Z";
}
function buildRealm(R,idx){
  const rand=rng(R.seed||1);let h="";
  // Länder mit Shape: große zuerst, damit kleine darüberliegen und anklickbar bleiben
  const order=R.regions.map((g,j)=>[g,j]).sort((a,b)=>((SHAPES[b[0].id]||{}).area||0)-((SHAPES[a[0].id]||{}).area||0));
  order.forEach(([g,j])=>{
    const at=`class="region" data-r="${idx}" data-k="${j}" tabindex="0" role="button" aria-label="${g.n}"`;
    const sh=SHAPES[g.id];
    if(sh){
      const fs=g.fs||Math.round(Math.min(100,Math.max(42,3.6*sh.r/g.n.length)));
      h+=`<g ${at}><path class="shape" d="${sh.d}" fill="${sh.fill}" fill-rule="evenodd"/><text x="${g.lx??sh.lx}" y="${g.ly??sh.ly}" dy=".35em" style="--fs:${fs}">${g.n}</text></g>`;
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
  const svg=R.map?h:`<g transform="translate(0,354) scale(3.4133)">${h}</g>`;
  document.getElementById(R.id).insertAdjacentHTML("beforeend",`<div class="world">${img}<svg viewBox="0 0 4096 8000">${svg}</svg></div>`);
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
  window.goTo=i=>{const st=tl.scrollTrigger;
    gsap.to(window,{scrollTo:{y:st.start+(st.end-st.start)*T_STOPS[i]/6,autoKill:true},duration:1.4,ease:"power2.inOut",overwrite:true})};
  var lastCur=-1,lastAct=-2;
  function update(t){
    paintBg(t);
    const cur=t<1.6?0:t<4.2?1:2;
    const act=t<1?0:t>3.4?2:-1;
    if(cur!==lastCur){lastCur=cur;const R=REALMS[cur];
      document.getElementById("title").innerHTML=`Realm ${R.num} – ${R.name}<small>${R.sub}</small>`;
      [...hud.children].forEach((b,i)=>b.classList.toggle("cur",i===cur))}
    if(act!==lastAct){lastAct=act;
      REALMS.forEach((R,i)=>document.getElementById(R.id).classList.toggle("on",i===act));
      closePanel()}
  }
  update(0);

/* ---- Klick auf Länder: Infofenster ---- */
const panel=document.getElementById("panel");
function openRegion(el){
  document.querySelectorAll(".region.sel").forEach(e=>e.classList.remove("sel"));
  el.classList.add("sel");
  el.parentNode.appendChild(el); // ausgewähltes Land nach oben legen
  el.focus({preventScroll:true});
  const R=REALMS[+el.dataset.r],g=R.regions[+el.dataset.k];
  panel.querySelector("h2").textContent=g.n;
  panel.querySelector(".realm").textContent=`Realm ${R.num} – ${R.name}`;
  panel.querySelector(".txt").textContent=g.t||"";
  const lo=panel.querySelector(".lore");
  if(g.lore){lo.href=g.lore;lo.hidden=false}else{lo.hidden=true;lo.removeAttribute("href")}
  panel.classList.add("open");
}
function closePanel(){panel.classList.remove("open");document.querySelectorAll(".region.sel").forEach(e=>e.classList.remove("sel"))}
document.addEventListener("click",e=>{const g=e.target.closest(".region");if(g)openRegion(g)});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")closePanel();
  if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("region")){e.preventDefault();openRegion(e.target)}
});
document.getElementById("close").onclick=closePanel;
