/**
 * Calcul des affinités, sans aucune dépendance aux données.
 *
 * Ce module est pur : il tourne dans les tests comme dans le navigateur.
 * Aucune réponse n'en sort.
 */

/** Réponses proposées. `null` vaut « sans avis ». */
export const REPONSES = [
  { valeur: 1, libelle: 'Tout à fait d’accord' },
  { valeur: 0.5, libelle: 'Plutôt d’accord' },
  { valeur: -0.5, libelle: 'Plutôt pas d’accord' },
  { valeur: -1, libelle: 'Pas du tout d’accord' },
] as const;

/** Un thème prioritaire compte double. */
export const POIDS_PRIORITAIRE = 2;
/** En dessous, un candidat n'est pas classé : son score ne voudrait rien dire. */
export const MIN_COMPARAISONS = 5;
/** Et il faut qu'il soit comparable sur au moins un tiers des réponses. */
export const PART_MINIMALE = 1 / 3;

export type Avis = 'favorable' | 'nuance' | 'oppose';

export interface QuestionCalcul {
  id: string;
  themeId: string;
  positions: { candidatId: string; avis: Avis }[];
}

export type Reponses = Record<string, number | null>;

export interface Affinite {
  id: string;
  /** De 0 à 100. */
  score: number;
  /** Questions répondues sur lesquelles le candidat a une position tranchée. */
  comparees: number;
  /** Rang partagé en cas d'égalité ; null si le candidat n'est pas classé. */
  rang: number | null;
}

export interface Resultats {
  questionsRepondues: number;
  classes: Affinite[];
  /** Trop peu de positions connues : listés à part, sans score. */
  nonClasses: { id: string; comparees: number }[];
}

/**
 * Accord entre une réponse et une position, de 0 à 1.
 *
 * Une position intermédiaire ne se compare pas : la placer au milieu de
 * l'échelle donnerait en moyenne un meilleur score aux candidats nuancés, quel
 * que soit le lecteur. Elle est montrée dans le détail, jamais comptée.
 */
export function accord(reponse: number, avis: Avis): number | null {
  if (avis === 'nuance') return null;
  // « Plutôt » va dans le même sens que « tout à fait » : l'intensité nuance
  // le score, mais on ne connaît que le sens de la position du candidat.
  return 1 - Math.abs(reponse - (avis === 'favorable' ? 1 : -1)) / 2;
}

/** Nombre de comparaisons à atteindre pour être classé. */
export function seuilDeClassement(repondues: number): number {
  return Math.max(MIN_COMPARAISONS, Math.ceil(repondues * PART_MINIMALE));
}

/**
 * @param candidats identifiants dans l'ordre d'affichage voulu à égalité
 *   (l'ordre alphabétique du site).
 */
export function agreger(
  questions: QuestionCalcul[],
  candidats: string[],
  reponses: Reponses,
  themesPrioritaires: string[] = [],
): Resultats {
  const repondues = questions.filter((q) => typeof reponses[q.id] === 'number');
  const seuil = seuilDeClassement(repondues.length);
  const scores: Omit<Affinite, 'rang'>[] = [];
  const nonClasses: Resultats['nonClasses'] = [];

  for (const id of candidats) {
    let somme = 0;
    let poidsTotal = 0;
    let comparees = 0;
    for (const question of repondues) {
      const position = question.positions.find((p) => p.candidatId === id);
      if (!position) continue;
      const valeur = accord(reponses[question.id] as number, position.avis);
      if (valeur === null) continue;
      const poids = themesPrioritaires.includes(question.themeId) ? POIDS_PRIORITAIRE : 1;
      somme += valeur * poids;
      poidsTotal += poids;
      comparees += 1;
    }
    if (comparees < seuil) nonClasses.push({ id, comparees });
    else scores.push({ id, comparees, score: Math.round((somme / poidsTotal) * 100) });
  }

  // Le tri est stable : à score affiché égal, l'ordre alphabétique demeure.
  scores.sort((a, b) => b.score - a.score);
  const classes = scores.map((a) => ({
    ...a,
    rang: 1 + scores.filter((b) => b.score > a.score).length,
  }));

  return { questionsRepondues: repondues.length, classes, nonClasses };
}
