import type { ReactNode } from 'react';
import DerniereMiseAJour from './DerniereMiseAJour';

/** En-tête commun des pages : étiquette, titre, phrase d'introduction, date. */
export default function EntetePage({
  etiquette,
  titre,
  date,
  barre,
  children,
}: {
  etiquette?: ReactNode;
  titre: ReactNode;
  date?: string;
  /** Rangée du haut : retour à la liste, partage. */
  barre?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="entete-page">
      {barre && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">{barre}</div>
      )}
      {etiquette && <p className="etiquette">{etiquette}</p>}
      <h1 className="titre-page">{titre}</h1>
      {children && <div className="introduction">{children}</div>}
      {date && (
        <div className="mt-4">
          <DerniereMiseAJour date={date} />
        </div>
      )}
    </header>
  );
}
