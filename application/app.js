import { vide, fusionner, pareil } from './fusion.js';
import { synchroniser } from './synchro.js';
import { programmer, prochaines, occurrence } from './rappels.js';

const lire = (c, d) => { try { return JSON.parse(localStorage.getItem(c)) ?? d; } catch { return d; } };
let data = lire('org-data', vide());
let cfg = lire('org-cfg', { depot: '', jeton: '' });
let vue = 'jour', minuterie, enCours = false, aRefaire = false;
const $ = s => document.querySelector(s);
const COULEURS = ['#ffe873', '#ffc1cc', '#bde6a8', '#b5dcf7', '#ffd0a0'];

// Création d'éléments sans innerHTML : le texte saisi n'est jamais interprété.
function el(balise, props = {}, ...enfants) {
  const e = Object.assign(document.createElement(balise), props);
  e.append(...enfants.filter(x => x !== null && x !== false));
  return e;
}
const tous = type => Object.values(data.elements).filter(e => e.type === type && !e.supprime);
function garder() { localStorage.setItem('org-data', JSON.stringify(data)); }
function enregistrer(x) {
  x.maj = Math.max(Date.now(), (data.elements[x.id]?.maj || 0) + 1);
  data.elements[x.id] = x;
  apresModif();
}
function apresModif() {
  garder(); afficher();
  clearTimeout(minuterie); minuterie = setTimeout(sync, 1500);
}

async function sync() {
  if (!cfg.depot || !cfg.jeton) { $('#etat').textContent = 'Non relié'; return; }
  if (enCours) { aRefaire = true; return; }
  enCours = true; $('#etat').textContent = 'Synchro…';
  try {
    const recu = await synchroniser(cfg, () => data);
    const fusion = fusionner(data, recu);
    const change = !pareil(fusion, data);
    data = fusion; garder();
    if (!data.reglages.sujet) {
      const alea = crypto.getRandomValues(new Uint8Array(18));
      data.reglages = { ...data.reglages, maj: Date.now(), fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone,
        sujet: 'org-' + Array.from(alea, o => o.toString(16).padStart(2, '0')).join('') };
      garder(); aRefaire = true;
    }
    if (change && !$('#fiche').open && !$('#vue').contains(document.activeElement)) afficher();
    let texte = 'À jour ✓';
    try { await programmer(data, location.href); }
    catch (e) { console.warn(e); texte = 'Synchro ✓, alertes en attente'; }
    $('#etat').textContent = texte;
  } catch (e) {
    $('#etat').textContent = navigator.onLine ? 'Erreur synchro' : 'Hors ligne';
    $('#etat').title = e.message;
  } finally {
    enCours = false;
    if (aRefaire) { aRefaire = false; setTimeout(sync, 500); }
  }
}

const dateLisible = d => d.toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const REPETE = { non: 'Une fois', jour: 'Tous les jours', ouvres: 'Du lundi au vendredi', semaine: 'Toutes les semaines', mois: 'Tous les mois' };
const echeance = r => (!r.repete || r.repete === 'non') ? new Date(r.quand)
  : prochaines(r, Date.now(), Date.now() + 40 * 864e5)[0] || new Date(r.quand);

function carteRappel(r) {
  const d = echeance(r), unique = !r.repete || r.repete === 'non';
  const retard = unique && !r.fait && d < Date.now();
  const coche = el('input', { type: 'checkbox', checked: !!r.fait, title: unique ? 'Fait' : 'Arrêter la répétition',
    onchange: () => enregistrer({ ...r, fait: coche.checked }) });
  return el('div', { className: `carte${retard ? ' retard' : ''}${r.urgent ? ' urgent' : ''}${r.fait ? ' fait' : ''}` }, coche,
    el('div', { className: 'corps', onclick: () => ouvrir('rappel', r) },
      el('strong', { textContent: r.titre }),
      el('small', { textContent: dateLisible(d) + (unique ? '' : ' · ' + REPETE[r.repete]) + (retard ? ' · en retard' : '') })));
}

