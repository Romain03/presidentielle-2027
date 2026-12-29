import { z } from 'zod';

/**
 * Schéma des données. C'est la seule source de vérité du format : les quatre
 * fichiers de /data sont validés contre ces schémas au chargement, donc un
 * `next build` échoue si une donnée est malformée ou non sourcée.
 */

export const DateISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ')
  // Date.parse accepte « 2026-02-31 » en le reportant au 3 mars : on vérifie
  // donc que la date relue est bien celle écrite.
  .refine((v) => {
    const [annee, mois, jour] = v.split('-').map(Number);
    const d = new Date(Date.UTC(annee, mois - 1, jour));
    return (
      d.getUTCFullYear() === annee && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour
    );
  }, 'Date inexistante dans le calendrier');

export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Identifiant attendu en minuscules, mots séparés par des tirets');

export const CouleurHex = z
  .string()
  .regex(/^#[0-9a-f]{6}$/, 'Couleur attendue au format #rrggbb en minuscules');

/* ------------------------------------------------------------------ sources */

/**
 * Types de source, du plus primaire au moins primaire. L'ordre de cette liste
 * est utilisé pour afficher la nature de la source au lecteur.
 */
export const TYPES_SOURCE = [
  'programme-officiel',
  'site-de-campagne',
  'site-de-parti',
  'conseil-constitutionnel',
  'journal-officiel',
  'livre',
  'discours',
  'interview',
  'communique',
  'article-de-presse',
  'encyclopedie',
] as const;

export const Source = z
  .object({
    url: z.string().url(),
    titre: z.string().min(3),
    type: z.enum(TYPES_SOURCE),
    /** Date de publication de la source, pas la date de consultation. */
    date: DateISO,
  })
  .strict();

export type Source = z.infer<typeof Source>;

/**
 * Hôtes dont les articles ne sont lisibles qu'avec un abonnement.
 *
 * Ce n'est pas un jugement sur ces rédactions, et ce sont souvent les
 * meilleures. C'est une contrainte propre à ce site : une source que le lecteur
 * ne peut pas ouvrir ne lui permet pas de vérifier, et lui demande de nous
 * croire sur parole. Un article payant vient donc toujours derrière une source
 * librement accessible - règle vérifiée par les tests, pas seulement promise.
 */
export const HOTES_PAYANTS: readonly string[] = [
  'lemonde.fr',
  'lefigaro.fr',
  'liberation.fr',
  'lesechos.fr',
  'la-croix.com',
  'mediapart.fr',
  'lopinion.fr',
  'marianne.net',
  'lexpress.fr',
  'nouvelobs.com',
];

/** Hôte d'une URL, sans le « www. ». */
export function hoteDe(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

/** Une source est en accès libre si son hôte n'exige pas d'abonnement. */
export function accesLibre(source: Source): boolean {
  const hote = hoteDe(source.url);
  return !HOTES_PAYANTS.some((payant) => hote === payant || hote.endsWith(`.${payant}`));
}

/* ------------------------------------------------------------------- partis */

/**
 * Regroupement grossier utilisé uniquement pour le filtre. La correspondance
 * entre nuance du ministère de l'Intérieur et famille est publiée sur la page
 * Méthodologie : aucun classement implicite.
 */
export const FAMILLES = [
  'extreme-gauche',
  'gauche',
  'ecologistes',
  'centre',
  'droite',
  'extreme-droite',
  'regionalistes',
  'divers',
] as const;

export const Famille = z.enum(FAMILLES);
export type Famille = z.infer<typeof Famille>;

export const LIBELLES_FAMILLE: Record<Famille, string> = {
  'extreme-gauche': 'Extrême gauche',
  gauche: 'Gauche',
  ecologistes: 'Écologistes',
  centre: 'Centre',
  droite: 'Droite',
  'extreme-droite': 'Extrême droite',
  regionalistes: 'Régionalistes',
  divers: 'Divers',
};

export const TYPES_DESIGNATION = [
  'primaire-ouverte',
  'primaire-fermee',
  'vote-des-adherents',
  'designation-par-instance',
  'candidature-autonome',
  'aucun-processus-connu',
] as const;

export const ProcessusDesignation = z
  .object({
    type: z.enum(TYPES_DESIGNATION),
    libelle: z.string().min(3),
    dates: z.array(DateISO).default([]),
    source: Source,
  })
  .strict();

export const Parti = z
  .object({
    id: Slug,
    nom: z.string().min(2),
    sigle: z.string().min(1),
    /** Repère visuel uniquement : jamais le seul vecteur d'une information. */
    couleur: CouleurHex,
    famille: Famille,
    nuance_ministerielle: z
      .object({ code: z.string().min(2).max(6), libelle: z.string().min(3) })
      .strict()
      .nullable(),
    /** Année de création, telle que Wikidata la documente. */
    fondation: z
      .object({ annee: z.number().int().min(1700).max(2100), source: Source })
      .strict()
      .nullable(),
    /** Dirigeant en exercice. Fonction et nom seulement : aucun jugement. */
    dirigeant: z
      .object({
        nom: z.string().min(2),
        /**
         * Intitulé exact, tel que le parti le nomme : premier secrétaire,
         * secrétaire national, coordinateur, porte-parole... `null` quand
         * l'intitulé n'est pas établi : le site affiche alors « Direction »
         * plutôt que de supposer « Président », ce qu'il faisait partout.
         */
        fonction: z.string().min(2).nullable(),
        source: Source,
      })
      .strict()
      .nullable(),
    /** Positionnement tel que le parti le formule lui-même, avec sa source. */
    positionnement_declare: z
      .object({ texte: z.string().min(5), source: Source })
      .strict()
      .nullable(),
    site_officiel: z.string().url().nullable(),
    processus_designation: ProcessusDesignation.nullable(),
    derniere_verification: DateISO,
  })
  .strict();

export type Parti = z.infer<typeof Parti>;

/* ---------------------------------------------------------------- candidats */

export const STATUTS = ['investi', 'declare', 'pressenti', 'retire'] as const;
export const Statut = z.enum(STATUTS);
export type Statut = z.infer<typeof Statut>;

/**
 * Statuts d'une candidature réellement engagée. Les « pressentis » n'ont rien
 * déclaré et ceux qui ne concourent plus sont sortis de la course : les compter
 * avec les autres donnait un total de 44 qui laissait croire à 44 candidatures.
 *
 * Le statut `retire` couvre deux situations différentes - un désistement
 * volontaire, et une défaite à une primaire dont le règlement ne retient qu'un
 * candidat. D'où son libellé, « Ne concourt plus » : « Retiré » laissait croire
 * à un renoncement personnel là où le processus avait tranché. La précision
 * affichée sur chaque fiche dit laquelle des deux situations s'applique.
 */
export const STATUTS_EN_LICE: readonly Statut[] = ['investi', 'declare'];

export function enLice(statut: Statut): boolean {
  return STATUTS_EN_LICE.includes(statut);
}

export const LIBELLES_STATUT: Record<Statut, string> = {
  // « Investi par son parti » était faux pour Raphaël Glucksmann : il a été
  // désigné par une primaire de trois partis, et n'est pas membre du Parti
  // socialiste qui le porte. Le libellé dit donc l'acte, pas son auteur ; la
  // précision de chaque fiche nomme le processus.
  investi: 'Candidature investie',
  declare: 'Candidature déclarée',
  pressenti: 'Pressenti',
  retire: 'Ne concourt plus',
};

/**
 * Portrait du candidat. Uniquement des images librement réutilisables, avec
 * leur auteur et leur licence : la même exigence que pour les propositions,
 * rien n'est publié sans sa source. Un candidat sans portrait libre garde son
 * monogramme.
 */
export const Photo = z
  .object({
    fichier: z.string().regex(/^[a-z0-9-]+\.webp$/, 'Nom de fichier attendu : identifiant.webp'),
    auteur: z.string().min(1),
    licence: z.string().min(2),
    licence_url: z.string().url().nullable(),
    /** Page du fichier sur Wikimedia Commons. */
    source_url: z.string().url(),
    description: z.string().min(5),
  })
  .strict();

export type Photo = z.infer<typeof Photo>;

export const Annee = z.number().int().min(1900).max(2100);

/** Fait biographique daté, toujours accompagné de sa source. */
const FaitSource = z.object({ libelle: z.string().min(2), source: Source }).strict();

export const Jalon = z
  .object({
    debut: Annee,
    /** null = fonction toujours exercée. */
    fin: Annee.nullable(),
    /**
     * Dates exactes quand la source les donne. Elles servent à deux choses :
     * ordonner deux fonctions commencées la même année, et afficher la durée
     * réelle d'un mandat très court. « 2017-2017 Ministre de l'Intérieur »
     * laissait croire à une année de fonction, pour treize jours d'intérim.
     */
    debut_date: DateISO.nullable().default(null),
    fin_date: DateISO.nullable().default(null),
    libelle: z.string().min(3),
    source: Source,
  })
  .strict()
  .refine((j) => j.fin === null || j.fin >= j.debut, 'La fin précède le début');

export type Jalon = z.infer<typeof Jalon>;

/**
 * Repères biographiques. La structure est la même pour tout le monde, et
 * chaque case vide s'affiche comme telle : c'est la seule façon de présenter
 * quarante-quatre parcours inégalement documentés sans avantager personne.
 */
export const Biographie = z
  .object({
    naissance: z
      .object({
        /** null quand la source ne donne que l'année. */
        date: DateISO.nullable(),
        annee: Annee,
        lieu: z.string().min(2).nullable(),
        source: Source,
      })
      .strict()
      .nullable(),
    /** Enseignement supérieur seulement. */
    formations: z.array(FaitSource).default([]),
    /** Métiers exercés, hors fonctions politiques. */
    metiers: z.array(FaitSource).default([]),
    /** Fonction occupée à la date de vérification, saisie à la main. */
    situation: z
      .object({ libelle: z.string().min(3), annee: Annee, source: Source })
      .strict()
      .nullable(),
  })
  .strict();

export type Biographie = z.infer<typeof Biographie>;

export const Candidat = z
  .object({
    id: Slug,
    nom: z.string().min(2),
    prenom: z.string().min(1),
    /** null = sans étiquette ou parti non constitué. */
    parti_id: Slug.nullable(),
    photo: Photo.nullable(),
    statut: Statut,
    /** null quand la date n'a pas pu être vérifiée : l'écran l'indique. */
    statut_date: DateISO.nullable(),
    /**
     * Sources attestant le statut, la première étant la principale. Plusieurs
     * sont possibles : savoir qu'une candidature n'est recensée que par une
     * encyclopédie, ou au contraire confirmée par une rédaction, fait partie
     * de ce que le lecteur doit pouvoir juger.
     */
    statut_sources: z.array(Source).default([]),
    biographie: Biographie.default({
      naissance: null,
      formations: [],
      metiers: [],
      situation: null,
    }),
    /**
     * Mandats et fonctions, du plus récent au plus ancien. Les périodes
     * successives d'une même fonction sont fusionnées à la saisie.
     */
    parcours: z.array(Jalon).default([]),
    soutiens: z
      .array(z.object({ libelle: z.string().min(2), source: Source }).strict())
      .default([]),
    /** Faits complémentaires, obligatoirement sourcés (situation judiciaire…). */
    precisions: z
      .array(z.object({ libelle: z.string().min(10), source: Source }).strict())
      .default([]),
    liens_officiels: z
      .array(z.object({ libelle: z.string().min(2), url: z.string().url() }).strict())
      .default([]),
    derniere_verification: DateISO,
  })
  .strict();

export type Candidat = z.infer<typeof Candidat>;

/* ------------------------------------------------------------------- thèmes */

export const Theme = z
  .object({
    id: Slug,
    libelle: z.string().min(3),
    description: z.string().min(10),
  })
  .strict();

export type Theme = z.infer<typeof Theme>;

/* ------------------------------------------------------------- propositions */

/**
 * Distinction demandée par le cahier des charges : une mesure inscrite dans un
 * programme n'a pas le même statut qu'une déclaration publique.
 */
export const NATURES = ['programme_officiel', 'declaration_publique'] as const;

/**
 * Scrutin dont la mesure est issue, lorsqu'il ne s'agit pas de 2027. Une
 * position reconstituée depuis un programme antérieur n'engage pas le candidat
 * de la même façon : le dire dans le détail replié ne suffisait pas.
 */
export const ProgrammeAnterieur = z
  .object({ scrutin: z.string().min(4), annee: Annee })
  .strict();
export const Nature = z.enum(NATURES);
export type Nature = z.infer<typeof Nature>;

export const LIBELLES_NATURE: Record<Nature, string> = {
  programme_officiel: 'Mesure de programme',
  declaration_publique: 'Déclaration publique',
};

/** Donnée chiffrée extraite de la proposition, pour un alignement factuel. */
export const Indicateur = z
  .object({
    libelle: z.string().min(2),
    valeur: z.union([z.number(), z.string()]),
    unite: z.string().nullable(),
    /**
     * Réduction numérique de la valeur affichée, pour les comparaisons
     * automatiques du test de proximité. `null` quand la réduction serait
     * trompeuse : « 2 000 euros bruts » et « 1 700 euros nets » ne se comparent
     * pas en l'état, pas plus que « 3 % par an » et « 20 % sur le quinquennat ».
     * Mieux vaut ne pas comparer que comparer de travers.
     */
    valeur_comparable: z.number().nullable().default(null),
  })
  .strict();

export type Indicateur = z.infer<typeof Indicateur>;

export const Proposition = z
  .object({
    id: Slug,
    candidat_id: Slug,
    theme_id: Slug,
    /** Formulé dans les termes du candidat, pas reformulé en jugement. */
    resume: z.string().min(10).max(260),
    detail: z.string().min(20),
    /** Verbatim court quand il éclaire la mesure. */
    citation: z.string().min(3).nullable(),
    nature: Nature,
    /** null quand la mesure est bien formulée pour 2027. */
    programme_anterieur: ProgrammeAnterieur.nullable().default(null),
    indicateurs: z.array(Indicateur).default([]),
    /**
     * Au moins une source, la première étant la principale - celle qui établit
     * l'essentiel de la mesure. Les suivantes corroborent, ou portent un détail
     * que la principale ne donne pas.
     *
     * Le pluriel n'est pas cosmétique : tant que le site ne citait qu'une
     * source par mesure, remplacer un article par un autre obligeait à
     * abandonner ce que seul le premier rapportait. On ajoutait donc rarement,
     * et une rédaction a fini par porter la moitié du contenu du site.
     */
    sources: z.array(Source).min(1),
    derniere_verification: DateISO,
  })
  .strict();

export type Proposition = z.infer<typeof Proposition>;

/* ----------------------------------------------------- questions du test */

/**
 * Question du questionnaire et de la vue « Pour ou contre ».
 *
 * Chaque question porte sur une mesure concrète (« Faut-il… ? »). La position
 * d'un candidat n'est jamais déduite de son parti ni de sa réputation : elle
 * exige un extrait recopié mot pour mot et la source où il se trouve. Un
 * candidat absent de `positions` est « non communiqué ».
 */
export const AVIS = ['favorable', 'nuance', 'oppose'] as const;
export const Avis = z.enum(AVIS);
export type Avis = z.infer<typeof Avis>;

export const LIBELLES_AVIS: Record<Avis, string> = {
  favorable: 'Pour',
  nuance: 'Position intermédiaire',
  oppose: 'Contre',
};

export const PositionQuestion = z
  .object({
    candidat_id: Slug,
    avis: Avis,
    /** Extrait recopié mot pour mot de la source. */
    extrait: z.string().min(5).max(240),
    source: Source,
  })
  .strict();

export type PositionQuestion = z.infer<typeof PositionQuestion>;

export const Question = z
  .object({
    id: Slug,
    theme_id: Slug,
    intitule: z.string().min(10).max(140).endsWith('?'),
    /** Une ou deux phrases de contexte, neutres, sans nom de candidat. */
    contexte: z.string().min(10).max(260),
    positions: z.array(PositionQuestion).min(1),
  })
  .strict()
  .refine(
    (q) => new Set(q.positions.map((p) => p.candidat_id)).size === q.positions.length,
    'Un candidat ne peut avoir qu’une position par question',
  );

export type Question = z.infer<typeof Question>;

/* -------------------------------------------------------------- collections */

export const Partis = z.array(Parti);
/** Entrée du journal des données, dérivée de l'historique du dépôt. */
export const EntreeJournal = z
  .object({
    date: DateISO,
    resume: z.string().min(5),
    fichiers: z.array(z.string().min(3)).min(1),
    commit: z.string().min(7),
  })
  .strict();

export type EntreeJournal = z.infer<typeof EntreeJournal>;

export const Journal = z.array(EntreeJournal);

/* ------------------------------------------------- documents de programme */

/**
 * Nature d'un document de programme, du plus englobant au plus étroit.
 */
export const NATURES_DOCUMENT = ['programme', 'synthese', 'livret-thematique'] as const;

export const NatureDocument = z.enum(NATURES_DOCUMENT);
export type NatureDocument = z.infer<typeof NatureDocument>;

export const LIBELLES_NATURE_DOCUMENT: Record<NatureDocument, string> = {
  programme: 'Programme',
  synthese: 'Synthèse',
  'livret-thematique': 'Livret thématique',
};

/**
 * D'où vient la date portée par un document. Un PDF n'affiche presque jamais
 * sa date : elle se lit dans ses métadonnées, sur la page qui le publie, ou
 * dans son texte. Dire laquelle permet au lecteur de juger ce qu'elle vaut -
 * une date de métadonnées est une date de fabrication du fichier, pas une date
 * de publication.
 */
export const ORIGINES_DATE = ['metadonnees-pdf', 'page-de-publication', 'document'] as const;

export const OrigineDate = z.enum(ORIGINES_DATE);
export type OrigineDate = z.infer<typeof OrigineDate>;

export const LIBELLES_ORIGINE_DATE: Record<OrigineDate, string> = {
  'metadonnees-pdf': 'date de fabrication du fichier',
  'page-de-publication': 'date annoncée par le site',
  document: 'date imprimée dans le document',
};

/**
 * Support du document.
 *
 * Le site ne listait que des PDF, et c'était un critère de format déguisé en
 * critère de fond : le programme de Gabriel Attal, « L'Avenir en commun » de
 * Jean-Luc Mélenchon et les cahiers de campagne de François Ruffin sont des
 * programmes officiels publiés, mais en pages web. Une page qui prétend réunir
 * les programmes et les écarte parce qu'ils ne sont pas des fichiers trompe son
 * lecteur.
 *
 * La distinction garde pourtant une conséquence : un PDF est figé et se mesure
 * (pages, poids), une page est vivante et peut être réécrite sous le lien sans
 * que rien ne l'indique. C'est pourquoi les deux ne sont pas surveillés de la
 * même façon.
 */
export const FORMATS_DOCUMENT = ['pdf', 'page'] as const;

export const FormatDocument = z.enum(FORMATS_DOCUMENT);
export type FormatDocument = z.infer<typeof FormatDocument>;

export const LIBELLES_FORMAT_DOCUMENT: Record<FormatDocument, string> = {
  pdf: 'PDF',
  page: 'page web',
};

/**
 * Un document de programme publié en PDF sur un site officiel.
 *
 * Ces documents sont la source la plus primaire qui existe : les mots du
 * candidat, sans intermédiaire. Ils sont pourtant les plus difficiles à
 * trouver - enfouis dans une page de matériel militant entre deux affiches,
 * publiés sans aucune date, ou masqués par l'édition d'une campagne précédente
 * restée en ligne sous le même intitulé.
 *
 * Le document n'est jamais recopié ici : le lien pointe vers le fichier tel
 * que le candidat le publie. Héberger une copie, ce serait figer une version
 * et laisser croire qu'elle est à jour.
 *
 * `editeur` sépare ce que le candidat signe de ce que son parti publie. C'est
 * la distinction la plus facile à perdre : un livret des Républicains n'est pas
 * un engagement personnel de Bruno Retailleau, même s'il le préside.
 */
export const DocumentProgramme = z
  .object({
    id: Slug,
    candidat_id: Slug,
    titre: z.string().min(3),
    nature: NatureDocument,
    format: FormatDocument,
    /** Qui signe le document : le candidat, ou l'organisation qui le soutient. */
    publie_par: z.enum(['candidat', 'parti']),
    /** Nom de l'organisation qui publie, telle qu'elle se nomme elle-même. */
    editeur: z.string().min(2),
    /** Le document, chez le candidat : le fichier, ou la page elle-même. */
    url: z.string().url(),
    /**
     * La page du site officiel qui met le fichier à disposition. `null` pour un
     * programme publié en page web : la page est sa propre source.
     */
    page_source: z.string().url().nullable(),
    /** Pagination et poids du fichier. `null` pour une page web. */
    pages: z.number().int().positive().max(2000).nullable(),
    poids_ko: z.number().int().positive().nullable(),
    /** Date du document. `null` quand elle n'a pas pu être établie. */
    date_document: DateISO.nullable(),
    origine_date: OrigineDate.nullable(),
    /** Thèmes du site que le document couvre. Vide pour un programme général. */
    themes: z.array(Slug).default([]),
    derniere_verification: DateISO,
  })
  .strict()
  .refine((d) => (d.date_document === null) === (d.origine_date === null), {
    message: "Une date de document doit dire d'où elle vient, et réciproquement",
    path: ['origine_date'],
  })
  // Un PDF doit être lié directement, pas à travers une page qui le présente :
  // c'est tout l'intérêt de cette liste. Un lecteur qui clique obtient le
  // document, et non une page où le chercher encore.
  .refine((d) => d.format !== 'pdf' || new URL(d.url).pathname.toLowerCase().endsWith('.pdf'), {
    message: 'Un document au format pdf doit pointer directement sur le fichier',
    path: ['url'],
  })
  // Et réciproquement : un lien se terminant par .pdf n'est pas une page web.
  .refine((d) => d.format !== 'page' || !new URL(d.url).pathname.toLowerCase().endsWith('.pdf'), {
    message: 'Un document au format page ne peut pas pointer sur un fichier PDF',
    path: ['format'],
  })
  // Pagination et poids ne se mesurent que sur un fichier. Les annoncer pour
  // une page vivante serait inventer une stabilité qu'elle n'a pas.
  .refine(
    (d) =>
      d.format === 'pdf'
        ? d.pages !== null && d.poids_ko !== null && d.page_source !== null
        : d.pages === null && d.poids_ko === null,
    {
      message:
        'Un PDF annonce sa pagination, son poids et la page qui le publie ; une page web, aucun des trois',
      path: ['format'],
    },
  )
  .refine((d) => d.page_source === null || d.page_source !== d.url, {
    message: 'La page d’origine ne peut pas être le document lui-même',
    path: ['page_source'],
  })
  // Un livret thématique sans thème serait introuvable ; un programme général
  // qui en annonce un laisserait croire qu'il s'y limite.
  .refine((d) => (d.nature === 'livret-thematique' ? d.themes.length > 0 : true), {
    message: 'Un livret thématique doit dire sur quels thèmes il porte',
    path: ['themes'],
  });

export type DocumentProgramme = z.infer<typeof DocumentProgramme>;

export const DocumentsProgramme = z.array(DocumentProgramme);

/* --------------------------------------------------------------- calendrier */

/**
 * Une échéance du scrutin. Rien n'y est calculé ni déduit : seules figurent
 * les dates officialisées, avec la source qui l'atteste. Les étapes dont la
 * date dépend d'un décret non paru sont absentes plutôt qu'estimées.
 */
export const EtapeCalendrier = z
  .object({
    id: Slug,
    libelle: z.string().min(3),
    date: DateISO,
    /** Second jour d'une étape qui en couvre deux (outre-mer, primaires). */
    date_fin: DateISO.nullable().default(null),
    precision: z.string().min(3).nullable().default(null),
    sources: z.array(Source).min(1),
  })
  .strict();

export type EtapeCalendrier = z.infer<typeof EtapeCalendrier>;

export const Calendrier = z.array(EtapeCalendrier);

export const Candidats = z.array(Candidat);
export const Themes = z.array(Theme);
export const Propositions = z.array(Proposition);
export const Questions = z.array(Question);
