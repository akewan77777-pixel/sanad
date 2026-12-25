'use client';

import { Briefcase as Ph } from '@phosphor-icons/react/dist/csr/Briefcase';
import { clean, type Props } from './base';

export function Briefcase(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
