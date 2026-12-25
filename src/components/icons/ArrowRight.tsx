'use client';

import { ArrowRight as Ph } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { clean, type Props } from './base';

export function ArrowRight(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
