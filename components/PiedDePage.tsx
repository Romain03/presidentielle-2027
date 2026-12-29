import Link from 'next/link';
import { derniereMiseAJour, statistiques } from '@/lib/data';
import { formaterDate } from '@/lib/format';

const GROUPES = [
  {
    titre: 'Explorer',
    liens: [
      { href: '/programmes/', libelle: 'Programmes publiés' },
      { href: '/partis/', libelle: 'Partis' },
      { href: '/familles/', libelle: 'Familles politiques' },
    ],
  },
  {
    titre: 'Comprendre le site',
    liens: [
      { href: '/methodologie/', libelle: 'Méthodologie et limites' },
      { href: '/a-propos/', libelle: 'À propos, signaler une erreur' },
      { href: '/journal/', libelle: 'Journal des données' },
    ],
  },
];

export default function PiedDePage() {
  return (
    <footer className="zone-sure-bas mt-12 border-t border-encre-900/10 bg-papier-ombre dark:border-nuit-bord dark:bg-nuit-clair">
      <div className="gouttiere mx-auto grid w-full max-w-6xl gap-8 py-10 text-sm text-encre-700 sm:grid-cols-[2fr_1fr_1fr] dark:text-encre-300">
        <div className="max-w-sm space-y-2">
          <p className="font-titre text-xl font-extrabold">Présidentielle 2027</p>
          <p>
            Site indépendant, sans publicité. Chaque information renvoie à sa source.
          </p>
          <p>
            {statistiques.propositions} propositions relevées. Mis à jour le{' '}
            {formaterDate(derniereMiseAJour)}.
          </p>
        </div>
        {GROUPES.map((groupe) => (
          <nav key={groupe.titre} aria-label={groupe.titre}>
            <p className="font-semibold">{groupe.titre}</p>
            <ul className="mt-1">
              {groupe.liens.map((lien) => (
                <li key={lien.href}>
                  <Link href={lien.href} className="lien inline-block py-1.5">
                    {lien.libelle}
                  </Link>
                </li>
              ))}
              {groupe.titre === 'Comprendre le site' && (
                <li>
                  <a
                    href="https://github.com/Romain03/presidentielle-2027"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lien inline-block py-1.5"
                  >
                    Code et données
                    <span aria-hidden="true"> ↗</span>
                    <span className="sr-only"> (nouvelle fenêtre)</span>
                  </a>
                </li>
              )}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
