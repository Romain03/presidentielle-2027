/**
 * Un tracé par thème, dans le même style que les autres icônes du site. Le
 * libellé est toujours écrit à côté : l'icône aide à balayer une liste, elle
 * ne porte aucune information à elle seule.
 */
const TRACES: Record<string, string> = {
  defense: 'M12 3 5 6v5.5c0 4.3 2.9 7.8 7 9.5 4.1-1.7 7-5.2 7-9.5V6l-7-3Z',
  ecologie: 'M5 19c0-9 5-14 15-14 0 10-5 15-13 14M5 21c1-5 4-8.5 9-10.5',
  education: 'M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5ZM6.5 11.5V16c1.5 1.6 3.3 2.4 5.5 2.4s4-.8 5.5-2.4v-4.5M21.5 9.5V15',
  europe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3.5 9.5h17M3.5 14.5h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  fiscalite: 'M19 5 5 19M7.5 5.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6ZM16.5 14.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z',
  immigration: 'M6 3.5h9.5A2.5 2.5 0 0 1 18 6v14.5H6v-17ZM12 8a2.7 2.7 0 1 0 0 5.4A2.7 2.7 0 0 0 12 8ZM9.5 17h5',
  institutions: 'M3.5 9.5 12 4l8.5 5.5h-17ZM5.5 9.5V18M10 9.5V18M14 9.5V18M18.5 9.5V18M3.5 20.5h17',
  logement: 'M3.5 11.5 12 4l8.5 7.5M6 9.5v10.5h12V9.5M10 20v-5.5h4V20',
  'pouvoir-d-achat': 'M5.5 9h13l1 11.5h-15L5.5 9ZM8.5 11.5V7.5a3.5 3.5 0 0 1 7 0v4',
  retraites: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2.5',
  sante: 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5V4Z',
  securite: 'M6 10.5h12V20H6v-9.5ZM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14v2.5',
};

export default function IconeTheme({ id, taille = 22 }: { id: string; taille?: number }) {
  return (
    <span aria-hidden="true" className="icone-theme">
      <svg
        focusable="false"
        width={taille}
        height={taille}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={TRACES[id] ?? 'M5 12h14'} />
      </svg>
    </span>
  );
}
