import { resolveAssetUrl } from '../data/poems';
import type { Poem } from '../types/models';

interface PoetAvatarProps {
  poem: Poem;
  sizeClass?: string;
  shapeClass?: string;
  textSizeClass?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
}

export function PoetAvatar({
  poem,
  sizeClass = 'w-10 h-10',
  shapeClass = 'rounded-full',
  textSizeClass = 'text-sm',
  alt,
  priority = false,
  className = '',
}: PoetAvatarProps) {
  if (poem.hasArt) {
    return (
      <img
        src={resolveAssetUrl(poem.art)}
        alt={alt ?? poem.author}
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        className={`${sizeClass} ${shapeClass} object-cover object-top shrink-0 ${className}`.trim()}
      />
    );
  }

  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt ? 'true' : undefined}
      className={`${sizeClass} ${shapeClass} class-bg-${poem.poetClass} text-white font-mincho font-extrabold ${textSizeClass} inline-flex items-center justify-center shrink-0 select-none ${className}`.trim()}
    >
      {poem.author.slice(0, 1)}
    </span>
  );
}
