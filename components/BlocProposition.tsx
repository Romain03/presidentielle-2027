import BadgeNature from './BadgeNature';
import LienSource from './LienSource';
import Sources from './Sources';
import { formaterIndicateur } from '@/lib/comparateur';
import { formaterDateCourte } from '@/lib/format';
import type { Proposition } from '@/lib/schemas';

export default function BlocProposition({ proposition }: { proposition: Proposition }) {
  return (
    <article className="carte space-y-3.5 p-5">
      <BadgeNature proposition={proposition} />

      <p className="text-lg font-medium leading-relaxed">{proposition.resume}</p>

      {proposition.indicateurs.length > 0 && (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-papier-ombre/60 px-3.5 py-2.5 text-sm dark:bg-nuit/50">
          {proposition.indicateurs.map((indicateur) => (
            <div key={indicateur.libelle} className="min-w-0">
              <dt className="text-xs text-encre-600 dark:text-encre-400">{indicateur.libelle}</dt>
              <dd className="font-medium tabular-nums">{formaterIndicateur(indicateur)}</dd>
            </div>
          ))}
        </dl>
      )}

      {proposition.citation !== null && (
        <blockquote className="border-l-3 border-primaire/40 pl-3.5 italic leading-relaxed text-encre-700 dark:border-primaire-clair/50 dark:text-encre-300">
          «&nbsp;{proposition.citation}&nbsp;»
        </blockquote>
      )}

      <details className="group">
        <summary className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-encre-600 transition-colors hover:text-encre-900 dark:text-encre-400 dark:hover:text-encre-100">
          <span aria-hidden="true" className="transition-transform group-open:rotate-90">
            ›
          </span>
          Détail de la proposition
        </summary>
        <p className="mt-2.5 text-sm leading-relaxed text-encre-700 dark:text-encre-300">
          {proposition.detail}
        </p>
      </details>

      <footer className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-encre-900/6 pt-3 dark:border-white/8">
        <Sources sources={proposition.sources} />
        <span className="text-xs text-encre-600 dark:text-encre-400">
          Relevé le {formaterDateCourte(proposition.derniere_verification)}
        </span>
      </footer>
    </article>
  );
}
