import {
  BDP_MAX_DSTI_RATIO,
  IMT_TABLES,
  NON_RESIDENT_FLAT_IMT_RATE,
  STAMP_DUTY_JOVEM_CREDIT_CAP,
  STAMP_DUTY_LOAN_1_TO_5_RATE,
  STAMP_DUTY_LOAN_5PLUS_RATE,
  STAMP_DUTY_PURCHASE_RATE,
  YEAR_METADATA,
  type BuyerProfile,
  type ImtBracket,
  type Region,
  type TaxYear,
} from '../data/taxRules.ts';

export type RateStructure = 'variable' | 'mixed-5' | 'mixed-10' | 'fixed';

export interface ImtCalculationResult {
  taxableBase: number;
  imtAmount: number;
  effectiveRatePct: number;
  appliedBracketLabel: string;
  isFlatRate: boolean;
  nonResidentFlatApplies: boolean;
}

export interface ScenarioInput {
  taxYear: TaxYear;
  region: Region;
  profile: BuyerProfile;
  purchasePrice: number;
  vpt?: number;
  bankValuationPct?: number;
  requestedLtvPct: number;
  rateStructure: RateStructure;
  interestRatePct: number;
  borrowerAge: number;
  requestedTermYears: number;
  monthlyNetIncome: number;
  existingMonthlyDebt?: number;
  foreignIncomeHaircutPct?: number;
  closingFeesEstimate?: number;
}

export interface ScenarioResult {
  taxableBase: number;
  bankValuationEur: number;
  requestedLoanNominal: number;
  effectiveMaxLoan: number;
  effectiveLtvOnPricePct: number;
  baseEquityContribution: number;
  appraisalShortfallCash: number;
  totalDownPaymentCash: number;
  imt: ImtCalculationResult;
  comparableResidentHppImt: number;
  comparableSecondaryImt: number;
  potentialTwoYearImtRefund: number;
  potentialRentalImtRefund: number;
  purchaseStampDuty: number;
  jovemStampDutyCredit: number;
  loanStampDuty: number;
  totalStatutoryTaxes: number;
  closingFeesEstimate: number;
  totalCashToClose: number;
  statutoryMaxTermByAge: number;
  bankAge75Cap: number;
  maxTermAllowedByAge: number;
  effectiveTermYears: number;
  termCappedByAge: boolean;
  termCappedByBankAge75: boolean;
  finalAgeAtMaturity: number;
  exceeds75AtMaturity: boolean;
  post70IncomeReductionPct: number;
  baseMonthlyPayment: number;
  stressRateShockPct: number;
  stressedInterestRatePct: number;
  stressedMonthlyPayment: number;
  adjustedMonthlyNetIncome: number;
  stressedMonthlyNetIncome: number;
  incomeMissing: boolean;
  baseDstiPct: number;
  stressedDstiPct: number;
  bdpMaxDstiPct: number;
  dstiPass: boolean;
  dstiBufferPct: number;
}

function safeNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateIMT(params: {
  taxYear: TaxYear;
  region: Region;
  profile: BuyerProfile;
  taxableBase: number;
}): ImtCalculationResult {
  const base = Math.max(0, safeNum(params.taxableBase, 0));
  const safeYear: TaxYear = params.taxYear in IMT_TABLES ? params.taxYear : '2026';
  const safeRegion: Region = params.region === 'islands' ? 'islands' : 'mainland';
  if (base === 0) {
    return {
      taxableBase: 0,
      imtAmount: 0,
      effectiveRatePct: 0,
      appliedBracketLabel: '0%',
      isFlatRate: false,
      nonResidentFlatApplies: false,
    };
  }

  if (params.profile === 'non-resident') {
    const imtAmount = roundCents(base * NON_RESIDENT_FLAT_IMT_RATE);
    return {
      taxableBase: base,
      imtAmount,
      effectiveRatePct: roundCents((imtAmount / base) * 100),
      appliedBracketLabel: '7.5% Flat (DL 97/2026 Non-Resident)',
      isFlatRate: true,
      nonResidentFlatApplies: true,
    };
  }

  const tableKey: 'hpp' | 'secondary' | 'jovem' =
    params.profile === 'resident-hpp'
      ? 'hpp'
      : params.profile === 'resident-jovem'
        ? 'jovem'
        : 'secondary';

  const brackets: ImtBracket[] = IMT_TABLES[safeYear][safeRegion][tableKey];
  const matched =
    brackets.find((b) => base <= b.upTo) ?? brackets[brackets.length - 1];

  const raw = matched.isFlat
    ? base * matched.rate
    : base * matched.rate - matched.deduction;
  const imtAmount = roundCents(Math.max(0, raw));
  const effectiveRatePct = roundCents((imtAmount / base) * 100);

  const exemptSuffix =
    params.profile === 'non-resident-exempt' ? ' · Circ. 40131/2026 Exempt' : '';

  return {
    taxableBase: base,
    imtAmount,
    effectiveRatePct,
    appliedBracketLabel: matched.isFlat
      ? `${(matched.rate * 100).toFixed(1).replace('.0', '')}% Flat${exemptSuffix}`
      : `${(matched.rate * 100).toFixed(0)}% Marginal (-€${matched.deduction.toFixed(2)})${exemptSuffix}`,
    isFlatRate: Boolean(matched.isFlat),
    nonResidentFlatApplies: false,
  };
}

