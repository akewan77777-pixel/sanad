'use client';

import { GlobeHemisphereWest as Ph } from '@phosphor-icons/react/dist/csr/GlobeHemisphereWest';
import { clean, type Props } from './base';

export function Globe2(props: Props) {
  return <Ph weight="duotone" {...clean(props)} />;
}
