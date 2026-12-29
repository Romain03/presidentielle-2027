import type { Metadata } from 'next';
import ComparateurInteractif from '@/components/ComparateurInteractif';
import EntetePage from '@/components/EntetePage';
import { MAX_CANDIDATS, MIN_CANDIDATS } from '@/lib/comparateur';
import { derniereMiseAJour, propositions, statistiques, themes } from '@/lib/data';
import { resumesCandidats } from '@/lib/vues';

export const metadata: Metadata = {
  title: 'Comparateur',
  description:
    'Comparer de 2 à 4 candidats à l’élection présidentielle de 2027, thème par thème, en alignant les chiffres qu’ils ont eux-mêmes énoncés.',
};

export default function PageComparateur() {
  return (
    <div className="space-y-8">
      <EntetePage etiquette="2 à 4 candidats" titre="Comparer" date={derniereMiseAJour}>
        <p>
          Sélectionnez de {MIN_CANDIDATS} à {MAX_CANDIDATS} candidats. L’adresse de la page suit
          votre sélection : le lien est partageable en l’état.
        </p>
        <p className="text-sm">
          Les chiffres ne sont alignés que s’ils portent sur la même grandeur :{' '}
          {statistiques.themesComparables} thèmes sur {statistiques.themes} aujourd’hui.
        </p>
      </EntetePage>

      <ComparateurInteractif
        candidats={resumesCandidats()}
        themes={themes}
        propositions={propositions}
      />
    </div>
  );
}
