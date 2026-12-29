import type { Metadata } from 'next';
import Link from 'next/link';
import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import EntetePage from '@/components/EntetePage';
import IconeTheme from '@/components/IconeTheme';
import { derniereMiseAJour, propositionsDuTheme, themes } from '@/lib/data';
import { pluriel } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Thèmes',
  description:
    'Les douze thèmes suivis pour l’élection présidentielle de 2027, avec les positions de tous les candidats.',
};

export default function PageThemes() {
  return (
    <div className="space-y-8">
      <EntetePage etiquette={`${themes.length} thèmes`} titre="Les thèmes" date={derniereMiseAJour}>
        <p>Sur chaque thème, les positions de tous les candidats, présentées de la même façon.</p>
      </EntetePage>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((theme) => {
          const nombre = new Set(propositionsDuTheme(theme.id).map((p) => p.candidat_id)).size;
          return (
            <li key={theme.id}>
              <Link
                href={`/themes/${theme.id}/`}
                className="carte carte-interactive flex h-full flex-col gap-3 p-5"
              >
                <span className="flex items-center gap-3">
                  <IconeTheme id={theme.id} />
                  <span className="font-titre text-xl font-bold leading-tight">{theme.libelle}</span>
                </span>
                <span className="text-sm leading-relaxed text-encre-700 dark:text-encre-300">
                  {theme.description}
                </span>
                <span className="mt-auto pt-1 text-sm font-semibold text-primaire dark:text-primaire-clair">
                  {nombre} {pluriel(nombre, 'candidat', 'candidats')}{' '}
                  <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <AppelQuestionnaire />
    </div>
  );
}
