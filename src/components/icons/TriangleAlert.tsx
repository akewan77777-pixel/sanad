'use client';

import { Warning as Ph } from '@phosphor-icons/react/dist/csr/Warning';
import { clean, type Props } from './base';

export function TriangleAlert(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
