import type { Metadata } from 'next';
import Link from 'next/link';
import DerniereMiseAJour from '@/components/DerniereMiseAJour';
import BadgeNature from '@/components/BadgeNature';
import BadgeStatut from '@/components/BadgeStatut';
import { candidats, derniereMiseAJour, sourcesDesPropositions, statistiques } from '@/lib/data';
import { LIBELLES_FAMILLE, STATUTS, type Proposition } from '@/lib/schemas';

export const metadata: Metadata = {
  title: 'Méthodologie',
  description:
    'Sources, règles de rédaction, critères d’inclusion et limites connues des données publiées sur ce site.',
};

/**
 * Propositions fictives servant uniquement à montrer les trois repères. Elles
 * ne sont jamais affichées comme des données : seuls leur nature et leur type
 * de source comptent ici.
 */
const SOURCE_FICTIVE = {
  url: 'https://example.org',
  titre: 'Exemple',
  date: '2026-01-01',
};

const EXEMPLE_BASE: Omit<Proposition, 'nature' | 'sources'> = {
  id: 'exemple',
  candidat_id: 'exemple',
  theme_id: 'exemple',
  resume: 'Exemple de mesure servant à illustrer les repères.',
  detail: 'Exemple de mesure servant à illustrer les repères.',
  citation: null,
  indicateurs: [],
  programme_anterieur: null,
  derniere_verification: '2026-01-01',
};

const EXEMPLES: Record<'programme' | 'rapporte' | 'declaration', Proposition> = {
  programme: {
    ...EXEMPLE_BASE,
    nature: 'programme_officiel',
    sources: [{ ...SOURCE_FICTIVE, type: 'programme-officiel' }],
  },
  rapporte: {
    ...EXEMPLE_BASE,
    nature: 'programme_officiel',
    sources: [{ ...SOURCE_FICTIVE, type: 'article-de-presse' }],
  },
  declaration: {
    ...EXEMPLE_BASE,
    nature: 'declaration_publique',
    sources: [{ ...SOURCE_FICTIVE, type: 'interview' }],
  },
};

const CORRESPONDANCE_FAMILLES: { famille: keyof typeof LIBELLES_FAMILLE; nuances: string }[] = [
  { famille: 'extreme-gauche', nuances: 'EXG' },
  { famille: 'gauche', nuances: 'FI, COM, SOC, RDG, UG, DVG' },
  { famille: 'ecologistes', nuances: 'VEC, ECO' },
  { famille: 'centre', nuances: 'ENS, UDI, DVC' },
  { famille: 'droite', nuances: 'LR, DVD, DSV' },
  { famille: 'extreme-droite', nuances: 'RN, REC, UXD, EXD' },
  { famille: 'regionalistes', nuances: 'REG' },
  { famille: 'divers', nuances: 'DIV et nuances non classées' },
];

