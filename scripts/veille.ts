/**
 * Veille automatique sur les sources du site.
 *
 *   npm run veille               # rapport, avec appels réseau
 *   npm run veille -- --ecrire   # enregistre aussi la file d'attente
 *
 * Ce script ne modifie aucune donnée de /data. Il range dans
 * veille/file-attente.json ce qui demande une lecture : un statut, une
 * candidature, un programme, une mesure, une source cassée. Un élément y reste
 * jusqu'à ce qu'une décision soit écrite (npm run veille:file).
 *
 * Écrire une position suppose d'avoir lu l'article : cela ne s'automatise pas
 * ici, sans renoncer à ce qui fait la valeur du site.
 */

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Candidats,
  DocumentsProgramme,
  Partis,
  Propositions,
  hoteDe,
  type Source,
} from '../lib/schemas.ts';
import {
  JOURS_AVANT_RETARD,
  JOURS_SANS_DONNEE,
  LIBELLES_GENRE,
  GENRES,
  ajouterArticle,
  ajouterConstat,
  lienMort,
  candidatsCites,
  enRetard,
  genreDuTitre,
  joursEntre,
  ouverts,
  pageIntrouvable,
  passages,
  type File,
  type Genre,
} from '../lib/veille.ts';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHEMIN_EMPREINTES = join(racine, 'veille', 'empreintes.json');
const CHEMIN_ARTICLES = join(racine, 'veille', 'articles-vus.json');
const CHEMIN_FILE = join(racine, 'veille', 'file-attente.json');

const ecrire = process.argv.includes('--ecrire');
const jour = new Date().toISOString().slice(0, 10);

/**
 * Fils d'actualité. Vingt rédactions plutôt que trois : un même fait vu par
 * deux d'entre elles donne d'emblée la seconde source qu'exige un statut. Les
 * titres payants servent à repérer, jamais de source unique.
 */
const FLUX: [string, string][] = [
  ['franceinfo', 'https://www.franceinfo.fr/politique.rss'],
  ['franceinfo', 'https://www.franceinfo.fr/elections/presidentielle.rss'],
  ['Public Sénat', 'https://www.publicsenat.fr/feed'],
  ['LCP', 'https://lcp.fr/rss.xml'],
  ['France 24', 'https://www.france24.com/fr/france/rss'],
  ['RFI', 'https://www.rfi.fr/fr/france/rss'],
  ['20 Minutes', 'https://www.20minutes.fr/feeds/rss-politique.xml'],
  ['Le Monde', 'https://www.lemonde.fr/politique/rss_full.xml'],
  ['Le Monde', 'https://www.lemonde.fr/election-presidentielle-2027/rss_full.xml'],
  ['Le Figaro', 'https://www.lefigaro.fr/rss/figaro_politique.xml'],
  ['Le Figaro', 'https://www.lefigaro.fr/rss/figaro_elections.xml'],
  ['Libération', 'https://www.liberation.fr/arc/outboundfeeds/rss-all/category/politique/?outputType=xml'],
  ['BFMTV', 'https://www.bfmtv.com/rss/politique/'],
  ['BFMTV', 'https://www.bfmtv.com/rss/politique/elections/presidentielle/'],
  ['Le HuffPost', 'https://www.huffingtonpost.fr/politique/rss_headline.xml'],
  ['Le Nouvel Obs', 'https://www.nouvelobs.com/politique/rss.xml'],
  ['La Croix', 'https://www.la-croix.com/RSS/UNIVERS'],
  ['L’Express', 'https://www.lexpress.fr/arc/outboundfeeds/rss/politique.xml'],
  ['Sud Ouest', 'https://www.sudouest.fr/politique/rss.xml'],
  ['Euronews', 'https://fr.euronews.com/rss?level=theme&name=news'],
];

/** Un article plus ancien n'est plus une actualité : il est ignoré. */
const JOURS_D_ACTUALITE = 21;

/**
 * Panoramas de rédaction recensant les candidatures. Seul contrôle qui ne
 * dépende pas de ce que le site sait déjà : Natacha Polony, déclarée le
 * 14 octobre 2026, n'avait été repérée que douze jours plus tard.
 */
