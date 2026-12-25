'use client';

import { ArrowLeft as Ph } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { clean, type Props } from './base';

export function ArrowLeft(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
