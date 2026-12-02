// Programmation des alertes sur ntfy. Utilisé par l'application ET par la tâche GitHub.
export const SERVEUR = 'https://ntfy.sh';
const HORIZON = 71 * 3600e3; // ntfy refuse les envois à plus de 3 jours

function empreinte(t) {
  let h = 5381;
  for (const c of t) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

// n-ième occurrence, en heure locale (respecte les changements d'heure)
export function occurrence(r, n) {
  const d = new Date(r.quand);
  if (r.repete === 'jour' || r.repete === 'ouvres') d.setDate(d.getDate() + n);
  else if (r.repete === 'semaine') d.setDate(d.getDate() + 7 * n);
  else if (r.repete === 'mois') {
    const jour = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(jour, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  return d;
}

export function prochaines(r, de, a) {
  const res = [];
  const unique = !r.repete || r.repete === 'non';
  for (let n = 0; n < 4000; n++) {
    const d = occurrence(r, n);
    if (d.getTime() > a) break;
    const weekend = r.repete === 'ouvres' && (d.getDay() === 0 || d.getDay() === 6);
    if (d.getTime() >= de && !weekend) res.push(d);
    if (unique) break;
  }
  return res;
}

export function voulues(data, maintenant = Date.now()) {
  const m = new Map();
  for (const r of Object.values(data.elements || {})) {
    if (r.type !== 'rappel' || r.supprime || r.fait || !r.quand) continue;
    for (const d of prochaines(r, maintenant + 3000, maintenant + HORIZON)) {
      const heure = Math.floor(d.getTime() / 1000);
      const message = data.reglages.discret ? 'Tu as un rappel' : r.titre;
      const priorite = r.urgent ? 5 : 3;
      m.set(`org-${r.id}-${heure}-${empreinte(message + priorite)}`, { heure, message, priorite });
    }
  }
  return m;
}

// Compare ce que ntfy a en attente avec ce qui est voulu, puis corrige.
export async function programmer(data, lien, f = fetch) {
  const sujet = data.reglages?.sujet;
  if (!sujet) return { ajoutes: 0, annules: 0 };
  const rep = await f(`${SERVEUR}/${sujet}/json?poll=1&sched=1&since=all`, { cache: 'no-store' });
  if (!rep.ok) throw new Error('ntfy ' + rep.status);
  const attente = new Map();
  for (const ligne of (await rep.text()).split('\n').filter(Boolean)) {
    const e = JSON.parse(ligne);
    const id = e.sequence_id || e.id;
    if (e.event === 'message_delete') attente.delete(id);
    else if (e.event === 'message') attente.set(id, e.time);
  }
  const cible = voulues(data);
  let ajoutes = 0, annules = 0;
  for (const [id, heure] of attente) {
    if (id.startsWith('org-') && !cible.has(id) && heure * 1000 > Date.now() + 5000) {
      const r = await f(`${SERVEUR}/${sujet}/${id}`, { method: 'DELETE' });
      if (r.ok) annules++;
    }
  }
  for (const [id, v] of cible) {
    if (attente.has(id) || v.heure * 1000 < Date.now() + 15000) continue;
    const r = await f(SERVEUR, { method: 'POST', body: JSON.stringify({
      topic: sujet, sequence_id: id, title: 'Rappel', message: v.message,
      priority: v.priorite, delay: String(v.heure), click: lien || undefined }) });
    if (!r.ok) throw new Error('ntfy ' + r.status);
    ajoutes++;
  }
  return { ajoutes, annules };
}
