// Lancé par GitHub : programme les rappels des 3 prochains jours.
import { readFileSync, existsSync } from 'node:fs';
import { programmer } from './rappels.js';

const fichier = process.argv[2];
if (!existsSync(fichier)) { console.log('Pas encore de données.'); process.exit(0); }
const data = JSON.parse(readFileSync(fichier, 'utf8'));
process.env.TZ = data.reglages?.fuseau || 'Europe/Paris';
console.log(await programmer(data));
