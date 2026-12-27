const app = document.getElementById("app");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const img = (g) =>
  `<img src="jeux/${encodeURIComponent(g.slug)}/${esc(g.jaquette)}" alt="Jaquette de ${esc(g.titre)}">`;
const date = (d) => (d ? d.split("-").reverse().join("/") : "en cours");
const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
let games = [],
  backlog = [],
  annee = "";
const filtres = {
  q: "",
  plateforme: "",
  genre: "",
  an: "",
  statut: "",
  tri: "recent",
};
const note = (g) => (g.note === null ? "pas encore noté" : g.note + "/10");
const coeur = (g) =>
  g.coup_de_coeur === "oui" ? '<span class="tampon">Coup de cœur</span>' : "";
const platine = (g) =>
  norm(g.statut || "") === "platine"
    ? '<svg class="platine" viewBox="0 0 40 40" role="img" aria-label="Platiné"><title>Platiné</title><path d="M20 1l17 9v20l-17 9-17-9V10z" fill="#dce8f5" stroke="#2b4a70" stroke-width="3"/><path d="M20 9l3 8h8l-6.5 5 2.5 8-7-5-7 5 2.5-8L9 17h8z" fill="#2b4a70"/></svg>'
    : "";
const uniques = (l) => [...new Set(l.filter(Boolean))].sort();
const jouesEn = (g) =>
  uniques(
    g.periodes.flatMap((p) => [p.debut.slice(0, 4), (p.fin || "").slice(0, 4)]),
  );
const delaisse = (g) =>
  ["delaisse", "abandonne"].includes(norm(g.statut || ""));
const carte = (g) =>
  `<a class="carte${delaisse(g) ? " delaisse" : ""}" href="#jeu/${encodeURIComponent(g.slug)}"><span class="visuel">${img(g)}${coeur(g)}${platine(g)}</span><b>${esc(g.titre)}</b><br>${note(g)}, ${esc(g.plateforme)}</a>`;

