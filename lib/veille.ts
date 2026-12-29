/**
 * Règles de la veille, sans réseau ni fichier : elles se testent seules.
 *
 * La veille ne publie rien. Elle remplit une file d'attente dont chaque élément
 * reste ouvert tant que quelqu'un n'a pas dit ce qu'il en a fait. Avant elle,
 * un signalement vivait dans un commentaire de ticket, et disparaissait sous le
 * suivant.
 */

export const GENRES = ['statut', 'candidature', 'programme', 'mesure', 'source'] as const;
export type Genre = (typeof GENRES)[number];

export const LIBELLES_GENRE: Record<Genre, string> = {
  statut: 'Changements de statut annoncés',
  candidature: 'Candidatures ou noms inconnus du site',
  programme: 'Programmes publiés ou réécrits',
  mesure: 'Mesures annoncées',
  source: 'Sources cassées',
};

export const ETATS = ['a-traiter', 'applique', 'ecarte', 'consigne'] as const;
export type Etat = (typeof ETATS)[number];

export type Article = { titre: string; url: string; date: string; media: string };

export type Element = {
  genre: Genre;
  /** Candidat, document ou adresse concerné. */
  sujet: string;
  vu: string;
  etat: Etat;
  detail?: string;
  articles: Article[];
  traite_le?: string;
  note?: string;
};

export type File = Record<string, Element>;

/** Au-delà, un élément ouvert est un retard, et la veille le dit. */
export const JOURS_AVANT_RETARD = 3;
/** Sans aucune donnée touchée depuis ce délai, le site n'est plus tenu. */
export const JOURS_SANS_DONNEE = 7;
/** Deux articles sur le même sujet dans ce délai forment un seul élément. */
const JOURS_DE_REGROUPEMENT = 2;

export function joursEntre(debut: string, fin: string): number {
  return Math.floor((Date.parse(fin) - Date.parse(debut)) / 86_400_000);
}

