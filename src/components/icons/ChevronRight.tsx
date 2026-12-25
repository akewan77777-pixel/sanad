'use client';

import { CaretRight as Ph } from '@phosphor-icons/react/dist/csr/CaretRight';
import { clean, type Props } from './base';

export function ChevronRight(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
