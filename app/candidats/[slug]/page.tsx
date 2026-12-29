import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BoutonPartager from '@/components/BoutonPartager';
import LienRetour from '@/components/LienRetour';
import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import BadgeAvis from '@/components/BadgeAvis';
import BadgeStatut from '@/components/BadgeStatut';
import BlocProposition from '@/components/BlocProposition';
import IconeTheme from '@/components/IconeTheme';
import DerniereMiseAJour from '@/components/DerniereMiseAJour';
import DocumentsProgramme from '@/components/DocumentsProgramme';
import LienSource from '@/components/LienSource';
import Sources from '@/components/Sources';
import CreditPhoto from '@/components/CreditPhoto';
import PastilleParti from '@/components/PastilleParti';
import PortraitCandidat from '@/components/PortraitCandidat';
import ParcoursCandidat from '@/components/ParcoursCandidat';
import Reperes from '@/components/Reperes';
import {
  candidats,
  documentsDuCandidat,
  getCandidat,
  getParti,
  propositionsDuCandidat,
  themes,
} from '@/lib/data';
import { questionsActives } from '@/lib/test';
import { formaterDate, nomComplet, elider, pluriel } from '@/lib/format';

export function generateStaticParams() {
  return candidats.map((c) => ({ slug: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const candidat = getCandidat(slug);
  if (!candidat) return { title: 'Candidat introuvable' };
  return {
    title: nomComplet(candidat),
    description: `Parcours, parti, soutiens et positions par thème ${elider('de', nomComplet(candidat))} pour l’élection présidentielle de 2027.`,
  };
}

export default async function PageCandidat({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const candidat = getCandidat(slug);
  if (!candidat) notFound();

  const parti = getParti(candidat.parti_id);
  const couverts = themes.filter((t) => propositionsDuCandidat(candidat.id, t.id).length > 0);
  const docs = documentsDuCandidat(candidat.id);
  // La fiche et ses positions sont relevées séparément : la plus récente fait foi.
  const releve = [candidat, ...propositionsDuCandidat(candidat.id)]
    .map((e) => e.derniere_verification)
    .sort()
    .at(-1)!;
  const muets = themes.filter(
    (theme) => propositionsDuCandidat(candidat.id, theme.id).length === 0,
  );

  const avis = questionsActives().flatMap(({ question, positions }) =>
    positions
      .filter((p) => p.candidat_id === candidat.id)
      .map((position) => ({ question, position })),
  );

  const positions = propositionsDuCandidat(candidat.id).length;
  const chiffres: [number, string][] = [
    [positions, pluriel(positions, 'position relevée', 'positions relevées')],
    [avis.length, pluriel(avis.length, 'avis pour ou contre', 'avis pour ou contre')],
    [docs.length, pluriel(docs.length, 'document publié', 'documents publiés')],
  ];

  return (
    <article className="space-y-12">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LienRetour href="/candidats/" libelle="Tous les candidats" />
          <BoutonPartager
            titre={`${nomComplet(candidat)} - positions pour la présidentielle 2027`}
            chemin={`/candidats/${candidat.id}/`}
          />
        </div>
        <div className="panneau flex flex-col items-center gap-6 text-center sm:flex-row sm:gap-9 sm:text-left">
          <PortraitCandidat candidat={candidat} taille={152} prioritaire />
          <div className="min-w-0 space-y-3">
            <h1 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">
              {nomComplet(candidat)}
            </h1>
            <PastilleParti parti={parti} avecFamille surFonce />
            <dl className="flex flex-wrap justify-center gap-x-8 gap-y-3 pt-2 sm:justify-start">
              {chiffres.map(([valeur, libelle]) => (
                <div key={libelle} className="flex flex-col-reverse">
                  <dt className="text-sm text-white/80">{libelle}</dt>
                  <dd className="font-titre text-3xl font-extrabold tabular-nums">{valeur}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <BadgeStatut statut={candidat.statut} />
          <span className="text-sm text-encre-600 dark:text-encre-400">
            {candidat.statut_date !== null
              ? `le ${formaterDate(candidat.statut_date)}`
              : 'date non vérifiée'}
          </span>
          {candidat.statut_sources.length > 0 && <Sources sources={candidat.statut_sources} />}
        </div>
        <DerniereMiseAJour date={releve} />

        {candidat.photo !== null && <CreditPhoto photo={candidat.photo} />}

        {candidat.liens_officiels.length > 0 && (
          <nav aria-label="Liens officiels">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {candidat.liens_officiels.map((lien) => (
                <li key={lien.url}>
                  <a
                    href={lien.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="underline decoration-encre-300 underline-offset-2 hover:decoration-encre-700 dark:decoration-encre-600"
                  >
                    {lien.libelle}
                    <span aria-hidden="true"> ↗</span>
                    <span className="sr-only"> (nouvelle fenêtre)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {docs.length > 0 && (
        <section aria-labelledby="documents" className="space-y-3">
          <h2 id="documents" className="titre-section">
            Documents de programme
          </h2>
          {/*
            Ces liens mènent au programme publié par le candidat, sans copie
            intermédiaire. Ce bloc a d'abord porté la mention que certains sites
            réclamaient une adresse électronique pour donner leur programme :
            vérification faite, aucun ne le fait, et la mention a été retirée.
          */}
          <DocumentsProgramme documents={docs} />
        </section>
      )}

      {avis.length > 0 && (
        <section aria-labelledby="avis" className="space-y-3">
          <h2 id="avis" className="titre-section">
            Pour ou contre
          </h2>
          <dl className="grid gap-x-8 md:grid-cols-2">
            {avis.map(({ question, position }) => (
              <div
                key={question.id}
                className="flex items-center justify-between gap-4 border-b border-encre-900/10 py-3 text-sm dark:border-white/15"
              >
                <dt>
                  <Link
                    href={`/pour-ou-contre/${question.id}/`}
                    className="underline-offset-2 hover:underline"
                  >
                    {question.intitule}
                  </Link>
                </dt>
                <dd className="shrink-0">
                  <BadgeAvis avis={position.avis} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="positions" className="space-y-4">
        <h2 id="positions" className="titre-section">
          Positions par thème
        </h2>
        <p className="text-sm text-encre-600 dark:text-encre-400">
          {couverts.length} {pluriel(couverts.length, 'thème renseigné', 'thèmes renseignés')} sur{' '}
          {themes.length}. Un thème absent est une lacune de nos relevés, pas un silence du
          candidat.
        </p>

        {couverts.length > 2 && (
          <nav aria-label="Aller à un thème" className="flex flex-wrap gap-2">
            {couverts.map((theme) => (
              <a key={theme.id} href={`#${theme.id}`} className="pastille">
                {theme.libelle}
              </a>
            ))}
          </nav>
        )}

        {/*
          Les thèmes sans position sont regroupés au lieu d'être intercalés un
          par un. Intercalés, ils doublaient la longueur de la page et il
          fallait franchir dix « Rien relevé » pour aller d'une position à la
          suivante. Chaque thème muet garde son ancre : les fiches de parti
          pointent vers /candidats/x/#theme.
        */}
        <div className="space-y-9">
          {themes
            .filter((theme) => propositionsDuCandidat(candidat.id, theme.id).length > 0)
            .map((theme) => (
              <section key={theme.id} id={theme.id} className="scroll-mt-32 space-y-3">
                <h3 className="flex items-center gap-3 font-titre text-xl font-bold">
                  <IconeTheme id={theme.id} />
                  <Link href={`/themes/${theme.id}/`} className="underline-offset-4 hover:underline">
                    {theme.libelle}
                  </Link>
                </h3>
                {propositionsDuCandidat(candidat.id, theme.id).map((proposition) => (
                  <BlocProposition key={proposition.id} proposition={proposition} />
                ))}
              </section>
            ))}
        </div>

        {muets.length > 0 && (
          <p className="text-sm leading-relaxed text-encre-600 dark:text-encre-400">
            Rien relevé par ce site à ce jour sur{' '}
            {muets.map((theme, i) => (
              <span key={theme.id} id={theme.id}>
                {i > 0 && (i === muets.length - 1 ? ' et ' : ', ')}
                <Link href={`/themes/${theme.id}/`} className="lien">
                  {theme.libelle.toLowerCase()}
                </Link>
              </span>
            ))}
            .
          </p>
        )}
      </section>
      <section aria-labelledby="reperes" className="space-y-3">
        <h2 id="reperes" className="titre-section">
          Repères
        </h2>
        <Reperes biographie={candidat.biographie} reference={candidat.derniere_verification} />
      </section>

      <section aria-labelledby="parcours" className="space-y-3">
        <h2 id="parcours" className="titre-section">
          Parcours
        </h2>
        <ParcoursCandidat jalons={candidat.parcours} />
      </section>

      <section aria-labelledby="soutiens" className="space-y-3">
        <h2 id="soutiens" className="titre-section">
          Soutiens{candidat.soutiens.length > 0 && ` (${candidat.soutiens.length})`}
        </h2>
        {candidat.soutiens.length === 0 ? (
          <p className="text-sm text-encre-600 dark:text-encre-400">
            Aucun soutien sourcé n’est renseigné à ce stade.
          </p>
        ) : (
          /* Replié au-delà de quelques noms : cinquante-quatre soutiens
             repoussaient tout le reste de la fiche hors de l'écran. */
          <details open={candidat.soutiens.length <= 8}>
            <summary className="cursor-pointer text-sm text-encre-600 underline decoration-encre-300 underline-offset-2 hover:text-encre-900 dark:text-encre-400 dark:decoration-encre-600 dark:hover:text-encre-100">
              Afficher les {candidat.soutiens.length} soutiens recensés
            </summary>
            <ul className="mt-3 space-y-2">
              {candidat.soutiens.map((soutien) => (
                <li key={soutien.libelle} className="space-y-1 text-sm">
                  <span className="block text-encre-700 dark:text-encre-300">
                    {soutien.libelle}
                  </span>
                  <LienSource source={soutien.source} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {candidat.precisions.length > 0 && (
        <section aria-labelledby="precisions" className="space-y-3">
          <h2 id="precisions" className="titre-section">
            Précisions factuelles
          </h2>
          <ul className="space-y-3">
            {candidat.precisions.map((precision) => (
              <li
                key={precision.source.url + precision.libelle.slice(0, 20)}
                className="space-y-1.5 carte p-4 text-sm"
              >
                <p className="leading-relaxed text-encre-700 dark:text-encre-300">
                  {precision.libelle}
                </p>
                <LienSource source={precision.source} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <AppelQuestionnaire />
    </article>
  );
}
