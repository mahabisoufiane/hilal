/* The sun at every prayer, and a qibla compass that can be checked against the sun */
(()=>{
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const W={en:{now:"Now",auto:"Auto",align:"Align with the sun",aligned:"Aligned with the sun.",reset:"Undo alignment",how:"If the compass is wrong: hold the phone flat, turn its top towards the sun (your shadow points the opposite way, do not look at the sun), then tap Align.",up:"above the horizon",down:"below the horizon",dirs:["north","north-east","east","south-east","south","south-west","west","north-west"],
why:["First light: a white glow spreads along the eastern horizon while the sun is still hidden.","The sun's rim appears. Fajr time ends here.","The sun has just passed its highest point and begins to lean west. Shadows are at their shortest.","A shadow has grown by the length of the object, beyond its noon shadow (twice that length for Hanafi).","The sun has set below the western horizon.","The evening glow has faded and the night is dark."],
you:"You",turnR:"Turn right",turnL:"Turn left",facing:"You are facing the qibla",sunCheck:(d,s)=>`Check with the sun: face the sun, then turn ${d}° to your ${s}. That is the qibla.`,noSun:"The sun is down. Check again in daylight.",field:"Metal or a magnet is disturbing the compass. Move away, remove a magnetic case, and draw a figure 8.",right:"right",left:"left"},
fr:{now:"Maintenant",auto:"Auto",align:"Caler sur le soleil",aligned:"Calé sur le soleil.",reset:"Annuler le calage",how:"Si la boussole se trompe : tenez le téléphone à plat, le haut vers le soleil (à l'opposé de votre ombre, sans le regarder), puis touchez Caler.",up:"au-dessus de l'horizon",down:"sous l'horizon",dirs:["nord","nord-est","est","sud-est","sud","sud-ouest","ouest","nord-ouest"],
why:["Première lueur : une blancheur s'étend à l'est alors que le soleil est encore caché.","Le bord du soleil apparaît. Le temps du Fajr se termine.","Le soleil vient de dépasser son point le plus haut et penche vers l'ouest. Les ombres sont au plus court.","L'ombre a grandi de la longueur de l'objet, en plus de son ombre de midi (deux fois pour les Hanafites).","Le soleil s'est couché à l'ouest.","La lueur du soir a disparu, la nuit est noire."],
you:"Vous",turnR:"Tournez à droite",turnL:"Tournez à gauche",facing:"Vous êtes face à la qibla",sunCheck:(d,s)=>`Vérifiez avec le soleil : faites face au soleil puis tournez de ${d}° vers la ${s}. C'est la qibla.`,noSun:"Le soleil est couché. Revérifiez de jour.",field:"Du métal ou un aimant perturbe la boussole. Éloignez-vous, retirez une coque magnétique et dessinez un 8.",right:"droite",left:"gauche"},
ar:{now:"الآن",auto:"تلقائي",align:"اضبط على الشمس",aligned:"تم الضبط على الشمس.",reset:"ألغ الضبط",how:"إذا أخطأت البوصلة: أمسك الهاتف أفقيا ووجه أعلاه نحو الشمس (عكس ظلك، دون النظر إليها) ثم اضغط اضبط.",up:"فوق الأفق",down:"تحت الأفق",dirs:["الشمال","الشمال الشرقي","الشرق","الجنوب الشرقي","الجنوب","الجنوب الغربي","الغرب","الشمال الغربي"],
why:["أول الضوء: بياض ينتشر في الأفق الشرقي والشمس لم تظهر بعد.","يظهر حاجب الشمس وينتهي وقت الفجر.","زالت الشمس عن وسط السماء ومالت نحو الغرب، والظلال أقصر ما تكون.","صار ظل الشيء مثله زيادة على ظل الزوال (مثليه عند الحنفية).","غربت الشمس تحت الأفق الغربي.","غاب الشفق واشتد الظلام."],
you:"أنت",turnR:"استدر يمينا",turnL:"استدر يسارا",facing:"أنت تستقبل القبلة",sunCheck:(d,s)=>`تحقق بالشمس: استقبل الشمس ثم استدر ${d}° نحو ${s}. تلك هي القبلة.`,noSun:"الشمس غائبة. تحقق نهارا.",field:"معدن أو مغناطيس يشوش البوصلة. ابتعد وانزع الغطاء المغناطيسي وارسم شكل 8.",right:"اليمين",left:"اليسار"}};
const w=()=>W[lang];
function place(t){
  const s=sun(t/DAY+2440587.5),utc=(t/36e5)%24,noon=12-city.lng/15-s.eq,H=rad((utc-noon)*15),p=rad(city.lat);
  const alt=Math.asin(Math.sin(p)*Math.sin(s.dec)+Math.cos(p)*Math.cos(s.dec)*Math.cos(H));
  const az=(deg(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(p)-Math.tan(s.dec)*Math.cos(p)))+180+360)%360;
  return{alt:deg(alt),az};
}
const dirName=az=>w().dirs[Math.round(az/45)%8];

document.head.append(el("style",{textContent:`
#sunView{margin:12px 0 4px;border:1px solid var(--brass);border-radius:999px 999px 18px 18px/190px 190px 18px 18px;overflow:hidden;background:#0b1330;box-shadow:0 14px 34px #0008}
#sunView canvas{display:block;width:100%;aspect-ratio:1/1}
#chips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}
#chips button{padding:6px 2px;font-size:.82rem;line-height:1.3}#chips button b{display:block;font-variant-numeric:tabular-nums}
#chips button.sel{background:var(--brass);color:var(--night)}
#sunWhy{min-height:5.6em;text-align:center}
#qInfo{text-align:center}#qInfo strong{display:block;font-size:1.5rem;color:var(--brass)}
#dial{width:300px}`}));

/* ---- sun view ---- */
const cv=el("canvas",{role:"img",ariaLabel:"Where the sun is"}),chips=el("div",{id:"chips"}),why=el("p",{id:"sunWhy",className:"muted"});
const view=el("div",{id:"sunView"},cv),today=$("today");
today.querySelector("#scene").before(view,chips,why);
/* the mosque scene moves under the prayer times */
const anchor=$("times");anchor.after($("scene"),today.querySelector(".scrub"),$("photo").closest("p"),$("photoMsg"));
const hero=today.querySelector(".hero");view.after(hero);hero.style.margin="12px 0 0";
const ctx=cv.getContext("2d"),stars=Array.from({length:70},(_,i)=>[(i*137.5%360)/360,((i*61.8)%100)/100*.6,(i%3+1)/2]);
let mode="auto",chosen=null,shown=Date.now(),legStart=0,leg=-1,list=[],built="",lastFrame=0;
const dayTimes=()=>{const d=civil(Date.now());return times(d)};
const mix=(a,b,k)=>a.map((x,i)=>Math.round(x+(b[i]-x)*k));
function skyColors(alt){
  const stops=[[-18,[8,12,34],[14,22,52]],[-9,[22,28,70],[78,58,110]],[-2,[52,62,122],[222,120,100]],[6,[74,128,190],[244,190,130]],[30,[50,130,210],[165,208,240]]];
  let i=0;while(i<stops.length-2&&alt>stops[i+1][0])i++;
  const k=Math.max(0,Math.min(1,(alt-stops[i][0])/(stops[i+1][0]-stops[i][0])));
  return[mix(stops[i][1],stops[i+1][1],k),mix(stops[i][2],stops[i+1][2],k)].map(c=>`rgb(${c})`);
}
function draw(ms){
  const size=cv.clientWidth;if(!size)return;
  const r=devicePixelRatio||1;if(cv.width!==Math.round(size*r)){cv.width=cv.height=Math.round(size*r)}
  ctx.setTransform(r,0,0,r,0,0);const S=size,horizon=S*.66;
  const now=place(shown),[top,low]=skyColors(now.alt);
  const g=ctx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,top);g.addColorStop(1,low);ctx.fillStyle=g;ctx.fillRect(0,0,S,horizon);
  if(now.alt<0){ctx.fillStyle="#fff";for(const[x,y,z]of stars){ctx.globalAlpha=Math.min(1,-now.alt/10)*(.5+.5*Math.sin(ms/600+x*40));ctx.fillRect(x*S,y*S,z,z)}ctx.globalAlpha=1}
  const low_=now.alt>-8&&now.alt<12;
  const start=civil(shown)-12*36e5-offset(shown,city.z)*36e5;
  const top_=Math.max(30,90-Math.abs(city.lat)+24),yOf=a=>a>=0?horizon-a/top_*(horizon-S*.13):horizon-a/70*(S*.3);
  const xOf=t=>S*.04+(t-start)/DAY*S*.92;
  const ground=ctx.createLinearGradient(0,horizon,0,S);ground.addColorStop(0,"#1c2447");ground.addColorStop(1,"#0b1026");ctx.fillStyle=ground;ctx.fillRect(0,horizon,S,S-horizon);
  ctx.beginPath();for(let i=0;i<=96;i++){const t=start+i*DAY/96,x=xOf(t),y=yOf(place(t).alt);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
  ctx.setLineDash([3,6]);ctx.lineDashOffset=-ms/80;ctx.strokeStyle="#f0d48acc";ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle="#d2a94f";ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(S,horizon);ctx.stroke();
  /* mosque silhouette on the horizon */
  ctx.fillStyle="#0e1533";const m=(x,y,W2,H2)=>ctx.fillRect(x*S,horizon-H2*S,W2*S,H2*S);
  m(.06,0,.17,.055);ctx.beginPath();ctx.arc(.145*S,horizon-.055*S,.045*S,Math.PI,0);ctx.fill();m(.245,0,.035,.17);m(.253,0,.019,.205);
  list.forEach((t,i)=>{if(isNaN(t))return;const x=xOf(t),y=yOf(place(t).alt),on=chosen===i;
    ctx.fillStyle=on?"#fff":"#d2a94f";ctx.beginPath();ctx.arc(x,y,on?6:4,0,7);ctx.fill();
    ctx.font=`${on?"bold ":""}12px system-ui`;ctx.textAlign="center";ctx.fillStyle="#fff";ctx.strokeStyle="#000a";ctx.lineWidth=3;
    const ty=i===0||i===5?y+18:y-11;if(on)return;ctx.strokeText(T().prayers[i],x,ty);ctx.fillText(T().prayers[i],x,ty)});
  /* the sun */
  const sx=xOf(shown),sy=yOf(now.alt),pulse=1+.06*Math.sin(ms/350);
  if(low_){
    ctx.save();ctx.beginPath();ctx.rect(0,0,S,horizon);ctx.clip();ctx.translate(sx,Math.min(sy,horizon));ctx.fillStyle="#ffd97826";
    for(let i=0;i<14;i++){ctx.save();ctx.rotate(i*Math.PI/7+ms/6000);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(S*.6,-S*.035);ctx.lineTo(S*.6,S*.035);ctx.fill();ctx.restore()}
    ctx.restore();
    ctx.strokeStyle="#ffcf8a";ctx.lineWidth=2;for(let i=0;i<9;i++){const y=horizon+8+i*9,half=(S*.13-i*S*.011)*(1+.25*Math.sin(ms/300+i*1.7));ctx.globalAlpha=.75-i*.075;ctx.beginPath();ctx.moveTo(sx-half,y);ctx.lineTo(sx+half,y);ctx.stroke()}ctx.globalAlpha=1;
  }
  if(now.alt>-9){ctx.fillStyle=now.alt<12?"#ffd9c055":"#ffffff66";for(const[cx_,cy,sc,v]of[[.1,.2,1,.012],[.55,.31,.7,.019],[.8,.14,.85,.008]]){const x=((cx_*S+ms*v)%(S*1.3))-S*.15,y=cy*S;ctx.beginPath();for(const[dx,dy,rr]of[[0,0,.045],[.05,-.018,.055],[.11,0,.04],[.055,.008,.06]])ctx.moveTo(x+dx*S*sc+rr*S*sc,y+dy*S*sc),ctx.arc(x+dx*S*sc,y+dy*S*sc,rr*S*sc,0,7);ctx.fill()}}
  if(chosen!==null){ctx.textAlign="center";ctx.fillStyle="#fff";ctx.strokeStyle="#0008";ctx.lineWidth=4;ctx.font="bold 26px system-ui";ctx.strokeText(T().prayers[chosen],S/2,S*.22);ctx.fillText(T().prayers[chosen],S/2,S*.22)}
  const halo=ctx.createRadialGradient(sx,sy,2,sx,sy,S*.12*pulse);halo.addColorStop(0,now.alt>=-1?"#ffd978ee":"#ffb26066");halo.addColorStop(1,"#ffb26000");ctx.fillStyle=halo;ctx.beginPath();ctx.arc(sx,sy,S*.12*pulse,0,7);ctx.fill();
  ctx.fillStyle=now.alt>=-1?"#ffe9a8":"#b98a5a";ctx.beginPath();ctx.arc(sx,sy,S*.032,0,7);ctx.fill();
  /* a standing stick and its shadow */
  const bx=S*.5,by=S*.9,h=S*.12;
  if(now.alt>0){const len=Math.min(S*.42,h/Math.tan(rad(Math.max(now.alt,2)))),side=now.az<180?-1:1;
    ctx.strokeStyle="#0009";ctx.lineWidth=7;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+side*len,by);ctx.stroke()}
  ctx.strokeStyle="#d2a94f";ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx,by-h);ctx.stroke();
  ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="center";
  ctx.fillText(`${fmt(shown)}   ${Math.abs(Math.round(now.alt))}° ${now.alt>=0?w().up:w().down}, ${dirName(now.az)}`,S/2,S*.975);
}
function chipsUpdate(){
  list=dayTimes();const key=lang+city.lat+city.lng+method+list[2];
  if(key!==built){built=key;chips.innerHTML="";
    [...T().prayers,w().now,w().auto].forEach((n,i)=>{const b=el("button",{onclick:()=>{mode=i<6?"one":i===6?"now":"auto";chosen=i<6?i:null;leg=-1;chipsUpdate()}},n,el("b",{textContent:i<6?fmt(list[i]):i===6?"●":"▶"}));chips.append(b)})}
  [...chips.children].forEach((b,i)=>b.classList.toggle("sel",i===(chosen??6)||(i===7&&mode==="auto")));
  const p=place(Date.now());
  why.textContent=chosen===null?`${Math.abs(Math.round(p.alt))}° ${p.alt>=0?w().up:w().down}, ${dirName(p.az)}`:w().why[chosen];
}
/* the sun travels from prayer to prayer and rests on each one, without any tap */
const MOVE=2600,HOLD=2600,still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function tour(ms){
  if(leg<0||ms-legStart>MOVE+HOLD){leg=(leg+1)%6;legStart=ms;chosen=leg;chipsUpdate()}
  const to=list[leg],from=leg?list[leg-1]:list[0]-45*6e4,k=still?1:Math.min(1,(ms-legStart)/MOVE);
  if(!isNaN(to)&&!isNaN(from))shown=from+(to-from)*(k<.5?2*k*k:1-(2-2*k)**2/2);
}
function frame(ms){
  if(today.classList.contains("on")&&!document.hidden&&ms-lastFrame>32){
    lastFrame=ms;
    if(mode==="auto")tour(ms);else{const goal=chosen===null?Date.now():list[chosen];if(!isNaN(goal))shown=Math.abs(goal-shown)<2e4?goal:shown+(goal-shown)*.12}
    draw(ms);
  }
  requestAnimationFrame(frame);
}
chipsUpdate();setInterval(chipsUpdate,1000);requestAnimationFrame(frame);

