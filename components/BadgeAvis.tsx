import { LIBELLES_AVIS, type Avis } from '@/lib/schemas';

/** Le signe double le mot : le sens ne repose jamais sur une couleur. */
export const SIGNES_AVIS: Record<Avis, string> = { favorable: '+', nuance: '±', oppose: '−' };

/** Avis d'un candidat, ou nombre de candidats qui le partagent. */
export default function BadgeAvis({ avis, nombre }: { avis: Avis; nombre?: number }) {
  const libelle = avis === 'nuance' ? 'Entre les deux' : LIBELLES_AVIS[avis];
  return (
    <span className="badge-avis" data-avis={avis}>
      <span aria-hidden="true">{SIGNES_AVIS[avis]}</span>
      {nombre === undefined ? libelle : `${nombre} ${libelle.toLowerCase()}`}
    </span>
  );
}
