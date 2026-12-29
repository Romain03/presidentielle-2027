import Link from 'next/link';
import { questionnaireActif, questionsActives } from '@/lib/test';

/** Invitation au questionnaire, en bas des pages de consultation. */
export default function AppelQuestionnaire() {
  if (!questionnaireActif()) return null;
  return (
    <aside aria-label="Questionnaire" className="panneau flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <p className="font-titre text-2xl font-bold leading-tight sm:text-3xl">
          De quels candidats êtes-vous proche ?
        </p>
        <p className="max-w-xl text-white/80">
          {questionsActives().length} mesures, sans inscription. Vos réponses restent dans votre
          navigateur.
        </p>
      </div>
      <Link href="/test/" className="bouton bouton-accent shrink-0">
        Faire le questionnaire
      </Link>
    </aside>
  );
}
