import type { Metadata } from 'next';
import Link from 'next/link';
import DerniereMiseAJour from '@/components/DerniereMiseAJour';
import { derniereMiseAJour, themes } from '@/lib/data';
import { questionsActives } from '@/lib/test';

export const metadata: Metadata = {
  title: 'Pour ou contre',
  description:
    'Des mesures concrètes, et ce que chaque candidat à la présidentielle de 2027 en a dit : pour, contre ou entre les deux, avec la source.',
};

export default function PagePourOuContre() {
  const questions = questionsActives();
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <DerniereMiseAJour date={derniereMiseAJour} />
        <h1 className="text-3xl font-semibold sm:text-4xl">Pour ou contre</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-stone-700 dark:text-stone-300">
          Une mesure, et ce que chaque candidat en a dit, avec la source.
        </p>
      </header>
      {themes.map((theme) => {
        const liste = questions.filter((q) => q.question.theme_id === theme.id);
        if (liste.length === 0) return null;
        return (
          <section key={theme.id} aria-labelledby={`t-${theme.id}`} className="space-y-3">
            <h2 id={`t-${theme.id}`} className="text-xl font-semibold">
              {theme.libelle}
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {liste.map(({ question, positions }) => {
                const n = (avis: string) => positions.filter((p) => p.avis === avis).length;
                return (
                  <li key={question.id}>
                    <Link
                      href={`/pour-ou-contre/${question.id}/`}
                      className="carte carte-interactive flex h-full flex-col justify-between gap-3 p-4"
                    >
                      <span className="font-medium leading-snug">{question.intitule}</span>
                      <span className="text-sm text-stone-600 dark:text-stone-400">
                        {n('favorable')} pour · {n('oppose')} contre
                        {n('nuance') > 0 && ` · ${n('nuance')} entre les deux`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
