'use client';

import { Bell as Ph } from '@phosphor-icons/react/dist/csr/Bell';
import { clean, type Props } from './base';

export function Bell(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
