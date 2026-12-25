'use client';

import { PlayCircle as Ph } from '@phosphor-icons/react/dist/csr/PlayCircle';
import { clean, type Props } from './base';

export function PlayCircle(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
