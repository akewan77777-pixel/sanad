'use client';

import { UploadSimple as Ph } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { clean, type Props } from './base';

export function Upload(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
