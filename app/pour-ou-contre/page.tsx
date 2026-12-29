import type { Metadata } from 'next';
import Link from 'next/link';
import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import BadgeAvis from '@/components/BadgeAvis';
import EntetePage from '@/components/EntetePage';
import IconeTheme from '@/components/IconeTheme';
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
    <div className="space-y-10">
      <EntetePage etiquette={`${questions.length} mesures`} titre="Pour ou contre" date={derniereMiseAJour}>
        <p>Une mesure, et ce que chaque candidat en a dit, avec la source.</p>
      </EntetePage>
      <nav aria-label="Thèmes" className="flex flex-wrap gap-2">
        {themes
          .filter((theme) => questions.some((q) => q.question.theme_id === theme.id))
          .map((theme) => (
            <a key={theme.id} href={`#${theme.id}`} className="pastille">
              {theme.libelle}
            </a>
          ))}
      </nav>
      {themes.map((theme) => {
        const liste = questions.filter((q) => q.question.theme_id === theme.id);
        if (liste.length === 0) return null;
        return (
          <section
            key={theme.id}
            id={theme.id}
            aria-labelledby={`t-${theme.id}`}
            className="scroll-mt-32 space-y-4"
          >
            <h2 id={`t-${theme.id}`} className="titre-section flex items-center gap-3">
              <IconeTheme id={theme.id} />
              {theme.libelle}
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {liste.map(({ question, positions }) => {
                const n = (avis: string) => positions.filter((p) => p.avis === avis).length;
                return (
                  <li key={question.id}>
                    <Link
                      href={`/pour-ou-contre/${question.id}/`}
                      className="carte carte-interactive flex h-full flex-col justify-between gap-5 p-5"
                    >
                      <span className="font-titre text-lg font-bold leading-snug">{question.intitule}</span>
                      <span className="flex flex-wrap gap-2">
                        <BadgeAvis avis="favorable" nombre={n('favorable')} />
                        <BadgeAvis avis="oppose" nombre={n('oppose')} />
                        {n('nuance') > 0 && <BadgeAvis avis="nuance" nombre={n('nuance')} />}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <AppelQuestionnaire />
    </div>
  );
}
