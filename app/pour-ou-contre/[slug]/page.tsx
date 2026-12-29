import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BoutonPartager from '@/components/BoutonPartager';
import GrilleAvis from '@/components/GrilleAvis';
import LienRetour from '@/components/LienRetour';
import { getCandidat, getTheme } from '@/lib/data';
import { nomComplet, pluriel } from '@/lib/format';
import { idsEnLice, questionsActives } from '@/lib/test';

export const dynamicParams = false;

export function generateStaticParams() {
  return questionsActives().map((q) => ({ slug: q.question.id }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const trouvee = questionsActives().find((q) => q.question.id === slug);
  if (!trouvee) return { title: 'Question introuvable' };
  return {
    title: trouvee.question.intitule,
    description: `${trouvee.question.intitule} Les positions des candidats à la présidentielle de 2027, avec leurs sources.`,
  };
}

export default async function PageQuestion({ params }: Params) {
  const { slug } = await params;
  const questions = questionsActives();
  const rang = questions.findIndex((q) => q.question.id === slug);
  if (rang === -1) notFound();
  const { question, positions } = questions[rang];
  const suivante = questions[(rang + 1) % questions.length].question;
  const muets = idsEnLice().filter((id) => !positions.some((p) => p.candidat_id === id));

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LienRetour href="/pour-ou-contre/" libelle="Toutes les questions" />
          <BoutonPartager titre={question.intitule} chemin={`/pour-ou-contre/${question.id}/`} />
        </div>
        <p className="text-sm">
          <Link href={`/themes/${question.theme_id}/`} className="lien">
            {getTheme(question.theme_id)?.libelle}
          </Link>
        </p>
        <h1 className="max-w-3xl text-3xl font-semibold sm:text-4xl">{question.intitule}</h1>
        <p className="max-w-2xl leading-relaxed text-stone-700 dark:text-stone-300">
          {question.contexte}
        </p>
      </header>

      <GrilleAvis positions={positions} />

      {muets.length > 0 && (
        <details className="carte p-4 text-sm">
          <summary className="cursor-pointer font-medium">
            Non communiqué : {muets.length} {pluriel(muets.length, 'candidat', 'candidats')}
          </summary>
          <p className="mt-2 leading-relaxed text-stone-600 dark:text-stone-400">
            Nous n’avons pas trouvé de position claire et sourcée pour{' '}
            {muets.map((id) => nomComplet(getCandidat(id)!)).join(', ')}.
          </p>
        </details>
      )}

      <Link
        href={`/pour-ou-contre/${suivante.id}/`}
        className="carte carte-interactive flex items-baseline justify-between gap-4 p-5"
      >
        <span>
          <span className="block text-sm text-stone-600 dark:text-stone-400">
            Question suivante
          </span>
          <span className="mt-1 block font-medium">{suivante.intitule}</span>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  );
}
