import { LIBELLES_STATUT, type Statut } from '@/lib/schemas';

/**
 * Statut du candidat. La couleur n'est jamais le seul vecteur d'information :
 * chaque statut porte aussi une forme distincte et son libellé en clair. Les
 * teintes restent sobres pour ne pas entrer en concurrence avec les couleurs
 * de parti, seules couleurs vives du site.
 */
const STYLES: Record<Statut, { glyphe: string; classes: string }> = {
  investi: {
    glyphe: '◆',
    classes:
      'bg-primaire text-white ring-primaire dark:bg-primaire-clair dark:text-nuit dark:ring-primaire-clair',
  },
  declare: {
    glyphe: '●',
    classes:
      'bg-papier-ombre text-encre-700 ring-encre-900/12 dark:bg-nuit dark:text-encre-300 dark:ring-white/12',
  },
  pressenti: {
    glyphe: '○',
    classes:
      'bg-transparent text-encre-700 ring-encre-900/30 dark:text-encre-300 dark:ring-white/30',
  },
  retire: {
    glyphe: '✕',
    classes:
      'bg-transparent text-encre-600 ring-encre-900/10 dark:text-encre-400 dark:ring-white/10',
  },
};

export default function BadgeStatut({ statut }: { statut: Statut }) {
  const { glyphe, classes } = STYLES[statut];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${classes}`}
    >
      <span aria-hidden="true" className="text-[0.65em]">
        {glyphe}
      </span>
      {LIBELLES_STATUT[statut]}
    </span>
  );
}
