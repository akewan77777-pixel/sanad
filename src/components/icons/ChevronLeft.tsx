'use client';

import { CaretLeft as Ph } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { clean, type Props } from './base';

export function ChevronLeft(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
