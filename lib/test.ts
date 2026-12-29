import { candidats, questions } from './data';
import { enLice, type PositionQuestion, type Question } from './schemas';
import { agreger, type QuestionCalcul, type Reponses, type Resultats } from './test-calcul';

export type { Affinite, Reponses, Resultats } from './test-calcul';

/**
 * Questionnaire d'affinité.
 *
 * Une question n'est posée que si des candidats en lice y ont répondu, dans
 * les deux sens, avec un extrait et une source. Les seuils sont publics.
 */

/** En dessous, une question est écartée. */
export const MIN_CANDIDATS_PAR_QUESTION = 4;
/** En dessous, le questionnaire n'est pas proposé du tout. */
export const MIN_QUESTIONS_ACTIVES = 8;

export interface QuestionPositions {
  question: Question;
  /** Positions des candidats en lice, par ordre alphabétique. */
  positions: PositionQuestion[];
}

export function positionsPourQuestion(question: Question): PositionQuestion[] {
  return candidats
    .filter((c) => enLice(c.statut))
    .flatMap((c) => question.positions.filter((p) => p.candidat_id === c.id));
}

export function toutesLesQuestions(): QuestionPositions[] {
  return questions.map((question) => ({ question, positions: positionsPourQuestion(question) }));
}

function departage({ positions }: QuestionPositions): boolean {
  return (
    positions.length >= MIN_CANDIDATS_PAR_QUESTION &&
    positions.some((p) => p.avis === 'favorable') &&
    positions.some((p) => p.avis === 'oppose')
  );
}

/** Questions documentées par assez de candidats, et qui les départagent. */
export function questionsActives(): QuestionPositions[] {
  return toutesLesQuestions().filter(departage);
}

export function questionnaireActif(): boolean {
  return questionsActives().length >= MIN_QUESTIONS_ACTIVES;
}

/** Tous les candidats en lice, dans l'ordre alphabétique du site. */
export function idsEnLice(): string[] {
  return candidats.filter((c) => enLice(c.statut)).map((c) => c.id);
}

export function questionsPourCalcul(): QuestionCalcul[] {
  return questionsActives().map(({ question, positions }) => ({
    id: question.id,
    themeId: question.theme_id,
    positions: positions.map((p) => ({ candidatId: p.candidat_id, avis: p.avis })),
  }));
}

/** Même calcul que dans le navigateur, sur les données réelles. */
export function calculerResultats(reponses: Reponses, prioritaires: string[] = []): Resultats {
  return agreger(questionsPourCalcul(), idsEnLice(), reponses, prioritaires);
}
