'use client';

import { ListChecks as Ph } from '@phosphor-icons/react/dist/csr/ListChecks';
import { clean, type Props } from './base';

export function ListChecks(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
