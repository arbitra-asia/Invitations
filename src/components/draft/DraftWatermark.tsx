import React from 'react';

export const DraftWatermark: React.FC = () => (
  <div className="draft-watermark" aria-hidden="true">
    <span>
      {Array.from({ length: 72 }, (_, index) => (
        <em key={index} className="not-italic">
          Draft · Arbitra
        </em>
      ))}
    </span>
  </div>
);
