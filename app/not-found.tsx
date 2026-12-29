import Link from 'next/link';

export default function Introuvable() {
  return (
    <div className="space-y-4">
      <h1 className="titre-page">Page introuvable</h1>
      <p className="text-encre-700 dark:text-encre-300">
        Cette page n’existe pas ou a été déplacée.
      </p>
      <Link href="/" className="underline underline-offset-2">
        Retour à l’accueil
      </Link>
    </div>
  );
}
