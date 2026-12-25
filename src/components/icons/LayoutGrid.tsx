'use client';

import { SquaresFour as Ph } from '@phosphor-icons/react/dist/csr/SquaresFour';
import { clean, type Props } from './base';

export function LayoutGrid(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
