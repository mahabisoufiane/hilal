/* Compares what was heard with the ayahs, word by word. It checks words, not tajweed. */
(root=>{
function key(word){
  return word.replace(/[\u06A2\u06A1]/g,"ف").replace(/[\u06A7\u066F]/g,"ق").replace(/\u06BA/g,"ن").replace(/[\u06CC\u06D2\u06D0]/g,"ي").replace(/\u06A9/g,"ك")
    .replace(/[أإآٱٲٳ\u0672\u0673\u0675]/g,"ا").replace(/ؤ/g,"و").replace(/[ئى]/g,"ي").replace(/ة/g,"ه")
    .replace(/[^\u0622-\u063A\u0641-\u064A]/g,"").replace(/ا/g,"");
}
function distance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const t=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}
  return row[b.length];
}
const same=(a,b)=>a===b||(Math.max(a.length,b.length)>=4&&distance(a,b)<=1);
/* ayat: [[number, text], ...]. Ornaments such as the ayah number have no letters. */
function make(ayat){
  const words=[];
  for(const[n,text]of ayat)for(const w of text.split(/\s+/)){const k=key(w);if(/[\u0621-\u064A\u066E-\u06D3]/.test(w)&&k)words.push({n,text:w,key:k,state:"todo",heard:""})}
  return{words,i:0};
}
function feed(g,heard){
  const h=heard.split(/\s+/).filter(Boolean).map(t=>({t,k:key(t)})).filter(x=>x.k),W=g.words;
  for(let j=0;j<h.length&&g.i<W.length;j++){
    const x=W[g.i],ok=()=>{x.state=x.state==="wrong"?"fixed":"ok";g.i++};
    if(same(h[j].k,x.key)){ok();continue}
    /* one written word heard as two, or two written words heard as one */
    if(h[j+1]&&same(h[j].k+h[j+1].k,x.key)){ok();j++;continue}
    if(W[g.i+1]&&same(h[j].k,x.key+W[g.i+1].key)){ok();W[g.i].state="ok";g.i++;continue}
    let skip=0;
    for(let s=1;s<=3&&W[g.i+s];s++)if(h[j].k===W[g.i+s].key&&(s===1||(h[j+1]&&W[g.i+s+1]&&same(h[j+1].k,W[g.i+s+1].key)))){skip=s;break}
    if(skip){for(let s=0;s<skip;s++){const m=W[g.i+s];if(m.state!=="wrong")m.state="missed"}W[g.i+skip].state="ok";g.i+=skip+1;continue}
    if(W.slice(Math.max(0,g.i-6),g.i).some(p=>same(p.key,h[j].k)))continue;
    x.state="wrong";x.heard=h[j].t;
  }
  return g;
}
const clone=g=>({i:g.i,words:g.words.map(w=>({...w}))});
/* the recognizer offers several readings; keep the one that fits best */
function best(g,options){
  const score=o=>{const c=feed(clone(g),o);return c.words.filter(w=>w.state==="ok"||w.state==="fixed").length*10-c.words.filter(w=>w.state==="wrong"||w.state==="missed").length};
  return options.reduce((a,b)=>score(b)>score(a)?b:a,options[0]||"");
}
const api={key,make,feed,best};
if(typeof module!=="undefined")module.exports=api;else root.Match=api;
})(this);