function carteListe(l) {
  const lignes = l.lignes || [];
  const saisie = el('input', { placeholder: 'Ajouter une ligne, puis Entrée', enterKeyHint: 'done' });
  saisie.onkeydown = e => {
    if (e.key !== 'Enter' || !saisie.value.trim()) return;
    const texte = saisie.value.trim(); saisie.blur();
    enregistrer({ ...l, lignes: [...(data.elements[l.id].lignes || []), { t: texte, ok: false }] });
  };
  return el('div', { className: 'carte' }, el('div', { className: 'corps' },
    el('strong', { textContent: l.titre, onclick: () => ouvrir('liste', l) }),
    el('small', { textContent: `${lignes.filter(x => x.ok).length}/${lignes.length} fait(s)` }),
    ...lignes.map((x, i) => {
      const c = el('input', { type: 'checkbox', checked: x.ok,
        onchange: () => enregistrer({ ...l, lignes: lignes.map((y, j) => j === i ? { ...y, ok: c.checked } : y) }) });
      return el('label', { className: 'ligne' }, c, el('span', { className: x.ok ? 'coche' : '', textContent: x.t }));
    }), saisie));
}

const postit = p => el('div', { className: 'postit', textContent: p.titre, onclick: () => ouvrir('postit', p),
  style: `background:${p.couleur || COULEURS[0]}` });

function reglages() {
  const depot = el('input', { value: cfg.depot, placeholder: 'ton-pseudo/organiseur-donnees', autocapitalize: 'off' });
  const jeton = el('input', { value: cfg.jeton, type: 'password', autocomplete: 'off' });
  const discret = el('input', { type: 'checkbox', checked: !!data.reglages.discret,
    onchange: () => { data.reglages = { ...data.reglages, discret: discret.checked, maj: Date.now() }; apresModif(); } });
  const sujet = data.reglages.sujet;
  return [
    el('h2', { textContent: 'Synchronisation GitHub' }),
    el('label', {}, 'Dépôt privé des données', depot),
    el('label', {}, "Clé d'accès GitHub", jeton),
    el('button', { className: 'principal', textContent: 'Relier', onclick: async () => {
      cfg = { depot: depot.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, ''), jeton: jeton.value.trim() };
      localStorage.setItem('org-cfg', JSON.stringify(cfg));
      await sync(); setTimeout(() => { afficher(); if ($('#etat').textContent === 'Erreur synchro') alert($('#etat').title); }, 1500);
    } }),
    el('h2', { textContent: 'Alertes' }),
    el('p', { textContent: sujet ? "Dans l'application ntfy, abonne-toi à ce sujet (garde-le secret) :" : "Le sujet d'alerte apparaîtra après la première synchronisation." }),
    sujet ? el('input', { readOnly: true, value: sujet, style: 'width:100%', onclick: e => e.target.select() }) : null,
    sujet ? el('button', { textContent: 'Copier', onclick: () => navigator.clipboard.writeText(sujet) }) : null,
    sujet ? el('button', { textContent: 'Tester une alerte', onclick: () => fetch('https://ntfy.sh/' + sujet, { method: 'POST', body: 'Les alertes fonctionnent' })
      .then(r => alert(r.ok ? 'Alerte envoyée' : 'Refus de ntfy : ' + r.status), () => alert('Pas de connexion')) }) : null,
    el('label', { className: 'ligne' }, discret, 'Mode discret : ne pas envoyer le texte des rappels à ntfy'),
  ];
}

