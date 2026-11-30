import React from 'react';
import { ThemeRenderProps } from './ThemeProps';
import { EditorialThemeShell } from './EditorialThemeShell';

export default function NoirDecoTheme(props: ThemeRenderProps) {
  return <EditorialThemeShell {...props} layout="evening" />;
}
