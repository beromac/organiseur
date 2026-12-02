// Fusion de deux versions des données : la modification la plus récente gagne, élément par élément.
export const vide = () => ({ elements: {}, reglages: { maj: 0, sujet: '', discret: false, fuseau: '' } });

const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x);
export const pareil = (a, b) => stable(a) === stable(b);

const recent = (a, b) => !a ? b : !b ? a
  : a.maj !== b.maj ? (a.maj > b.maj ? a : b)
  : (stable(a) > stable(b) ? a : b);

export function fusionner(a, b) {
  const res = vide();
  for (const id of new Set([...Object.keys(a.elements || {}), ...Object.keys(b.elements || {})]))
    res.elements[id] = recent(a.elements?.[id], b.elements?.[id]);
  res.reglages = recent(a.reglages, b.reglages) || res.reglages;
  // un réglage plus récent mais sans canal d'alerte ne doit pas effacer le canal existant
  const sujet = res.reglages.sujet || a.reglages?.sujet || b.reglages?.sujet || '';
  const fuseau = res.reglages.fuseau || a.reglages?.fuseau || b.reglages?.fuseau || '';
  res.reglages = { ...res.reglages, sujet, fuseau };
  return res;
}
