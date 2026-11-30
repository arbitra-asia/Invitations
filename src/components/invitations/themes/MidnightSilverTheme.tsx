import React from 'react';
import { ThemeRenderProps } from './ThemeProps';
import { EditorialThemeShell } from './EditorialThemeShell';

export default function MidnightSilverTheme(props: ThemeRenderProps) {
  return <EditorialThemeShell {...props} layout="silk-card" />;
}
