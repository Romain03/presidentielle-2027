import type { Metadata } from 'next';
import Link from 'next/link';
import Questionnaire from '@/components/Questionnaire';
import { getCandidat, getParti, getTheme } from '@/lib/data';
import { idsEnLice, questionnaireActif, questionsActives } from '@/lib/test';

export const metadata: Metadata = {
  title: 'Questionnaire',
  description:
    'Donnez votre avis sur des mesures concrètes et découvrez de quels candidats à la présidentielle de 2027 vous êtes proche. Vos réponses restent dans votre navigateur.',
};

/** Les thèmes alternent, pour ne pas poser quatre questions de suite sur un seul. */
function enAlternant<T extends { question: { theme_id: string } }>(questions: T[]): T[] {
  const restantes = new Map<string, T[]>();
  for (const q of questions) {
    restantes.set(q.question.theme_id, [...(restantes.get(q.question.theme_id) ?? []), q]);
  }
  const ordre: T[] = [];
  while (ordre.length < questions.length) {
    for (const file of restantes.values()) {
      const q = file.shift();
      if (q) ordre.push(q);
    }
  }
  return ordre;
}

export default function PageTest() {
  if (!questionnaireActif()) {
    return (
      <section className="max-w-2xl space-y-4">
        <h1 className="text-3xl font-semibold">Le questionnaire n’est pas disponible</h1>
        <p className="leading-relaxed">
          Trop peu de positions sont documentées pour calculer un résultat sérieux.{' '}
          <Link href="/methodologie/#test" className="lien">
            Voir la méthode
          </Link>
        </p>
      </section>
    );
  }

  return (
    <Questionnaire
      questions={enAlternant(questionsActives()).map(({ question, positions }) => ({
        id: question.id,
        theme: {
          id: question.theme_id,
          libelle: getTheme(question.theme_id)?.libelle ?? question.theme_id,
        },
        intitule: question.intitule,
        contexte: question.contexte,
        positions,
      }))}
      candidats={idsEnLice().map((id) => {
        const { nom, prenom, photo, parti_id } = getCandidat(id)!;
        return { id, nom, prenom, photo, parti: getParti(parti_id)?.sigle ?? null };
      })}
    />
  );
}
