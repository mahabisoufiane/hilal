/* Hifd: memorize the Quran ayah by ayah in Warsh. Text: KFGQPC. Audio and timings: mp3quran.net */
(()=>{
const READS={"yassen-jazairi/r1":14,"laayoun-kouchi/r1":16,"rachid-belalia/r1":27,"mahmoud-husary/r3":120,"muhammad-saayed/r1":134,"ahmad-deeban/r7":301,"abdelmoujib-benkirane/r1":10920,"mustapha-gharbi/r1":10926};
const W={en:["Memorize (hifd)","Reciter","Surah","From ayah","To ayah","Repeat each ayah","Repeat the whole part","Pause for me to recite","Text","Shown","First word","Hidden","Start","Stop","I memorized this part","Review today","Nothing to review today.","Done, I reviewed it","Loading the ayah timings…","Could not load this recitation. Check your connection.","Your turn","Ayahs memorized","Added. Come back tomorrow to review it.","Tap a hidden ayah to peek."],
fr:["Mémoriser (hifd)","Récitateur","Sourate","Du verset","Au verset","Répéter chaque verset","Répéter tout le passage","Pause pour réciter","Texte","Affiché","Premier mot","Caché","Démarrer","Arrêter","J'ai mémorisé ce passage","À réviser aujourd'hui","Rien à réviser aujourd'hui.","C'est révisé","Chargement des repères…","Impossible de charger cette récitation. Vérifiez la connexion.","À vous","Versets mémorisés","Ajouté. Revenez demain pour le réviser.","Touchez un verset caché pour l'apercevoir."],
ar:["الحفظ","القارئ","السورة","من الآية","إلى الآية","تكرار كل آية","تكرار المقطع","وقفة للترديد","النص","ظاهر","الكلمة الأولى","مخفي","ابدأ","أوقف","حفظت هذا المقطع","مراجعة اليوم","لا مراجعة اليوم.","تمت المراجعة","جار تحميل التوقيت…","تعذر تحميل التلاوة. تحقق من الاتصال.","دورك","الآيات المحفوظة","أضيف. راجعه غدا.","المس الآية المخفية لرؤيتها."]};
const t=()=>W[lang];
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
document.head.append(el("style",{textContent:`@font-face{font-family:warsh;src:url(quran/warsh.ttf)}
#hifd select{font:inherit;width:100%}#hifd .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#hText{font-family:warsh,serif;font-size:28px;line-height:2.3;direction:rtl;text-align:right;margin:16px 0}
#hText span{border-radius:8px;padding:2px 4px;cursor:pointer}#hText span.on{background:#d2a94f33;box-shadow:0 0 0 1px #d2a94f}
#hText span.hide{color:transparent;background:#ffffff14}
#hBar{position:sticky;bottom:64px;background:#101a3a;padding:10px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap}`}));
const page=el("section",{id:"hifd"});$("quran").parentElement.append(page);
const labels=[],field=(i,control)=>{const s=el("span");labels.push([i,s]);return el("label",{className:"field"},s,control)};
const sel=()=>el("select"),fill=(s,pairs,value)=>{s.innerHTML="";pairs.forEach(([v,n])=>s.add(new Option(n,v)));s.value=value};
const title=el("h2"),who=sel(),sura=sel(),from=sel(),to=sel(),each=sel(),all=sel(),gap=sel(),view=sel();
const text=el("div",{id:"hText",lang:"ar"}),go=el("button"),status=el("span",{className:"muted"}),done=el("button"),tip=el("p",{className:"muted"});
const revTitle=el("h3"),revList=el("div"),count=el("p",{className:"muted"});
const audio=el("audio",{preload:"auto"});
const two=(a,b)=>el("div",{className:"two"},a,b);
page.append(title,revTitle,revList,count,field(1,who),field(2,sura),two(field(3,from),field(4,to)),two(field(5,each),field(6,all)),two(field(7,gap),field(8,view)),tip,text,el("div",{id:"hBar"},go,status),el("p",{},done),audio);
const enter=el("button",{id:"hOpen"});$("quran").prepend(enter);

let times={},run=null,timer=null,loading="";
const ayat=()=>window.WARSH[sura.value];
const path=()=>who.value,read=()=>READS[who.value];
function stop(){run=null;clearInterval(timer);audio.pause();go.textContent=t()[12];status.textContent=""}
function mark(n){text.querySelectorAll("span").forEach(s=>s.classList.toggle("on",+s.dataset.n===n))}
function paint(){
  const a=+from.value,b=+to.value;text.innerHTML="";
  for(let n=a;n<=b;n++){
    const full=ayat()[n-1],mode=view.value,s=el("span");s.dataset.n=n;
    const words=full.split(/\s+/);
    if(mode==="1"){const rest=el("span",{className:"hide",textContent:words.slice(1).join(" ")});rest.dataset.n=n;s.append(words[0]+" ",rest)}
    else{s.textContent=full;if(mode==="2")s.className="hide"}
    s.onclick=()=>{s.classList.remove("hide");s.querySelectorAll(".hide").forEach(x=>x.classList.remove("hide"))};
    text.append(s," ");
  }
}
function ranges(keepFrom,keepTo){
  const max=ayat().length,nums=(a,b)=>Array.from({length:b-a+1},(_,i)=>[a+i,a+i]);
  const a=Math.min(keepFrom||1,max),b=Math.max(a,Math.min(keepTo||Math.min(5,max),max));
  fill(from,nums(1,max),a);fill(to,nums(a,max),b);
}
function change(){stop();paint();put("hifd",JSON.stringify([who.value,sura.value,from.value,to.value,each.value,all.value,gap.value,view.value]))}

/* playing: one surah file, jumping between the ayah timings */
function ayah(n){
  const x=times[n];if(!x)return fail();
  run.n=n;run.waiting=false;mark(n);
  text.querySelector(`span[data-n="${n}"]`)?.scrollIntoView({block:"center",behavior:"smooth"});
  audio.currentTime=x[0]/1000;audio.play().catch(fail);
  status.textContent=`${n} · ${run.r}/${each.value} · ${run.k}/${all.value}`;
}
function fail(){stop();status.textContent=t()[19]}
function step(){
  const a=+from.value,b=+to.value;
  if(run.r<+each.value){run.r++;return ayah(run.n)}
  run.r=1;
  if(run.n<b)return ayah(run.n+1);
  if(run.k<+all.value){run.k++;return ayah(a)}
  stop();
}
function watch(){
  if(!run||run.waiting)return;
  const x=times[run.n];
  if(audio.ended||audio.currentTime>=x[1]/1000){
    audio.pause();run.waiting=true;
    const me=run,wait=gap.value==="1"?(x[1]-x[0])*1.2:250;
    if(gap.value==="1")status.textContent=t()[20];
    setTimeout(()=>{if(run===me)step()},wait);
  }
}
function start(){
  const src=Android.saved(path(),+sura.value)||`https://cdn.mp3quran.net/audio/${path()}/${String(sura.value).padStart(3,"0")}.mp3`;
  run={n:+from.value,r:1,k:1,waiting:true};go.textContent=t()[13];
  const me=run,begin=()=>{if(run!==me)return;timer=setInterval(watch,40);ayah(run.n)};
  if(audio.getAttribute("src")===src&&audio.readyState>0)begin();
  else{audio.src=src;audio.onloadedmetadata=begin;audio.onerror=fail;audio.load()}
}
go.onclick=()=>{
  if(run||loading){loading="";return stop()}
  loading=read()+":"+sura.value;status.textContent=t()[18];Android.timings(read(),+sura.value);
};
window.gotTimings=(r,s,json)=>{
  if(loading!==r+":"+s)return;loading="";
  let list;try{list=JSON.parse(json)}catch(e){return fail()}
  times={};for(const x of list)if(x.ayah>0)times[x.ayah]=[x.start_time,x.end_time];
  for(let n=+from.value;n<=+to.value;n++)if(!times[n])return fail();
  start();
};

/* revision: come back after 1, 3, 7, 14 then every 30 days */
const DAYS=[1,3,7,14,30];
const day=(plus=0)=>{const d=new Date();d.setDate(d.getDate()+plus);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const saved=()=>{try{return JSON.parse(get("hifdDone","[]"))}catch(e){return[]}};
function review(){
  const list=saved(),due=list.filter(x=>x.due<=day());revList.innerHTML="";
  for(const x of due){
    const open=el("button",{textContent:`${SURAHS[x.s-1]} ${x.a}-${x.b}`,onclick:()=>{sura.value=x.s;ranges(x.a,x.b);view.value="1";change()}});
    const ok=el("button",{textContent:t()[17],onclick:()=>{const all2=saved(),y=all2.find(z=>z.s===x.s&&z.a===x.a&&z.b===x.b);y.step=Math.min(y.step+1,DAYS.length-1);y.due=day(DAYS[y.step]);put("hifdDone",JSON.stringify(all2));review()}});
    revList.append(el("p",{},open," ",ok));
  }
  if(!due.length)revList.append(el("p",{className:"muted",textContent:t()[16]}));
  const seen=new Set();list.forEach(x=>{for(let n=x.a;n<=x.b;n++)seen.add(x.s+":"+n)});
  count.textContent=`${t()[21]}: ${seen.size} / 6214`;
}
done.onclick=()=>{
  const list=saved(),s=+sura.value,a=+from.value,b=+to.value;
  if(!list.some(x=>x.s===s&&x.a===a&&x.b===b))list.push({s,a,b,step:0,due:day(1)});
  put("hifdDone",JSON.stringify(list));review();status.textContent=t()[22];
};

function words(){
  const w=t();enter.textContent="📖 "+w[0];title.textContent=w[0];labels.forEach(([i,s])=>s.textContent=w[i]);
  revTitle.textContent=w[15];done.textContent=w[14];go.textContent=run?w[13]:w[12];tip.textContent=w[23];
  fill(gap,[["0","—"],["1","✓"]],gap.value||"1");fill(view,[["0",w[9]],["1",w[10]],["2",w[11]]],view.value||"0");review();
}
const kept=(()=>{try{return JSON.parse(get("hifd","[]"))}catch(e){return[]}})();
fill(who,RECITERS.filter(r=>READS[r[1]]).map(r=>[r[1],r[0]]),kept[0]||"mahmoud-husary/r3");
fill(sura,SURAHS.map((n,i)=>[i+1,(i+1)+". "+n]),kept[1]||"112");
fill(each,[1,3,5,10,20].map(n=>[n,"×"+n]),kept[4]||"3");fill(all,[1,2,3,5,10].map(n=>[n,"×"+n]),kept[5]||"1");
words();gap.value=kept[6]||"1";view.value=kept[7]||"0";ranges(+kept[2],+kept[3]);paint();
who.onchange=change;sura.onchange=()=>{ranges();change()};
from.onchange=()=>{ranges(+from.value,+to.value);change()};to.onchange=each.onchange=all.onchange=gap.onchange=view.onchange=change;
$("lang").addEventListener("change",words);
enter.onclick=()=>{document.querySelectorAll("section").forEach(x=>x.classList.toggle("on",x===page));$("quranPlayer").pause();review();scrollTo(0,0)};
document.querySelector("nav").addEventListener("click",stop);$("gear").addEventListener("click",stop);
})();
