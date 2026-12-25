"""Turns the KFGQPC Warsh data into assets/quran/warsh.js and stops the build if it looks wrong."""
import json, shutil, sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
rows = json.loads((src / "warsh/data/warshData_v10.json").read_text(encoding="utf-8-sig"))
suras = {}
for r in sorted(rows, key=lambda r: (int(r["sura_no"]), int(r["aya_no"]))):
    ayat = suras.setdefault(int(r["sura_no"]), [])
    assert int(r["aya_no"]) == len(ayat) + 1, f"gap in surah {r['sura_no']}"
    ayat.append(r["aya_text"])
assert len(suras) == 114, len(suras)
assert len(rows) == 6214, f"expected 6214 ayahs in Warsh, got {len(rows)}"
assert len(suras[2]) == 285, len(suras[2])
out.mkdir(parents=True, exist_ok=True)
(out / "warsh.js").write_text("window.WARSH=" + json.dumps(suras, ensure_ascii=False) + ";", encoding="utf-8")
shutil.copy(src / "warsh/font/warsh.10.ttf", out / "warsh.ttf")
