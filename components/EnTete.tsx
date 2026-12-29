import Link from 'next/link';
import ChoixTheme from './ChoixTheme';
import NavigationPrincipale from './NavigationPrincipale';
import RechercheGlobale from './RechercheGlobale';
import { questionnaireActif } from '@/lib/test';

/** Cinq entrées au plus. Les pages de référence sont dans le pied de page. */
const LIENS = [
  { href: '/pour-ou-contre/', libelle: 'Pour ou contre' },
  { href: '/candidats/', libelle: 'Candidats' },
  { href: '/themes/', libelle: 'Thèmes' },
  { href: '/comparateur/', libelle: 'Comparer' },
];

export default function EnTete() {
  // Le questionnaire n'entre dans le menu que lorsqu'il est utilisable.
  const liens = questionnaireActif()
    ? [{ href: '/test/', libelle: 'Questionnaire' }, ...LIENS]
    : LIENS;

  return (
    <header className="entete zone-sure-haut sticky top-0 z-40 bg-primaire-fonce text-white">
      <div className="gouttiere mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-4 pb-1 pt-3 lg:pb-3">
          <Link href="/" className="whitespace-nowrap font-titre text-xl font-extrabold tracking-tight">
            Présidentielle <span className="text-miel">2027</span>
          </Link>
          <NavigationPrincipale liens={liens} variante="ligne" />
          <div className="flex shrink-0 items-center gap-2">
            <RechercheGlobale />
            <ChoixTheme />
          </div>
        </div>
        <NavigationPrincipale liens={liens} variante="defilante" />
      </div>
    </header>
  );
}
