const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const img = g => `<img src="jeux/${encodeURIComponent(g.slug)}/${esc(g.jaquette)}" alt="Jaquette de ${esc(g.titre)}">`;
const date = d => d ? d.split('-').reverse().join('/') : 'en cours';
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let games = [], annee = '';

function collection() {
  app.innerHTML = `<input id="q" type="search" placeholder="Chercher un titre, un genre, une console" aria-label="Recherche"><div class="grille" id="liste"></div>`;
  const q = document.getElementById('q');
  const afficher = () => {
    const l = games.filter(g => norm([g.titre, g.plateforme, ...g.genres].join(' ')).includes(norm(q.value)));
    document.getElementById('liste').innerHTML = l.map(g =>
      `<a class="carte" href="#jeu/${encodeURIComponent(g.slug)}">${img(g)}<b>${esc(g.titre)}</b><br>${g.note}/10, ${esc(g.plateforme)}</a>`).join('') || 'Aucun jeu trouvé.';
  };
  q.oninput = afficher; afficher();
}
function fiche(g) {
  const infos = [['Plateforme', g.plateforme], ['Statut', g.statut], ['Genres', g.genres.join(', ')],
    ['Temps de jeu', g.heures && g.heures + ' h'], ['Développeur', g.developpeur], ['Année de sortie', g.sortie],
    ['Difficulté', g.difficulte], ['Moment marquant', g.moment], ['Musique favorite', g.musique], ['À refaire', g.a_refaire],
    ['Périodes', g.periodes.map(p => date(p.debut) + ' au ' + date(p.fin)).join(', ')]];
  app.innerHTML = `<div class="boite fiche"><div>${img(g)}<div class="note">${g.note}/10</div></div><div><h2>${esc(g.titre)}</h2>` +
    infos.filter(i => i[1] && i[1].length !== 0).map(([k, v]) => `<b>${k} :</b> ${esc(v)}<br>`).join('') +
    `${marked.parse(g.review)}</div></div>` + carrousel(g);
  const piste = document.getElementById('piste');
  if (!piste) return;
  app.querySelectorAll('[data-sens]').forEach(b =>
    b.onclick = () => piste.scrollBy({ left: b.dataset.sens * piste.clientWidth, behavior: 'smooth' }));
}
function carrousel(g) {
  if (!g.screens.length) return '';
  const images = g.screens.map((nom, i) => {
    const url = `jeux/${encodeURIComponent(g.slug)}/screens/${encodeURIComponent(nom)}`;
    return `<a href="${url}" target="_blank"><img src="${url}" loading="lazy" alt="Capture ${i + 1} de ${esc(g.titre)}"></a>`;
  }).join('');
  const boutons = g.screens.length > 1 ? '<button data-sens="-1">Précédente</button> <button data-sens="1">Suivante</button>' : '';
  return `<div class="boite"><h3>Captures de l’aventure</h3><div class="piste" id="piste">${images}</div>${boutons}</div>`;
}
function compter(valeurs) {
  const c = {};
  valeurs.forEach(v => c[v] = (c[v] || 0) + 1);
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
function barres(titre, lignes) {
  const max = Math.max(1, ...lignes.map(l => l[1]));
  return `<div class="boite"><h3>${titre}</h3>` + lignes.map(([k, n]) =>
    `<div class="barre"><span>${esc(k)}</span><i style="width:${n / max * 100}%"></i><span>${n}</span></div>`).join('') + '</div>';
}
function stats() {
  const fins = g => g.periodes.filter(p => p.fin && p.fin.startsWith(annee));
  const l = annee ? games.filter(g => fins(g).length) : games;
  const annees = [...new Set(games.flatMap(g => g.periodes.filter(p => p.fin).map(p => p.fin.slice(0, 4))))].sort().reverse();
  const mois = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  const parMois = mois.map((m, i) => [m, l.flatMap(fins).filter(p => +p.fin.slice(5, 7) === i + 1).length]);
  const moy = l.length ? (l.reduce((a, g) => a + g.note, 0) / l.length).toFixed(1) : '–';
  app.innerHTML = `<p><select id="annee" aria-label="Année"><option value="">Depuis toujours</option>${annees.map(a => `<option ${a === annee ? 'selected' : ''}>${a}</option>`).join('')}</select></p>
  <div class="boite"><b>${l.length}</b> jeux, note moyenne <b>${moy}</b>/10, <b>${l.reduce((a, g) => a + g.heures, 0)}</b> h cumulées sur ces jeux</div>` +
    barres('Parties terminées par mois', parMois) +
    barres('Genres', compter(l.flatMap(g => g.genres))) +
    barres('Plateformes', compter(l.map(g => g.plateforme))) +
    `<div class="boite"><h3>Les mieux notés</h3>${[...l].sort((a, b) => b.note - a.note).slice(0, 3).map(g => `${esc(g.titre)} (${g.note}/10)`).join('<br>')}</div>`;
  document.getElementById('annee').onchange = e => { annee = e.target.value; stats(); };
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const g = games.find(x => h === 'jeu/' + x.slug);
  g ? fiche(g) : h === 'stats' ? stats() : collection();
  scrollTo(0, 0);
}
const racine = document.documentElement;
try { racine.className = localStorage.theme || ''; } catch {}
document.getElementById('theme').onclick = () => {
  racine.classList.toggle('nuit');
  try { localStorage.theme = racine.className; } catch {}
};
fetch('games.json').then(r => r.json()).then(d => {
  const dernier = g => g.periodes.map(p => p.debut).sort().at(-1) || '';
  games = d.sort((a, b) => dernier(b).localeCompare(dernier(a)));
  addEventListener('hashchange', route); route();
}).catch(() => app.textContent = 'Impossible de charger les jeux.');
