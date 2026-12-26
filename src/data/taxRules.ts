export type TaxYear = '2026' | '2027';
export type Region = 'mainland' | 'islands';
export type BuyerProfile =
  | 'non-resident'
  | 'non-resident-exempt'
  | 'resident-hpp'
  | 'resident-jovem'
  | 'resident-secondary';

export interface ImtBracket {
  upTo: number; // Infinity for top bracket
  rate: number; // decimal, e.g. 0.07
  deduction: number; // parcela a abater
  isFlat?: boolean; // taxa única over full taxable base
}

export interface YearMetadata {
  year: TaxYear;
  label: string;
  legalBasis: string;
  statusLabel: string;
  jovemExemptionCredit: Record<Region, number>;
  jovemMaxTaxableLimit: Record<Region, number>;
}

export const YEAR_METADATA: Record<TaxYear, YearMetadata> = {
  '2026': {
    year: '2026',
    label: '2026 In Force (OE 2026 + DL 97/2026)',
    legalBasis:
      'Lei n.º 73-A/2025, Ofício-Circulado n.º 40129/2026, Decreto-Lei n.º 48-A/2024, Decreto-Lei n.º 97/2026, de 20 de maio (in force 25 May 2026) & Ofício-Circulado n.º 40131/2026',
    statusLabel: 'In Force',
    jovemExemptionCredit: {
      mainland: 330539,
      islands: 413174,
    },
    jovemMaxTaxableLimit: {
      mainland: 660982,
      islands: 826228,
    },
  },
  '2027': {
    year: '2027',
    label: '2027 OE Promulgated (+2.3% Brackets · In Force 1 Jan 2027)',
    legalBasis:
      'Orçamento do Estado para 2027 (Art. 65.º promulgated 23 Dec 2026, in force 1 Jan 2027), Decreto-Lei n.º 97/2026 & Ofício-Circulado n.º 40131/2026',
    statusLabel: 'Promulgated · 1 Jan 2027',
    jovemExemptionCredit: {
      mainland: 338141,
      islands: 422676,
    },
    jovemMaxTaxableLimit: {
      mainland: 676185,
      islands: 845231,
    },
  },
};

export const NON_RESIDENT_FLAT_IMT_RATE = 0.075;
export const NON_RESIDENT_MODERATE_RENT_CEILING_2026 = 2300;
export const NON_RESIDENT_MODERATE_RENT_CEILING_2027 = 2425;
export const STAMP_DUTY_PURCHASE_RATE = 0.008;
export const STAMP_DUTY_LOAN_5PLUS_RATE = 0.006;
export const STAMP_DUTY_LOAN_1_TO_5_RATE = 0.005;
export const STAMP_DUTY_JOVEM_CREDIT_CAP: Record<TaxYear, Record<Region, number>> = {
  '2026': { mainland: 2644.31, islands: 3305.39 },
  '2027': { mainland: 2705.13, islands: 3381.41 },
};

export const BDP_MAX_DSTI_RATIO = 0.45; // BdP Macroprudential Rec. n.º 1/2026 (effective 1 Aug 2026)

export const IMT_TABLES: Record<
  TaxYear,
  Record<Region, Record<'hpp' | 'secondary' | 'jovem', ImtBracket[]>>
> = {
  '2026': {
    mainland: {
      hpp: [
        { upTo: 106346, rate: 0, deduction: 0 },
        { upTo: 145470, rate: 0.02, deduction: 2126.92 },
        { upTo: 198347, rate: 0.05, deduction: 6491.02 },
        { upTo: 330539, rate: 0.07, deduction: 10457.96 },
        { upTo: 660982, rate: 0.08, deduction: 13763.35 },
        { upTo: 1150853, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      secondary: [
        { upTo: 106346, rate: 0.01, deduction: 0 },
        { upTo: 145470, rate: 0.02, deduction: 1063.46 },
        { upTo: 198347, rate: 0.05, deduction: 5427.56 },
        { upTo: 330539, rate: 0.07, deduction: 9394.5 },
        { upTo: 633931, rate: 0.08, deduction: 12699.89 },
        { upTo: 1150853, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      jovem: [
        { upTo: 330539, rate: 0, deduction: 0 },
        { upTo: 660982, rate: 0.08, deduction: 26443.12 },
        { upTo: 1150853, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
    },
    islands: {
      hpp: [
        { upTo: 132933, rate: 0, deduction: 0 },
        { upTo: 181838, rate: 0.02, deduction: 2658.66 },
        { upTo: 247934, rate: 0.05, deduction: 8113.8 },
        { upTo: 413174, rate: 0.07, deduction: 13072.48 },
        { upTo: 826228, rate: 0.08, deduction: 17204.22 },
        { upTo: 1438566, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      secondary: [
        { upTo: 132933, rate: 0.01, deduction: 0 },
        { upTo: 181838, rate: 0.02, deduction: 1329.33 },
        { upTo: 247934, rate: 0.05, deduction: 6784.47 },
        { upTo: 413174, rate: 0.07, deduction: 11743.15 },
        { upTo: 792414, rate: 0.08, deduction: 15874.89 },
        { upTo: 1438566, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      jovem: [
        { upTo: 413174, rate: 0, deduction: 0 },
        { upTo: 826228, rate: 0.08, deduction: 33053.92 },
        { upTo: 1438566, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
    },
  },
  '2027': {
    mainland: {
      hpp: [
        { upTo: 108792, rate: 0, deduction: 0 },
        { upTo: 148816, rate: 0.02, deduction: 2175.84 },
        { upTo: 202909, rate: 0.05, deduction: 6640.32 },
        { upTo: 338141, rate: 0.07, deduction: 10698.5 },
        { upTo: 676185, rate: 0.08, deduction: 14079.91 },
        { upTo: 1177323, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      secondary: [
        { upTo: 108792, rate: 0.01, deduction: 0 },
        { upTo: 148816, rate: 0.02, deduction: 1087.92 },
        { upTo: 202909, rate: 0.05, deduction: 5552.4 },
        { upTo: 338141, rate: 0.07, deduction: 9610.58 },
        { upTo: 648511, rate: 0.08, deduction: 12991.99 },
        { upTo: 1177323, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      jovem: [
        { upTo: 338141, rate: 0, deduction: 0 },
        { upTo: 676185, rate: 0.08, deduction: 27051.28 },
        { upTo: 1177323, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
    },
    islands: {
      hpp: [
        { upTo: 135990, rate: 0, deduction: 0 },
        { upTo: 186020, rate: 0.02, deduction: 2719.8 },
        { upTo: 253636, rate: 0.05, deduction: 8300.4 },
        { upTo: 422676, rate: 0.07, deduction: 13373.12 },
        { upTo: 845231, rate: 0.08, deduction: 17599.88 },
        { upTo: 1471654, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      secondary: [
        { upTo: 135990, rate: 0.01, deduction: 0 },
        { upTo: 186020, rate: 0.02, deduction: 1359.9 },
        { upTo: 253636, rate: 0.05, deduction: 6940.5 },
        { upTo: 422676, rate: 0.07, deduction: 12013.22 },
        { upTo: 810639, rate: 0.08, deduction: 16239.98 },
        { upTo: 1471654, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
      jovem: [
        { upTo: 422676, rate: 0, deduction: 0 },
        { upTo: 845231, rate: 0.08, deduction: 33814.08 },
        { upTo: 1471654, rate: 0.06, deduction: 0, isFlat: true },
        { upTo: Infinity, rate: 0.075, deduction: 0, isFlat: true },
      ],
    },
  },
};
