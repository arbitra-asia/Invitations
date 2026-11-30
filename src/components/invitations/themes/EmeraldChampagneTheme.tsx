import React from 'react';
import { ThemeRenderProps } from './ThemeProps';
import { EditorialThemeShell } from './EditorialThemeShell';

export default function EmeraldChampagneTheme(props: ThemeRenderProps) {
  return <EditorialThemeShell {...props} layout="botanical" />;
}
