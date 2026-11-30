import React, { useState } from 'react';
import { Heart } from 'lucide-react';

interface EditorialPhotoProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  accent?: string;
  fallbackTitle?: string;
  style?: React.CSSProperties;
}

export const EditorialPhoto: React.FC<EditorialPhotoProps> = ({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  accent = '#946218',
  fallbackTitle,
  style,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative overflow-hidden flex flex-col items-center justify-center text-center p-4 ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accent}2E 0%, ${accent}10 60%, transparent 100%)`,
          ...style,
        }}
        role="img"
        aria-label={alt}
      >
        <Heart className="w-6 h-6 opacity-60" style={{ color: accent }} />
        {fallbackTitle && (
          <p className="mt-2 text-xs font-medium opacity-80" style={{ color: accent }}>
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} style={style}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
};
