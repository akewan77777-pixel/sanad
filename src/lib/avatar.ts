import { createAvatar } from '@dicebear/core';
import { avataaars } from '@dicebear/collection';

/**
 * Avataaars by Pablo Stanley — free for personal and commercial use
 * (https://avataaars.com). Colourful by design: hair, clothes and skin are
 * chosen by the student, so no two characters look the same.
 */
export type AvatarOptions = {
  gender?: string;
  top?: string;
  mouth?: string;
  eyes?: string;
  eyebrows?: string;
  clothing?: string;
  hairColor?: string;
  skinColor?: string;
  clothesColor?: string;
  accessories?: string;
  seed?: string;
};

export const AVATAR_LICENSE = {
  style: 'Avataaars',
  creator: 'Pablo Stanley',
  license: 'Free for personal and commercial use (avataaars.com)',
  library: '@dicebear/core + @dicebear/collection 9.4.3 (MIT)',
};

/** سند palette for the ring behind the character. */
export const AVATAR_BACKGROUND = 'b6c6ff';

export function renderAvatar(options: unknown, seed: string): string {
  const opts = (options ?? {}) as AvatarOptions;
  return createAvatar(avataaars, {
    seed: opts.seed || seed,
    size: 128,
    backgroundColor: [AVATAR_BACKGROUND],
    top: opts.top ? [opts.top] : undefined,
    topProbability: 100,
    mouth: opts.mouth ? [opts.mouth] : undefined,
    mouthProbability: 100,
    // eyes and brows carry most of the expression; a character saved before they existed keeps a calm face
    eyes: [opts.eyes || 'default'],
    eyebrows: [opts.eyebrows || 'defaultNatural'],
    clothing: opts.clothing ? [opts.clothing] : undefined,
    hairColor: opts.hairColor ? [opts.hairColor] : undefined,
    skinColor: opts.skinColor ? [opts.skinColor] : undefined,
    clothesColor: opts.clothesColor ? [opts.clothesColor] : undefined,
    accessories: opts.accessories ? [opts.accessories] : undefined,
    accessoriesProbability: opts.accessories ? 100 : 0,
    facialHairProbability: 0,
  } as unknown as Parameters<typeof createAvatar>[1])
    .toString()
    // tight head-and-shoulders crop: at 40px in the header the face is what reads
    .replace('viewBox="0 0 280 280"', 'viewBox="45 12 190 190"');
}
