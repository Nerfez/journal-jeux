"""Lit jeux/*/review.md et génère _site/ (aucune dépendance)."""
import json, re, shutil, pathlib

root = pathlib.Path(__file__).parent
out = root / "_site"
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(root / "site", out)
shutil.copytree(root / "jeux", out / "jeux")

games, errors = [], []
for f in sorted(root.glob("jeux/*/review.md")):
    m = re.match(r"---\s*\n(.*?)\n---\s*\n(.*)", f.read_text(encoding="utf-8-sig"), re.S)
    if not m:
        errors.append(f"{f}: en-tête --- manquant"); continue
    g = {"slug": f.parent.name, "review": m[2]}
    key = None
    for line in m[1].splitlines():
        if line.strip().startswith("- ") and key:
            g[key].append(line.strip()[2:].strip())
        elif ":" in line:
            key, val = (x.strip() for x in line.split(":", 1))
            g[key] = val.strip('"') if val else []
    try:
        for k in ("titre", "jaquette", "plateforme", "statut"):
            assert g.get(k), f"champ '{k}' manquant"
        g["note"] = float(g["note"].replace(",", ".")) if g.get("note") else None
        g["heures"] = float(g.get("heures") or 0)
        g["genres"] = [x.strip() for x in g.get("genres", "").split(",") if x.strip()]
        periods = []
        for p in g.get("periodes", []):
            d = re.fullmatch(r"(\d{4}-\d\d-\d\d)\s*>\s*(\d{4}-\d\d-\d\d|en cours)", p)
            assert d, f"période illisible : {p}"
            periods.append({"debut": d[1], "fin": None if d[2] == "en cours" else d[2]})
        g["periodes"] = periods
        assert (f.parent / g["jaquette"]).is_file(), "jaquette introuvable"
        g["screens"] = sorted(s.name for s in (f.parent / "screens").glob("*")
                              if s.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".gif"))
        games.append(g)
    except (AssertionError, ValueError) as e:
        errors.append(f"{f}: {e}")

if errors:
    raise SystemExit("\n".join(errors))
(out / "games.json").write_text(json.dumps(games, ensure_ascii=False), encoding="utf-8")
todo = root / "a-faire.md"
lines = todo.read_text(encoding="utf-8-sig").splitlines() if todo.exists() else []
backlog = [[x.strip() for x in l[2:].split("|")] for l in lines if l.startswith("- ")]
(out / "backlog.json").write_text(json.dumps(backlog, ensure_ascii=False), encoding="utf-8")
print(len(games), "jeux générés")
