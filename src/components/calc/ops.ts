import { fmt, type Step } from './parse';

export type Field = { key: string; label: string; suffix?: string };
export type OpKey =
  | 'trade'
  | 'cash'
  | 'tax'
  | 'dep_straight'
  | 'dep_declining'
  | 'simple'
  | 'compound'
  | 'pv';

export type Op = { key: OpKey; label: string; fields: Field[] };

/** The accounting row: one strong row, the operations a commerce student uses daily. */
export const OPS: Op[] = [
  { key: 'trade', label: 'خصم تجاري', fields: [{ key: 'amount', label: 'المبلغ' }, { key: 'rate', label: 'النسبة', suffix: '٪' }] },
  { key: 'cash', label: 'خصم نقدي', fields: [{ key: 'amount', label: 'المبلغ' }, { key: 'rate', label: 'النسبة', suffix: '٪' }] },
  { key: 'tax', label: 'ضريبة', fields: [{ key: 'amount', label: 'المبلغ' }, { key: 'rate', label: 'النسبة', suffix: '٪' }] },
  {
    key: 'dep_straight',
    label: 'إهلاك بالقسط الثابت',
    fields: [{ key: 'cost', label: 'التكلفة' }, { key: 'salvage', label: 'قيمة التخريد' }, { key: 'years', label: 'السنوات' }],
  },
  {
    key: 'dep_declining',
    label: 'إهلاك متناقص',
    fields: [{ key: 'cost', label: 'التكلفة' }, { key: 'rate', label: 'النسبة', suffix: '٪' }, { key: 'years', label: 'السنوات' }],
  },
  {
    key: 'simple',
    label: 'فائدة بسيطة',
    fields: [{ key: 'principal', label: 'المبلغ' }, { key: 'rate', label: 'النسبة', suffix: '٪' }, { key: 'years', label: 'السنوات' }],
  },
  {
    key: 'compound',
    label: 'فائدة مركبة',
    fields: [{ key: 'principal', label: 'المبلغ' }, { key: 'rate', label: 'النسبة', suffix: '٪' }, { key: 'years', label: 'السنوات' }],
  },
  {
    key: 'pv',
    label: 'قيمة حالية',
    fields: [{ key: 'future', label: 'المبلغ بعد السنوات' }, { key: 'rate', label: 'النسبة', suffix: '٪' }, { key: 'years', label: 'السنوات' }],
  },
];

export type OpResult = { value: number; steps: Step[]; reading: { ratio: string; meaning: string } | null; error?: string };

