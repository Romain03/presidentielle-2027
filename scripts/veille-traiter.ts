/**
 * La file d'attente de la veille.
 *
 *   npm run veille:file                                  liste ce qui attend
 *   npm run veille:file -- <clé> applique "ce qui a été fait"
 *   npm run veille:file -- <clé> ecarte "pourquoi"
 *   npm run veille:file -- <clé> consigne "où"
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ouverts, trancher, type Etat, type File } from '../lib/veille.ts';

const chemin = fileURLToPath(new URL('../veille/file-attente.json', import.meta.url));
const file: File = JSON.parse(readFileSync(chemin, 'utf8'));
const [cle, etat, ...note] = process.argv.slice(2);

if (!cle) {
  for (const [id, e] of ouverts(file)) {
    console.log(`\n${id}\n  ${e.genre} · ${e.sujet} · vu le ${e.vu}${e.detail ? `\n  ${e.detail}` : ''}`);
    for (const a of e.articles) console.log(`  - ${a.date} ${a.media} : ${a.titre}\n    ${a.url}`);
  }
  console.log(`\n${ouverts(file).length} élément(s) à traiter.`);
} else {
  trancher(file, cle, etat as Etat, note.join(' '), new Date().toISOString().slice(0, 10));
  writeFileSync(chemin, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`${cle} → ${etat}`);
}
