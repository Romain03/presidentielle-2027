import type { MetadataRoute } from 'next';
import { questionnaireActif, questionsActives } from '@/lib/test';
import { candidats, derniereMiseAJour, partis, themes } from '@/lib/data';

export const dynamic = 'force-static';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const modifie = new Date(derniereMiseAJour);
  const url = (chemin: string) => `${SITE}/${chemin}`.replace(/([^:]\/)\/+/g, '$1');

  const racines = [
    '',
    ...(questionnaireActif() ? ['test/'] : []),
    'pour-ou-contre/',
    'candidats/',
    'partis/',
    'themes/',
    'programmes/',
    'familles/',
    'comparateur/',
    'methodologie/',
    'a-propos/',
    'journal/',
  ];

  return [
    ...racines.map((chemin) => ({
      url: url(chemin),
      lastModified: modifie,
      priority: chemin === '' ? 1 : 0.8,
    })),
    ...candidats.map((c) => ({
      url: url(`candidats/${c.id}/`),
      lastModified: new Date(c.derniere_verification),
      priority: 0.6,
    })),
    ...questionsActives().map(({ question }) => ({
      url: url(`pour-ou-contre/${question.id}/`),
      lastModified: modifie,
      priority: 0.7,
    })),
    ...partis.map((p) => ({
      url: url(`partis/${p.id}/`),
      lastModified: new Date(p.derniere_verification),
      priority: 0.5,
    })),
    ...themes.map((t) => ({
      url: url(`themes/${t.id}/`),
      lastModified: modifie,
      priority: 0.7,
    })),
  ];
}