const num = (v: string | undefined) => {
  const n = Number(String(v ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

export function runOp(key: OpKey, values: Record<string, string>): OpResult {
  const empty: OpResult = { value: 0, steps: [], reading: null };
  const years = num(values.years);

  switch (key) {
    case 'trade':
    case 'cash': {
      const amount = num(values.amount);
      const rate = num(values.rate);
      if (!(amount >= 0) || !(rate >= 0)) return { ...empty, error: 'اكتب المبلغ والنسبة' };
      const cut = (amount * rate) / 100;
      const net = amount - cut;
      return {
        value: net,
        steps: [
          { label: `${key === 'trade' ? 'خصم تجاري' : 'خصم نقدي'} ${fmt(rate)}٪`, detail: `${fmt(amount)} × ${fmt(rate)}٪ = ${fmt(cut)}`, value: cut },
          { label: 'الصافي بعد الخصم', detail: `${fmt(amount)} − ${fmt(cut)}`, value: net },
        ],
        reading: { ratio: `${fmt(rate)}٪`, meaning: key === 'trade' ? 'خصم على الفاتورة' : 'خصم مقابل السداد' },
      };
    }
    case 'tax': {
      const amount = num(values.amount);
      const rate = num(values.rate);
      if (!(amount >= 0) || !(rate >= 0)) return { ...empty, error: 'اكتب المبلغ والنسبة' };
      const tax = (amount * rate) / 100;
      return {
        value: amount + tax,
        steps: [
          { label: `ضريبة ${fmt(rate)}٪`, detail: `${fmt(amount)} × ${fmt(rate)}٪ = ${fmt(tax)}`, value: tax },
          { label: 'الإجمالي بعد الضريبة', detail: `${fmt(amount)} + ${fmt(tax)}`, value: amount + tax },
        ],
        reading: { ratio: `${fmt(rate)}٪`, meaning: 'تُضاف للمبلغ' },
      };
    }
    case 'dep_straight': {
      const cost = num(values.cost);
      const salvage = num(values.salvage) || 0;
      if (!(cost > 0) || !(years > 0)) return { ...empty, error: 'اكتب التكلفة وعدد السنوات' };
      const base = cost - salvage;
      const annual = base / years;
      return {
        value: annual,
        steps: [
          { label: 'القاعدة القابلة للإهلاك', detail: `${fmt(cost)} − ${fmt(salvage)} = ${fmt(base)}`, value: base },
          { label: 'قسط السنة', detail: `${fmt(base)} ÷ ${fmt(years)}`, value: annual },
        ],
        reading: { ratio: `${fmt((annual / cost) * 100)}٪`, meaning: 'من التكلفة سنويًا' },
      };
    }
    case 'dep_declining': {
      const cost = num(values.cost);
      const rate = num(values.rate);
      if (!(cost > 0) || !(rate > 0) || !(years > 0)) return { ...empty, error: 'اكتب التكلفة والنسبة والسنوات' };
      let book = cost;
      const steps: Step[] = [];
      for (let y = 1; y <= Math.min(years, 6); y++) {
        const dep = (book * rate) / 100;
        book -= dep;
        steps.push({ label: `سنة ${y}`, detail: `${fmt(book + dep)} × ${fmt(rate)}٪ = ${fmt(dep)} → ${fmt(book)}`, value: dep });
      }
      return {
        value: steps[steps.length - 1]?.value ?? 0,
        steps,
        reading: { ratio: `${fmt(rate)}٪`, meaning: 'من الرصيد المتبقي' },
      };
    }
    case 'simple': {
      const p = num(values.principal);
      const r = num(values.rate);
      if (!(p > 0) || !(r >= 0) || !(years >= 0)) return { ...empty, error: 'اكتب المبلغ والنسبة والسنوات' };
      const interest = (p * r * years) / 100;
      return {
        value: p + interest,
        steps: [
          { label: 'الفائدة', detail: `${fmt(p)} × ${fmt(r)}٪ × ${fmt(years)} = ${fmt(interest)}`, value: interest },
          { label: 'الإجمالي', detail: `${fmt(p)} + ${fmt(interest)}`, value: p + interest },
        ],
        reading: { ratio: `${fmt(r)}٪`, meaning: 'فائدة سنوية بسيطة' },
      };
    }
    case 'compound': {
      const p = num(values.principal);
      const r = num(values.rate);
      if (!(p > 0) || !(r >= 0) || !(years >= 0)) return { ...empty, error: 'اكتب المبلغ والنسبة والسنوات' };
      const total = p * Math.pow(1 + r / 100, years);
      return {
        value: total,
        steps: [
          { label: 'معامل التراكم', detail: `(1 + ${fmt(r)}٪) ^ ${fmt(years)} = ${(total / p).toFixed(4)}`, value: total / p },
          { label: 'الإجمالي', detail: `${fmt(p)} × ${(total / p).toFixed(4)}`, value: total },
        ],
        reading: { ratio: `${fmt(((total - p) / p) * 100)}٪`, meaning: 'عائد كلي مركّب' },
      };
    }
    case 'pv': {
      const f = num(values.future);
      const r = num(values.rate);
      if (!(f > 0) || !(r >= 0) || !(years >= 0)) return { ...empty, error: 'اكتب المبلغ والنسبة والسنوات' };
      const pv = f / Math.pow(1 + r / 100, years);
      return {
        value: pv,
        steps: [
          { label: 'معامل الخصم', detail: `1 ÷ (1 + ${fmt(r)}٪) ^ ${fmt(years)} = ${(pv / f).toFixed(4)}`, value: pv / f },
          { label: 'القيمة الحالية', detail: `${fmt(f)} × ${(pv / f).toFixed(4)}`, value: pv },
        ],
        reading: { ratio: `${fmt(r)}٪`, meaning: 'خصم زمني' },
      };
    }
    default:
      return empty;
  }
}