export default function PageMethodologie() {
  return (
    <article className="space-y-10">
      <header className="space-y-2">
        <DerniereMiseAJour date={derniereMiseAJour} />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Méthodologie</h1>
        <p className="max-w-2xl text-sm text-stone-700 dark:text-stone-300">
          Comment nous choisissons, vérifions et présentons les positions. Le site ne juge aucune
          mesure et ne recommande aucun vote.
        </p>
      </header>

      <section aria-labelledby="sources" className="max-w-2xl space-y-3">
        <h2 id="sources" className="text-lg font-semibold">
          Sources
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Chaque position porte une source et une date. Sans elles, le site ne se construit pas. Nous cherchons dans cet ordre :
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <li><strong className="font-semibold">les mots du candidat</strong> : son programme, son site de campagne, le site de son parti quand il le dirige ou qu’il en est le candidat ;</li>
          <li><strong className="font-semibold">le service public, les chaînes parlementaires et les agences de presse</strong> ;</li>
          <li><strong className="font-semibold">les autres titres de presse</strong>, s’ils rapportent une déclaration identifiable.</li>
        </ul>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Chaque article est lu en entier. Un changement de statut demande deux rédactions indépendantes. Un article payant ne sert jamais de source unique, car vous ne pourriez pas le vérifier.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Nous écartons les agrégateurs de programmes, les autres comparateurs et les documents de campagnes passées. La position d’un parti n’est pas attribuée à son candidat sans preuve qu’il la porte.
        </p>
        <div className="note space-y-2 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <p>
            {sourcesDesPropositions.auxMotsDuCandidat} propositions sur {statistiques.propositions}{' '}
            viennent directement des mots du candidat. Les autres passent par la presse.{' '}
            {sourcesDesPropositions.sourceUnique} n’ont qu’une seule source.
          </p>
          <details>
            <summary className="cursor-pointer font-medium">
              Voir les {sourcesDesPropositions.medias.length} sources utilisées
            </summary>
            <ul className="mt-2 space-y-0.5">
              {sourcesDesPropositions.medias.map((media) => (
                <li key={media.hote} className="flex justify-between gap-3">
                  <span className="min-w-0 break-words">{media.hote}</span>
                  <span className="shrink-0 tabular-nums">{media.nombre}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      <section aria-labelledby="test" className="max-w-2xl space-y-3">
        <h2 id="test" className="text-lg font-semibold">
          Le questionnaire et « Pour ou contre »
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-semibold">Les questions.</strong> Chacune porte sur une mesure concrète. Elle est posée si au moins quatre candidats ont une position connue, avec au moins un pour et un contre.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-semibold">Les positions.</strong> Un candidat est classé « pour », « contre » ou « position intermédiaire » à partir d’un extrait recopié mot pour mot, affiché avec sa source. Rien n’est déduit de son parti ou de sa réputation. Sans phrase claire, il est « non communiqué ».
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-semibold">Le calcul.</strong> Si le candidat est pour, « tout à fait d’accord » vaut 100 %, « plutôt d’accord » 75 %, « plutôt pas d’accord » 25 % et « pas du tout d’accord » 0 %. C’est l’inverse s’il est contre. Le score est la moyenne de ces valeurs. Un thème prioritaire compte double.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <li>« Sans avis » et les positions manquantes ne comptent ni pour ni contre personne.</li>
          <li>Une position intermédiaire est affichée, mais pas comptée : la compter au milieu avantagerait les candidats nuancés.</li>
          <li>Un candidat a un score s’il est comparable sur au moins un tiers de vos réponses, et sur cinq au minimum. Les autres sont listés à part.</li>
          <li>À score égal, les candidats partagent le même rang et suivent l’ordre alphabétique.</li>
        </ul>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-semibold">Vérification.</strong> Nous avons simulé 20 000 personnes répondant au hasard : chaque candidat obtient 50 % en moyenne. Une limite demeure : un candidat comparé sur peu de questions obtient plus souvent un score très haut ou très bas. Regardez toujours le nombre de questions comparées.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-semibold">Vie privée.</strong> Le calcul se fait dans votre navigateur. Vos réponses ne sont ni envoyées, ni enregistrées, ni placées dans l’adresse de la page.
        </p>
      </section>

      <section aria-labelledby="nature" className="max-w-2xl space-y-3">
        <h2 id="nature" className="text-lg font-semibold">
          Ce qu’une proposition engage
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Un repère indique d’où vient chaque position. Il est calculé d’après la source, jamais choisi à la main.
        </p>
        <ul className="space-y-2 text-sm text-stone-700 dark:text-stone-300">
          <li className="flex flex-wrap items-center gap-2">
            <BadgeNature proposition={EXEMPLES.programme} />
            <span>mesure lue dans le programme publié par le candidat, lien à l’appui.</span>
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <BadgeNature proposition={EXEMPLES.rapporte} />
            <span>
              mesure annoncée comme figurant au programme, mais connue par la presse.
            </span>
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <BadgeNature proposition={EXEMPLES.declaration} />
            <span>
              position exprimée publiquement - interview, discours, conférence de presse - sans
              être encore inscrite dans un programme publié.
            </span>
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Un autre repère signale une mesure reprise d’un scrutin antérieur, avec son année.
        </p>
      </section>

      <section aria-labelledby="documents" className="max-w-2xl space-y-3">
        <h2 id="documents" className="text-lg font-semibold">
          Programmes officiels
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          La page <Link href="/programmes/" className="lien">Programmes publiés</Link> mène aux documents des candidats, sans copie. Chaque document est ouvert et daté. Quand la date manque, nous le disons.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Certains documents encore en ligne datent d’anciennes campagnes et sont écartés : les livrets du Rassemblement national (2022) et son programme des législatives (2024), le contrat du Nouveau Front populaire (2024), les programmes de l’UPR (2012, 2017, 2022) et du Parti animaliste (2022, 2024).
        </p>
      </section>

      <section aria-labelledby="absence" className="max-w-2xl space-y-3">
        <h2 id="absence" className="text-lg font-semibold">
          Quand une position manque
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Nous affichons « Rien relevé par ce site » ou « Non communiqué ». Cela veut dire que nous n’avons pas trouvé de source claire. Cela ne veut pas dire que le candidat n’a pas d’avis.
        </p>
      </section>

      <section aria-labelledby="inclusion" className="max-w-2xl space-y-3">
        <h2 id="inclusion" className="text-lg font-semibold">
          Qui figure sur le site
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Toutes les candidatures annoncées publiquement, sans seuil de sondage. Une personne « pressentie » n’est listée que si elle a exercé un mandat ou une fonction au gouvernement. Aucune candidature n’est encore validée par le Conseil constitutionnel.
        </p>
        <ul className="flex flex-wrap gap-2">
          {STATUTS.map((statut) => (
            <li key={statut}>
              <BadgeStatut statut={statut} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="familles" className="max-w-3xl space-y-3">
        <h2 id="familles" className="text-lg font-semibold">
          Familles politiques
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Ce classement sert à filtrer. Il part des nuances du ministère de l’Intérieur. {statistiques.partisSansNuance} partis sur {statistiques.partis} n’en ont pas : nous les classons alors nous-mêmes, d’après leur nom et leurs déclarations. Être dans la même famille ne veut pas dire être d’accord.
        </p>
        {/* Deux colonnes dans 340 pixels : empilées sous 640, comme ailleurs. */}
        <div className="carte sm:overflow-x-auto">
          <table className="block w-full border-collapse text-left text-sm sm:table sm:min-w-[32rem]">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b border-stone-200 dark:border-nuit-bord">
                <th scope="col" className="p-3 font-semibold">
                  Famille (filtre)
                </th>
                <th scope="col" className="p-3 font-semibold">
                  Nuances regroupées
                </th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {CORRESPONDANCE_FAMILLES.map((ligne) => (
                <tr
                  key={ligne.famille}
                  className="block border-b border-stone-200 last:border-0 sm:table-row dark:border-nuit-bord"
                >
                  <th
                    scope="row"
                    className="block p-3 pb-0.5 text-left font-medium sm:table-cell sm:pb-3"
                  >
                    <Link href={`/familles/${ligne.famille}/`} className="lien">
                      {LIBELLES_FAMILLE[ligne.famille]}
                    </Link>
                  </th>
                  <td className="block px-3 pb-3 pt-0 text-stone-700 sm:table-cell sm:p-3 dark:text-stone-300">
                    {ligne.nuances}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="comparateur" className="max-w-2xl space-y-3">
        <h2 id="comparateur" className="text-lg font-semibold">
          Le comparateur
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Il place les positions côte à côte, sans score ni commentaire. Quand plusieurs candidats donnent un chiffre sur le même sujet, les chiffres sont alignés. C’est le cas dans {statistiques.themesComparables} thèmes sur {statistiques.themes}.
        </p>
      </section>

      <section aria-labelledby="redaction" className="max-w-2xl space-y-3">
        <h2 id="redaction" className="text-lg font-semibold">
          Égalité de traitement
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <li>Même structure, même ton et même niveau de détail pour tous.</li>
          <li>Ordre alphabétique partout, sauf dans votre résultat au questionnaire.</li>
          <li>Aucune couleur ne porte seule une information. La couleur d’un parti n’est qu’un repère à côté de son nom.</li>
          <li>Le portrait est l’image principale de l’article Wikipédia en français. Nous ne la choisissons pas.</li>
        </ul>
      </section>

      <section aria-labelledby="positionnements" className="max-w-2xl space-y-3">
        <h2 id="positionnements" className="text-lg font-semibold">
          Présentation des partis
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Chaque parti est décrit par un extrait de son propre site, parfois raccourci, jamais réécrit. Nous ne reprenons pas les étiquettes données par d’autres.
        </p>
      </section>

      <section aria-labelledby="parcours" className="max-w-2xl space-y-3">
        <h2 id="parcours" className="text-lg font-semibold">
          Parcours des candidats
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Naissance, études, métiers et mandats viennent de Wikidata, par un script publié avec le code. Des dates peuvent manquer. La fonction actuelle est vérifiée à la main.
        </p>
      </section>

      <section aria-labelledby="photos" className="max-w-3xl space-y-3">
        <h2 id="photos" className="text-lg font-semibold">
          Crédits photographiques
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Les portraits viennent de Wikimedia Commons, qui n’héberge que des fichiers librement
          réutilisables. Chacun est repris avec son auteur et sa licence, comme toute autre
          source du site. Les {statistiques.candidats - candidats.filter((c) => c.photo !== null).length}{' '}
          candidats pour lesquels aucune image libre n’existe conservent un monogramme.
        </p>
        <ul className="grid gap-x-6 gap-y-1.5 text-xs text-stone-600 sm:grid-cols-2 dark:text-stone-400">
          {candidats
            .filter((candidat) => candidat.photo !== null)
            .map((candidat) => (
              <li key={candidat.id}>
                <span className="text-stone-900 dark:text-stone-100">
                  {candidat.prenom} {candidat.nom}
                </span>{' '}
                : {candidat.photo!.auteur}, {candidat.photo!.licence} ·{' '}
                <a
                  href={candidat.photo!.source_url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="lien"
                >
                  fichier
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (nouvelle fenêtre)</span>
                </a>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="limites" className="max-w-2xl space-y-3">
        <h2 id="limites" className="text-lg font-semibold">
          Limites connues
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <li>{statistiques.propositionsHorsLice} propositions sur {statistiques.propositions} appartiennent à des personnes qui ne sont pas ou plus candidates. Elles restent visibles et sont comptées à part.</li>
          <li>Tous les programmes ne sont pas publiés. Les candidats les plus présents dans la presse sont mieux documentés.</li>
          <li>Un article peut résumer ou raccourcir ce qu’a dit un candidat. Le lien permet de vérifier.</li>
          <li>Les positions changent. La date de la source et celle de notre relevé sont toujours affichées.</li>
          <li>Les points incertains sont consignés dans le fichier DONNEES_A_VERIFIER.md du dépôt, et les changements dans le <Link href="/journal/" className="lien">journal des données</Link>.</li>
        </ul>
      </section>

      <p className="text-sm">
        <Link href="/" className="underline underline-offset-2">
          Retour à l’accueil
        </Link>
      </p>
    </article>
  );
}
