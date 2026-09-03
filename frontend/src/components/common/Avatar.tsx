import { useEffect, useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  className?: string;
}

/**
 * Displays the user avatar image, falling back to the first letter of the
 * username when no avatar is set (or the image fails to load).
 */
export function Avatar({ src, name, className = 'h-10 w-10 text-sm' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (name || '?').charAt(0).toUpperCase();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        className={`shrink-0 rounded-full object-cover ${className}`}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`flex shrink-0 select-none items-center justify-center rounded-full bg-cyan-500/10 font-semibold text-cyan-300 ${className}`}
    >
      {initial}
    </span>
  );
}
