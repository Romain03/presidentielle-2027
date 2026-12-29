import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import BadgeAvis from '@/components/BadgeAvis';
import IconeTheme from '@/components/IconeTheme';
import LienRetour from '@/components/LienRetour';
import DerniereMiseAJour from '@/components/DerniereMiseAJour';
import PositionsDuTheme, { type LigneTheme } from '@/components/PositionsDuTheme';
import { candidats, derniereMiseAJour, getTheme, propositionsDuCandidat, themes } from '@/lib/data';
import { pluriel } from '@/lib/format';
import { enLice } from '@/lib/schemas';
import { questionsActives } from '@/lib/test';
import { resumeDuCandidat } from '@/lib/vues';

export function generateStaticParams() {
  return themes.map((t) => ({ slug: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const theme = getTheme(slug);
  if (!theme) return { title: 'Thème introuvable' };
  return {
    title: theme.libelle,
    description: `Positions des candidats à l’élection présidentielle de 2027 sur le thème « ${theme.libelle} ».`,
  };
}

/** En dessous, le thème est signalé comme en cours de collecte. */
const SEUIL_COLLECTE = 4;

export default async function PageTheme({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = getTheme(slug);
  if (!theme) notFound();

  // Tous les candidats figurent dans le tableau, y compris ceux sans position :
  // l'absence est affichée, jamais silencieuse.
  const lignes: LigneTheme[] = candidats.map((candidat) => ({
    candidat: resumeDuCandidat(candidat.id)!,
    propositions: propositionsDuCandidat(candidat.id, theme.id),
  }));
  /*
    Deux comptes, et non un seul. Le tableau masque par défaut les pressentis et
    les retraits : annoncer « 1 position relevée » puis afficher un tableau vide
    sous « 0 sur 27 » était contradictoire pour le lecteur, alors que les deux
    chiffres étaient justes - ils ne portaient simplement pas sur le même
    ensemble. C'est le cas de la santé et du logement, dont les seules positions
    relevées appartiennent à des battus de la primaire socialiste.
  */
  const relevesEnLice = lignes
    .filter((ligne) => enLice(ligne.candidat.statut))
    .reduce((total, ligne) => total + ligne.propositions.length, 0);
  const releves = lignes.reduce((total, ligne) => total + ligne.propositions.length, 0);
  const relevesHorsLice = releves - relevesEnLice;

  return (
    <article className="space-y-10">
      <header className="space-y-2">
        <div className="mb-6">
          <LienRetour href="/themes/" libelle="Tous les thèmes" />
        </div>
        <IconeTheme id={theme.id} taille={26} />
        <h1 className="titre-page">{theme.libelle}</h1>
        <p className="introduction">{theme.description}</p>
        <DerniereMiseAJour date={derniereMiseAJour} />

        {/*
          Un thème peu couvert ne dit rien des programmes : il dit que les
          articles dépouillés n'en ont pas parlé. Le préciser sur le thème
          lui-même, et pas seulement dans la méthodologie.
        */}
        {releves < SEUIL_COLLECTE && (
          <p className="max-w-2xl note text-sm leading-relaxed text-encre-700 dark:text-encre-300">
            <strong className="font-semibold">Collecte en cours sur ce thème.</strong>{' '}
            {relevesEnLice === 0
              ? 'Aucune position n’y a été relevée chez les candidatures encore en course.'
              : `${relevesEnLice} ${pluriel(relevesEnLice, 'position y a été relevée', 'positions y ont été relevées')} chez les candidatures encore en course.`}{' '}
            {relevesHorsLice > 0 && (
              <>
                {relevesHorsLice}{' '}
                {pluriel(
                  relevesHorsLice,
                  'autre appartient à une candidature retirée ou pressentie, et n’apparaît qu’en décochant le filtre du tableau.',
                  'autres appartiennent à des candidatures retirées ou pressenties, et n’apparaissent qu’en décochant le filtre du tableau.',
                )}{' '}
              </>
            )}
            L’absence mesure nos relevés, pas le silence des candidats.
          </p>
        )}
      </header>

      {questionsActives().some((q) => q.question.theme_id === theme.id) && (
        <nav aria-label="Pour ou contre sur ce thème" className="space-y-4">
          <h2 className="titre-section">Pour ou contre</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {questionsActives()
              .filter((q) => q.question.theme_id === theme.id)
              .map(({ question, positions }) => {
                const n = (avis: string) => positions.filter((p) => p.avis === avis).length;
                return (
                  <li key={question.id}>
                    <Link
                      href={`/pour-ou-contre/${question.id}/`}
                      className="carte carte-interactive flex h-full flex-col justify-between gap-4 p-5"
                    >
                      <span className="font-titre text-lg font-bold leading-snug">
                        {question.intitule}
                      </span>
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
        </nav>
      )}

      <PositionsDuTheme lignes={lignes} />

      <AppelQuestionnaire />
    </article>
  );
}