const ONGLETS = { jour: "Aujourd'hui", rappel: 'Rappels', liste: 'Listes', postit: 'Post-it', reglages: 'Réglages' };
function afficher() {
  $('#onglets').replaceChildren(...Object.entries(ONGLETS).map(([k, n]) =>
    el('button', { textContent: n, className: k === vue ? 'actif' : '', onclick: () => { vue = k; afficher(); } })));
  $('#ajout').hidden = vue === 'reglages';
  const rappels = tous('rappel').sort((a, b) => !!a.fait - !!b.fait || echeance(a) - echeance(b));
  const recents = t => tous(t).sort((a, b) => b.maj - a.maj);
  let contenu;
  if (vue === 'jour') {
    const soir = new Date().setHours(23, 59, 59, 999);
    const dus = rappels.filter(r => !r.fait && echeance(r) <= soir);
    contenu = [el('h2', { textContent: "À faire aujourd'hui" }), ...dus.map(carteRappel),
      dus.length ? null : el('p', { textContent: "Rien de prévu pour aujourd'hui. Le bouton + ajoute un rappel." }),
      el('div', { className: 'grille' }, ...recents('postit').slice(0, 4).map(postit))];
  } else if (vue === 'rappel') contenu = rappels.map(carteRappel);
  else if (vue === 'liste') contenu = recents('liste').map(carteListe);
  else if (vue === 'postit') contenu = [el('div', { className: 'grille' }, ...recents('postit').map(postit))];
  else contenu = reglages();
  if (!contenu.length) contenu = [el('p', { textContent: 'Rien ici pour le moment. Touche + pour ajouter.' })];
  $('#vue').replaceChildren(...contenu.filter(Boolean));
}

const pourSaisie = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function ouvrir(type, x) {
  const nom = { rappel: 'rappel', liste: 'liste', postit: 'post-it' }[type];
  const titre = type === 'postit' ? el('textarea', { rows: 6, required: true }) : el('input', { required: true });
  titre.value = x?.titre || '';
  const champs = [el('h2', { textContent: (x ? 'Modifier : ' : 'Nouveau : ') + nom }), el('label', {}, type === 'postit' ? 'Texte' : 'Titre', titre)];
  let quand, repete, urgent, couleur;
  if (type === 'rappel') {
    quand = el('input', { type: 'datetime-local', required: true, value: pourSaisie(x ? new Date(x.quand) : new Date(Date.now() + 3600e3)) });
    repete = el('select', {}, ...Object.entries(REPETE).map(([v, t]) => el('option', { value: v, textContent: t })));
    repete.value = x?.repete || 'non';
    urgent = el('input', { type: 'checkbox', checked: !!x?.urgent });
    champs.push(el('label', {}, 'Date et heure', quand), el('label', {}, 'Répétition', repete),
      el('label', { className: 'ligne' }, urgent, 'Urgent (alerte prioritaire)'));
  }
  if (type === 'postit') {
    const noms = ['Jaune', 'Rose', 'Vert', 'Bleu', 'Orange'];
    couleur = el('select', {}, ...COULEURS.map((v, i) => el('option', { value: v, textContent: noms[i] })));
    couleur.value = x?.couleur || COULEURS[0];
    champs.push(el('label', {}, 'Couleur', couleur));
  }
  champs.push(el('div', { className: 'actions' },
    x ? el('button', { type: 'button', textContent: 'Supprimer', onclick: () => {
      if (confirm('Supprimer ?')) { $('#fiche').close(); enregistrer({ id: x.id, type, supprime: true }); } } }) : null,
    el('button', { type: 'button', textContent: 'Annuler', onclick: () => $('#fiche').close() }),
    el('button', { className: 'principal', textContent: 'Enregistrer' })));
  $('#formulaire').replaceChildren(...champs);
  $('#formulaire').onsubmit = () => {
    const base = data.elements[x?.id] || { id: crypto.randomUUID().replaceAll('-', '').slice(0, 12), type };
    const neuf = { ...base, titre: titre.value.trim() };
    if (type === 'rappel') {
      const iso = new Date(quand.value).toISOString();
      const modifie = !x || pourSaisie(new Date(x.quand)) !== quand.value;
      Object.assign(neuf, { quand: iso, repete: repete.value, urgent: urgent.checked, fait: modifie ? false : !!base.fait });
    }
    if (type === 'postit') neuf.couleur = couleur.value;
    enregistrer(neuf);
  };
  $('#fiche').showModal();
}

$('#ajout').onclick = () => ouvrir(vue === 'jour' ? 'rappel' : vue);
$('#etat').onclick = sync;
addEventListener('online', sync);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden) sync(); }, 30000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
afficher(); sync();