export function calculatePurchaseStampDuty(params: {
  taxYear: TaxYear;
  region: Region;
  profile: BuyerProfile;
  taxableBase: number;
}): { stampDuty: number; creditApplied: number } {
  const base = Math.max(0, safeNum(params.taxableBase, 0));
  const safeYear: TaxYear = params.taxYear in YEAR_METADATA ? params.taxYear : '2026';
  const safeRegion: Region = params.region === 'islands' ? 'islands' : 'mainland';
  const gross = roundCents(base * STAMP_DUTY_PURCHASE_RATE);

  if (params.profile !== 'resident-jovem') {
    return { stampDuty: gross, creditApplied: 0 };
  }

  // CIS Art. 7.º-A (DL 48-A/2024): Above the upper IMT Jovem ceiling, both IMT and Stamp Duty exemptions drop to €0.
  const maxEligibleBase = YEAR_METADATA[safeYear].jovemMaxTaxableLimit[safeRegion];
  if (base > maxEligibleBase) {
    return { stampDuty: gross, creditApplied: 0 };
  }

  const maxCredit = STAMP_DUTY_JOVEM_CREDIT_CAP[safeYear][safeRegion];
  const creditApplied = roundCents(Math.min(gross, maxCredit));
  const stampDuty = roundCents(Math.max(0, gross - creditApplied));
  return { stampDuty, creditApplied };
}

export function calculateLoanStampDuty(loanAmount: number, termYears: number): number {
  const principal = Math.max(0, safeNum(loanAmount, 0));
  const years = safeNum(termYears, 0);
  if (principal === 0 || years <= 0) return 0;
  if (years >= 5) return roundCents(principal * STAMP_DUTY_LOAN_5PLUS_RATE);
  if (years >= 1) return roundCents(principal * STAMP_DUTY_LOAN_1_TO_5_RATE);
  const months = Math.max(1, Math.round(years * 12));
  return roundCents(principal * 0.0004 * months);
}

/**
 * Statutory Banco de Portugal Recomendação Macroprudencial n.º 1/2026 (effective 1 Aug 2026):
 * Two statutory maturity tiers: <= 35 years old -> 40y max; > 35 years old -> 35y max.
 */
export function calculateStatutoryAgeTermCap(age: number): number {
  const cleanAge = Math.max(18, Math.min(85, Math.round(safeNum(age, 38))));
  return cleanAge <= 35 ? 40 : 35;
}

/**
 * Effective retail-bank term ceiling: combines statutory BdP Rec. 1/2026 tier (40y / 35y)
 * with typical Portuguese retail bank age-75 maturity policy (commercial policy, not statute).
 */
export function calculateAgeTermCap(age: number): number {
  const cleanAge = Math.max(18, Math.min(85, Math.round(safeNum(age, 38))));
  const statutoryCap = calculateStatutoryAgeTermCap(cleanAge);
  const age75Window = Math.max(5, 75 - cleanAge);
  return Math.min(statutoryCap, age75Window);
}

/**
 * Banco de Portugal Recomendação Macroprudencial n.º 1/2026:
 * Full fixed-rate contracts carry 0 pp rate shock.
 * Variable and mixed-rate contracts are stressed by total contract maturity:
 * <= 5y: +0.5 pp | > 5y to 10y: +1.0 pp | > 10y: +1.5 pp.
 */
export function getBdpRateShockPct(structure: RateStructure, termYears = 30): number {
  if (structure === 'fixed') return 0;
  const years = safeNum(termYears, 30);
  if (years <= 5) return 0.5;
  if (years <= 10) return 1.0;
  return 1.5;
}