const PANORAMAS = [
  {
    nom: 'Public Sénat - candidats déclarés ou presque',
    url: 'https://www.publicsenat.fr/actualites/politique/election-presidentielle-2027-qui-sont-les-candidats-declares-ou-presque',
  },
  {
    nom: 'franceinfo - dossier présidentielle',
    url: 'https://www.franceinfo.fr/elections/presidentielle.html',
  },
];

/** Au-delà, une position mérite d'être relue. */
const JOURS_AVANT_PEREMPTION = 45;
/** Positions à relire proposées à chaque passage : un peu chaque jour. */
const RELECTURES_PAR_PASSAGE = 4;

/** Types de source qui désignent une page vivante, réécrite sans préavis. */
const TYPES_PAGE_VIVANTE = ['programme-officiel', 'site-de-campagne', 'site-de-parti'];

/** Segments d'URL qui trahissent une page de programme. */
const INDICES_PROGRAMME =
  /programme|projet|priorites|propositions|mesures|nos-idees|le-projet|plateforme/i;

/**
 * Faux positifs récurrents. Sans ce tri, la veille remonte chaque semaine le
 * programme de la Fête de l'Humanité, une feuille de style nommée
 * « styleprogramme.css » et les plateformes des scrutins passés.
 */
const FAUX_POSITIFS =
  /fete-de-l|legislatives|europeennes|\/actualites?\/|\/non-classe\/|\/evenements/i;

/** Extensions qui ne sont pas des pages. Le PDF, lui, peut être un programme. */
const PAS_UNE_PAGE = /\.(css|js|mjs|json|xml|rss|jpe?g|png|gif|svg|webp|ico|woff2?|ttf|zip)$/i;

/**
 * Une année antérieure à la campagne en cours dans l'adresse : c'est le
 * programme d'un scrutin passé, pas celui de 2027.
 */
function millesimePerime(url: string): boolean {
  return [...url.matchAll(/(?:^|[^\d])(19\d{2}|20[0-2]\d)(?:[^\d]|$)/g)].some(
    (m) => Number(m[1]) < 2026,
  );
}

/** Une adresse vaut d'être signalée comme page de programme possible. */
function candidateProgramme(url: string): boolean {
  return (
    INDICES_PROGRAMME.test(url) &&
    !FAUX_POSITIFS.test(url) &&
    !PAS_UNE_PAGE.test(url) &&
    !millesimePerime(url)
  );
}

/** Même page, écrite avec ou sans barre oblique finale. */
function normaliser(url: string): string {
  return url.replace(/\/+$/, '');
}

/* ---------------------------------------------------------------- données */

function lire<T>(schema: { parse: (v: unknown) => T }, fichier: string): T {
  return schema.parse(JSON.parse(readFileSync(join(racine, 'data', fichier), 'utf8')));
}

const candidats = lire(Candidats, 'candidats.json');
const partis = lire(Partis, 'partis.json');
const propositions = lire(Propositions, 'propositions.json');
const documents = lire(DocumentsProgramme, 'documents.json');
const journal: { date: string }[] = JSON.parse(readFileSync(join(racine, 'data', 'journal.json'), 'utf8'));

/** `blocs` et `anciens` : condensés de dix caractères, mis bout à bout. */
type Empreinte = { hachage: string; vu: string; blocs?: string; anciens?: string };
const decouper = (suite = '') => suite.match(/.{10}/g) ?? [];

function memoire<T>(chemin: string): Record<string, T> {
  return existsSync(chemin) ? JSON.parse(readFileSync(chemin, 'utf8')) : {};
}
const empreintes = memoire<Empreinte>(CHEMIN_EMPREINTES);
const articlesVus = memoire<string>(CHEMIN_ARTICLES);
const file: File = memoire(CHEMIN_FILE);
const mentions: string[] = [];
const nonControles: string[] = [];
const fluxMuets: string[] = [];
const nouveaux: string[] = [];

