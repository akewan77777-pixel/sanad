'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createAvatar } from '@dicebear/core';
import { avataaars } from '@dicebear/collection';

/**
 * Build your own character. Every part is a DiceBear "Avataaars" part
 * (free for personal and commercial use, avataaars.com) and it is in colour:
 * hair, clothes and skin are all chosen here. Only the choices are saved.
 */
const HAIR_MAN = ['shortFlat', 'shortRound', 'shortWaved', 'theCaesar', 'theCaesarAndSidePart', 'dreads', 'frizzle'];
const HAIR_WOMAN = ['bob', 'bun', 'longButNotTooLong', 'curly', 'miaWallace', 'frizzle', 'dreads'];
const TOP = [...HAIR_MAN, ...HAIR_WOMAN.filter((h) => !HAIR_MAN.includes(h))];
/** Avataaars mouths — the face's expression, in the same grid as the other rows. */
const MOUTH = ['smile', 'twinkle', 'serious', 'default', 'concerned', 'tongue', 'grimace', 'sad', 'disbelief', 'screamOpen'];
const MOUTH_LABEL: Record<string, string> = {
  smile: 'ابتسامة',
  twinkle: 'ضحكة',
  serious: 'جدّي',
  default: 'هادي',
  concerned: 'قلقان',
  tongue: 'بيهزر',
  grimace: 'متضايق',
  sad: 'زعلان',
  disbelief: 'مش مصدّق',
  screamOpen: 'متفزّع',
};
/** Eyes and brows do most of the work in an expression, the way a Bitmoji reads at a glance. */
const EYES = ['default', 'happy', 'closed', 'wink', 'surprised', 'squint', 'eyeRoll', 'hearts', 'cry', 'xDizzy'];
const EYES_LABEL: Record<string, string> = {
  default: 'عادية',
  happy: 'مبسوطة',
  closed: 'مغمضة',
  wink: 'غمزة',
  surprised: 'مندهشة',
  squint: 'مضيّقة',
  eyeRoll: 'بتبص لفوق',
  hearts: 'قلوب',
  cry: 'عيّاطة',
  xDizzy: 'دوّخت',
};
const BROWS = ['defaultNatural', 'angry', 'sadConcerned', 'raisedExcited', 'flatNatural', 'frownNatural', 'upDown', 'unibrowNatural'];
const BROWS_LABEL: Record<string, string> = {
  defaultNatural: 'هادي',
  angry: 'عصبي',
  sadConcerned: 'زعلان',
  raisedExcited: 'متفاجئ',
  flatNatural: 'مستوي',
  frownNatural: 'مكشّر',
  upDown: 'مايل',
  unibrowNatural: 'متصل',
};
const CLOTHING = ['shirtCrewNeck', 'shirtScoopNeck', 'hoodie', 'blazerAndShirt', 'overall', 'graphicShirt'];
const HAIR_COLOR = ['2c1b18', '4a312c', '724133', 'a55728', 'b58143', 'd6b370', 'c93305', '2f3b52', '6a4f9c'];
const SKIN_COLOR = ['ffdbb4', 'edb98a', 'd08b5b', 'ae5d29', '8d5524', '614335'];
const CLOTHES_COLOR = ['262e33', '2552a8', '7c5cdb', '3c4f3d', 'a7b0c8', 'e6e6e6'];
const ACCESSORIES = ['', 'prescription01', 'prescription02', 'round', 'sunglasses'];

type Parts = {
  gender: string;
  top: string;
  mouth: string;
  eyes: string;
  eyebrows: string;
  clothing: string;
  hairColor: string;
  skinColor: string;
  clothesColor: string;
  accessories: string;
};

const DEFAULTS: Parts = {
  gender: 'man',
  top: HAIR_MAN[0],
  mouth: 'smile',
  eyes: 'default',
  eyebrows: 'defaultNatural',
  clothing: CLOTHING[0],
  hairColor: HAIR_COLOR[0],
  skinColor: SKIN_COLOR[1],
  clothesColor: CLOTHES_COLOR[1],
  accessories: '',
};

