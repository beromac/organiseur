import { vide, fusionner, pareil } from './fusion.js';

const enB64 = t => btoa(Array.from(new TextEncoder().encode(t), o => String.fromCharCode(o)).join(''));
const deB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));

// Lit le fichier du dépôt privé, fusionne avec les données locales, réécrit si nécessaire.
export async function synchroniser(cfg, lireLocal, f = fetch) {
  const url = `https://api.github.com/repos/${cfg.depot}/contents/donnees.json`;
  const entetes = { Authorization: `Bearer ${cfg.jeton}`, Accept: 'application/vnd.github+json' };
  for (let essai = 0; essai < 4; essai++) {
    const lu = await f(url, { headers: entetes, cache: 'no-store' });
    let distant = vide(), sha;
    if (lu.ok) {
      const j = await lu.json();
      sha = j.sha;
      distant = JSON.parse(deB64(j.content));
    } else if (lu.status === 404) {
      const depot = await f(`https://api.github.com/repos/${cfg.depot}`, { headers: entetes });
      if (!depot.ok) throw new Error('Dépôt introuvable : vérifie son nom et les droits de la clé.');
    } else if (lu.status === 401) throw new Error('Clé refusée ou expirée.');
    else throw new Error('GitHub a répondu ' + lu.status);

    const fusion = fusionner(lireLocal(), distant);
    if (sha && pareil(fusion, distant)) return fusion;
    const ecrit = await f(url, { method: 'PUT', headers: entetes, body: JSON.stringify({
      message: 'synchro', content: enB64(JSON.stringify(fusion, null, 1)), sha }) });
    if (ecrit.ok) return fusion;
    if (ecrit.status === 403 || ecrit.status === 404) throw new Error("La clé n'a pas le droit d'écriture (Contents : Read and write).");
    if (ecrit.status !== 409 && ecrit.status !== 422) throw new Error('GitHub a répondu ' + ecrit.status);
  }
  throw new Error('Synchro occupée, nouvel essai bientôt.');
}
