'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import ExtraitPosition from './ExtraitPosition';
import PortraitCandidat from './PortraitCandidat';
import { nomComplet, pluriel } from '@/lib/format';
import { LIBELLES_AVIS, type Photo, type PositionQuestion } from '@/lib/schemas';
import { REPONSES, accord, agreger, type Affinite, type Reponses } from '@/lib/test-calcul';

export interface QuestionClient {
  id: string;
  theme: { id: string; libelle: string };
  intitule: string;
  contexte: string;
  positions: PositionQuestion[];
}

export interface CandidatClient {
  id: string;
  nom: string;
  prenom: string;
  photo: Photo | null;
  parti: string | null;
}

type Etape = 'accueil' | 'questions' | 'priorites' | 'resultats';

const libelleReponse = (valeur: number | null | undefined) =>
  REPONSES.find((r) => r.valeur === valeur)?.libelle ?? 'Sans avis';

/**
 * Questionnaire, une question par écran.
 *
 * Tout reste en mémoire dans la page : rien n'est envoyé, enregistré ni placé
 * dans l'adresse. Aucun nom n'apparaît avant le résultat.
 */
export default function Questionnaire({
  questions,
  candidats,
}: {
  questions: QuestionClient[];
  candidats: CandidatClient[];
}) {
  const [etape, setEtape] = useState<Etape>('accueil');
  const [index, setIndex] = useState(0);
  const [reponses, setReponses] = useState<Reponses>({});
  const [prioritaires, setPrioritaires] = useState<string[]>([]);
  const titre = useRef<HTMLHeadingElement>(null);
  const premierRendu = useRef(true);

  // À chaque écran, le titre reprend le focus : clavier et lecteurs d'écran
  // repartent du bon endroit, et la page revient en haut.
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    titre.current?.focus({ preventScroll: true });
  }, [etape, index]);

  const themes = useMemo(
    () => [...new Map(questions.map((q) => [q.theme.id, q.theme])).values()],
    [questions],
  );

  function repondre(valeur: number | null) {
    setReponses((r) => ({ ...r, [questions[index].id]: valeur }));
    if (index + 1 < questions.length) setIndex(index + 1);
    else setEtape('priorites');
  }

  function recommencer() {
    setReponses({});
    setPrioritaires([]);
    setIndex(0);
    setEtape('accueil');
  }

  if (etape === 'accueil') {
    return (
      <section className="mx-auto max-w-2xl space-y-6 py-2 sm:py-8">
        <h1 ref={titre} tabIndex={-1} className="text-4xl font-semibold outline-none sm:text-5xl">
          De quels candidats êtes-vous proche ?
        </h1>
        <p className="text-lg leading-relaxed text-stone-700 dark:text-stone-300">
          {questions.length} mesures concrètes. Donnez votre avis, puis découvrez les candidats
          qui ont pris les mêmes positions.
        </p>
        <button type="button" onClick={() => setEtape('questions')} className="bouton">
          Commencer
        </button>
        <ul className="space-y-2 border-t border-stone-900/10 pt-5 text-sm leading-relaxed text-stone-700 dark:border-white/15 dark:text-stone-300">
          <li>Vos réponses restent dans votre navigateur. Rien n’est envoyé ni enregistré.</li>
          <li>Les noms des candidats n’apparaissent qu’à la fin.</li>
          <li>Le résultat mesure une proximité sur des mesures. Ce n’est pas une consigne de vote.</li>
        </ul>
      </section>
    );
  }

  if (etape === 'questions') {
    const question = questions[index];
    const donnee = question.id in reponses ? reponses[question.id] : undefined;
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between text-sm text-stone-600 dark:text-stone-400">
            <span>{question.theme.libelle}</span>
            <span className="tabular-nums">
              Question {index + 1} sur {questions.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Avancement du questionnaire"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={index + 1}
            className="h-1.5 overflow-hidden rounded-full bg-stone-900/10 dark:bg-white/15"
          >
            <div
              className="h-full rounded-full bg-stone-900 transition-[width] dark:bg-stone-100"
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="space-y-3 sm:min-h-44">
          <h1
            ref={titre}
            tabIndex={-1}
            className="text-2xl font-semibold outline-none sm:text-3xl"
          >
            {question.intitule}
          </h1>
          <p className="leading-relaxed text-stone-700 dark:text-stone-300">{question.contexte}</p>
        </div>

        <div role="group" aria-label="Votre réponse" className="grid gap-2.5">
          {REPONSES.map((r) => (
            <button
              key={r.valeur}
              type="button"
              aria-pressed={donnee === r.valeur}
              onClick={() => repondre(r.valeur)}
              className="choix"
            >
              {r.libelle}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={donnee === null}
            onClick={() => repondre(null)}
            className="choix choix-discret"
          >
            Sans avis
          </button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => (index === 0 ? setEtape('accueil') : setIndex(index - 1))}
            className="lien min-h-11"
          >
            ← Précédente
          </button>
          {donnee !== undefined && (
            <button
              type="button"
              onClick={() =>
                index + 1 < questions.length ? setIndex(index + 1) : setEtape('priorites')
              }
              className="lien min-h-11"
            >
              Suivante →
            </button>
          )}
        </div>
      </section>
    );
  }

  if (etape === 'priorites') {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-3">
          <h1 ref={titre} tabIndex={-1} className="text-3xl font-semibold outline-none">
            Quels thèmes comptent le plus pour vous ?
          </h1>
          <p className="leading-relaxed text-stone-700 dark:text-stone-300">
            Ils compteront double. Vous pouvez n’en choisir aucun.
          </p>
        </div>
        <div role="group" aria-label="Thèmes prioritaires" className="grid gap-2.5 sm:grid-cols-2">
          {themes.map((theme) => {
            const choisi = prioritaires.includes(theme.id);
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={choisi}
                onClick={() =>
                  setPrioritaires((p) =>
                    choisi ? p.filter((id) => id !== theme.id) : [...p, theme.id],
                  )
                }
                className="choix"
              >
                {theme.libelle}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => setEtape('resultats')} className="bouton">
            Voir mon résultat
          </button>
          <button
            type="button"
            onClick={() => setEtape('questions')}
            className="lien min-h-11 text-sm"
          >
            ← Revenir aux questions
          </button>
        </div>
      </section>
    );
  }

  return (
    <ResultatsQuestionnaire
      titre={titre}
      questions={questions}
      candidats={candidats}
      reponses={reponses}
      prioritaires={prioritaires}
      onModifier={() => {
        setIndex(0);
        setEtape('questions');
      }}
      onRecommencer={recommencer}
    />
  );
}

function ResultatsQuestionnaire({
  titre,
  questions,
  candidats,
  reponses,
  prioritaires,
  onModifier,
  onRecommencer,
}: {
  titre: React.RefObject<HTMLHeadingElement | null>;
  questions: QuestionClient[];
  candidats: CandidatClient[];
  reponses: Reponses;
  prioritaires: string[];
  onModifier: () => void;
  onRecommencer: () => void;
}) {
  const parId = useMemo(() => new Map(candidats.map((c) => [c.id, c])), [candidats]);
  const { questionsRepondues, classes, nonClasses } = useMemo(
    () =>
      agreger(
        questions.map((q) => ({
          id: q.id,
          themeId: q.theme.id,
          positions: q.positions.map((p) => ({ candidatId: p.candidat_id, avis: p.avis })),
        })),
        candidats.map((c) => c.id),
        reponses,
        prioritaires,
      ),
    [questions, candidats, reponses, prioritaires],
  );
  const premiers = classes.slice(0, 3).map((c) => c.id);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 ref={titre} tabIndex={-1} className="text-3xl font-semibold outline-none sm:text-4xl">
          Votre résultat
        </h1>
        {classes.length > 0 ? (
          <p className="max-w-2xl leading-relaxed text-stone-700 dark:text-stone-300">
            C’est une proximité sur {questionsRepondues}{' '}
            {pluriel(questionsRepondues, 'mesure', 'mesures')}, pas une consigne de vote. Quelques
            points d’écart ne veulent rien dire, surtout quand peu de questions sont comparées.
          </p>
        ) : (
          <p className="max-w-2xl leading-relaxed text-stone-700 dark:text-stone-300">
            Vous avez donné trop peu d’avis pour calculer un résultat. Répondez à quelques
            questions de plus.
          </p>
        )}
        <div className="flex flex-wrap gap-x-5 text-sm">
          <button type="button" onClick={onModifier} className="lien min-h-11">
            Revoir mes réponses
          </button>
          <button type="button" onClick={onRecommencer} className="lien min-h-11">
            Recommencer
          </button>
          {premiers.length > 1 && (
            <Link
              href={`/comparateur/?c=${premiers.join(',')}`}
              className="lien inline-flex min-h-11 items-center"
            >
              Comparer les {premiers.length} premiers
            </Link>
          )}
        </div>
      </header>

      {classes.length > 0 && (
        <ol className="space-y-3">
          {classes.map((affinite) => (
            <LigneCandidat
              key={affinite.id}
              affinite={affinite}
              candidat={parId.get(affinite.id)!}
              questions={questions}
              reponses={reponses}
              repondues={questionsRepondues}
            />
          ))}
        </ol>
      )}

      {classes.length > 0 && nonClasses.length > 0 && (
        <section className="space-y-3" aria-labelledby="non-classes">
          <h2 id="non-classes" className="text-xl font-semibold">
            Pas assez de positions connues
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-stone-700 dark:text-stone-300">
            Nous n’avons pas trouvé assez de positions claires de ces candidats sur vos questions.
            Ils n’ont donc pas de score. Cela ne dit rien de leur programme.
          </p>
          <ul className="flex flex-wrap gap-2">
            {nonClasses.map(({ id, comparees }) => (
              <li key={id}>
                <Link
                  href={`/candidats/${id}/`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-stone-900/15 px-3.5 text-sm hover:bg-creme-ombre dark:border-nuit-bord dark:hover:bg-nuit-clair"
                >
                  {nomComplet(parId.get(id)!)}
                  <span className="text-xs text-stone-600 dark:text-stone-400">{comparees}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function LigneCandidat({
  affinite,
  candidat,
  questions,
  reponses,
  repondues,
}: {
  affinite: Affinite;
  candidat: CandidatClient;
  questions: QuestionClient[];
  reponses: Reponses;
  repondues: number;
}) {
  const detail = questions
    .filter((q) => typeof reponses[q.id] === 'number')
    .map((question) => ({
      question,
      reponse: reponses[question.id] as number,
      position: question.positions.find((p) => p.candidat_id === candidat.id),
    }));
  const themes = [...new Map(detail.map((d) => [d.question.theme.id, d.question.theme])).values()];

  return (
    <li className="carte">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3.5 p-4 [&::-webkit-details-marker]:hidden">
          <PortraitCandidat candidat={candidat} taille={52} />
          <span className="min-w-0 flex-1 space-y-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                <span className="sr-only">Rang {affinite.rang} : </span>
                {nomComplet(candidat)}
              </span>
              <span className="text-lg font-semibold tabular-nums">{affinite.score} %</span>
            </span>
            <span
              aria-hidden="true"
              className="block h-2 overflow-hidden rounded-full bg-stone-900/10 dark:bg-white/15"
            >
              <span
                className="block h-full rounded-full bg-stone-800 dark:bg-stone-200"
                style={{ width: `${affinite.score}%` }}
              />
            </span>
            <span className="flex justify-between gap-3 text-xs text-stone-600 dark:text-stone-400">
              <span>
                {affinite.comparees} questions comparées sur {repondues}
              </span>
              <span className="underline underline-offset-2 group-open:hidden">Détail</span>
              <span className="hidden underline underline-offset-2 group-open:inline">Fermer</span>
            </span>
          </span>
        </summary>
        <div className="space-y-5 border-t border-stone-900/10 p-4 dark:border-white/10">
          <p className="flex flex-wrap gap-x-5 text-sm">
            <Link href={`/candidats/${candidat.id}/`} className="lien py-1">
              Voir sa fiche
            </Link>
            <Link href={`/comparateur/?c=${candidat.id}`} className="lien py-1">
              Le comparer à un autre
            </Link>
          </p>
          {themes.map((theme) => {
            const lignes = detail.filter((d) => d.question.theme.id === theme.id);
            const accords = lignes
              .map((d) => (d.position ? accord(d.reponse, d.position.avis) : null))
              .filter((a): a is number => a !== null);
            return (
              <section key={theme.id} className="space-y-2.5">
                <h3 className="flex items-baseline justify-between gap-3 font-semibold">
                  {theme.libelle}
                  <span className="text-sm font-normal tabular-nums text-stone-600 dark:text-stone-400">
                    {accords.length > 0
                      ? `${Math.round((accords.reduce((s, a) => s + a, 0) / accords.length) * 100)} %`
                      : 'non comparé'}
                  </span>
                </h3>
                <ul className="space-y-3">
                  {lignes.map(({ question, reponse, position }) => (
                    <li
                      key={question.id}
                      className="space-y-1 border-l-2 border-stone-900/15 pl-3 text-sm leading-relaxed dark:border-white/20"
                    >
                      <Link href={`/pour-ou-contre/${question.id}/`} className="font-medium hover:underline">
                        {question.intitule}
                      </Link>
                      <p className="text-stone-700 dark:text-stone-300">
                        Vous : {libelleReponse(reponse).toLowerCase()}. Position :{' '}
                        <strong className="font-semibold">
                          {position ? LIBELLES_AVIS[position.avis].toLowerCase() : 'non communiquée'}
                        </strong>
                        {position?.avis === 'nuance' && ' (non comptée dans le score)'}.
                      </p>
                      {position && <ExtraitPosition position={position} />}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </details>
    </li>
  );
}
