import Link from 'next/link';
import { LIBELLES_FAMILLE, type Parti } from '@/lib/schemas';

/**
 * La couleur du parti sert de repère. Le nom, le sigle et la famille sont
 * toujours écrits : la pastille seule ne porte aucune information.
 */
export default function PastilleParti({
  parti,
  avecFamille = false,
  lien = true,
  surFonce = false,
}: {
  parti: Parti | undefined;
  avecFamille?: boolean;
  lien?: boolean;
  /** Sur un panneau foncé, le texte est blanc. */
  surFonce?: boolean;
}) {
  if (!parti) {
    return <span className={`text-sm ${surFonce ? 'text-white/85' : 'text-encre-600 dark:text-encre-400'}`}>Sans étiquette</span>;
  }

  const contenu = (
    <>
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full ring-1 ring-encre-900/20 dark:ring-white/25"
        style={{ backgroundColor: parti.couleur }}
      />
      <span>
        {parti.nom} ({parti.sigle})
      </span>
    </>
  );

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-sm">
      {lien ? (
        <Link
          href={`/partis/${parti.id}/`}
          className="inline-flex items-center gap-1.5 rounded underline decoration-encre-400 underline-offset-2 hover:decoration-encre-900 dark:decoration-encre-500 dark:hover:decoration-encre-200"
        >
          {contenu}
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1.5">{contenu}</span>
      )}
      {avecFamille && (
        <span className={surFonce ? 'text-white/85' : 'text-encre-600 dark:text-encre-400'}>
          ·{' '}
          <Link href={`/familles/${parti.famille}/`} className={surFonce ? 'underline underline-offset-2 hover:decoration-2' : 'lien'}>
            {LIBELLES_FAMILLE[parti.famille]}
          </Link>
        </span>
      )}
    </span>
  );
}
