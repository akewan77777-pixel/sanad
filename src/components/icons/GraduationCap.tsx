'use client';

import { GraduationCap as Ph } from '@phosphor-icons/react/dist/csr/GraduationCap';
import { clean, type Props } from './base';

export function GraduationCap(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
