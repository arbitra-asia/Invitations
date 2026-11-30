import React from 'react';
import { BaseLayoutId } from '../../../types/invitation';
import { ThemeRenderProps } from './ThemeProps';
import { EditorialThemeShell } from './EditorialThemeShell';

interface DynamicEditorialThemeProps extends ThemeRenderProps {
  baseLayout?: BaseLayoutId;
}

export default function DynamicEditorialTheme({
  baseLayout = 'editorial',
  ...props
}: DynamicEditorialThemeProps) {
  return <EditorialThemeShell {...props} layout={baseLayout} />;
}
