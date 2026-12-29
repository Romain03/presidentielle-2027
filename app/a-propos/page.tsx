import type { Metadata } from 'next';
import Link from 'next/link';
import DerniereMiseAJour from '@/components/DerniereMiseAJour';
import { derniereMiseAJour } from '@/lib/data';

export const metadata: Metadata = {
  title: 'À propos',
  description:
    'Qui publie ce site, comment signaler une erreur, et ce que le site ne fait pas.',
};

const DEPOT = 'https://github.com/Romain03/presidentielle-2027';

export default function PageAPropos() {
  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <DerniereMiseAJour date={derniereMiseAJour} />
        <h1 className="text-3xl font-semibold">À propos</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-stone-700 dark:text-stone-300">
          Un site pour comparer ce que proposent les candidats, sources à l’appui.
        </p>
      </header>

      <section aria-labelledby="qui" className="max-w-2xl space-y-3">
        <h2 id="qui" className="text-lg font-semibold">
          Qui publie ce site
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Un projet personnel, sans but commercial, sans publicité, sans mesure d’audience et sans
          lien avec un parti, un candidat ou un média. Il n’est financé par personne et ne reçoit
          aucune contribution extérieure.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Le code et les données sont publics et versionnés :{' '}
          <a
            href={DEPOT}
            target="_blank"
            rel="noopener noreferrer"
            className="lien"
          >
            github.com/Romain03/presidentielle-2027
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (nouvelle fenêtre)</span>
          </a>
          . Chaque modification du jeu de données y laisse une trace datée, consultable par
          n’importe qui.
        </p>
      </section>

      <section aria-labelledby="corriger" className="max-w-2xl space-y-3">
        <h2 id="corriger" className="text-lg font-semibold">
          Signaler une erreur
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Une date fausse, une mesure mal résumée, une source périmée, un intitulé de fonction
          inexact : c’est utile à savoir, et c’est réparable.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <a
            href={`${DEPOT}/issues/new`}
            target="_blank"
            rel="noopener noreferrer"
            className="lien font-medium"
          >
            Ouvrir un signalement
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (nouvelle fenêtre)</span>
          </a>{' '}
          - en indiquant si possible la page concernée et la source qui établit la correction.
          Une correction sourcée est appliquée ; une correction non sourcée est discutée.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Les limites déjà connues sont tenues à jour dans{' '}
          <a
            href={`${DEPOT}/blob/main/DONNEES_A_VERIFIER.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="lien"
          >
            DONNEES_A_VERIFIER.md
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (nouvelle fenêtre)</span>
          </a>{' '}
          : contradictions entre sources, champs non renseignés, sources à remplacer. Les y lire
          avant de signaler évite les doublons.
        </p>
      </section>

      <section aria-labelledby="comment" className="max-w-2xl space-y-3">
        <h2 id="comment" className="text-lg font-semibold">
          Comment les données sont collectées
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Les positions sont relevées dans les programmes, sur les sites de campagne et dans la presse, puis résumées avec l’aide d’une intelligence artificielle (Claude). Chaque position garde le lien vers sa source. Le détail est dans la <Link href="/methodologie/" className="lien">méthodologie</Link>.
        </p>
      </section>

      <section aria-labelledby="donnees" className="max-w-2xl space-y-3">
        <h2 id="donnees" className="text-lg font-semibold">
          Vie privée et hébergement
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Le site ne dépose aucun cookie et ne mesure pas son audience. Vos réponses au questionnaire restent dans votre navigateur et disparaissent quand vous quittez la page. Seul votre choix de thème clair ou sombre est conservé sur votre appareil.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Hébergement : GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis). L’hébergeur peut tenir des journaux de connexion.
        </p>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          Les portraits viennent de Wikimedia Commons, avec leur auteur et leur licence. Pour une demande de retrait, passez par le dépôt.
        </p>
      </section>
    </div>
  );
}