/* ---- qibla compass ---- */
const dial=$("dial"),svg="http://www.w3.org/2000/svg",node=(n,a)=>{const e=document.createElementNS(svg,n);for(const k in a)e.setAttribute(k,a[k]);return e};
for(let a=0;a<360;a+=10)dial.insertBefore(node("line",{x1:130,y1:14,x2:130,y2:a%90?19:23,stroke:"#d2a94f",transform:`rotate(${a} 130 130)`}),$("needle"));
const needle=$("needle");needle.querySelector("rect").remove();
needle.append(node("rect",{x:118,y:36,width:24,height:24,rx:2,fill:"#000",stroke:"#d2a94f","stroke-width":1.5}),node("rect",{x:118,y:42,width:24,height:4,fill:"#d2a94f"}));
const sunMark=node("g",{});sunMark.append(node("circle",{cx:130,cy:22,r:9,fill:"#ffd978",stroke:"#fff"}));dial.append(sunMark);
const info=el("p",{id:"qInfo"}),check=el("p",{className:"note"}),metal=el("p",{className:"note warn",hidden:true});
dial.after(info,metal,check);
const bearing=()=>{const a=rad(city.lat),k=rad(21.4225),l=rad(39.8262-city.lng);return(deg(Math.atan2(Math.sin(l),Math.cos(a)*Math.tan(k)-Math.sin(a)*Math.cos(l)))+360)%360};
const turn=(to,from)=>((to-from+540)%360)-180;
function sunCheck(){
  const b=bearing(),p=place(Date.now());
  sunMark.style.display=p.alt>0?"":"none";sunMark.setAttribute("transform",`rotate(${p.az} 130 130)`);
  const d=turn(b,p.az);
  check.textContent=p.alt>0?w().sunCheck(Math.round(Math.abs(d)),d>0?w().right:w().left):w().noSun;
}
let smooth=null,offset_=0;
const how=el("p",{className:"muted"}),alignBtn=el("button",{}),undo=el("button",{hidden:true});
check.after(how,el("p",{},alignBtn," ",undo));
function alignWords(){const up=place(Date.now()).alt>0;how.hidden=alignBtn.hidden=!up;how.textContent=offset_?w().aligned:w().how;alignBtn.textContent=w().align;undo.textContent=w().reset;undo.hidden=!offset_}
alignBtn.onclick=()=>{const p=place(Date.now());if(smooth===null||p.alt<=0)return;offset_=turn(p.az,smooth);alignWords()};
undo.onclick=()=>{offset_=0;alignWords()};
alignWords();setInterval(alignWords,5000);document.querySelector("nav").addEventListener("click",()=>setTimeout(alignWords,100));
const turnDial=window.heading;
window.heading=h=>{
  smooth=smooth===null?h:(smooth+turn(h,smooth)*.35+360)%360;
  const seen=(smooth+offset_+360)%360;
  if(turnDial)turnDial(seen);
  if(!$("qibla").classList.contains("on"))return;
  const b=bearing(),d=turn(b,seen);needle.style.transform=`rotate(${b}deg)`;
  info.innerHTML="";info.append(el("strong",{textContent:Math.abs(d)<5?w().facing:`${d>0?w().turnR+" →":"← "+w().turnL} ${Math.round(Math.abs(d))}°`}),`Qibla ${Math.round(b)}°. ${w().you} ${Math.round(seen)}°.`);
};
window.compassField=v=>{metal.hidden=v>20&&v<70;metal.textContent=w().field};
sunCheck();setInterval(sunCheck,5000);
document.querySelector("nav").addEventListener("click",()=>setTimeout(sunCheck,100));
})();