function draw(parts: Parts, seed: string) {
  return createAvatar(avataaars, {
    seed,
    size: 96,
    backgroundColor: ['b6c6ff'],
    top: [parts.top],
    topProbability: 100,
    mouth: [parts.mouth],
    mouthProbability: 100,
    eyes: [parts.eyes],
    eyebrows: [parts.eyebrows],
    clothing: [parts.clothing],
    hairColor: [parts.hairColor],
    skinColor: [parts.skinColor],
    clothesColor: [parts.clothesColor],
    ...(parts.accessories ? { accessories: [parts.accessories], accessoriesProbability: 100 } : { accessoriesProbability: 0 }),
    facialHairProbability: 0,
  } as unknown as Parameters<typeof createAvatar>[1]).toString();
}

export function CharacterPicker({ initial, seed }: { initial: Partial<Parts> | null; seed: string }) {
  const router = useRouter();
  const start: Parts = {
    gender: initial?.gender === 'woman' ? 'woman' : 'man',
    top: initial?.top && TOP.includes(initial.top) ? initial.top : DEFAULTS.top,
    mouth: initial?.mouth && MOUTH.includes(initial.mouth) ? initial.mouth : DEFAULTS.mouth,
    eyes: initial?.eyes && EYES.includes(initial.eyes) ? initial.eyes : DEFAULTS.eyes,
    eyebrows: initial?.eyebrows && BROWS.includes(initial.eyebrows) ? initial.eyebrows : DEFAULTS.eyebrows,
    clothing: initial?.clothing && CLOTHING.includes(initial.clothing) ? initial.clothing : DEFAULTS.clothing,
    hairColor: initial?.hairColor && HAIR_COLOR.includes(initial.hairColor) ? initial.hairColor : DEFAULTS.hairColor,
    skinColor: initial?.skinColor && SKIN_COLOR.includes(initial.skinColor) ? initial.skinColor : DEFAULTS.skinColor,
    clothesColor: initial?.clothesColor && CLOTHES_COLOR.includes(initial.clothesColor) ? initial.clothesColor : DEFAULTS.clothesColor,
    accessories: initial?.accessories && ACCESSORIES.includes(initial.accessories) ? initial.accessories : '',
  };
  const [parts, setParts] = useState<Parts>(start);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<'shape' | 'face' | 'color'>('shape');

  const preview = useMemo(() => draw(parts, seed), [parts, seed]);
  const set = (key: keyof Parts) => (value: string) => setParts((p) => ({ ...p, [key]: value }));

  async function save() {
    setBusy(true);
    setSaved(false);
    try {
      const res = await fetch('/api/avatar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ options: { ...parts, seed } }),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sand relative mt-12 overflow-hidden rounded-[28px] p-5">
      <h2 className="font-display text-[17px] font-black text-ivory">شخصيتك</h2>
      <p className="mt-1 text-[11.5px] leading-6 text-ivory/50">ركّب شخصيتك من الأجزاء دي، وهيظهر نفس الشكل في الهيدر وكارتك وفي نتايج الاختبارات.</p>

      <div className="mt-4 flex items-center gap-4">
        <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-ivory/15">
          <img src={`data:image/svg+xml;utf8,${encodeURIComponent(preview)}`} alt="شخصيتك" className="h-full w-full" />
        </span>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex h-10 items-center rounded-full bg-[linear-gradient(120deg,#244BFF,#7656DB)] px-4 text-[12px] font-bold text-white disabled:opacity-60"
        >
          {busy ? 'بيتحفظ…' : saved ? 'اتحفظ' : 'احفظ شخصيتك'}
        </button>
      </div>

      <div className="mt-5 flex gap-1.5 rounded-full bg-ivory/[0.06] p-1">
        {([
          ['shape', 'الشكل'],
          ['face', 'الوش'],
          ['color', 'الألوان'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            aria-pressed={tab === key}
            className={`h-8 flex-1 rounded-full text-[11.5px] font-bold transition-colors ${
              tab === key ? 'bg-[linear-gradient(120deg,#244BFF,#7656DB)] text-white' : 'text-ivory/55'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'shape' ? (
        <>
          <Row
            label="راجل ولا أنثى"
            items={['man', 'woman']}
            active={parts.gender}
            onPick={(g) => {
              const list = g === 'woman' ? HAIR_WOMAN : HAIR_MAN;
              setParts((p) => ({ ...p, gender: g, top: list.includes(p.top) ? p.top : list[0] }));
            }}
            parts={parts}
            seed={seed}
            keyName="gender"
            labelOf={(v) => (v === 'woman' ? 'أنثى' : 'راجل')}
            previewOf={(v) => ({ top: v === 'woman' ? HAIR_WOMAN[0] : HAIR_MAN[0] })}
          />
          <Row label="الشعر" items={parts.gender === 'woman' ? HAIR_WOMAN : HAIR_MAN} active={parts.top} onPick={set('top')} parts={parts} seed={seed} keyName="top" />
          <Row label="الهدوم" items={CLOTHING} active={parts.clothing} onPick={set('clothing')} parts={parts} seed={seed} keyName="clothing" />
        </>
      ) : null}

      {tab === 'face' ? (
        <>
          <Row label="تعبير العين" items={EYES} active={parts.eyes} onPick={set('eyes')} parts={parts} seed={seed} keyName="eyes" labelOf={(v) => EYES_LABEL[v] ?? v} />
          <Row label="الحواجب" items={BROWS} active={parts.eyebrows} onPick={set('eyebrows')} parts={parts} seed={seed} keyName="eyebrows" labelOf={(v) => BROWS_LABEL[v] ?? v} />
          <Row label="تعابير الوجه" items={MOUTH} active={parts.mouth} onPick={set('mouth')} parts={parts} seed={seed} keyName="mouth" labelOf={(v) => MOUTH_LABEL[v] ?? v} />
          <Row label="النظارة" items={ACCESSORIES} active={parts.accessories} onPick={set('accessories')} parts={parts} seed={seed} keyName="accessories" noneLabel="بدون" />
        </>
      ) : null}

      {tab === 'color' ? (
        <>
          <SwatchRow label="لون الشعر" items={HAIR_COLOR} active={parts.hairColor} onPick={set('hairColor')} parts={parts} seed={seed} keyName="hairColor" />
          <SwatchRow label="لون البشرة" items={SKIN_COLOR} active={parts.skinColor} onPick={set('skinColor')} parts={parts} seed={seed} keyName="skinColor" />
          <SwatchRow label="لون الهدوم" items={CLOTHES_COLOR} active={parts.clothesColor} onPick={set('clothesColor')} parts={parts} seed={seed} keyName="clothesColor" />
        </>
      ) : null}
    </section>
  );
}

function Row({
  label,
  items,
  active,
  onPick,
  parts,
  seed,
  keyName,
  noneLabel,
  labelOf,
  previewOf,
}: {
  label: string;
  items: string[];
  active: string;
  onPick: (v: string) => void;
  parts: Parts;
  seed: string;
  keyName: keyof Parts;
  noneLabel?: string;
  labelOf?: (v: string) => string;
  previewOf?: (v: string) => Partial<Parts>;
}) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-[11.5px] text-ivory/55">{label}</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const on = item === active;
          const svg = draw({ ...parts, [keyName]: item, ...(previewOf ? previewOf(item) : {}) }, seed);
          return (
            <button
              key={item || 'none'}
              type="button"
              onClick={() => onPick(item)}
              aria-pressed={on}
              aria-label={`${label} ${item || noneLabel || ''}`}
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-2 transition-transform active:scale-95 ${
                on ? 'ring-[#7C5CFF]' : 'ring-ivory/10'
              }`}
            >
              <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt="" className="h-full w-full" />
              {labelOf ? (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-obsidian/75 py-0.5 text-center text-[9px] font-bold text-ivory">{labelOf(item)}</span>
              ) : null}
              {!item ? (
                <span className="absolute inset-0 grid place-items-center bg-ivory/85 text-[9.5px] font-bold text-obsidian">{noneLabel}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SwatchRow({
  label,
  items,
  active,
  onPick,
  parts,
  seed,
  keyName,
}: {
  label: string;
  items: string[];
  active: string;
  onPick: (v: string) => void;
  parts: Parts;
  seed: string;
  keyName: keyof Parts;
}) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-[11.5px] text-ivory/55">{label}</p>
      <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((color) => {
          const on = color === active;
          return (
            <button
              key={color}
              type="button"
              onClick={() => onPick(color)}
              aria-pressed={on}
              aria-label={`${label} ${color}`}
              className={`relative h-10 w-10 shrink-0 rounded-full ring-2 transition-transform active:scale-95 ${on ? 'ring-[#7C5CFF]' : 'ring-ivory/15'}`}
              style={{ background: `#${color}` }}
            >
              {on ? (
                <span className="absolute inset-0 grid place-items-center text-[13px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">✓</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
