'use client';

import { Sun as Ph } from '@phosphor-icons/react/dist/csr/Sun';
import { clean, type Props } from './base';

export function Sun(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
