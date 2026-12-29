import type { Metadata } from 'next';
import AppelQuestionnaire from '@/components/AppelQuestionnaire';
import EntetePage from '@/components/EntetePage';
import FiltresCandidats from '@/components/FiltresCandidats';
import { derniereMiseAJour, partis, statistiques } from '@/lib/data';
import { resumesCandidats } from '@/lib/vues';

export const metadata: Metadata = {
  title: 'Candidats',
  description:
    'Les candidats à l’élection présidentielle de 2027, filtrables par parti, famille politique et statut.',
};

export default function PageCandidats() {
  const candidats = resumesCandidats();
  const resumesPartis = partis.map((p) => ({
    id: p.id,
    nom: p.nom,
    sigle: p.sigle,
    couleur: p.couleur,
    famille: p.famille,
  }));

  return (
    <div className="space-y-8">
      <EntetePage etiquette={`${statistiques.enLice} candidatures déclarées`} titre="Les candidats" date={derniereMiseAJour}>
        <p>
          Ordre alphabétique. La liste officielle sera connue après le dépôt des parrainages.
        </p>
      </EntetePage>

      <FiltresCandidats candidats={candidats} partis={resumesPartis} />

      <AppelQuestionnaire />
    </div>
  );
}
