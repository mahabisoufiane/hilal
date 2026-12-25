/* Recite and check: the ayahs stay empty until each word is heard */
(()=>{
if(!window.Android||!$("hifd"))return;
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const W={en:["Recite and check","Stop checking","Listening… recite now","Heard","you said","Correct","to review","All correct, masha'Allah","Back to the text","The microphone or speech service is not available. Allow the microphone and check your internet connection.","Beta: it checks words only, not tajweed or vowels, and can be wrong. Your phone's speech service (often Google) processes your voice. Confirm with a teacher."],
fr:["Réciter et vérifier","Arrêter la vérification","J'écoute… récitez","Entendu","vous avez dit","Justes","à revoir","Tout est juste, masha'Allah","Revenir au texte","Micro ou service vocal indisponible. Autorisez le micro et vérifiez la connexion.","Bêta : vérifie les mots seulement, pas le tajwid ni les voyelles, et peut se tromper. Le service vocal du téléphone (souvent Google) traite votre voix. Confirmez avec un enseignant."],
ar:["استظهر وصحح","أوقف التصحيح","أستمع… اقرأ الآن","سمعت","قلت","صحيح","للمراجعة","كله صحيح، ما شاء الله","العودة إلى النص","الميكروفون أو خدمة الصوت غير متاحة. اسمح بالميكروفون وتحقق من الاتصال.","تجريبي: يتحقق من الكلمات فقط لا التجويد ولا الحركات، وقد يخطئ. خدمة الصوت في الهاتف (غالبا Google) تعالج صوتك. تأكد مع شيخ."]};
const w=()=>W[lang];
document.head.append(el("style",{textContent:`
#rec{width:100%;padding:14px;border-color:var(--brass);margin-top:10px}#rec.live{background:var(--rose);color:#fff;animation:mic 1.2s ease-in-out infinite}
@keyframes mic{50%{box-shadow:0 0 0 10px #d9738a33}}
#rText{font-family:warsh,serif;font-size:28px;line-height:2.4;direction:rtl;text-align:right;margin:14px 0}
#rText span{display:inline-block;margin:0 3px;padding:0 4px;border-radius:8px}
#rText .todo,#rText .next{color:transparent;border-bottom:2px solid #d2a94f66}#rText .next{border-bottom-color:var(--brass);background:#d2a94f2a}
#rText .ok{color:#7fe0b4;animation:pop .35s}#rText .fixed{color:#f0c46a}#rText .wrong,#rText .missed{color:#ff8b9c;background:#d9738a26;animation:shake .4s}
#rText b{font-weight:400;color:var(--brass)}
@keyframes shake{25%{transform:translateX(5px)}75%{transform:translateX(-5px)}}`}));
const btn=el("button",{id:"rec"}),live=el("p",{className:"muted",ariaLive:"polite"}),box=el("div",{id:"rText",lang:"ar",hidden:true}),result=el("div"),note=el("p",{className:"muted"});
const text=$("hText");text.before(btn,note,live);text.after(box,result);
let g=null,on=false;
const sels=()=>$("hifd").querySelectorAll("select");
function paint(){
  box.innerHTML="";let ayah=null;
  g.words.forEach((x,i)=>{
    if(ayah!==null&&x.n!==ayah)box.append(el("b",{textContent:"﴿"+ayah.toLocaleString("ar-EG")+"﴾ "}));ayah=x.n;
    box.append(el("span",{textContent:x.text,className:x.state==="todo"&&i===g.i&&on?"next":x.state})," ");
  });
  if(ayah!==null)box.append(el("b",{textContent:"﴿"+ayah.toLocaleString("ar-EG")+"﴾"}));
  const bad=g.words.filter(x=>x.state==="wrong"||x.state==="missed"||x.state==="fixed"),good=g.words.filter(x=>x.state==="ok").length;
  result.innerHTML="";
  result.append(el("p",{className:"note",textContent:g.i===g.words.length&&!bad.length?w()[7]:`${w()[5]}: ${good} / ${g.words.length}. ${bad.length} ${w()[6]}.`}));
  for(const x of bad)result.append(el("p",{},`${x.n}: `,el("bdi",{textContent:x.text}),x.heard?` (${w()[4]}: `:"",el("bdi",{textContent:x.heard}),x.heard?")":""));
  box.querySelector(".next")?.scrollIntoView({block:"center",behavior:"smooth"});
}
function words(){btn.textContent="🎙 "+(on?w()[1]:w()[0]);note.textContent=w()[10]}
function stop(){if(!on)return;on=false;btn.classList.remove("live");Android.stopListening();live.textContent="";words();if(g)paint()}
function close(){stop();g=null;box.hidden=true;result.innerHTML="";text.hidden=false;live.textContent=""}
function start(){
  const s=sels(),sura=s[1].value,a=+s[2].value,b=+s[3].value,ayat=[];
  for(let n=a;n<=b;n++)ayat.push([n,window.WARSH[sura][n-1]]);
  const go=$("hBar").querySelector("button");if(go.textContent!==""&&document.querySelector("#hifd audio").paused===false)go.click();
  document.querySelector("#hifd audio").pause();
  g=Match.make(ayat);on=true;text.hidden=true;box.hidden=false;btn.classList.add("live");words();paint();live.textContent=w()[2];Android.listen();
}
btn.onclick=()=>on?stop():start();
window.heard=(json,final)=>{
  if(!on)return;let options;try{options=JSON.parse(json)}catch(e){return}
  if(!options.length)return;
  live.textContent=w()[3]+": "+options[0];
  if(!final)return;
  Match.feed(g,Match.best(g,options));paint();
  if(g.i===g.words.length)stop();
};
window.listenFailed=()=>{stop();live.textContent=w()[9]};
sels().forEach(s=>s.addEventListener("change",close));
document.querySelector("nav").addEventListener("click",close);$("gear").addEventListener("click",close);
$("lang").addEventListener("change",words);words();
})();