export function calculateMonthlyPayment(
  principal: number,
  annualRatePct: number,
  termYears: number,
): number {
  const cleanPrincipal = Math.max(0, safeNum(principal, 0));
  const cleanTerm = safeNum(termYears, 0);
  if (cleanPrincipal <= 0 || cleanTerm <= 0) return 0;
  const totalMonths = Math.max(1, Math.round(cleanTerm * 12));
  const monthlyRate = Math.max(0, safeNum(annualRatePct, 0)) / 100 / 12;
  if (monthlyRate === 0) {
    return roundCents(cleanPrincipal / totalMonths);
  }
  const factor = Math.pow(1 + monthlyRate, totalMonths);
  return roundCents((cleanPrincipal * (monthlyRate * factor)) / (factor - 1));
}

export function calculateScenario(input: ScenarioInput): ScenarioResult {
  const purchasePrice = Math.max(0, safeNum(input.purchasePrice, 0));
  const vpt = Math.max(0, safeNum(input.vpt, 0));
  const taxableBase = Math.max(purchasePrice, vpt);

  const valuationPct = Math.max(30, Math.min(130, safeNum(input.bankValuationPct, 100)));
  const bankValuationEur = roundCents(purchasePrice * (valuationPct / 100));

  const ltvPct = Math.max(0, Math.min(100, safeNum(input.requestedLtvPct, 0)));
  const requestedLoanNominal = roundCents(purchasePrice * (ltvPct / 100));
  const ltvCapBasis = Math.min(purchasePrice, bankValuationEur);
  const effectiveMaxLoan = roundCents(ltvCapBasis * (ltvPct / 100));

  const baseEquityContribution = roundCents(Math.max(0, purchasePrice - requestedLoanNominal));
  const appraisalShortfallCash = roundCents(Math.max(0, requestedLoanNominal - effectiveMaxLoan));
  const totalDownPaymentCash = roundCents(Math.max(0, purchasePrice - effectiveMaxLoan));
  const effectiveLtvOnPricePct =
    purchasePrice > 0 ? roundCents((effectiveMaxLoan / purchasePrice) * 100) : 0;

  const imt = calculateIMT({
    taxYear: input.taxYear,
    region: input.region,
    profile: input.profile,
    taxableBase,
  });

  const comparableResidentHpp = calculateIMT({
    taxYear: input.taxYear,
    region: input.region,
    profile: 'resident-hpp',
    taxableBase,
  });

  const comparableSecondary = calculateIMT({
    taxYear: input.taxYear,
    region: input.region,
    profile: 'resident-secondary',
    taxableBase,
  });

  const potentialTwoYearImtRefund =
    input.profile === 'non-resident'
      ? roundCents(Math.max(0, imt.imtAmount - comparableResidentHpp.imtAmount))
      : 0;

  const potentialRentalImtRefund =
    input.profile === 'non-resident'
      ? roundCents(Math.max(0, imt.imtAmount - comparableSecondary.imtAmount))
      : 0;

  const purchaseStamp = calculatePurchaseStampDuty({
    taxYear: input.taxYear,
    region: input.region,
    profile: input.profile,
    taxableBase,
  });

  const cleanAge = Math.max(18, Math.min(85, Math.round(safeNum(input.borrowerAge, 38))));
  const statutoryMaxTermByAge = calculateStatutoryAgeTermCap(cleanAge);
  const bankAge75Cap = Math.max(5, 75 - cleanAge);
  const maxTermAllowedByAge = Math.min(statutoryMaxTermByAge, bankAge75Cap);
  const requestedTerm = Math.max(5, Math.min(40, Math.round(safeNum(input.requestedTermYears, 30))));
  const effectiveTermYears = effectiveMaxLoan > 0 ? Math.min(requestedTerm, maxTermAllowedByAge) : 0;
  const termCappedByAge = effectiveMaxLoan > 0 && requestedTerm > maxTermAllowedByAge;
  const termCappedByBankAge75 =
    effectiveMaxLoan > 0 && requestedTerm > bankAge75Cap && bankAge75Cap < statutoryMaxTermByAge;
  const finalAgeAtMaturity = cleanAge + effectiveTermYears;
  const exceeds75AtMaturity = effectiveMaxLoan > 0 && finalAgeAtMaturity > 75;

  const loanStampDuty = calculateLoanStampDuty(effectiveMaxLoan, effectiveTermYears);
  const totalStatutoryTaxes = roundCents(
    imt.imtAmount + purchaseStamp.stampDuty + loanStampDuty,
  );
  const closingFeesEstimate = Math.max(0, safeNum(input.closingFeesEstimate, 0));
  const totalCashToClose = roundCents(
    totalDownPaymentCash + totalStatutoryTaxes + closingFeesEstimate,
  );

  const stressRateShockPct =
    effectiveMaxLoan > 0 ? getBdpRateShockPct(input.rateStructure, effectiveTermYears) : 0;
  const baseRate = Math.max(0, safeNum(input.interestRatePct, 0));
  const stressedInterestRatePct = roundCents(baseRate + stressRateShockPct);

  const baseMonthlyPayment = calculateMonthlyPayment(
    effectiveMaxLoan,
    baseRate,
    effectiveTermYears,
  );
  const stressedMonthlyPayment = calculateMonthlyPayment(
    effectiveMaxLoan,
    stressedInterestRatePct,
    effectiveTermYears,
  );

  const haircutPct = Math.max(0, Math.min(60, safeNum(input.foreignIncomeHaircutPct, 0)));
  const adjustedMonthlyNetIncome = roundCents(
    Math.max(0, safeNum(input.monthlyNetIncome, 0)) * (1 - haircutPct / 100),
  );

  // BdP Rec. 1/2026: When maturity extends past age 70, model >=20% income reduction pro-rated over loan years past 70
  // (continuous for borrowers aged >=70 as well: full term runs past 70 unless verified retirement/pension income).
  const yearsOver70 =
    effectiveMaxLoan > 0 && effectiveTermYears > 0
      ? Math.min(effectiveTermYears, Math.max(0, finalAgeAtMaturity - 70))
      : 0;
  const post70IncomeReductionPct =
    yearsOver70 > 0 && effectiveTermYears > 0
      ? roundCents((yearsOver70 / effectiveTermYears) * 20)
      : 0;
  const stressedMonthlyNetIncome = roundCents(
    adjustedMonthlyNetIncome * (1 - post70IncomeReductionPct / 100),
  );

  const existingDebt = Math.max(0, safeNum(input.existingMonthlyDebt, 0));
  const incomeMissing = effectiveMaxLoan > 0 && adjustedMonthlyNetIncome <= 0;

  const baseDstiPct =
    adjustedMonthlyNetIncome > 0
      ? roundCents(((baseMonthlyPayment + existingDebt) / adjustedMonthlyNetIncome) * 100)
      : 0;
  const stressedDstiPct =
    stressedMonthlyNetIncome > 0
      ? roundCents(((stressedMonthlyPayment + existingDebt) / stressedMonthlyNetIncome) * 100)
      : 0;

  const bdpMaxDstiPct = BDP_MAX_DSTI_RATIO * 100;
  const dstiPass =
    effectiveMaxLoan === 0
      ? true
      : !incomeMissing && stressedDstiPct <= bdpMaxDstiPct;
  const dstiBufferPct = incomeMissing ? 0 : roundCents(bdpMaxDstiPct - stressedDstiPct);

  return {
    taxableBase,
    bankValuationEur,
    requestedLoanNominal,
    effectiveMaxLoan,
    effectiveLtvOnPricePct,
    baseEquityContribution,
    appraisalShortfallCash,
    totalDownPaymentCash,
    imt,
    comparableResidentHppImt: comparableResidentHpp.imtAmount,
    comparableSecondaryImt: comparableSecondary.imtAmount,
    potentialTwoYearImtRefund,
    potentialRentalImtRefund,
    purchaseStampDuty: purchaseStamp.stampDuty,
    jovemStampDutyCredit: purchaseStamp.creditApplied,
    loanStampDuty,
    totalStatutoryTaxes,
    closingFeesEstimate,
    totalCashToClose,
    statutoryMaxTermByAge,
    bankAge75Cap,
    maxTermAllowedByAge,
    effectiveTermYears,
    termCappedByAge,
    termCappedByBankAge75,
    finalAgeAtMaturity,
    exceeds75AtMaturity,
    post70IncomeReductionPct,
    baseMonthlyPayment,
    stressRateShockPct,
    stressedInterestRatePct,
    stressedMonthlyPayment,
    adjustedMonthlyNetIncome,
    stressedMonthlyNetIncome,
    incomeMissing,
    baseDstiPct,
    stressedDstiPct,
    bdpMaxDstiPct,
    dstiPass,
    dstiBufferPct,
  };
}

