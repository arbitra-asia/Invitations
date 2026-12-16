import React from 'react';
import type { BaseLayoutId } from '../../types/invitation';
import { getBuiltinBaseLayout, isBuiltinDesignId } from '../../designs/registry';
import { ThemeRenderProps } from './themes/ThemeProps';
import { EditorialThemeShell } from './themes/EditorialThemeShell';

export interface ThemeRendererProps extends ThemeRenderProps {
  /** Resolved design id (builtin or custom). */
  designId: string;
  /** Custom / dynamic layouts (Firestore DesignTemplate.baseLayout). */
  baseLayout?: BaseLayoutId;
}

/**
 * Single theme entry — shared shell only. Builtin layout comes from `src/designs/*`.
 * Adding a design does not require a new *Theme.tsx wrapper.
 */
export default function ThemeRenderer({ designId, baseLayout, ...props }: ThemeRendererProps) {
  const layout: BaseLayoutId = baseLayout
    ? baseLayout
    : isBuiltinDesignId(designId)
      ? getBuiltinBaseLayout(designId)
      : 'editorial';

  return <EditorialThemeShell {...props} layout={layout} />;
}
