import LienSource from './LienSource';
import type { PositionQuestion } from '@/lib/schemas';

/**
 * Extrait et source d'une position. Dans un article, la phrase citée est
 * souvent celle du journaliste : le média est donc nommé avant l'extrait, pour
 * ne pas prêter au candidat des mots qui ne sont pas les siens.
 */
export default function ExtraitPosition({ position }: { position: PositionQuestion }) {
  const presse = position.source.type === 'article-de-presse';
  const media = new URL(position.source.url).hostname.replace(/^www\./, '');
  return (
    <div className="space-y-1.5">
      <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
        {presse && <>D’après {media} : </>}« {position.extrait} »
      </p>
      <LienSource source={position.source} />
    </div>
  );
}
