import {
  BDP_MAX_DSTI_RATIO,
  IMT_TABLES,
  NON_RESIDENT_FLAT_IMT_RATE,
  STAMP_DUTY_JOVEM_CREDIT_CAP,
  STAMP_DUTY_LOAN_1_TO_5_RATE,
  STAMP_DUTY_LOAN_5PLUS_RATE,
  STAMP_DUTY_PURCHASE_RATE,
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
  potentialTwoYearImtRefund: number;
  purchaseStampDuty: number;
  jovemStampDutyCredit: number;
  loanStampDuty: number;
  totalStatutoryTaxes: number;
  closingFeesEstimate: number;
  totalCashToClose: number;
  maxTermAllowedByAge: number;
  effectiveTermYears: number;
  termCappedByAge: boolean;
  finalAgeAtMaturity: number;
  exceeds75AtMaturity: boolean;
  baseMonthlyPayment: number;
  stressRateShockPct: number;
  stressedInterestRatePct: number;
  stressedMonthlyPayment: number;
  adjustedMonthlyNetIncome: number;
  baseDstiPct: number;
  stressedDstiPct: number;
  bdpMaxDstiPct: number;
  dstiPass: boolean;
  dstiBufferPct: number;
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
  const base = Math.max(0, params.taxableBase);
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

  const brackets: ImtBracket[] = IMT_TABLES[params.taxYear][params.region][tableKey];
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
  const base = Math.max(0, params.taxableBase);
  const gross = roundCents(base * STAMP_DUTY_PURCHASE_RATE);

  if (params.profile !== 'resident-jovem') {
    return { stampDuty: gross, creditApplied: 0 };
  }

  const maxCredit = STAMP_DUTY_JOVEM_CREDIT_CAP[params.taxYear][params.region];
  const creditApplied = roundCents(Math.min(gross, maxCredit));
  const stampDuty = roundCents(Math.max(0, gross - creditApplied));
  return { stampDuty, creditApplied };
}

export function calculateLoanStampDuty(loanAmount: number, termYears: number): number {
  const principal = Math.max(0, loanAmount);
  if (principal === 0 || termYears <= 0) return 0;
  if (termYears >= 5) return roundCents(principal * STAMP_DUTY_LOAN_5PLUS_RATE);
  if (termYears >= 1) return roundCents(principal * STAMP_DUTY_LOAN_1_TO_5_RATE);
  const months = Math.max(1, Math.round(termYears * 12));
  return roundCents(principal * 0.0004 * months);
}

export function calculateAgeTermCap(age: number): number {
  const cleanAge = Math.max(18, Math.min(85, Math.round(age)));
  const statutoryCap = cleanAge <= 30 ? 40 : cleanAge <= 35 ? 37 : 35;
  const age75Window = Math.max(5, 75 - cleanAge);
  return Math.min(statutoryCap, age75Window);
}

export function getBdpRateShockPct(structure: RateStructure): number {
  switch (structure) {
    case 'variable':
    case 'mixed-5':
      return 1.5;
    case 'mixed-10':
      return 0.5;
    case 'fixed':
      return 0;
  }
}

export function calculateMonthlyPayment(
  principal: number,
  annualRatePct: number,
  termYears: number,
): number {
  if (principal <= 0 || termYears <= 0) return 0;
  const totalMonths = Math.round(termYears * 12);
  const monthlyRate = Math.max(0, annualRatePct) / 100 / 12;
  if (monthlyRate === 0) {
    return roundCents(principal / totalMonths);
  }
  const factor = Math.pow(1 + monthlyRate, totalMonths);
  return roundCents((principal * (monthlyRate * factor)) / (factor - 1));
}

