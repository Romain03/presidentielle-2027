import Link from 'next/link';
import ExtraitPosition from './ExtraitPosition';
import PortraitCandidat from './PortraitCandidat';
import { getCandidat } from '@/lib/data';
import { nomComplet, pluriel } from '@/lib/format';
import { LIBELLES_AVIS, type Avis, type PositionQuestion } from '@/lib/schemas';

/** Le signe double le mot : le sens ne repose jamais sur une couleur. */
export const SIGNES_AVIS: Record<Avis, string> = { favorable: '+', nuance: '±', oppose: '−' };

const ORDRE: Avis[] = ['favorable', 'oppose', 'nuance'];

/** Les candidats groupés par avis, avec l'extrait et la source de chacun. */
export default function GrilleAvis({ positions }: { positions: PositionQuestion[] }) {
  return (
    <div className="space-y-8">
      {ORDRE.map((avis) => {
        const groupe = positions.filter((p) => p.avis === avis);
        if (groupe.length === 0) return null;
        return (
          <section key={avis} aria-labelledby={`avis-${avis}`} className="space-y-3">
            <h2 id={`avis-${avis}`} className="flex items-center gap-2.5 text-xl font-semibold">
              <span aria-hidden="true" className="signe-avis">
                {SIGNES_AVIS[avis]}
              </span>
              {LIBELLES_AVIS[avis]}
              <span className="font-sans text-sm font-normal text-stone-600 dark:text-stone-400">
                {groupe.length} {pluriel(groupe.length, 'candidat', 'candidats')}
              </span>
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {groupe.map((position) => {
                const candidat = getCandidat(position.candidat_id)!;
                return (
                  <li key={candidat.id} className="carte flex gap-3.5 p-4">
                    <PortraitCandidat candidat={candidat} taille={56} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="font-semibold">
                        <Link href={`/candidats/${candidat.id}/`} className="hover:underline">
                          {nomComplet(candidat)}
                        </Link>
                      </h3>
                      <ExtraitPosition position={position} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
