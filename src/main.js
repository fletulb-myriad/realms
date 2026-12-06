import "./style.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { REALMS, MAPS } from "./realms.js";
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
  R.regions.forEach((g,j)=>{
    const at=`class="region" data-r="${idx}" data-k="${j}" tabindex="0" role="button" aria-label="${g.n}"`;
    if(R.map){
      h+=`<g ${at}><ellipse class="hit" cx="${g.x}" cy="${g.y}" rx="${g.rx}" ry="${g.ry}"/><text x="${g.x}" y="${g.y+25}">${g.n}</text></g>`;
    }else{
      const col=R.colors[j%R.colors.length];
      let paths=`<path class="land" d="${blob(g.x,g.y,g.r,rand)}" fill="${col}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
      for(let k=0;k<2;k++) paths+=`<path class="land" d="${blob(g.x+(rand()-.5)*g.r*3,g.y+(rand()-.5)*g.r*2.4,g.r*.22,rand,8)}" fill="${col}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`;
      h+=`<g ${at} style="filter:drop-shadow(0 40px 28px rgba(20,40,80,.35))"><g filter="url(#rough)">${paths}</g><text x="${g.x}" y="${g.y+10}">${g.n}</text></g>`;
    }
  });
  const m=MAPS[R.id]||"",set=[1024,2048].map(w=>`${m.replace(".webp","-"+w+".webp")} ${w}w`).concat(`${m} 4096w`).join(", ");
  const img=R.map?`<img src="${m}" srcset="${set}" sizes="min(100vw,119vh)" alt="" draggable="false" decoding="async">`:"";
  const svg=R.map?h:`<g transform="translate(0,354) scale(3.4133)">${h}</g>`;
  document.getElementById(R.id).insertAdjacentHTML("beforeend",`<div class="world">${img}<svg viewBox="0 0 4096 3428">${svg}</svg></div>`);
}
REALMS.forEach(buildRealm);

/* ---- Wolken ---- */
const cl=document.getElementById("clouds"),cr=rng(5);
for(let i=0;i<28;i++){
  const d=document.createElement("div");d.className="cloud";
  const w=40+cr()*40;
  d.style.cssText=`width:${w}vw;height:${w*.45}vw;left:${cr()*90-20}vw;top:${cr()*105-5}%`;
  cl.appendChild(d);
}

/* ---- HUD ---- */
const ROM=["I","II","III","IV","V","VI","VII","VIII","IX"],hud=document.getElementById("hud");
ROM.forEach((r,i)=>{const b=document.createElement("button");b.textContent=r;
  if(i>=REALMS.length){b.className="off";b.title="Noch nicht gebaut";b.disabled=true}
  else b.onclick=()=>goTo(i);
  hud.appendChild(b)});

/* ---- Scroll-Animation ---- */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  if(ScrollTrigger.isTouch) ScrollTrigger.normalizeScroll(true); // verhindert das Ein-/Ausblenden der Safari-Leisten beim Scrollen
  const T_STOPS=[0,2,4]; // Zeitpunkt, an dem jeder Realm voll sichtbar ist
  /* Ein durchgehender Hintergrund (Meer, Himmel, Wolkenmeer, Tiefe): Farbstopps je Scroll-Position */
  const BG=[[0,["#2a6f9a","#123552"]],[.5,["#2a6f9a","#123552"]],[1.5,["#6fa9e0","#d8ebf8"]],[2.5,["#6fa9e0","#d8ebf8"]],[3,["#c7d3e0","#eef3f8"]],[3.5,["#16363a","#07131a"]],[4,["#16363a","#07131a"]]];
  const bgEl=document.getElementById("bg");
  function paintBg(t){
    let i=0;while(i<BG.length-2&&t>BG[i+1][0])i++;
    const [a,[a1,a2]]=BG[i],[b,[b1,b2]]=BG[i+1],f=gsap.utils.clamp(0,1,(t-a)/(b-a));
    bgEl.style.setProperty("--c1",gsap.utils.interpolate(a1,b1,f));
    bgEl.style.setProperty("--c2",gsap.utils.interpolate(a2,b2,f));
  }
  const tl=gsap.timeline({defaults:{ease:"none"},scrollTrigger:{trigger:"#scroller",start:"top top",end:"bottom bottom",scrub:.8,
    onUpdate:s=>update(s.progress*4)}});
  /* Überblendung: Realm I aus, Realm II ein */
  tl.to("#r1",{autoAlpha:0,yPercent:-12,duration:1},.5)
    .fromTo("#r2",{autoAlpha:0,yPercent:12},{autoAlpha:1,yPercent:0,duration:1},.5)
    /* Überblendung: Realm II aus, Wolkenbarriere kurz sichtbar, Realm III ein */
    .to("#r2",{autoAlpha:0,yPercent:-12,duration:.7},2.5)
    .fromTo("#clouds",{autoAlpha:0,yPercent:10},{autoAlpha:1,yPercent:0,duration:.5},2.5)
    .to("#clouds",{autoAlpha:0,yPercent:-10,duration:.6},3)
    .fromTo("#r3",{autoAlpha:0,yPercent:12},{autoAlpha:1,yPercent:0,duration:.6},2.9)
    .to({},{duration:.5},3.5)
    .to("#hint",{opacity:0,duration:.25},0);
  let drift=null; // Wolken-Drift läuft nur, solange die Wolken sichtbar sind
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
    drift=gsap.timeline({paused:true});
    document.querySelectorAll(".cloud").forEach((c,i)=>drift.to(c,{x:(i%2?1:-1)*(30+i*4),duration:6+i%5,yoyo:true,repeat:-1,ease:"sine.inOut"},0));
  }
  window.goTo=i=>{const st=tl.scrollTrigger;
    window.scrollTo({top:st.start+(st.end-st.start)*T_STOPS[i]/4,behavior:"smooth"})};
  var lastCur=-1,lastAct=-2;
  function update(t){
    paintBg(t);
    if(drift){const run=t>2.3&&t<3.8;if(drift.paused()===run)drift.paused(!run)}
    const cur=t<1?0:t<3.2?1:2;
    const act=t<.7?0:(t>1.4&&t<2.6)?1:t>3.5?2:-1;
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
  const R=REALMS[+el.dataset.r],g=R.regions[+el.dataset.k];
  panel.querySelector("h2").textContent=g.n;
  panel.querySelector(".realm").textContent=`Realm ${R.num} – ${R.name}`;
  panel.querySelector(".txt").textContent=g.t;
  panel.classList.add("open");
}
function closePanel(){panel.classList.remove("open");document.querySelectorAll(".region.sel").forEach(e=>e.classList.remove("sel"))}
document.addEventListener("click",e=>{const g=e.target.closest(".region");if(g)openRegion(g)});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")closePanel();
  if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("region")){e.preventDefault();openRegion(e.target)}
});
document.getElementById("close").onclick=closePanel;
