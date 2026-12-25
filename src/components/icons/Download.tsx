'use client';

import { DownloadSimple as Ph } from '@phosphor-icons/react/dist/csr/DownloadSimple';
import { clean, type Props } from './base';

export function Download(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
