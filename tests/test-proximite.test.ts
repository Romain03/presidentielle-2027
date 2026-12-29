import { describe, expect, it } from 'vitest';
import { candidats, questions } from '@/lib/data';
import { enLice } from '@/lib/schemas';
import {
  MIN_CANDIDATS_PAR_QUESTION,
  MIN_QUESTIONS_ACTIVES,
  calculerResultats,
  idsEnLice,
  questionnaireActif,
  questionsActives,
  questionsPourCalcul,
  toutesLesQuestions,
} from '@/lib/test';
import {
  MIN_COMPARAISONS,
  REPONSES,
  accord,
  agreger,
  seuilDeClassement,
  type QuestionCalcul,
  type Reponses,
} from '@/lib/test-calcul';

/** Six questions fictives : A et B opposés partout, C ne parle que d'une. */
const fictives: QuestionCalcul[] = Array.from({ length: 6 }, (_, i) => ({
  id: `q${i}`,
  themeId: i < 2 ? 'sante' : 'logement',
  positions: [
    { candidatId: 'a', avis: 'favorable' as const },
    { candidatId: 'b', avis: 'oppose' as const },
    ...(i === 0 ? [{ candidatId: 'c', avis: 'favorable' as const }] : []),
  ],
}));
const toutes = (valeur: number | null): Reponses =>
  Object.fromEntries(fictives.map((q) => [q.id, valeur]));

describe('questions', () => {
  it('ne pose que des questions documentées et qui départagent', () => {
    for (const { positions } of questionsActives()) {
      expect(positions.length).toBeGreaterThanOrEqual(MIN_CANDIDATS_PAR_QUESTION);
      expect(positions.some((p) => p.avis === 'favorable')).toBe(true);
      expect(positions.some((p) => p.avis === 'oppose')).toBe(true);
    }
  });

  it('s’allume à partir du seuil, et couvre les douze thèmes', () => {
    expect(questionnaireActif()).toBe(questionsActives().length >= MIN_QUESTIONS_ACTIVES);
    expect(new Set(questionsActives().map((q) => q.question.theme_id)).size).toBe(12);
  });

  it('ne cite ni candidat ni parti dans l’énoncé ou le contexte', () => {
    for (const q of questions) {
      for (const c of candidats) {
        expect(`${q.intitule} ${q.contexte}`).not.toContain(c.nom);
      }
    }
  });

  it('n’affiche que des candidats en lice, par ordre alphabétique', () => {
    const rang = new Map(candidats.map((c, i) => [c.id, i]));
    for (const { positions } of toutesLesQuestions()) {
      const rangs = positions.map((p) => rang.get(p.candidat_id)!);
      expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
      for (const p of positions) {
        expect(enLice(candidats.find((c) => c.id === p.candidat_id)!.statut)).toBe(true);
      }
    }
  });
});

describe('calcul', () => {
  it('donne 100 % à des réponses identiques et 0 % à des réponses opposées', () => {
    const { classes } = agreger(fictives, ['a', 'b'], toutes(1));
    expect(classes).toEqual([
      { id: 'a', score: 100, comparees: 6, rang: 1 },
      { id: 'b', score: 0, comparees: 6, rang: 2 },
    ]);
  });

  it('donne 100 % à chaque candidat classable dont on reprend les positions', () => {
    for (const id of idsEnLice()) {
      const reponses: Reponses = {};
      for (const q of questionsPourCalcul()) {
        const avis = q.positions.find((p) => p.candidatId === id)?.avis;
        if (avis === 'favorable') reponses[q.id] = 1;
        if (avis === 'oppose') reponses[q.id] = -1;
      }
      const resultat = calculerResultats(reponses).classes.find((c) => c.id === id);
      if (Object.keys(reponses).length >= MIN_COMPARAISONS) expect(resultat?.score).toBe(100);
      else expect(resultat).toBeUndefined();
    }
  });

  it('gradue l’accord selon l’intensité, de façon symétrique', () => {
    expect(REPONSES.map((r) => accord(r.valeur, 'favorable'))).toEqual([1, 0.75, 0.25, 0]);
    expect(REPONSES.map((r) => accord(r.valeur, 'oppose'))).toEqual([0, 0.25, 0.75, 1]);
  });

  it('ignore « sans avis »', () => {
    const resultats = agreger(fictives, ['a'], toutes(null));
    expect(resultats.questionsRepondues).toBe(0);
    expect(resultats.classes).toEqual([]);
    const cinq = agreger(fictives, ['a'], { ...toutes(1), q0: null });
    expect(cinq.classes[0]).toMatchObject({ score: 100, comparees: 5 });
  });

  it('fait compter double un thème prioritaire', () => {
    // D'accord avec A sur la santé (2 questions), en désaccord ailleurs (4).
    const reponses = { ...toutes(-1), q0: 1, q1: 1 };
    const sans = agreger(fictives, ['a'], reponses).classes[0].score;
    const avec = agreger(fictives, ['a'], reponses, ['sante']).classes[0].score;
    expect(sans).toBe(33);
    expect(avec).toBe(50);
  });

  it('ne compte une position manquante ni pour ni contre', () => {
    const trouees = fictives.map((q, i) =>
      i === 5 ? { ...q, positions: q.positions.filter((p) => p.candidatId !== 'a') } : q,
    );
    expect(agreger(trouees, ['a'], toutes(1)).classes[0]).toMatchObject({
      score: 100,
      comparees: 5,
    });
  });

  it('montre une position intermédiaire sans la compter', () => {
    expect(accord(1, 'nuance')).toBeNull();
  });

  it('liste à part, sans score, un candidat trop peu documenté', () => {
    const { classes, nonClasses } = agreger(fictives, ['a', 'b', 'c'], toutes(1));
    expect(classes.map((c) => c.id)).not.toContain('c');
    expect(nonClasses).toEqual([{ id: 'c', comparees: 1 }]);
    expect(seuilDeClassement(24)).toBe(8);
  });

  it('donne le même rang aux ex æquo et garde l’ordre alphabétique', () => {
    const reponses = { q0: 1, q1: 1, q2: 1, q3: -1, q4: -1, q5: -1 };
    const { classes } = agreger(fictives, ['a', 'b'], reponses);
    expect(classes.map((c) => [c.id, c.score, c.rang])).toEqual([
      ['a', 50, 1],
      ['b', 50, 1],
    ]);
  });
});

describe('absence de biais', () => {
  it('donne en moyenne 50 % à chaque candidat quand on répond au hasard', () => {
    // Générateur à graine fixe : le résultat est le même à chaque exécution.
    let graine = 2027;
    const hasard = () => {
      graine = (graine * 1664525 + 1013904223) >>> 0;
      return graine / 2 ** 32;
    };
    const sommes = new Map<string, number>();
    const tirages = 4000;
    const posees = questionsPourCalcul();
    for (let i = 0; i < tirages; i++) {
      const reponses = Object.fromEntries(
        posees.map((q) => [q.id, REPONSES[Math.floor(hasard() * 4)].valeur]),
      );
      for (const c of calculerResultats(reponses).classes) {
        sommes.set(c.id, (sommes.get(c.id) ?? 0) + c.score);
      }
    }
    expect(sommes.size).toBeGreaterThan(6);
    for (const somme of sommes.values()) {
      expect(Math.abs(somme / tirages - 50)).toBeLessThan(1.5);
    }
  });
});
