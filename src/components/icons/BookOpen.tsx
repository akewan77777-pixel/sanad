'use client';

import { BookOpen as Ph } from '@phosphor-icons/react/dist/csr/BookOpen';
import { clean, type Props } from './base';

export function BookOpen(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
