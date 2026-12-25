'use client';

import { Note as Ph } from '@phosphor-icons/react/dist/csr/Note';
import { clean, type Props } from './base';

export function Note(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