function collection() {
  const enCours = games.filter((g) => g.periodes.some((p) => !p.fin));
  const heures = games.reduce((t, g) => t + g.heures, 0);
  const choix = (cle, titre, valeurs) =>
    `<select data-f="${cle}" aria-label="${titre}"><option value="">${titre}</option>${valeurs.map((v) => `<option ${filtres[cle] === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>`;
  app.innerHTML =
    `<div class="tete"><div class="memoire"><small>Carte mémoire</small><strong>${heures} h</strong>${games.length} sauvegardes</div>` +
    (enCours.length
      ? `<div class="encours"><h2>En ce moment</h2>${enCours.map((g) => `<a href="#jeu/${encodeURIComponent(g.slug)}">${esc(g.titre)} (${esc(g.plateforme)})</a>`).join("<br>")}</div>`
      : "") +
    `</div><input data-f="q" type="search" value="${esc(filtres.q)}" placeholder="Chercher un titre" aria-label="Recherche"><div class="filtres">` +
    choix("plateforme", "Console", uniques(games.map((g) => g.plateforme))) +
    choix("genre", "Genre", uniques(games.flatMap((g) => g.genres))) +
    choix("an", "Année jouée", uniques(games.flatMap(jouesEn))) +
    choix("statut", "Statut", uniques(games.map((g) => g.statut))) +
    `<select data-f="tri" aria-label="Tri">${[
      ["recent", "Plus récents"],
      ["note", "Mieux notés"],
      ["titre", "Titre A à Z"],
      ["heures", "Plus longs"],
      ["coeur", "Coups de cœur d’abord"],
    ]
      .map(
        ([v, t]) =>
          `<option value="${v}" ${filtres.tri === v ? "selected" : ""}>${t}</option>`,
      )
      .join("")}</select></div><div class="grille" id="liste"></div>`;
  const tris = {
    note: (a, b) => (b.note ?? -1) - (a.note ?? -1),
    titre: (a, b) => a.titre.localeCompare(b.titre),
    heures: (a, b) => b.heures - a.heures,
    coeur: (a, b) => !!coeur(b) - !!coeur(a),
  };
  const afficher = () => {
    const l = games.filter(
      (g) =>
        norm(g.titre).includes(norm(filtres.q)) &&
        (!filtres.plateforme || g.plateforme === filtres.plateforme) &&
        (!filtres.genre || g.genres.includes(filtres.genre)) &&
        (!filtres.an || jouesEn(g).includes(filtres.an)) &&
        (!filtres.statut || g.statut === filtres.statut),
    );
    if (tris[filtres.tri]) l.sort(tris[filtres.tri]);
    document.getElementById("liste").innerHTML =
      l.map(carte).join("") || "Aucun jeu ne correspond à ces filtres.";
  };
  app.querySelectorAll("[data-f]").forEach(
    (e) =>
      (e.oninput = () => {
        filtres[e.dataset.f] = e.value;
        afficher();
      }),
  );
  afficher();
}
function aFaire() {
  app.innerHTML =
    '<div class="boite"><h2>À faire</h2>' +
    (backlog
      .map(
        ([t, p, n]) =>
          `<p><b>${esc(t)}</b>${p ? " (" + esc(p) + ")" : ""}${n ? "<br>" + esc(n) : ""}</p>`,
      )
      .join("") || "La liste est vide.") +
    "</div>";
}
function fiche(g) {
  const infos = [
    ["Plateforme", g.plateforme],
    ["Statut", g.statut],
    ["Genres", g.genres.join(", ")],
    ["Temps de jeu", g.heures && g.heures + " h"],
    ["Développeur", g.developpeur],
    ["Année de sortie", g.sortie],
    ["Difficulté", g.difficulte],
    ["Moment marquant", g.moment],
    ["Musique favorite", g.musique],
    ["À refaire", g.a_refaire],
    [
      "Périodes",
      g.periodes.map((p) => date(p.debut) + " au " + date(p.fin)).join(", "),
    ],
  ];
  app.innerHTML =
    `<div class="boite fiche"><div><span class="visuel">${img(g)}${coeur(g)}${platine(g)}</span><div class="note">${note(g)}</div></div><div><h2>${esc(g.titre)}</h2>` +
    infos
      .filter((i) => i[1] && i[1].length !== 0)
      .map(([k, v]) => `<b>${k} :</b> ${esc(v)}<br>`)
      .join("") +
    `${marked.parse(g.review)}</div></div>` +
    carrousel(g);
  const piste = document.getElementById("piste");
  if (!piste) return;
  app.querySelectorAll("[data-sens]").forEach(
    (b) =>
      (b.onclick = () =>
        piste.scrollBy({
          left: b.dataset.sens * piste.clientWidth,
          behavior: "smooth",
        })),
  );
}
function carrousel(g) {
  if (!g.screens.length) return "";
  const images = g.screens
    .map((nom, i) => {
      const url = `jeux/${encodeURIComponent(g.slug)}/screens/${encodeURIComponent(nom)}`;
      return `<a href="${url}" target="_blank"><img src="${url}" loading="lazy" alt="Capture ${i + 1} de ${esc(g.titre)}"></a>`;
    })
    .join("");
  const boutons =
    g.screens.length > 1
      ? '<button data-sens="-1">Précédente</button> <button data-sens="1">Suivante</button>'
      : "";
  return `<div class="boite"><h3>Captures de l’aventure</h3><div class="piste" id="piste">${images}</div>${boutons}</div>`;
}
function compter(valeurs) {
  const c = {};
  valeurs.forEach((v) => (c[v] = (c[v] || 0) + 1));
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
function barres(titre, lignes) {
  const max = Math.max(1, ...lignes.map((l) => l[1]));
  return (
    `<div class="boite"><h3>${titre}</h3>` +
    lignes
      .map(
        ([k, n]) =>
          `<div class="barre"><span>${esc(k)}</span><i style="width:${(n / max) * 100}%"></i><span>${n}</span></div>`,
      )
      .join("") +
    "</div>"
  );
}
function stats() {
  const fins = (g) =>
    g.periodes.filter((p) => p.fin && p.fin.startsWith(annee));
  const l = annee ? games.filter((g) => fins(g).length) : games;
  const annees = [
    ...new Set(
      games.flatMap((g) =>
        g.periodes.filter((p) => p.fin).map((p) => p.fin.slice(0, 4)),
      ),
    ),
  ]
    .sort()
    .reverse();
  const mois = [
    "janv.",
    "févr.",
    "mars",
    "avr.",
    "mai",
    "juin",
    "juil.",
    "août",
    "sept.",
    "oct.",
    "nov.",
    "déc.",
  ];
  const parMois = mois.map((m, i) => [
    m,
    l.flatMap(fins).filter((p) => +p.fin.slice(5, 7) === i + 1).length,
  ]);
  const notes = l.filter((g) => g.note !== null);
  const moy = notes.length
    ? (notes.reduce((a, g) => a + g.note, 0) / notes.length).toFixed(1)
    : "–";
  app.innerHTML =
    `<p><select id="annee" aria-label="Année"><option value="">Depuis toujours</option>${annees.map((a) => `<option ${a === annee ? "selected" : ""}>${a}</option>`).join("")}</select></p>
  <div class="boite"><b>${l.length}</b> jeux, note moyenne <b>${moy}</b>/10, <b>${l.reduce((a, g) => a + g.heures, 0)}</b> h cumulées sur ces jeux</div>` +
    (annee ? [annee] : uniques(games.flatMap(jouesEn)).reverse())
      .map(frise)
      .join("") +
    barres("Parties terminées par mois", parMois) +
    barres("Genres", compter(l.flatMap((g) => g.genres))) +
    barres("Plateformes", compter(l.map((g) => g.plateforme))) +
    `<div class="boite"><h3>Les mieux notés</h3>${[...notes]
      .sort((a, b) => b.note - a.note)
      .slice(0, 3)
      .map((g) => `${esc(g.titre)} (${g.note}/10)`)
      .join("<br>")}</div>`;
  document.getElementById("annee").onchange = (e) => {
    annee = e.target.value;
    stats();
  };
}
function frise(an) {
  const debutAn = Date.parse(an + "-01-01"),
    duree = Date.parse(+an + 1 + "-01-01") - debutAn;
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const lignes = games
    .map((g) => {
      const blocs = g.periodes
        .map((p) => {
          const d = Math.max(0, (Date.parse(p.debut) - debutAn) / duree);
          const f = Math.min(
            1,
            (Date.parse(p.fin || aujourdhui) + 864e5 - debutAn) / duree,
          );
          return f > d
            ? `<i style="left:${d * 100}%;width:${(f - d) * 100}%" title="${date(p.debut)} au ${date(p.fin)}"></i>`
            : "";
        })
        .join("");
      return (
        blocs &&
        `<a class="ligne" href="#jeu/${encodeURIComponent(g.slug)}"><span>${esc(g.titre)}</span><span class="axe">${blocs}</span></a>`
      );
    })
    .join("");
  return (
    lignes &&
    `<div class="boite"><h3>Frise ${an}</h3><div class="ligne"><span></span><span class="mois">${[..."JFMAMJJASOND"].map((m) => `<b>${m}</b>`).join("")}</span></div>${lignes}</div>`
  );
}
let anneeBilan = "";
function bilan() {
  const annees = uniques(
    games.flatMap((g) => g.periodes.map((p) => (p.fin || "").slice(0, 4))),
  ).reverse();
  if (!annees.length)
    return (app.innerHTML =
      '<div class="boite">Aucun jeu terminé pour le moment.</div>');
  const an = anneeBilan || annees[0];
  const l = games.filter((g) => g.periodes.some((p) => p.fin?.startsWith(an)));
  const meilleur = l
    .filter((g) => g.note !== null)
    .sort((a, b) => b.note - a.note || !!coeur(b) - !!coeur(a))[0];
  const long = l.filter((g) => g.heures).sort((a, b) => b.heures - a.heures)[0];
  const genre = compter(l.flatMap((g) => g.genres))[0],
    console_ = compter(l.map((g) => g.plateforme))[0];
  const bloc = (titre, valeur) =>
    `<div class="boite"><small>${titre}</small><h2>${esc(valeur)}</h2></div>`;
  app.innerHTML =
    `<p><select id="an" aria-label="Année du bilan">${annees.map((a) => `<option ${a === an ? "selected" : ""}>${a}</option>`).join("")}</select></p>
  <div class="mission"><small>Mission ${an}</small><strong>Terminée</strong>${l.length} jeu(x) au compteur</div>` +
    (meilleur
      ? `<div class="boite fiche"><div>${carte(meilleur)}</div><div><h2>Jeu de l’année</h2><div class="note">${note(meilleur)}</div></div></div>`
      : "") +
    '<div class="grille">' +
    (long
      ? bloc("Plus longue aventure", `${long.titre}, ${long.heures} h`)
      : "") +
    (genre ? bloc("Genre dominant", genre[0]) : "") +
    bloc("Console favorite", console_[0]) +
    bloc(
      `Platines en ${an}`,
      l.filter(
        (g) =>
          platine(g) &&
          g.periodes
            .map((p) => p.fin || "")
            .sort()
            .at(-1)
            .startsWith(an),
      ).length,
    ) +
    bloc("Platines au total", games.filter(platine).length) +
    "</div>";
  document.getElementById("an").onchange = (e) => {
    anneeBilan = e.target.value;
    bilan();
  };
}
const tags = (g) =>
  [g.tags || []]
    .flat()
    .join(",")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const [nom, rang] = t.split(":");
      return { nom: nom.trim(), rang: +rang || Infinity };
    });
const titre = (nom) => (nom[0].toUpperCase() + nom.slice(1)).replace(/-/g, " ");
const rangDe = (g, nom) => tags(g).find((t) => t.nom === nom).rang;
const contenu = (nom) =>
  games
    .filter((g) => tags(g).some((t) => t.nom === nom))
    .sort(
      (a, b) =>
        rangDe(a, nom) - rangDe(b, nom) || 0 || (b.note ?? -1) - (a.note ?? -1),
    );
const nomsListes = () =>
  uniques(games.flatMap((g) => tags(g).map((t) => t.nom)));
function listes() {
  app.innerHTML =
    nomsListes()
      .map(
        (n) =>
          `<div class="boite"><h2><a href="#liste/${encodeURIComponent(n)}">${esc(titre(n))}</a></h2><small>${contenu(n).length} jeu(x)</small></div>`,
      )
      .join("") || '<div class="boite">Aucune playlist pour le moment.</div>';
}
function liste(nom) {
  app.innerHTML =
    `<div class="boite"><h2>${esc(titre(nom))}</h2></div><div class="grille">` +
    contenu(nom)
      .map((g, i) => `<div><div class="rang">#${i + 1}</div>${carte(g)}</div>`)
      .join("") +
    "</div>";
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const g = games.find((x) => h === "jeu/" + x.slug);
  const p = nomsListes().find((n) => h === "liste/" + n);
  g
    ? fiche(g)
    : p
      ? liste(p)
      : h === "playlists"
        ? listes()
        : h === "stats"
          ? stats()
          : h === "afaire"
            ? aFaire()
            : h === "bilan"
              ? bilan()
              : collection();
  app.classList.remove("entree");
  void app.offsetWidth;
  app.classList.add("entree");
  scrollTo(0, 0);
}
const racine = document.documentElement;
try {
  racine.className = localStorage.theme || "";
} catch {}
document.getElementById("theme").onclick = () => {
  racine.classList.toggle("nuit");
  try {
    localStorage.theme = racine.className;
  } catch {}
};
Promise.all(
  ["games.json", "backlog.json"].map((u) => fetch(u).then((r) => r.json())),
)
  .then(([d, b]) => {
    backlog = b;
    const dernier = (g) =>
      g.periodes
        .map((p) => p.debut)
        .sort()
        .at(-1) || "";
    games = d.sort((a, b) => dernier(b).localeCompare(dernier(a)));
    addEventListener("hashchange", route);
    route();
  })
  .catch(() => (app.textContent = "Impossible de charger les jeux."));