export function calculateScenario(input: ScenarioInput): ScenarioResult {
  const purchasePrice = Math.max(0, input.purchasePrice);
  const vpt = Math.max(0, input.vpt ?? 0);
  const taxableBase = Math.max(purchasePrice, vpt);

  const valuationPct = Math.max(30, Math.min(130, input.bankValuationPct ?? 100));
  const bankValuationEur = roundCents(purchasePrice * (valuationPct / 100));

  const ltvPct = Math.max(0, Math.min(100, input.requestedLtvPct));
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

  const potentialTwoYearImtRefund =
    input.profile === 'non-resident'
      ? roundCents(Math.max(0, imt.imtAmount - comparableResidentHpp.imtAmount))
      : 0;

  const purchaseStamp = calculatePurchaseStampDuty({
    taxYear: input.taxYear,
    region: input.region,
    profile: input.profile,
    taxableBase,
  });

  const maxTermAllowedByAge = calculateAgeTermCap(input.borrowerAge);
  const requestedTerm = Math.max(5, Math.min(40, Math.round(input.requestedTermYears)));
  const effectiveTermYears = effectiveMaxLoan > 0 ? Math.min(requestedTerm, maxTermAllowedByAge) : 0;
  const termCappedByAge = effectiveMaxLoan > 0 && requestedTerm > maxTermAllowedByAge;
  const finalAgeAtMaturity = Math.round(input.borrowerAge) + effectiveTermYears;
  const exceeds75AtMaturity = effectiveMaxLoan > 0 && finalAgeAtMaturity > 75;

  const loanStampDuty = calculateLoanStampDuty(effectiveMaxLoan, effectiveTermYears);
  const totalStatutoryTaxes = roundCents(
    imt.imtAmount + purchaseStamp.stampDuty + loanStampDuty,
  );
  const closingFeesEstimate = Math.max(0, input.closingFeesEstimate ?? 0);
  const totalCashToClose = roundCents(
    totalDownPaymentCash + totalStatutoryTaxes + closingFeesEstimate,
  );

  const stressRateShockPct = effectiveMaxLoan > 0 ? getBdpRateShockPct(input.rateStructure) : 0;
  const baseRate = Math.max(0, input.interestRatePct);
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

  const haircutPct = Math.max(0, Math.min(60, input.foreignIncomeHaircutPct ?? 0));
  const adjustedMonthlyNetIncome = roundCents(
    Math.max(0, input.monthlyNetIncome) * (1 - haircutPct / 100),
  );
  const existingDebt = Math.max(0, input.existingMonthlyDebt ?? 0);

  const baseDstiPct =
    adjustedMonthlyNetIncome > 0
      ? roundCents(((baseMonthlyPayment + existingDebt) / adjustedMonthlyNetIncome) * 100)
      : 999;
  const stressedDstiPct =
    adjustedMonthlyNetIncome > 0
      ? roundCents(((stressedMonthlyPayment + existingDebt) / adjustedMonthlyNetIncome) * 100)
      : 999;

  const bdpMaxDstiPct = BDP_MAX_DSTI_RATIO * 100;
  const dstiPass = effectiveMaxLoan === 0 ? true : stressedDstiPct <= bdpMaxDstiPct;
  const dstiBufferPct = roundCents(bdpMaxDstiPct - stressedDstiPct);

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
    potentialTwoYearImtRefund,
    purchaseStampDuty: purchaseStamp.stampDuty,
    jovemStampDutyCredit: purchaseStamp.creditApplied,
    loanStampDuty,
    totalStatutoryTaxes,
    closingFeesEstimate,
    totalCashToClose,
    maxTermAllowedByAge,
    effectiveTermYears,
    termCappedByAge,
    finalAgeAtMaturity,
    exceeds75AtMaturity,
    baseMonthlyPayment,
    stressRateShockPct,
    stressedInterestRatePct,
    stressedMonthlyPayment,
    adjustedMonthlyNetIncome,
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
}

export interface ReadinessResult {
  verdict: 'Ready to Sequence Deed / CPCV' | 'Conditional — Close Specific Gaps First' | 'High Deposit & Timeline Exposure';
  verdictLevel: 'ok' | 'warn' | 'risk';
  minWeeksToDeed: number;
  maxWeeksToDeed: number;
  readyScorePct: number;
  blockers: ReadinessBlocker[];
}

