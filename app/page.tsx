import Link from 'next/link';
import BadgeAvis from '@/components/BadgeAvis';
import CalendrierScrutin from '@/components/CalendrierScrutin';
import IconeTheme from '@/components/IconeTheme';
import PortraitCandidat from '@/components/PortraitCandidat';
import { candidats, documents, getCandidat, getParti, nombrePropositions, statistiques, themes } from '@/lib/data';
import { nomComplet, nomListe, pluriel } from '@/lib/format';
import { enLice, type Avis } from '@/lib/schemas';
import { questionnaireActif, questionsActives, type QuestionPositions } from '@/lib/test';

/**
 * Les trois questions de l'accueil sont choisies par une règle, pas à la main :
 * les plus partagées et les plus documentées, une seule par thème.
 */
function questionsPartagees(): QuestionPositions[] {
  const n = (q: QuestionPositions, avis: Avis) => q.positions.filter((p) => p.avis === avis).length;
  const partage = (q: QuestionPositions) => Math.min(n(q, 'favorable'), n(q, 'oppose'));
  const vus = new Set<string>();
  return questionsActives()
    .sort((a, b) => partage(b) - partage(a) || b.positions.length - a.positions.length)
    .filter(({ question }) => !vus.has(question.theme_id) && vus.add(question.theme_id))
    .slice(0, 3);
}

function Camp({ question, avis }: { question: QuestionPositions; avis: Avis }) {
  const membres = question.positions.filter((p) => p.avis === avis);
  return (
    <span className="block">
      <BadgeAvis avis={avis} nombre={membres.length} />
      <span className="mt-2 flex flex-wrap gap-1.5">
        {membres.map((p) => (
          <span key={p.candidat_id} title={nomComplet(getCandidat(p.candidat_id)!)}>
            <PortraitCandidat candidat={getCandidat(p.candidat_id)!} taille={36} />
          </span>
        ))}
      </span>
    </span>
  );
}

export default function Accueil() {
  const engages = candidats.filter((c) => enLice(c.statut));
  const actif = questionnaireActif();
  const nombre = questionsActives().length;

  return (
    <div className="space-y-14 sm:space-y-20">
      <section className="panneau grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:p-14">
        <div>
          <p className="etiquette">Premier tour le 11 avril, second tour le 25 avril</p>
          <h1 className="mt-5 text-[2.75rem] font-extrabold leading-none tracking-[-0.035em] sm:text-6xl">
            Qui propose quoi en 2027&nbsp;?
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">
            Les positions des candidats à la présidentielle, thème par thème, avec la source de
            chacune.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {actif && (
              <Link href="/test/" className="bouton bouton-accent">
                Répondre au questionnaire
              </Link>
            )}
            <Link href="/comparateur/" className="bouton bouton-clair">
              Comparer des candidats
            </Link>
          </div>
          {actif && (
            <p className="mt-4 text-sm text-white/75">
              {nombre} mesures, sans inscription. Vos réponses restent dans votre navigateur.
            </p>
          )}
        </div>
        {/* Tous les candidats, même taille, ordre alphabétique : aucun n'est mis en avant. */}
        <ul className="grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-6 lg:gap-3">
          {engages.map((candidat) => (
            <li key={candidat.id}>
              <Link
                href={`/candidats/${candidat.id}/`}
                title={nomComplet(candidat)}
                className="mosaique block rounded-full"
              >
                <PortraitCandidat candidat={candidat} taille={72} prioritaire />
                {candidat.photo === null && <span className="sr-only">{nomComplet(candidat)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [statistiques.enLice, 'candidatures déclarées'],
          [statistiques.propositions, 'positions sourcées'],
          [documents.length, 'documents de programme'],
          [nombre, 'mesures pour ou contre'],
        ].map(([valeur, libelle]) => (
          <div key={libelle} className="flex flex-col-reverse">
            <dt className="text-sm text-encre-700 dark:text-encre-300">{libelle}</dt>
            <dd className="font-titre text-4xl font-extrabold tabular-nums tracking-tight text-primaire sm:text-5xl dark:text-primaire-clair">
              {valeur}
            </dd>
          </div>
        ))}
      </dl>

      {actif && (
        <section aria-labelledby="debats" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="debats" className="titre-section">
              Pour ou contre
            </h2>
            <Link href="/pour-ou-contre/" className="lien py-1 text-sm">
              Voir les {nombre} questions
            </Link>
          </div>
          <ul className="grid gap-4 lg:grid-cols-3">
            {questionsPartagees().map((q) => (
              <li key={q.question.id}>
                <Link
                  href={`/pour-ou-contre/${q.question.id}/`}
                  className="carte carte-interactive flex h-full flex-col justify-between gap-6 p-5"
                >
                  <span className="font-titre text-xl font-bold leading-snug">
                    {q.question.intitule}
                  </span>
                  <span className="grid grid-cols-2 gap-4 border-t border-encre-900/10 pt-4 dark:border-white/15">
                    <Camp question={q} avis="favorable" />
                    <Camp question={q} avis="oppose" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="themes" className="space-y-5">
        <h2 id="themes" className="titre-section">
          Choisir un thème
        </h2>
        <ul className="grid grid-cols-1 gap-3 min-[26rem]:grid-cols-2 lg:grid-cols-4">
          {themes.map((theme) => (
            <li key={theme.id}>
              <Link
                href={`/themes/${theme.id}/`}
                className="carte carte-interactive flex h-full items-center gap-3 p-3.5 font-semibold leading-tight"
              >
                <IconeTheme id={theme.id} />
                <span className="min-w-0">{theme.libelle}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="en-lice" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="en-lice" className="titre-section">
            Les {statistiques.enLice} candidats déclarés
          </h2>
          <Link href="/candidats/" className="lien py-1 text-sm">
            Chercher et filtrer
          </Link>
        </div>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {engages.map((candidat) => {
            const parti = getParti(candidat.parti_id);
            const positions = nombrePropositions(candidat.id);
            return (
              <li key={candidat.id}>
                <Link
                  href={`/candidats/${candidat.id}/`}
                  className="group flex items-center gap-3 rounded-xl py-2"
                >
                  <PortraitCandidat candidat={candidat} taille={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium underline-offset-4 group-hover:underline">
                      {nomListe(candidat)}
                    </span>
                    <span className="block truncate text-sm text-encre-600 dark:text-encre-400">
                      {parti ? parti.sigle : 'Sans étiquette'}
                      {positions > 0
                        ? ` · ${positions} ${pluriel(positions, 'position', 'positions')}`
                        : ' · positions à relever'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="max-w-2xl text-sm leading-relaxed text-encre-600 dark:text-encre-400">
          Ordre alphabétique. La liste officielle sera connue après le dépôt des parrainages. Le
          nombre de positions reflète nos relevés, pas la richesse d’un programme.{' '}
          <Link href="/methodologie/" className="lien">
            Notre méthode
          </Link>
        </p>
      </section>

      <CalendrierScrutin />
    </div>
  );
}