export interface ReadinessInput {
  nifStatus: 'none' | 'nif-only' | 'nif-and-portal';
  bankStatus:
    | 'none'
    | 'revolut-wise-only'
    | 'non-lender-pt-bank'
    | 'lender-branch-planned'
    | 'pt-lender-active';
  originCorridor: 'eu-eea' | 'uk-us-other' | 'self-employed-or-mixed';
  paperworkStatus: 'not-started' | 'origin-gathered' | 'apostilled-translated';
  financingStage:
    | 'cash-buyer'
    | 'no-bank-contact'
    | 'online-sim-only'
    | 'underwritten-pre-approval'
    | 'binding-fine';
  urbanLicensingCheck: 'unverified' | 'pending-review' | 'verified-aligned';
  cpcvStatus:
    | 'searching'
    | 'draft-with-financing-clause'
    | 'draft-no-financing-clause'
    | 'already-signed';
}

export interface ReadinessBlocker {
  severity: 'risk' | 'warn' | 'ok';
  gate: string;
  issue: string;
  action: string;
  briefingHref?: string;
  briefingLabel?: string;
}

export type GateState = 'ok' | 'warn' | 'risk';

export interface ReadinessResult {
  verdict: 'Ready to Sequence Deed / CPCV' | 'Conditional — Close Specific Gaps First' | 'High Deposit & Timeline Exposure';
  verdictLevel: GateState;
  minWeeksToDeed: number;
  maxWeeksToDeed: number;
  parallelOverlapWeeks: [number, number];
  readyScorePct: number;
  gateStates: {
    g1: GateState;
    g2: GateState;
    g3: GateState;
    g4: GateState;
  };
  gateWeeks: {
    base: [number, number];
    g1: [number, number];
    g2: [number, number];
    g3: [number, number];
    g4: [number, number];
  };
  blockers: ReadinessBlocker[];
}

