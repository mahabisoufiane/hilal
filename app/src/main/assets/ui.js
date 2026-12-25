/* Look and movement: navigation arch, Quran player, precise place name */
(()=>{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const icon=d=>`url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>')`;
const ICONS={today:'<path d="M4 21V11c0-4 4-5 8-8 4 3 8 4 8 8v10M9 21v-5a3 3 0 0 1 6 0v5M3 21h18"/>',
quran:'<path d="M12 6C9 4 6 4 3 5v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13"/>',
month:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
fast:'<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 7v3M5 11l2 2M19 11l-2 2"/>',
hijama:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
news:'<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 2M7 9h7M7 13h7M7 16h4"/>',
qibla:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'};
document.head.append(el("style",{textContent:`
nav{padding-top:6px;box-shadow:0 -10px 30px #0006}
nav button{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.74rem;padding:8px 0 6px;transition:color .25s}
nav button::before{content:"";width:23px;height:23px;background:currentColor;-webkit-mask:var(--i) center/contain no-repeat;mask:var(--i) center/contain no-repeat}
nav button[aria-current=true]{background:none;color:var(--night)}
nav button[aria-current=true]::before{animation:hop .55s cubic-bezier(.3,1.8,.5,1)}
${Object.entries(ICONS).map(([k,d])=>`nav button[data-s="${k}"]{--i:${icon(d)}}`).join("")}
#arch{position:absolute;top:6px;left:0;height:calc(100% - 12px - env(safe-area-inset-bottom));background:linear-gradient(#e6c272,#c89b3c);border-radius:50% 50% 12px 12px/34% 34% 12px 12px;transition:transform .45s cubic-bezier(.3,1.35,.4,1),width .3s,opacity .2s}
@keyframes hop{40%{transform:translateY(-7px) scale(1.18)}}
button{box-shadow:inset 0 1px 0 #ffffff14,0 3px 10px #0004}nav button,.day{box-shadow:none}
#player{margin:14px 0;padding:18px 14px;border:1px solid var(--line);border-radius:999px 999px 20px 20px/150px 150px 20px 20px;background:linear-gradient(#1d3060,#141f45);text-align:center}
.eq{display:flex;gap:4px;justify-content:center;align-items:flex-end;height:44px;direction:ltr}
.eq i{width:5px;height:100%;border-radius:3px;background:var(--brass);transform-origin:bottom;transform:scaleY(.12);transition:transform .3s}
.playing .eq i{animation:beat .9s ease-in-out infinite alternate}
.eq i:nth-child(3n){animation-duration:.6s}.eq i:nth-child(3n+1){animation-duration:1.1s}.eq i:nth-child(2n){animation-delay:-.4s}.eq i:nth-child(5n){animation-delay:-.7s}
@keyframes beat{from{transform:scaleY(.15)}to{transform:scaleY(1)}}
#player .keys{display:flex;justify-content:center;align-items:center;gap:22px;margin:12px 0;direction:ltr}
#player .keys button{border-radius:50%;width:48px;height:48px;padding:0;font-size:18px}
#player .keys #pp{width:72px;height:72px;font-size:26px;background:var(--brass);color:var(--night);position:relative}
.playing #pp::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--brass);animation:wave 1.4s ease-out infinite}
@keyframes wave{to{transform:scale(1.55);opacity:0}}
#player input{width:100%;accent-color:var(--brass)}#player .time{display:flex;justify-content:space-between;direction:ltr}
#hBar .eq{height:26px}#hBar .eq i{width:3px}
#hOpen{width:100%;padding:14px;margin-bottom:12px;border-color:var(--brass)}
@media (prefers-reduced-motion:reduce){.playing .eq i{animation:none;transform:scaleY(.6)}.playing #pp::after{display:none}#arch{transition:none}}
`}));

/* the arch that slides to the open tab */
const nav=document.querySelector("nav"),arch=el("div",{id:"arch"});arch.setAttribute("aria-hidden","true");nav.append(arch);
function place(){const b=nav.querySelector('button[aria-current="true"]');arch.style.opacity=b?1:0;if(!b)return;arch.style.width=b.offsetWidth+"px";arch.style.transform=`translateX(${b.offsetLeft}px)`}
new MutationObserver(place).observe(nav,{subtree:true,attributes:true,attributeFilter:["aria-current"],childList:true,characterData:true});
addEventListener("resize",place);new MutationObserver(()=>setTimeout(place)).observe(document.documentElement,{attributes:true});setTimeout(place,100);

const bars=n=>el("div",{className:"eq",ariaHidden:"true"},...Array.from({length:n},()=>el("i")));
const follow=(audio,box)=>{for(const ev of["playing","pause","ended","emptied","waiting","error"])audio.addEventListener(ev,()=>box.classList.toggle("playing",ev==="playing"))};

/* Quran player */
const q=$("quranPlayer"),clock=s=>isFinite(s)?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"0:00";
const prev=el("button",{textContent:"⏮",ariaLabel:"Previous surah"}),pp=el("button",{id:"pp",textContent:"▶",ariaLabel:"Play"}),next=el("button",{textContent:"⏭",ariaLabel:"Next surah"});
const seek=el("input",{type:"range",min:0,max:1000,value:0,ariaLabel:"Position"}),now=el("span",{textContent:"0:00"}),len=el("span",{textContent:"0:00"});
const player=el("div",{id:"player"},bars(21),el("div",{className:"keys"},prev,pp,next),seek,el("div",{className:"time muted"},now,len));
q.controls=false;q.hidden=true;q.before(player);follow(q,player);
pp.onclick=()=>q.paused?q.play().catch(()=>{}):q.pause();
for(const ev of["play","pause","emptied","ended"])q.addEventListener(ev,()=>{pp.textContent=q.paused?"▶":"⏸";pp.ariaLabel=q.paused?"Play":"Pause"});
q.addEventListener("timeupdate",()=>{now.textContent=clock(q.currentTime);seek.value=q.duration?q.currentTime/q.duration*1000:0});
q.addEventListener("durationchange",()=>len.textContent=clock(q.duration));
q.addEventListener("emptied",()=>{now.textContent=len.textContent="0:00";seek.value=0});
seek.oninput=()=>{if(q.duration)q.currentTime=seek.value/1000*q.duration};
const skip=step=>{const s=$("surah"),playing=!q.paused,i=s.selectedIndex+step;if(i<0||i>=s.options.length)return;s.selectedIndex=i;s.dispatchEvent(new Event("change"));if(playing)q.play().catch(()=>{})};
prev.onclick=()=>skip(-1);next.onclick=()=>skip(1);

/* the same bars while an ayah is playing in hifd */
const hBar=$("hBar"),hAudio=document.querySelector("#hifd audio");
if(hBar&&hAudio){hBar.append(bars(9));follow(hAudio,hBar)}

/* precise position: keep the accuracy and ask the phone for the town's name */
if(window.Android){
  const located=window.gotLocation;let last=null;
  window.gotLocation=(lat,lng,acc)=>{
    if(get("auto","1")!=="1")return;
    try{last=last||JSON.parse(get("gps","null"))}catch(e){}
    if(last&&Math.hypot(lat-last[0],lng-last[1])>.02)put("place","");
    last=[lat,lng];located(lat,lng);
    if(acc)$("geoMsg").textContent+=" ±"+Math.round(acc)+" m";
    Android.placeName(lat,lng,lang);
  };
  window.gotPlace=name=>{if(!name||get("auto","1")!=="1")return;const note=$("geoMsg").textContent;put("place",name);render();$("geoMsg").textContent=note};
  const L2={en:"Phone location settings",fr:"Réglages de localisation",ar:"إعدادات الموقع"};
  const off=el("button",{onclick:()=>Android.openSettings("location")});$("geoMsg").after(off);
  const words=()=>off.textContent=L2[lang];words();$("lang").addEventListener("change",words);
  refreshLocation();
}
})();
