import Link from 'next/link';
import BadgeStatut from './BadgeStatut';
import PortraitCandidat from './PortraitCandidat';
import { nomListe, pluriel } from '@/lib/format';
import type { CandidatResume } from '@/lib/vues';

export default function CandidatCarte({ candidat }: { candidat: CandidatResume }) {
  const { parti } = candidat;

  return (
    <li className="h-full">
      <Link
        href={`/candidats/${candidat.id}/`}
        className="carte carte-interactive relative flex h-full flex-col gap-4 p-5"
      >
        <div className="flex items-center gap-4">
          <PortraitCandidat candidat={candidat} taille={80} />
          <span className="min-w-0">
            <span className="block font-titre text-xl font-bold leading-tight">
              {nomListe(candidat)}
            </span>
            <span className="mt-1 flex items-baseline gap-1.5 text-sm text-encre-700 dark:text-encre-300">
              {parti && (
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-encre-900/20 dark:ring-white/30"
                  style={{ backgroundColor: parti.couleur }}
                />
              )}
              {parti ? parti.nom : 'Sans étiquette'}
            </span>
          </span>
        </div>

        <div className="mt-auto space-y-2 border-t border-encre-900/6 pt-3 dark:border-white/8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <BadgeStatut statut={candidat.statut} />
            <span className="text-xs text-encre-600 dark:text-encre-400">
              {candidat.nombrePropositions}{' '}
              {pluriel(candidat.nombrePropositions, 'proposition relevée', 'propositions relevées')}
            </span>
          </div>

          <span className="block pt-1 font-semibold text-primaire dark:text-primaire-clair">
            Voir ses positions <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </li>
  );
}
