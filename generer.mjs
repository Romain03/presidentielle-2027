// Construit une page de redirection par adresse connue, dans out/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://presidentielle2027.github.io/';
const ANCIEN = '/presidentielle-2027/';

// Le chemin, les paramètres (comparateur) et l'ancre sont conservés.
const script = `(function () {
  var l = location, a = '${ANCIEN}';
  var suite = l.pathname.toLowerCase().indexOf(a) === 0 ? l.pathname.slice(a.length) : '';
  l.replace('${SITE}' + suite + l.search + l.hash);
})();`;

const page = (chemin, titre, introuvable = false) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre}</title>
<script>${script}</script>
<link rel="canonical" href="${SITE}${chemin}">
<meta http-equiv="refresh" content="${introuvable ? 1 : 0}; url=${SITE}${chemin}">
<meta property="og:title" content="${titre}">
<meta property="og:url" content="${SITE}${chemin}">
<meta property="og:image" content="${SITE}partage.png">
</head>
<body><p>Le site a changé d’adresse : <a href="${SITE}${chemin}">${SITE}${chemin}</a></p></body>
</html>
`;

const adresses = JSON.parse(readFileSync('adresses.json', 'utf8'));
for (const { chemin, titre } of adresses) {
  mkdirSync(`out/${chemin}`, { recursive: true });
  writeFileSync(`out/${chemin}index.html`, page(chemin, titre));
}
// Toute autre adresse, page récente comprise, suit le même chemin.
writeFileSync('out/404.html', page('', 'Présidentielle 2027', true));
// Remplace le script hors connexion des anciennes visites, puis le retire.
writeFileSync('out/sw.js', `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('presidentielle-2027-')) await caches.delete(n);
  await self.registration.unregister();
})()));
`);
writeFileSync('out/.nojekyll', '');
console.log(`${adresses.length} redirections`);