function constater(
  cle: string,
  genre: Genre,
  sujet: string,
  detail: string,
  date: string,
): void {
  if (ajouterConstat(file, cle, genre, sujet, detail, date)) nouveaux.push(genre);
}

/* ------------------------------------------------------------------ réseau */

const AGENT = 'presidentielle-2027-veille (+https://github.com/Romain03/presidentielle-2027)';

type Reponse = { statut: number; html: string; adresse: string } | { statut: number; erreur: string };

/** Quelques sites coupent la connexion de Node et répondent à curl, même agent. */
function parCurl(url: string): Promise<Reponse> {
  return new Promise((fin) => {
    execFile(
      'curl',
      ['-sL', '--proto', '=http,https', '--max-time', '20', '-A', AGENT, '-w', '\n%{http_code} %{url_effective}', '--', url],
      { maxBuffer: 20_000_000 },
      (erreur, sortie) => {
        const coupe = sortie.lastIndexOf('\n');
        const [code, adresse] = sortie.slice(coupe + 1).split(' ');
        const statut = Number(code) || 0;
        if (erreur || statut < 200 || statut >= 300) fin({ statut, erreur: 'injoignable' });
        else fin({ statut, html: sortie.slice(0, coupe), adresse });
      },
    );
  });
}

const enCours = new Map<string, Promise<Reponse>>();

/** Une adresse n'est demandée qu'une fois par passage. */
function recuperer(url: string): Promise<Reponse> {
  let promesse = enCours.get(url);
  if (!promesse) {
    promesse = (async () => {
      try {
        const reponse = await fetch(url, {
          redirect: 'follow',
          headers: { 'user-agent': AGENT, accept: 'text/html,application/xhtml+xml,application/xml' },
          signal: AbortSignal.timeout(20_000),
        });
        if (!reponse.ok) return { statut: reponse.status, erreur: reponse.statusText || 'réponse non OK' };
        return { statut: reponse.status, html: await reponse.text(), adresse: reponse.url };
      } catch {
        return parCurl(url);
      }
    })();
    enCours.set(url, promesse);
  }
  return promesse;
}

/** Huit adresses à la fois, une seule par site : rapide sans être impoli. */
async function parcourir<T>(liste: T[], adresse: (t: T) => string, faire: (t: T) => Promise<void>) {
  const parHote = new Map<string, T[]>();
  for (const t of liste) {
    const hote = hoteDe(adresse(t));
    parHote.set(hote, [...(parHote.get(hote) ?? []), t]);
  }
  const files = [...parHote.values()];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let lot = files.shift(); lot; lot = files.shift()) for (const t of lot) await faire(t);
    }),
  );
}

/**
 * Interroge un fichier sans le télécharger. Les documents de programme pèsent
 * jusqu'à 37 Mo : les rapatrier deux fois par jour serait inutile et impoli
 * envers des sites de campagne. Une requête HEAD suffit à savoir si le fichier
 * est toujours là, et s'il a changé de taille.
 */
type Fichier = { statut: number; octets: number | null; signature: string | null };

async function interroger(url: string): Promise<Fichier | { statut: number; erreur: string }> {
  const entetes = {
    'user-agent': AGENT,
    accept: 'application/pdf',
  };
  try {
    let reponse = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: entetes,
      signal: AbortSignal.timeout(20_000),
    });
    // Tous les hébergeurs n'acceptent pas HEAD. On demande alors le premier
    // octet : la réponse porte les mêmes en-têtes pour un coût équivalent.
    if (reponse.status === 405 || reponse.status === 501) {
      reponse = await fetch(url, {
        redirect: 'follow',
        headers: { ...entetes, range: 'bytes=0-0' },
        signal: AbortSignal.timeout(20_000),
      });
    }
    if (!reponse.ok && reponse.status !== 206) {
      return { statut: reponse.status, erreur: reponse.statusText || 'réponse non OK' };
    }
    const brut = reponse.headers.get('content-range')?.split('/')[1]
      ?? reponse.headers.get('content-length');
    const octets = brut !== null && brut !== undefined && /^\d+$/.test(brut) ? Number(brut) : null;
    return {
      statut: reponse.status,
      octets,
      signature: reponse.headers.get('etag') ?? reponse.headers.get('last-modified'),
    };
  } catch (cause) {
    return { statut: 0, erreur: cause instanceof Error ? cause.message : String(cause) };
  }
}