export function evaluateReadiness(input: ReadinessInput): ReadinessResult {
  const blockers: ReadinessBlocker[] = [];
  const baseWeeks: [number, number] = [4, 6];
  let g1Min = 0;
  let g1Max = 0;
  let g2Min = 0;
  let g2Max = 0;
  let g3Min = 0;
  let g3Max = 0;
  let g4Min = 0;
  let g4Max = 0;
  let riskCount = 0;
  let warnCount = 0;

  const isCash = input.financingStage === 'cash-buyer';
  const unbackedFinancing =
    input.financingStage === 'no-bank-contact' || input.financingStage === 'online-sim-only';
  const cpcvUrgent =
    input.cpcvStatus === 'draft-no-financing-clause' || input.cpcvStatus === 'already-signed';

  // Gate 01: Financing Readiness
  let g1: GateState = 'ok';
  if (unbackedFinancing) {
    g1Min += 3;
    g1Max += 6;
    if (cpcvUrgent) {
      g1 = 'risk';
      riskCount++;
      blockers.push({
        severity: 'risk',
        gate: 'Gate 01 · Unbacked CPCV Exposure',
        issue:
          'Online rate simulations carry zero underwriting commitment while you are at or near binding sinal risk.',
        action:
          'Pause unconditional CPCV execution immediately until a bank completes full underwritten pre-approval and property valuation risk is scoped.',
        briefingHref: '/briefings/02-pre-approval-vs-binding-fine/',
        briefingLabel: 'Briefing 02 · Pre-Approval vs. FINE',
      });
    } else {
      g1 = 'warn';
      warnCount++;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 01 · Early Financing Stage',
        issue: 'Relying on generic online calculators rather than bank credit-desk underwriting.',
        action:
          'Submit a clean cross-border KYC & income dossier for underwritten pre-approval before signing any non-refundable deposit.',
        briefingHref: '/briefings/02-pre-approval-vs-binding-fine/',
        briefingLabel: 'Briefing 02 · Pre-Approval vs. FINE',
      });
    }
  } else if (input.financingStage === 'underwritten-pre-approval') {
    g1 = 'warn';
    warnCount++;
    g1Min += 2;
    g1Max += 4;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 01 · Valuation & Binding Approval FINE Pending',
      issue: 'Pre-approval covers borrower risk, but NOT bank property appraisal, urban licensing, or 7-day FINE reflection.',
      action:
        'Include an explicit financing + bank valuation + licensing resolutive clause in the CPCV and factor 7-day statutory FINE reflection (DL 74-A/2017 Art. 13.º n.º 5).',
      briefingHref: '/briefings/02-pre-approval-vs-binding-fine/',
      briefingLabel: 'Briefing 02 · Pre-Approval vs. FINE',
    });
  }

  // Gate 02: Day-Zero Tax ID (NIF) & Banking
  // Severity aligns 1-to-1 between Gate 02 tile, blocker card, and global verdict.
  let g2: GateState = 'ok';
  if (input.nifStatus === 'none') {
    const nifSev: 'risk' | 'warn' = cpcvUrgent ? 'risk' : 'warn';
    g2 = nifSev === 'risk' ? 'risk' : g2 === 'ok' ? 'warn' : g2;
    if (nifSev === 'risk') riskCount++;
    else warnCount++;
    g2Min += 1;
    g2Max += 2;
    blockers.push({
      severity: nifSev,
      gate: 'Gate 02 · Day-Zero Tax ID (NIF)',
      issue: 'No Portuguese NIF issued for all buyers / spouses / guarantors yet.',
      action:
        'Obtain NIFs upfront via a Portuguese lawyer (Advogado), licensed conveyancing practitioner (Solicitador), or Finanças counter before bank onboarding or CPCV.',
      briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
      briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
    });
  } else if (input.nifStatus === 'nif-only') {
    g2 = 'warn';
    warnCount++;
    g2Min += 1;
    g2Max += 1;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 02 · Portal das Finanças Access',
      issue: 'NIF exists without active Portal das Finanças senha or confirmed electronic notifications.',
      action:
        'Confirm Portal access & morada fiscal before closing so IMT/Stamp Duty DUCs can be pulled without postal delays.',
      briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
      briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
    });
  }

  if (input.bankStatus === 'none' || input.bankStatus === 'revolut-wise-only') {
    const bankSev: 'risk' | 'warn' = cpcvUrgent ? 'risk' : 'warn';
    if (bankSev === 'risk') {
      g2 = 'risk';
      riskCount++;
    } else {
      if (g2 === 'ok') g2 = 'warn';
      warnCount++;
    }
    if (isCash) {
      g2Min += 2;
      g2Max += 4;
      blockers.push({
        severity: bankSev,
        gate: 'Gate 02 · Portuguese Settlement Account',
        issue:
          input.bankStatus === 'revolut-wise-only'
            ? 'Revolut/Wise alone cannot issue a Portuguese cheque bancário or activate a PT50 IBAN while non-resident.'
            : 'No Portuguese bank account or scheduled branch onboarding.',
        action:
          'Arrange an in-person branch appointment (or lawyer-assisted onboarding where accepted) and allow 1–4 weeks for central AML clearance.',
        briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
        briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
      });
    } else {
      g2Min += 2;
      g2Max += 5;
      blockers.push({
        severity: bankSev,
        gate: 'Gate 02 · Lender-Aligned Banking',
        issue: 'Portuguese lending bank onboarding not yet sequenced with mortgage pre-underwriting.',
        action:
          'Avoid opening an unrelated PT bank account early; shortlist lending banks first, then book an in-person branch visit at your chosen lender(s).',
        briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
        briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
      });
    }
  } else if (input.bankStatus === 'non-lender-pt-bank') {
    if (g2 === 'ok') g2 = 'warn';
    warnCount++;
    g2Min += 1;
    g2Max += isCash ? 2 : 3;
    blockers.push({
      severity: 'warn',
      gate: isCash ? 'Gate 02 · Large-Wire & AML Limits' : 'Gate 02 · Double-KYC Friction',
      issue: isCash
        ? 'Existing Portuguese account AML clearance and large-wire / cheque bancário limits are not yet confirmed.'
        : 'Existing PT account is at a different bank than your likely mortgage lender.',
      action: isCash
        ? 'Pre-notify your branch with source-of-funds evidence and confirm cheque bancário issuance lead times before deed.'
        : 'Budget time for secondary onboarding because the chosen mortgage lender will almost always mandate its own current account and direct debit.',
      briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
      briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
    });
  } else if (input.bankStatus === 'lender-branch-planned') {
    if (g2 === 'ok') g2 = 'warn';
    warnCount++;
    g2Min += 1;
    g2Max += 2;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 02 · Branch Onboarding & AML Clearance Open',
      issue: 'Branch appointment is scheduled, but central AML compliance clearance and active PT50 IBAN funding are not yet complete.',
      action:
        'Bring original passports, proof of address, and source-of-funds statements to the appointment and buffer 1–3 weeks for central AML sign-off before deed.',
      briefingHref: '/briefings/01-day-zero-nif-and-portuguese-bank-account/',
      briefingLabel: 'Briefing 01 · Day-Zero NIF & Banking',
    });
  }

  // Gate 03: Origin Corridor & Apostille/Certified Translation
  let g3: GateState = 'ok';
  if (input.paperworkStatus === 'not-started') {
    g3 = 'risk';
    riskCount++;
    g3Min += input.originCorridor === 'eu-eea' ? 2 : 4;
    g3Max += input.originCorridor === 'eu-eea' ? 4 : 8;
    blockers.push({
      severity: 'risk',
      gate: 'Gate 03 · Dual-Jurisdiction KYC & Income Dossier',
      issue: 'Foreign origin tax, income, and civil records not yet assembled.',
      action:
        input.originCorridor === 'eu-eea'
          ? 'Assemble multi-year tax returns, payslips, bank statements, and civil docs (EU Reg. 2016/1191 waives apostilles on core EU civil acts; confirm your lender/branch language policy for income files).'
          : 'Assemble foreign tax returns, CPA/employer letters, and a 6-month source-of-funds trail. Budget origin Hague Apostilles (or consular legalization for non-Hague states) on non-EU public/notarial/visa records, and confirm your shortlisted lender and branch policy before paying for translations on English income/tax files.',
      briefingHref: '/briefings/03-dual-jurisdiction-paperwork-apostille-translations/',
      briefingLabel: 'Briefing 03 · Apostille & Translations',
    });
  } else if (input.paperworkStatus === 'origin-gathered') {
    g3 = 'warn';
    warnCount++;
    g3Min += input.originCorridor === 'eu-eea' ? 1 : 2;
    g3Max += input.originCorridor === 'eu-eea' ? 2 : 5;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 03 · Legalization & Certified Translation',
      issue: 'Origin documents gathered, but lender/branch translation or notarial Apostille requirements are not yet cleared.',
      action:
        'Confirm your shortlisted lender and branch acceptance rules first (some accept English directly, others require tradução certificada only without apostille). For non-EU public/notarial acts where an Apostille is required, sequence origin Apostille BEFORE Portuguese certification and watch 60–90 day statement validity.',
      briefingHref: '/briefings/03-dual-jurisdiction-paperwork-apostille-translations/',
      briefingLabel: 'Briefing 03 · Apostille & Translations',
    });
  }

  // Gate 04: Title Licensing & Deposit Contract (CPCV)
  let g4: GateState = 'ok';
  if (input.urbanLicensingCheck === 'unverified') {
    g4 = 'risk';
    riskCount++;
    g4Min += 2;
    g4Max += 4;
    blockers.push({
      severity: 'risk',
      gate: 'Gate 04 · Post-Simplex Licensing Audit (DL 108/2026)',
      issue: 'Caderneta Predial, Registo Predial, and municipal título urbanístico alignment unverified.',
      action:
        'Have an independent Portuguese lawyer verify area alignment and valid licensing before CPCV; post-Simplex deeds only record status disclosure without guaranteeing legality.',
      briefingHref: '/briefings/05-post-simplex-licensing-and-escrow-reality/',
      briefingLabel: 'Briefing 05 · Licensing & Escrow',
    });
  } else if (input.urbanLicensingCheck === 'pending-review') {
    g4 = 'warn';
    warnCount++;
    g4Min += 1;
    g4Max += 2;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 04 · Legal Due Diligence In Progress',
      issue: 'Independent lawyer review of Registo Predial, caderneta, and urban title is still open.',
      action:
        'Hold CPCV signature or keep deposit held strictly under written legal clearance.',
      briefingHref: '/briefings/05-post-simplex-licensing-and-escrow-reality/',
      briefingLabel: 'Briefing 05 · Licensing & Escrow',
    });
  }

  if (input.cpcvStatus === 'draft-no-financing-clause') {
    if (!isCash) {
      g4 = 'risk';
      riskCount++;
      blockers.push({
        severity: 'risk',
        gate: 'Gate 04 · Missing Resolutive Clause on Sinal',
        issue: 'A standard Portuguese CPCV without a financing/valuation/licensing resolutive clause puts 10%–20% sinal at forfeiture risk (Art. 442.º CC).',
        action:
          'Have your lawyer draft a conditional CPCV tying refund of sinal to objective bank valuation, Approval FINE issuance, and licensing clearance deadlines.',
        briefingHref: '/briefings/05-post-simplex-licensing-and-escrow-reality/',
        briefingLabel: 'Briefing 05 · Licensing & Escrow',
      });
    } else if (input.urbanLicensingCheck !== 'verified-aligned') {
      if (g4 === 'ok') g4 = 'warn';
      warnCount++;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 04 · Cash CPCV Without Title/Licensing Condition',
        issue: 'Cash buyers do not need a mortgage clause, but signing without verified licensing leaves your deposit exposed if defects surface.',
        action:
          'Complete lawyer title & municipal licensing checks before signing, or include an explicit licensing-clearance condition.',
        briefingHref: '/briefings/05-post-simplex-licensing-and-escrow-reality/',
        briefingLabel: 'Briefing 05 · Licensing & Escrow',
      });
    }
  } else if (input.cpcvStatus === 'already-signed') {
    if (unbackedFinancing) {
      g4 = 'risk';
      riskCount++;
      blockers.push({
        severity: 'risk',
        gate: 'Gate 04 · Active Deed Countdown Clock',
        issue: 'CPCV already signed without formal underwriting in place.',
        action:
          'Treat this as an urgent underwriting sprint: freeze non-essential credit lines (CRC cleanup), expedite certified translations, and verify appraisal & FINE timing immediately.',
        briefingHref: '/briefings/02-pre-approval-vs-binding-fine/',
        briefingLabel: 'Briefing 02 · Pre-Approval vs. FINE',
      });
    } else if (input.financingStage === 'underwritten-pre-approval' || input.urbanLicensingCheck !== 'verified-aligned') {
      if (g4 === 'ok') g4 = 'warn';
      warnCount++;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 04 · Signed CPCV Deadlines Active',
        issue:
          'CPCV is already signed while binding Approval FINE / bank appraisal or municipal licensing sign-off is still open.',
        action:
          'Track your contractual deed date against CMVM valuation turnaround, lawyer title clearance, and the mandatory 7-day FINE reflection period (DL 74-A/2017 Art. 13.º n.º 5).',
        briefingHref: '/briefings/02-pre-approval-vs-binding-fine/',
        briefingLabel: 'Briefing 02 · Pre-Approval vs. FINE',
      });
    }
  }

  if (blockers.length === 0) {
    blockers.push({
      severity: 'ok',
      gate: 'All 4 Sequencing Gates Cleared',
      issue: 'Day-Zero rails, legalized paperwork, legal/urban due diligence, and financing/deed safeguards are aligned.',
      action:
        'Verify DUC IMT/Stamp Duty payment timing (30-day DUC window under CIMT Art. 36.º / DL 97/2026; proof required before deed), SEPA VoP / SPIN payee match, and 7-day FINE reflection completion prior to deed.',
      briefingHref: '/briefings/04-non-resident-imt-and-real-cash-to-close/',
      briefingLabel: 'Briefing 04 · Cash-to-Close & IMT',
    });
  }

  // Gates 02 (Portugal NIF & Bank) and 03 (Origin Paperwork) can run concurrently across parallel tracks.
  const parallelOverlapWeeks: [number, number] = [Math.min(g2Min, g3Min), Math.min(g2Max, g3Max)];
  const minWeeks = baseWeeks[0] + g1Min + Math.max(g2Min, g3Min) + g4Min;
  const maxWeeks = baseWeeks[1] + g1Max + Math.max(g2Max, g3Max) + g4Max;

  let verdict: ReadinessResult['verdict'] = 'Ready to Sequence Deed / CPCV';
  let verdictLevel: GateState = 'ok';
  if (riskCount > 0) {
    verdict = 'High Deposit & Timeline Exposure';
    verdictLevel = 'risk';
  } else if (warnCount > 0) {
    verdict = 'Conditional — Close Specific Gaps First';
    verdictLevel = 'warn';
  }

  const penalty = riskCount * 22 + warnCount * 11;
  const readyScorePct = Math.max(12, Math.min(100, 100 - penalty));

  return {
    verdict,
    verdictLevel,
    minWeeksToDeed: minWeeks,
    maxWeeksToDeed: maxWeeks,
    parallelOverlapWeeks,
    readyScorePct,
    gateStates: { g1, g2, g3, g4 },
    gateWeeks: {
      base: baseWeeks,
      g1: [g1Min, g1Max],
      g2: [g2Min, g2Max],
      g3: [g3Min, g3Max],
      g4: [g4Min, g4Max],
    },
    blockers,
  };
}
