// Checks the recitation matcher against the real Warsh text, using everyday spelling as the "heard" words.
const fs = require('fs');
global.window = {};
eval(fs.readFileSync('app/src/main/assets/quran/warsh.js', 'utf8'));
const M = require('../app/src/main/assets/match.js');
const Q = window.WARSH;
console.log('code points:', [...new Set(Object.values(Q).flat().join(''))].map(c => c.codePointAt(0).toString(16)).sort().join(' '));
const cases = [
  [1, 1, 7, 'الحمد لله رب العالمين الرحمن الرحيم ملك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين'],
  [112, 1, 4, 'قل هو الله أحد الله الصمد لم يلد ولم يولد ولم يكن له كفؤا أحد'],
  [114, 1, 6, 'قل أعوذ برب الناس ملك الناس إله الناس من شر الوسواس الخناس الذي يوسوس في صدور الناس من الجنة والناس'],
  [2, 2, 2, 'الذين يؤمنون بالغيب ويقيمون الصلاة ومما رزقناهم ينفقون'],
];
let failed = false;
for (const [s, a, b, said] of cases) {
  // surah 2 ayah numbering: Warsh counts الم with what follows, so ayah 2 is the one about the unseen
  const g = M.feed(M.make(Q[s].slice(a - 1, b).map((t, i) => [a + i, t])), said);
  const bad = g.words.filter(w => w.state !== 'ok');
  console.log(s, `${g.words.length - bad.length}/${g.words.length}`, bad.map(w => `${w.key}<${M.key(w.heard)}:${w.state}`).join(' '));
  if (bad.length) failed = true;
}
// a changed word must be reported
const g = M.feed(M.make(Q[112].map((t, i) => [i + 1, t])), 'قل هو الرحمن أحد الله الصمد لم يلد ولم يولد ولم يكن له كفؤا أحد');
if (!g.words.some(w => w.state === 'wrong' || w.state === 'missed')) { console.log('mistake not detected'); failed = true; }
process.exit(failed ? 1 : 0);