/* ------------------------------------------------------- fils d'actualité */

/** Décode les entités XML d'un titre : les fils les échappent deux fois. */
function detexter(brut: string): string {
  return brut
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function champ(bloc: string, nom: string): string {
  const m = bloc.match(new RegExp(`<${nom}[^>]*>([\\s\\S]*?)</${nom}>`, 'i'));
  return m ? detexter(m[1]) : '';
}

type Depeche = { titre: string; url: string; date: string; media: string };

async function lireFlux([media, adresse]: [string, string]): Promise<Depeche[]> {
  const reponse = await recuperer(adresse);
  const blocs = 'erreur' in reponse ? [] : reponse.html.split(/<(?:item|entry)[\s>]/i).slice(1);
  if (blocs.length === 0) fluxMuets.push(`${media} : ${adresse}`);
  return blocs.flatMap((bloc) => {
    const titre = champ(bloc, 'title');
    const lien = champ(bloc, 'link') || (bloc.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
    const date = new Date(champ(bloc, 'pubDate') || champ(bloc, 'updated') || champ(bloc, 'published'));
    if (!titre || !lien || Number.isNaN(date.getTime())) return [];
    // Les fils ajoutent un marqueur de provenance (?xtor=) : il est retiré.
    return [{ titre, url: lien.split(/[?#]/)[0], date: date.toISOString().slice(0, 10), media }];
  });
}

async function relireLesFils(): Promise<void> {
  const depeches = (await Promise.all(FLUX.map(lireFlux))).flat();
  for (const article of depeches.sort((a, b) => a.date.localeCompare(b.date))) {
    if (articlesVus[article.url] || joursEntre(article.date, jour) > JOURS_D_ACTUALITE) continue;
    const cites = candidatsCites(article.titre, candidats);
    const genre = genreDuTitre(article.titre, cites.length > 0);
    if (cites.length === 0 && genre === null) continue;
    articlesVus[article.url] = jour;
    if (genre === null) {
      mentions.push(`${article.titre} (${article.media}) ${article.url}`);
      continue;
    }
    const sujets = cites.length > 0 ? cites.map((c) => c.id) : ['inconnu'];
    for (const sujet of sujets) {
      if (ajouterArticle(file, genre, sujet, article, jour)) nouveaux.push(genre);
    }
  }
}

/* ------------------------------------------------------ sources et programmes */

const court = (texte: string) => createHash('sha256').update(texte).digest('hex').slice(0, 10);

/**
 * Compare les passages d'une page à ceux déjà vus. Un hachage de la page
 * entière sonnait à chaque déploiement (« +0 caractères ») : ici, seul un
 * passage jamais lu, ou la disparition d'un dixième du texte, est signalé.
 */
async function comparer(url: string, sujet: string): Promise<void> {
  const reponse = await recuperer(url);
  if ('erreur' in reponse) return;
  const textes = passages(reponse.html);
  const blocs = textes.map(court);
  const hachage = court(blocs.join());
  const connue = empreintes[url];
  if (connue?.hachage === hachage) return;
  if (connue?.blocs) {
    const avant = decouper(connue.blocs);
    const vus = new Set([...avant, ...decouper(connue.anciens)]);
    const inedits = textes.filter((t) => !vus.has(court(t)));
    const presents = new Set(blocs);
    const disparus = avant.filter((b) => !presents.has(b)).length;
    if (inedits.length > 0 || disparus > Math.max(2, avant.length / 10)) {
      const extrait = inedits.slice(0, 3).map((t) => `« ${t.slice(0, 140)} »`).join(' ');
      constater(
        `page ${sujet} ${hachage}`,
        'programme',
        sujet,
        `Page réécrite : ${inedits.length} passage(s) nouveau(x), ${disparus} retiré(s). ${extrait} ${url}`,
        jour,
      );
    }
    empreintes[url] = {
      hachage,
      vu: jour,
      blocs: blocs.join(''),
      anciens: [...vus].filter((b) => !presents.has(b)).slice(-300).join(''),
    };
    return;
  }
  empreintes[url] = { hachage, vu: jour, blocs: blocs.join('') };
}

const sources = new Map<string, Source>();
for (const p of propositions) for (const s of p.sources) sources.set(s.url, s);
for (const c of candidats) for (const s of c.statut_sources) sources.set(s.url, s);

/** Une panne de réseau ou un refus ne dit rien de la page : seul le rapport le mentionne. */
function signalerLien(url: string, statut: number): void {
  if (lienMort(statut)) constater(`lien ${url}`, 'source', url, `Lien mort (${statut})`, jour);
  else nonControles.push(`${url} (${statut || 'injoignable'})`);
}

async function verifierLesSources(): Promise<void> {
  await parcourir([...sources.values()], (s) => s.url, async (source) => {
    // Un PDF s'interroge sans être téléchargé : certains pèsent 37 Mo.
    if (/\.pdf$/i.test(source.url)) {
      const pdf = await interroger(source.url);
      if ('erreur' in pdf) signalerLien(source.url, pdf.statut);
      return;
    }
    const reponse = await recuperer(source.url);
    if ('erreur' in reponse) {
      signalerLien(source.url, reponse.statut);
      return;
    }
    const accueil = new URL(reponse.adresse).pathname === '/' && new URL(source.url).pathname !== '/';
    if (pageIntrouvable(reponse.html) || accueil) {
      constater(`lien ${source.url}`, 'source', source.url, 'La page n’existe plus, bien qu’elle réponde.', jour);
      return;
    }
    if (TYPES_PAGE_VIVANTE.includes(source.type)) await comparer(source.url, hoteDe(source.url));
  });
}

async function verifierLesDocuments(): Promise<void> {
  await parcourir(documents, (d) => d.url, async (document) => {
    if (document.format === 'page') {
      const page = await recuperer(document.url);
      if ('erreur' in page && !lienMort(page.statut)) nonControles.push(`${document.id} : ${document.url}`);
      else if ('erreur' in page || pageIntrouvable(page.html)) {
        constater(`document ${document.id}`, 'source', document.id, `Document injoignable : ${document.url}`, jour);
      } else await comparer(document.url, document.id);
      return;
    }
    const reponse = await interroger(document.url);
    if ('erreur' in reponse) {
      if (!lienMort(reponse.statut)) nonControles.push(`${document.id} : ${document.url}`);
      else constater(`document ${document.id}`, 'source', document.id, `Document injoignable : ${document.url}`, jour);
      return;
    }
    // Un PDF remplacé garde son adresse : c'est son poids qui le trahit.
    if (reponse.octets === null) return;
    const attendu = document.poids_ko! * 1024;
    if (Math.abs(reponse.octets - attendu) / attendu > 0.02) {
      const ko = Math.round(reponse.octets / 1024);
      constater(
        `document ${document.id} ${ko}`,
        'programme',
        document.id,
        `Fichier remplacé : ${ko} ko en ligne, ${document.poids_ko} ko dans les données. ${document.url}`,
        jour,
      );
    }
  });
}

/** Une page de programme est-elle apparue sur un site officiel ? */
async function visiterLesSites(): Promise<void> {
  const connues = new Set([...sources.keys(), ...documents.map((d) => d.url)].map(normaliser));
  const sites = new Set([
    ...partis.flatMap((p) => (p.site_officiel ? [p.site_officiel] : [])),
    ...candidats.flatMap((c) => c.liens_officiels.map((l) => l.url)),
  ]);
  await parcourir([...sites], (s) => s, async (site) => {
    const reponse = await recuperer(site);
    if ('erreur' in reponse) return;
    for (const [, href] of reponse.html.matchAll(/href="([^"#?]+)"/gi)) {
      let lien: string;
      try {
        lien = normaliser(new URL(href, site).toString());
      } catch {
        continue;
      }
      if (!candidateProgramme(lien) || connues.has(lien) || empreintes[lien]) continue;
      empreintes[lien] = { hachage: 'decouvert', vu: jour };
      constater(`programme ${lien}`, 'programme', hoteDe(site), `Page de programme apparue : ${lien}`, jour);
    }
  });
}

/**
 * Noms de personne plausibles dans un texte : « Prénom Nom », particules
 * comprises. Sert à relire un panorama de rédaction sans savoir d'avance qui
 * y figure.
 *
 * Le filtre est volontairement large et le rapport assume ses faux positifs :
 * un nom de trop se lit en une seconde, une candidature manquée reste des
 * semaines en ligne.
 */
const NOM_PROPRE =
  /\b([A-ZÉÈÊÀÂÎÔÛÇ][\p{L}'’-]{1,}(?:\s+(?:de|du|des|le|la|van|von)\s+|[\s-])+[A-ZÉÈÊÀÂÎÔÛÇ][\p{L}'’-]{1,})\b/gu;

/** Mots qui commencent une majuscule sans désigner une personne. */
const PAS_UN_NOM =
  /\b(France|Europe|Paris|Assembl[ée]e|S[ée]nat|R[ée]publique|Pr[ée]sidentielle|[EÉ]lection|Nouveau|Nouvelle|Parti|Rassemblement|Union|Mouvement|Les|La|Le|Front|Lutte|R[ée]volution|Horizons|Renaissance|Debout|Solution|Trajectoire|Equinoxe|Audace|Insoumise|[EÉ]cologistes|R[ée]publicains|Patriotes|Reconqu[êe]te|Conseil|Premier|Ministre|LR|UDR|PS|RN|LFI|Anticapitaliste|Populaire|Clavier|Accueil|Documentaires|[EÉ]missions|Podcasts|Par|Saint|Vid[ée]os|Replay|Direct|Chaine|Cha[îi]ne|Ce|Cet|Cette|Ces|Si[èe]cle|Janvier|F[ée]vrier|Mars|Avril|Juin|Juillet|Ao[ûu]t|Septembre|Octobre|Novembre|D[ée]cembre|Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche|Cookies|Politique|Mentions)\b/i;

function normaliserNom(nom: string): string {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
}

/** Les candidats connus, sous une forme comparable à un nom lu dans une page. */
const CANDIDATS_CONNUS = new Set(
  candidats.map((c) => normaliserNom(`${c.prenom} ${c.nom}`)),
);
/** Les patronymes seuls, pour reconnaître « M. Glucksmann » sans son prénom. */
const PATRONYMES_CONNUS = new Set(candidats.map((c) => normaliserNom(c.nom)));

async function relireLesPanoramas(): Promise<void> {
  for (const panorama of PANORAMAS) {
    const reponse = await recuperer(panorama.url);
    if ('erreur' in reponse) continue;
    const texte = reponse.html
      .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&[a-z]+;|&#\d+;/gi, ' ');
    for (const trouve of texte.matchAll(NOM_PROPRE)) {
      const brut = trouve[1].replace(/\s+/g, ' ').trim();
      if (PAS_UN_NOM.test(brut) || /\b[IVXLC]+(?:e|er|ème)\b/i.test(brut)) continue;
      const cle = normaliserNom(brut);
      if (cle.split(' ').length < 2 || CANDIDATS_CONNUS.has(cle)) continue;
      // Les menus et les crédits photo portent aussi des noms : seul compte
      // celui qui paraît au voisinage du mot « candidat ».
      const debut = trouve.index ?? 0;
      if (!/candidat/i.test(texte.slice(Math.max(0, debut - 220), debut + brut.length + 220))) continue;
      if (PATRONYMES_CONNUS.has(cle.split(' ').slice(-1)[0])) continue;
      constater(`nom ${cle}`, 'candidature', brut, `Nom relevé sur ${panorama.nom} : ${panorama.url}`, jour);
    }
  }
}

/* ----------------------------------------------------------------- rapport */

const enLice = new Set(
  candidats.filter((c) => c.statut === 'investi' || c.statut === 'declare').map((c) => c.id),
);

async function principal(): Promise<void> {
  await Promise.all([
    relireLesFils(),
    verifierLesSources().then(verifierLesDocuments).then(visiterLesSites),
    relireLesPanoramas(),
  ]);

  const attente = ouverts(file);
  const retard = enRetard(file, jour);
  const sansDonnee = joursEntre(journal[0].date, jour);
  const perimees = propositions
    .filter((p) => enLice.has(p.candidat_id) && joursEntre(p.derniere_verification, jour) > JOURS_AVANT_PEREMPTION)
    .sort((a, b) => a.derniere_verification.localeCompare(b.derniere_verification));

  const lignes = [
    `# Veille du ${jour}`,
    '',
    `${attente.length} élément(s) à traiter, dont ${retard.length} depuis ${JOURS_AVANT_RETARD} jours ou plus. `
      + `Dernière donnée modifiée il y a ${sansDonnee} jour(s).`,
    '',
  ];
  for (const genre of GENRES) {
    const groupe = attente.filter(([, e]) => e.genre === genre);
    if (groupe.length === 0) continue;
    lignes.push(`## ${LIBELLES_GENRE[genre]}`, '');
    for (const [cle, e] of groupe) {
      lignes.push(`- **${e.sujet}**, vu le ${e.vu} (\`${cle}\`)${e.detail ? ` : ${e.detail}` : ''}`);
      for (const a of e.articles.slice(0, 6)) lignes.push(`  - ${a.date}, ${a.media} : [${a.titre.replace(/[[\]]/g, '')}](${a.url})`);
    }
    lignes.push('');
  }
  if (perimees.length > 0) {
    lignes.push(`## Positions à relire (${perimees.length} de plus de ${JOURS_AVANT_PEREMPTION} jours)`, '');
    for (const p of perimees.slice(0, RELECTURES_PAR_PASSAGE)) lignes.push(`- ${p.id}, relue le ${p.derniere_verification}`);
    lignes.push('');
  }
  const annexe = (titre: string, liste: string[]) => {
    if (liste.length > 0) lignes.push(`## ${titre}`, '', ...liste.slice(0, 20).map((l) => `- ${l}`), '');
  };
  annexe('Fils muets', fluxMuets);
  annexe('Liens non contrôlés (accès refusé ou réseau)', nonControles);
  annexe('Autres articles du jour', mentions);
  // GitHub refuse un ticket de plus de 65 536 caractères.
  console.log(lignes.join('\n').slice(0, 60_000));

  if (ecrire) {
    mkdirSync(dirname(CHEMIN_FILE), { recursive: true });
    const enregistrer = (chemin: string, objet: object, trier = true) => {
      const entrees = Object.entries(objet);
      if (trier) entrees.sort(([a], [b]) => a.localeCompare(b));
      writeFileSync(chemin, `${JSON.stringify(Object.fromEntries(entrees), null, 1)}\n`);
    };
    const recent = (date: string) => joursEntre(date, jour) <= 120;
    enregistrer(CHEMIN_EMPREINTES, empreintes);
    enregistrer(CHEMIN_ARTICLES, Object.fromEntries(Object.entries(articlesVus).filter(([, vu]) => recent(vu))));
    // Les noms écartés restent : les panoramas les répéteraient sinon.
    enregistrer(
      CHEMIN_FILE,
      Object.fromEntries(
        Object.entries(file).filter(([, e]) => e.etat === 'a-traiter' || e.articles.length === 0 || recent(e.traite_le!)),
      ),
      false,
    );
  }

  const enPanne = retard.length > 0 || sansDonnee >= JOURS_SANS_DONNEE;
  const urgents = nouveaux.filter((g) => g === 'statut' || g === 'candidature').length;
  const compteurs = `a_agir=${attente.length}\nretard=${enPanne ? 1 : 0}\nurgents=${urgents}\n`;
  console.error(compteurs);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, compteurs);
}

await principal();