export function evaluateReadiness(input: ReadinessInput): ReadinessResult {
  const blockers: ReadinessBlocker[] = [];
  let minWeeks = 4;
  let maxWeeks = 6;
  let riskCount = 0;
  let warnCount = 0;

  // Gate 1: Day-Zero NIF & Portal
  if (input.nifStatus === 'none') {
    warnCount++;
    minWeeks += 1;
    maxWeeks += 2;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 1 · Day-Zero Tax ID',
      issue: 'No Portuguese NIF issued for all buyers / spouses / guarantors yet.',
      action:
        'Obtain NIFs upfront via a Portuguese lawyer/solicitor (e-balcão POA) or Finanças counter before bank onboarding or CPCV.',
    });
  } else if (input.nifStatus === 'nif-only') {
    warnCount++;
    minWeeks += 1;
    maxWeeks += 1;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 1 · Portal das Finanças Access',
      issue: 'NIF exists without active Portal das Finanças senha or confirmed electronic notifications.',
      action:
        'Confirm Portal access & morada fiscal before closing so IMT/Stamp Duty DUCs can be pulled without postal delays.',
    });
  }

  // Gate 1b: Banking Sequencing
  if (input.bankStatus === 'none' || input.bankStatus === 'revolut-wise-only') {
    if (input.financingStage === 'cash-buyer') {
      warnCount++;
      minWeeks += 2;
      maxWeeks += 4;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 1 · Portuguese Bank Settlement Rail',
        issue:
          input.bankStatus === 'revolut-wise-only'
            ? 'Revolut/Wise alone cannot issue a Portuguese cheque bancário or activate a PT50 IBAN while non-resident.'
            : 'No Portuguese bank account or scheduled branch onboarding.',
        action:
          'Arrange an in-person branch appointment (or lawyer-assisted onboarding where accepted) and allow 1–4 weeks for central AML clearance.',
      });
    } else {
      warnCount++;
      minWeeks += 2;
      maxWeeks += 5;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 1 · Lender-Aligned Banking',
        issue: 'Portuguese lending bank onboarding not yet sequenced with mortgage pre-underwriting.',
        action:
          'Avoid paying for a random non-lending PT bank early; shortlist lending banks first, then book an in-person branch visit at the chosen lender(s).',
      });
    }
  } else if (input.bankStatus === 'non-lender-pt-bank' && input.financingStage !== 'cash-buyer') {
    warnCount++;
    minWeeks += 1;
    maxWeeks += 3;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 1 · Double-KYC Friction',
      issue: 'Existing PT account is at a different bank than your likely mortgage lender.',
      action:
        'Budget time for secondary onboarding because the chosen mortgage lender will almost always mandate its own current account and direct debit.',
    });
  }

  // Gate 2: Origin Corridor & Apostille/Certified Translation
  if (input.paperworkStatus === 'not-started') {
    riskCount++;
    minWeeks += input.originCorridor === 'eu-eea' ? 2 : 4;
    maxWeeks += input.originCorridor === 'eu-eea' ? 4 : 8;
    blockers.push({
      severity: 'risk',
      gate: 'Gate 2 · Dual-Jurisdiction KYC & Income Dossier',
      issue: 'Foreign origin tax, income, and civil records not yet assembled.',
      action:
        input.originCorridor === 'eu-eea'
          ? 'Assemble multi-year tax returns, payslips, bank statements, and civil docs (EU Reg. 2016/1191 reduces apostille need on core civil acts).'
          : 'Assemble foreign tax returns, CPA/employer letters, 6-month source-of-funds trail, and budget Hague Apostilles from the origin country before Portuguese certified translation.',
    });
  } else if (input.paperworkStatus === 'origin-gathered') {
    warnCount++;
    minWeeks += input.originCorridor === 'eu-eea' ? 1 : 2;
    maxWeeks += input.originCorridor === 'eu-eea' ? 2 : 5;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 2 · Legalization & Certified Translation',
      issue: 'Origin documents gathered, but origin-country Apostilles and Portuguese traduções certificadas are pending.',
      action:
        'Sequence origin Hague Apostille BEFORE Portuguese lawyer/notary translation certification; check bank validity windows (typically ≤ 60–90 days for income statements).',
    });
  }

  // Gate 3: Mortgage Approval Stage & Post-Simplex Urban Verification
  if (input.financingStage === 'no-bank-contact' || input.financingStage === 'online-sim-only') {
    minWeeks += 3;
    maxWeeks += 6;
    if (input.cpcvStatus === 'draft-no-financing-clause' || input.cpcvStatus === 'already-signed') {
      riskCount++;
      blockers.push({
        severity: 'risk',
        gate: 'Gate 3 · Unbacked CPCV Exposure',
        issue:
          'Online rate simulations carry zero underwriting commitment while you are at or near binding sinal risk.',
        action:
          'Pause unconditional CPCV execution immediately until a bank completes full underwritten pre-approval and property valuation risk is scoped.',
      });
    } else {
      warnCount++;
      blockers.push({
        severity: 'warn',
        gate: 'Gate 3 · Early Financing Stage',
        issue: 'Relying on generic online calculators rather than bank credit-desk underwriting.',
        action:
          'Submit a clean cross-border KYC & income dossier for underwritten pre-approval before signing any non-refundable deposit.',
      });
    }
  } else if (input.financingStage === 'underwritten-pre-approval') {
    minWeeks += 2;
    maxWeeks += 4;
    blockers.push({
      severity: 'ok',
      gate: 'Gate 3 · Valuation & Final FINE Pending',
      issue: 'Pre-approval covers borrower risk, but NOT bank property appraisal, urban licensing, or 7-day FINE reflection.',
      action:
        'Include an explicit financing + bank valuation + licensing resolutive clause in the CPCV and factor 7-day statutory FINE reflection (DL 74-A/2017 Art. 13.º).',
    });
  }

  if (input.urbanLicensingCheck === 'unverified') {
    riskCount++;
    minWeeks += 2;
    maxWeeks += 4;
    blockers.push({
      severity: 'risk',
      gate: 'Gate 3 · Post-Simplex Licensing Audit (DL 108/2026)',
      issue: 'Caderneta Predial, Registo Predial, and municipal título urbanístico alignment unverified.',
      action:
        'Have an independent Portuguese lawyer verify area alignment and valid licensing before CPCV; post-Simplex deeds only record status disclosure without guaranteeing legality.',
    });
  } else if (input.urbanLicensingCheck === 'pending-review') {
    warnCount++;
    minWeeks += 1;
    maxWeeks += 2;
    blockers.push({
      severity: 'warn',
      gate: 'Gate 3 · Legal Due Diligence In Progress',
      issue: 'Independent lawyer review of Registo Predial, caderneta, and urban title is still open.',
      action:
        'Hold CPCV signature or keep deposit held strictly under written legal clearance.',
    });
  }

  // Gate 4: CPCV Protection & Sinal Timing
  if (input.cpcvStatus === 'draft-no-financing-clause') {
    riskCount++;
    blockers.push({
      severity: 'risk',
      gate: 'Gate 4 · Missing Resolutive Clause on Sinal',
      issue: 'A standard Portuguese CPCV without a financing/valuation/licensing resolutive clause puts 10%–20% sinal at double-loss/forfeiture risk (Art. 442.º CC).',
      action:
        'Have your lawyer draft a conditional CPCV tying refund of sinal to objective bank valuation, FINE issuance, or licensing clearance deadlines.',
    });
  } else if (input.cpcvStatus === 'already-signed') {
    if (input.financingStage === 'no-bank-contact' || input.financingStage === 'online-sim-only') {
      riskCount++;
      blockers.push({
        severity: 'risk',
        gate: 'Gate 4 · Active Deed Countdown Clock',
        issue: 'CPCV already signed without formal underwriting in place.',
        action:
          'Treat this as an urgent underwriting sprint: freeze non-essential credit lines (CRC cleanup), expedite certified translations, and verify appraisal & FINE timing immediately.',
      });
    } else if (input.financingStage !== 'binding-fine' && input.financingStage !== 'cash-buyer') {
      warnCount++;
    }
  }

  if (blockers.length === 0) {
    blockers.push({
      severity: 'ok',
      gate: 'All 4 Sequencing Gates Cleared',
      issue: 'Day-Zero rails, legalized paperwork, legal/urban due diligence, and financing/deed safeguards are aligned.',
      action:
        'Verify DUC IMT/Stamp Duty payment timing (remember DL 97/2026 7.5% rate if non-resident), SEPA VoP / SPIN payee match, and 7-day FINE reflection completion prior to deed.',
    });
  }

  let verdict: ReadinessResult['verdict'] = 'Ready to Sequence Deed / CPCV';
  let verdictLevel: ReadinessResult['verdictLevel'] = 'ok';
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
    readyScorePct,
    blockers,
  };
}