/** Minuscules, sans accent ni apostrophe courbe : \b ignore les lettres accentuées. */
export function aplatir(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’`]/g, "'")
    .toLowerCase();
}

/* ------------------------------------------------------- lecture des titres */

/** Patronymes qui sont aussi un prénom ou un mot courant : le prénom est exigé. */
const AMBIGUS = new Set(['philippe', 'royal', 'mathieu', 'legendre', 'le maire', 'barrot', 'faure']);

export function candidatsCites<T extends { prenom: string; nom: string }>(
  titre: string,
  candidats: T[],
): T[] {
  const texte = ` ${aplatir(titre).replace(/[^a-z0-9]+/g, ' ')} `;
  return candidats.filter((c) => {
    const nom = aplatir(c.nom).replace(/[^a-z0-9]+/g, ' ');
    const prenom = aplatir(c.prenom).replace(/[^a-z0-9]+/g, ' ');
    return texte.includes(AMBIGUS.has(nom) ? ` ${prenom} ${nom} ` : ` ${nom} `);
  });
}

const STATUT =
  /\b(investie?|investiture|designee?|remporte|vainqueur|eliminee?|se retire|retire sa candidature|retrait|renonce|jette l'eponge|(?:annonce|officialise|confirme|declare|suspend) sa candidature|se declare candidate?|sera candidate?|ne sera pas candidate?|maintient sa candidature|rallie|ralliement|ineligib\w+)\b/;

const PROGRAMME =
  /\b((?:devoile|presente|detaille|publie|lance) (?:son|ses|un) (?:programme|projet|propositions|mesures|plan|livre)|programme (?:presidentiel|economique|de)|contre-budget|mesures (?:phares?|chocs?))\b/;

const MESURE =
  /\b(propose|proposent|proposition|veut|souhaite|promet|promesse|s'engage a|plaide pour|prone|reclame|se dit (?:pour|contre|favorable|oppose)|(?:favorable|opposee?) (?:a|au|aux)|supprimer|abroger|retablir|augmenter|baisser|nationaliser|referendum|smic|retraites?|impots?|fiscalite|immigration|nucleaire|ecole|sante|logement|securite|septennat|proportionnelle)\b/;

const NOUVELLE_CANDIDATURE =
  /\b((?:annonce|declare|officialise) sa candidature|se declare candidate?|se lance dans la course|est candidate? a (?:l'election )?(?:la )?presidentielle|candidate? a la presidentielle)\b/;

/**
 * Ce qu'un titre annonce, ou `null` s'il commente. Le titre ne sert qu'à ranger :
 * aucune donnée n'est écrite sans avoir lu l'article.
 */
export function genreDuTitre(titre: string, nomConnu: boolean): Genre | null {
  const t = aplatir(titre).replace(/defend sa candidature/g, '');
  if (!nomConnu) return NOUVELLE_CANDIDATURE.test(t) ? 'candidature' : null;
  if (STATUT.test(t)) return 'statut';
  if (PROGRAMME.test(t)) return 'programme';
  if (MESURE.test(t)) return 'mesure';
  return null;
}

/* ----------------------------------------------------------- file d'attente */

/** Ajoute un article, en le joignant à l'élément ouvert du même sujet s'il existe. */
export function ajouterArticle(
  file: File,
  genre: Genre,
  sujet: string,
  article: Article,
  jour: string,
): boolean {
  if (Object.values(file).some((e) => e.articles.some((a) => a.url === article.url && e.sujet === sujet))) {
    return false;
  }
  for (const e of Object.values(file)) {
    if (
      e.etat === 'a-traiter' &&
      e.genre === genre &&
      e.sujet === sujet &&
      genre !== 'candidature' &&
      e.articles.some((a) => Math.abs(joursEntre(a.date, article.date)) <= JOURS_DE_REGROUPEMENT)
    ) {
      e.articles.push(article);
      return true;
    }
  }
  file[cleLibre(file, `${genre}-${sujet}-${article.date}`)] = {
    genre,
    sujet,
    vu: jour,
    etat: 'a-traiter',
    articles: [article],
  };
  return true;
}

/** Signale une page ou un nom. Un signalement déjà tranché ne revient pas. */
export function ajouterConstat(
  file: File,
  cle: string,
  genre: Genre,
  sujet: string,
  detail: string,
  jour: string,
): boolean {
  const base = identifiant(cle);
  if (file[base]) return false;
  file[base] = { genre, sujet, vu: jour, etat: 'a-traiter', detail, articles: [] };
  return true;
}

function identifiant(texte: string): string {
  return aplatir(texte)
    .replace(/https?:\/\/(www\.)?/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 110);
}

function cleLibre(file: File, texte: string): string {
  const base = identifiant(texte);
  let cle = base;
  for (let n = 2; file[cle]; n++) cle = `${base}-${n}`;
  return cle;
}

export function ouverts(file: File): [string, Element][] {
  return Object.entries(file)
    .filter(([, e]) => e.etat === 'a-traiter')
    .sort(
      ([, a], [, b]) => GENRES.indexOf(a.genre) - GENRES.indexOf(b.genre) || a.vu.localeCompare(b.vu),
    );
}

export function enRetard(file: File, jour: string): [string, Element][] {
  return ouverts(file).filter(([, e]) => joursEntre(e.vu, jour) >= JOURS_AVANT_RETARD);
}

export function trancher(file: File, cle: string, etat: Etat, note: string, jour: string): void {
  const element = file[cle];
  if (!element) throw new Error(`Aucun élément « ${cle} » dans la file.`);
  if (!ETATS.includes(etat) || etat === 'a-traiter') throw new Error(`Décision inconnue : ${etat}`);
  if (note.trim().length < 5) throw new Error('Une décision se justifie : ajouter une note.');
  Object.assign(element, { etat, note: note.trim(), traite_le: jour });
}

/* --------------------------------------------------------- texte d'une page */

/** Passages lisibles d'une page : ce qui se compare d'un passage à l'autre. */
export function passages(html: string): string[] {
  const texte = html
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/?(?:a|abbr|b|em|i|mark|small|span|strong|sub|sup|u|br)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&[a-z]+;|&#\w+;/gi, "'");
  return [
    ...new Set(
      texte
        .split('\n')
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter((l) => l.length >= 25),
    ),
  ];
}

/** Une page d'erreur servie avec un code 200 reste une page disparue. */
export function pageIntrouvable(html: string): boolean {
  const titres = [...html.matchAll(/<(title|h1)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) =>
    aplatir(m[2].replace(/<[^>]+>/g, ' ')),
  );
  return titres.some((t) =>
    /\b(404|page (?:introuvable|non trouvee|inexistante)|not found|n'existe (?:pas|plus))\b/.test(t),
  );
}

/** Seul un serveur qui répond « absent » prouve qu'une page a disparu. */
export function lienMort(statut: number): boolean {
  return statut === 404 || statut === 410;
}
