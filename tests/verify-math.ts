import assert from 'node:assert/strict';
import {
  calculateAgeTermCap,
  calculateIMT,
  calculateLoanStampDuty,
  calculatePurchaseStampDuty,
  calculateScenario,
  calculateStatutoryAgeTermCap,
  evaluateReadiness,
  getBdpRateShockPct,
} from '../src/lib/plannerEngine.ts';

function assertClose(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 0.01,
    `${label}: expected €${expected.toFixed(2)}, got €${actual.toFixed(2)}`,
  );
}

// 1. Exact Verified IMT Figures (2026 & 2027 Mainland, Islands, IMT Jovem, Non-Resident)
assertClose(
  calculateIMT({
    taxYear: '2026',
    region: 'mainland',
    profile: 'resident-hpp',
    taxableBase: 300000,
  }).imtAmount,
  10542.04,
  '2026 Mainland HPP €300k',
);

assertClose(
  calculateIMT({
    taxYear: '2027',
    region: 'mainland',
    profile: 'resident-hpp',
    taxableBase: 300000,
  }).imtAmount,
  10301.5,
  '2027 Mainland HPP €300k (OE 2027)',
);

assertClose(
  calculateIMT({
    taxYear: '2027',
    region: 'mainland',
    profile: 'resident-hpp',
    taxableBase: 250000,
  }).imtAmount,
  6801.5,
  '2027 Mainland HPP €250k (OE 2027)',
);

assertClose(
  calculateIMT({
    taxYear: '2026',
    region: 'mainland',
    profile: 'non-resident',
    taxableBase: 300000,
  }).imtAmount,
  22500.0,
  'Non-Resident 7.5% Flat €300k (DL 97/2026)',
);

assertClose(
  calculateIMT({
    taxYear: '2026',
    region: 'mainland',
    profile: 'resident-jovem',
    taxableBase: 400000,
  }).imtAmount,
  5556.88,
  '2026 Mainland IMT Jovem €400k',
);

assertClose(
  calculateIMT({
    taxYear: '2026',
    region: 'islands',
    profile: 'resident-hpp',
    taxableBase: 500000,
  }).imtAmount,
  22795.78,
  '2026 Islands HPP €500k',
);

assertClose(
  calculateIMT({
    taxYear: '2026',
    region: 'mainland',
    profile: 'non-resident-exempt',
    taxableBase: 400000,
  }).imtAmount,
  19300.11,
  '2026 Mainland Former PT Resident / Mixed Comunhão €400k (Ofício-Circulado 40131/2026)',
);

// 2. IMT Jovem Stamp Duty Credit Verification (Art. 7.º-A CIS)
const jovem400k2026 = calculatePurchaseStampDuty({
  taxYear: '2026',
  region: 'mainland',
  profile: 'resident-jovem',
  taxableBase: 400000,
});
assertClose(jovem400k2026.creditApplied, 2644.31, '2026 Mainland Jovem Stamp Credit');
assertClose(jovem400k2026.stampDuty, 555.69, '2026 Mainland Jovem Net Stamp Duty €400k');

const jovem330k2026 = calculatePurchaseStampDuty({
  taxYear: '2026',
  region: 'mainland',
  profile: 'resident-jovem',
  taxableBase: 330539,
});
assertClose(jovem330k2026.stampDuty, 0, '2026 Mainland Jovem Exempt <= €330,539');

// Above €676,185 (2027 Mainland ceiling), CIS Art. 7.º-A drops Stamp Duty Jovem credit to €0
const jovem800k2027 = calculatePurchaseStampDuty({
  taxYear: '2027',
  region: 'mainland',
  profile: 'resident-jovem',
  taxableBase: 800000,
});
assertClose(jovem800k2027.creditApplied, 0, '2027 Mainland Jovem Stamp Credit above €676,185 ceiling = €0');
assertClose(jovem800k2027.stampDuty, 6400, '2027 Mainland Jovem Net Stamp Duty €800k = full 0.8%');

// 3. Age-Based Term Caps & Rate Shocks (BdP Macroprudential Rec. 1/2026, effective 1 Aug 2026)
assert.equal(calculateAgeTermCap(28), 40, 'Age 28 cap = 40y');
assert.equal(calculateAgeTermCap(34), 40, 'Age 34 cap = 40y (37y tier abolished 1 Aug 2026)');
assert.equal(calculateAgeTermCap(35), 40, 'Age 35 cap = 40y');
assert.equal(calculateAgeTermCap(38), 35, 'Age 38 cap = 35y');
assert.equal(calculateAgeTermCap(50), 25, 'Age 50 cap = 25y (75 - 50)');

assert.equal(getBdpRateShockPct('variable', 30), 1.5, 'Variable >10y shock = +1.5 pp');
assert.equal(getBdpRateShockPct('mixed-10', 30), 1.5, 'Mixed 30y loan shock = +1.5 pp (by total maturity)');
assert.equal(getBdpRateShockPct('mixed-10', 10), 1.0, 'Mixed 10y loan shock = +1.0 pp');
assert.equal(getBdpRateShockPct('variable', 5), 0.5, 'Variable <=5y shock = +0.5 pp');
assert.equal(getBdpRateShockPct('fixed', 30), 0, 'Full fixed shock = 0 pp');

// 4. Appraisal Gap Cash Injection, Dual IMT Refund & BdP 45% DSTI Stress Check
const appraisalScenario = calculateScenario({
  taxYear: '2026',
  region: 'mainland',
  profile: 'non-resident',
  purchasePrice: 400000,
  vpt: 0,
  bankValuationPct: 90, // bank values at €360,000
  requestedLtvPct: 70, // nominal €280,000, actual max loan €252,000
  rateStructure: 'variable',
  interestRatePct: 4.15,
  borrowerAge: 38,
  requestedTermYears: 30,
  monthlyNetIncome: 6500,
  existingMonthlyDebt: 350,
  foreignIncomeHaircutPct: 15,
  closingFeesEstimate: 3000,
});

assertClose(appraisalScenario.bankValuationEur, 360000, 'Bank valuation @ 90%');
assertClose(appraisalScenario.effectiveMaxLoan, 252000, 'Effective loan 70% of min(400k,360k)');
assertClose(appraisalScenario.appraisalShortfallCash, 28000, 'Appraisal shortfall cash injection');
assertClose(appraisalScenario.totalDownPaymentCash, 148000, 'Total down payment cash');
assertClose(appraisalScenario.imt.imtAmount, 30000, 'Non-resident IMT €400k');
assertClose(appraisalScenario.comparableResidentHppImt, 18236.65, 'Resident HPP IMT €400k');
assertClose(appraisalScenario.comparableSecondaryImt, 19300.11, 'Secondary/Rental IMT €400k');
assertClose(appraisalScenario.potentialTwoYearImtRefund, 11763.35, '2-year residency HPP refund difference');
assertClose(appraisalScenario.potentialRentalImtRefund, 10699.89, 'Moderate-rent secondary refund difference');
assertClose(appraisalScenario.purchaseStampDuty, 3200, 'Purchase Stamp Duty 0.8% €400k');
assertClose(appraisalScenario.loanStampDuty, 1512, 'Loan Stamp Duty 0.6% €252k');
assertClose(appraisalScenario.stressedInterestRatePct, 5.65, 'Variable stress rate = +1.5%');
assert.equal(appraisalScenario.post70IncomeReductionPct, 0, 'Age 38 + 30y = 68 (<=70, no post-70 haircut)');
assert.equal(appraisalScenario.dstiPass, true, 'Scenario should pass 45% DSTI ceiling');

// Failing DSTI scenario + Post-Age-70 Pro-Rata Income Reduction (BdP Rec. 1/2026)
const tightDsti = calculateScenario({
  taxYear: '2026',
  region: 'mainland',
  profile: 'non-resident',
  purchasePrice: 500000,
  bankValuationPct: 100,
  requestedLtvPct: 75,
  rateStructure: 'variable',
  interestRatePct: 4.3,
  borrowerAge: 46,
  requestedTermYears: 35,
  monthlyNetIncome: 4800,
  existingMonthlyDebt: 500,
  foreignIncomeHaircutPct: 15,
});
assert.equal(tightDsti.effectiveTermYears, 29, 'Age 46 caps 35y request at 29y');
assert.equal(tightDsti.termCappedByAge, true, 'Flag term capped by age');
assertClose(tightDsti.post70IncomeReductionPct, 3.45, 'Age 46+29y=75 -> 5/29 * 20% = 3.45% post-70 income haircut');
assert.equal(tightDsti.dstiPass, false, 'High debt + haircut exceeds 45% DSTI limit');

// Zero income guard
const zeroIncome = calculateScenario({
  taxYear: '2026',
  region: 'mainland',
  profile: 'non-resident',
  purchasePrice: 400000,
  requestedLtvPct: 70,
  rateStructure: 'variable',
  interestRatePct: 4.15,
  borrowerAge: 38,
  requestedTermYears: 30,
  monthlyNetIncome: 0,
});
assert.equal(zeroIncome.incomeMissing, true, 'Zero income flagged cleanly');
assert.equal(zeroIncome.dstiPass, false, 'Zero income cannot pass DSTI');

// 5. Readiness Diagnostic Verdicts & Unified 4-Gate Scoreboard
const riskyCase = evaluateReadiness({
  nifStatus: 'none',
  bankStatus: 'revolut-wise-only',
  originCorridor: 'uk-us-other',
  paperworkStatus: 'not-started',
  financingStage: 'online-sim-only',
  urbanLicensingCheck: 'unverified',
  cpcvStatus: 'draft-no-financing-clause',
});
assert.equal(riskyCase.verdictLevel, 'risk');
assert.ok(riskyCase.minWeeksToDeed >= 10, 'High-exposure case adds realistic weeks');

const readyCase = evaluateReadiness({
  nifStatus: 'nif-and-portal',
  bankStatus: 'pt-lender-active',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'binding-fine',
  urbanLicensingCheck: 'verified-aligned',
  cpcvStatus: 'already-signed',
});
assert.equal(readyCase.verdictLevel, 'ok');
assert.equal(readyCase.readyScorePct, 100);
assert.equal(readyCase.gateStates.g4, 'ok', 'Signed CPCV with binding FINE + verified title must not show Gate 4 Blocker');

const cashNoFinClause = evaluateReadiness({
  nifStatus: 'nif-and-portal',
  bankStatus: 'pt-lender-active',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'cash-buyer',
  urbanLicensingCheck: 'verified-aligned',
  cpcvStatus: 'draft-no-financing-clause',
});
assert.equal(cashNoFinClause.verdictLevel, 'ok', 'Cash buyer with verified licensing should not get a financing-clause blocker');

// 6. Verify parallel Gate 02 || Gate 03 lead-time formula and briefing deep links
const gw = riskyCase.gateWeeks;
assert.equal(
  gw.base[0] + gw.g1[0] + Math.max(gw.g2[0], gw.g3[0]) + gw.g4[0],
  riskyCase.minWeeksToDeed,
  'parallel gateWeeks min formula equals minWeeksToDeed',
);
assert.equal(
  gw.base[1] + gw.g1[1] + Math.max(gw.g2[1], gw.g3[1]) + gw.g4[1],
  riskyCase.maxWeeksToDeed,
  'parallel gateWeeks max formula equals maxWeeksToDeed',
);
assert.ok(
  riskyCase.blockers.every((b) => typeof b.briefingHref === 'string' && b.briefingHref.startsWith('/briefings/')),
  'Every readiness blocker includes a deep-link briefingHref',
);

// 7. Statutory vs. Commercial Age Cap & Post-70 Continuity (Age 69 -> Age 70 must not drop haircut to 0%)
assert.equal(calculateStatutoryAgeTermCap(35), 40, 'Statutory BdP cap age 35 = 40y');
assert.equal(calculateStatutoryAgeTermCap(50), 35, 'Statutory BdP cap age 50 = 35y (not 25y)');
assert.equal(calculateAgeTermCap(50), 25, 'Effective bank age-75 ceiling at age 50 = 25y');
assert.equal(tightDsti.termCappedByBankAge75, true, 'Age 46 requesting 35y is capped by retail age-75 policy');

const age69 = calculateScenario({
  taxYear: '2026',
  region: 'mainland',
  profile: 'non-resident',
  purchasePrice: 300000,
  requestedLtvPct: 60,
  rateStructure: 'variable',
  interestRatePct: 4.15,
  borrowerAge: 69,
  requestedTermYears: 10,
  monthlyNetIncome: 6000,
});
const age70 = calculateScenario({
  taxYear: '2026',
  region: 'mainland',
  profile: 'non-resident',
  purchasePrice: 300000,
  requestedLtvPct: 60,
  rateStructure: 'variable',
  interestRatePct: 4.15,
  borrowerAge: 70,
  requestedTermYears: 10,
  monthlyNetIncome: 6000,
});
assertClose(age69.post70IncomeReductionPct, 16.67, 'Age 69 + 6y term -> 5/6 * 20% = 16.67%');
assertClose(age70.post70IncomeReductionPct, 20.0, 'Age 70 + 5y term -> 5/5 * 20% = 20.00% (no cliff drop)');
assert.ok(age70.stressedDstiPct >= age69.stressedDstiPct, 'Age 70 stressed DSTI must not be lower than age 69');

// 8. Short-Term Loan Stamp Duty (<5y) & NaN/Invalid Input Resilience
assertClose(calculateLoanStampDuty(100000, 3), 500, '1-to-5y loan stamp duty = 0.5%');
assertClose(calculateLoanStampDuty(100000, 0.5), 240, '<1y loan stamp duty = 0.04% per month (6m)');
const nanScenario = calculateScenario({
  taxYear: 'invalid' as '2026',
  region: 'azores' as 'mainland',
  profile: 'non-resident',
  purchasePrice: Number.NaN,
  requestedLtvPct: Number.NaN,
  rateStructure: 'variable',
  interestRatePct: Number.NaN,
  borrowerAge: Number.NaN,
  requestedTermYears: Number.NaN,
  monthlyNetIncome: Number.NaN,
});
assert.equal(Number.isFinite(nanScenario.totalCashToClose), true, 'NaN inputs never propagate to totalCashToClose');
assert.equal(nanScenario.totalCashToClose, 0, 'NaN purchasePrice resolves cleanly to €0');

// 9. Readiness Scoreboard vs. Verdict Consistency Checks
const searchingNoNifNoBank = evaluateReadiness({
  nifStatus: 'none',
  bankStatus: 'none',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'cash-buyer',
  urbanLicensingCheck: 'verified-aligned',
  cpcvStatus: 'searching',
});
assert.equal(searchingNoNifNoBank.gateStates.g2, 'warn', 'Searching buyer without NIF/Bank shows Watch (not Blocker) aligned with Conditional verdict');
assert.equal(searchingNoNifNoBank.verdictLevel, 'warn');

const branchPlanned = evaluateReadiness({
  nifStatus: 'nif-and-portal',
  bankStatus: 'lender-branch-planned',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'binding-fine',
  urbanLicensingCheck: 'verified-aligned',
  cpcvStatus: 'searching',
});
assert.equal(branchPlanned.gateStates.g2, 'warn');
assert.equal(branchPlanned.verdictLevel, 'warn', 'Watch gate must produce Conditional verdict, not 100% Ready');
assert.ok(branchPlanned.readyScorePct < 100, 'Planned branch onboarding deducts from 100% score');
assert.ok(branchPlanned.blockers.some((b) => b.gate.includes('Gate 02')), 'Planned branch onboarding emits a Gate 02 action card');

const signedPreApproval = evaluateReadiness({
  nifStatus: 'nif-and-portal',
  bankStatus: 'pt-lender-active',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'underwritten-pre-approval',
  urbanLicensingCheck: 'verified-aligned',
  cpcvStatus: 'already-signed',
});
assert.equal(signedPreApproval.gateStates.g4, 'warn');
assert.ok(signedPreApproval.blockers.some((b) => b.gate.includes('Gate 04')), 'Signed CPCV with pre-approval emits a Gate 04 action card');

// 10. Wave 1 Engine Fixes: IMT Jovem Age > 35, Max Loan Reverse Solver, Early Searcher, Visa-First, Cash Leakage
const jovemOver35 = calculateScenario({
  taxYear: '2027',
  region: 'mainland',
  profile: 'resident-jovem',
  purchasePrice: 300000,
  requestedLtvPct: 70,
  rateStructure: 'variable',
  interestRatePct: 4.0,
  borrowerAge: 38,
  requestedTermYears: 30,
  monthlyNetIncome: 6500,
});
assert.equal(jovemOver35.jovemIneligibleByAge, true, 'Age 38 must flag jovemIneligibleByAge');
assertClose(jovemOver35.imt.imtAmount, 10301.5, 'Age 38 IMT Jovem falls back to 2027 Resident HPP IMT (€10,301.50, not €0)');
assertClose(jovemOver35.jovemStampDutyCredit, 0, 'Age 38 IMT Jovem stamp credit must be €0');
assertClose(jovemOver35.purchaseStampDuty, 2400, 'Age 38 purchase stamp duty = full 0.8% (€2,400)');

assert.ok(tightDsti.maxLoanAt45Dsti > 0 && tightDsti.maxLoanAt45Dsti < tightDsti.effectiveMaxLoan, 'Failing DSTI exposes lower Max Loan at 45%');
assertClose(
  tightDsti.extraEquityFor45Dsti,
  tightDsti.effectiveMaxLoan - tightDsti.maxLoanAt45Dsti,
  'extraEquityFor45Dsti bridges requested loan to maxLoanAt45Dsti',
);

const earlySearcher = evaluateReadiness({
  nifStatus: 'nif-only',
  bankStatus: 'non-lender-pt-bank',
  originCorridor: 'uk-us-other',
  paperworkStatus: 'origin-gathered',
  financingStage: 'online-sim-only',
  urbanLicensingCheck: 'unverified',
  cpcvStatus: 'searching',
});
assert.equal(earlySearcher.gateStates.g4, 'warn', 'Searching buyer without target property gets Watch, not RED Blocker');
assert.equal(earlySearcher.verdictLevel, 'warn', 'Searching buyer without live CPCV should not get High Deposit Exposure');

const visaRenter = evaluateReadiness({
  nifStatus: 'none',
  bankStatus: 'none',
  originCorridor: 'uk-us-other',
  paperworkStatus: 'origin-gathered',
  financingStage: 'cash-buyer',
  urbanLicensingCheck: 'unverified',
  cpcvStatus: 'searching',
  visaFirst: true,
});
assert.equal(visaRenter.gateStates.g1, 'ok', 'Visa-first renter does not fail mortgage Gate 01');
assert.equal(visaRenter.gateStates.g4, 'warn', 'Visa-first renter gets consular/lease Gate 04 Watch (not RED licensing blocker)');
assert.ok(
  visaRenter.blockers.every((b) => !/Post-Simplex|Caderneta/i.test(b.gate + b.issue)),
  'Visa-first renter must never see property-licensing Caderneta blockers',
);

const cashAllGreenText = cashNoFinClause.blockers.map((b) => `${b.issue} ${b.action}`).join(' ');
assert.ok(!/FINE|CMVM/i.test(cashAllGreenText), 'All-green cash buyer must never see FINE or CMVM mortgage text');

const cashSignedUnverified = evaluateReadiness({
  nifStatus: 'nif-and-portal',
  bankStatus: 'pt-lender-active',
  originCorridor: 'eu-eea',
  paperworkStatus: 'apostilled-translated',
  financingStage: 'cash-buyer',
  urbanLicensingCheck: 'pending-review',
  cpcvStatus: 'already-signed',
});
const cashSignedText = cashSignedUnverified.blockers.map((b) => `${b.issue} ${b.action}`).join(' ');
assert.ok(!/FINE|CMVM/i.test(cashSignedText), 'Signed-CPCV cash buyer must never see FINE or CMVM mortgage text');

console.log('All deterministic tax, BdP stress-test, edge-case, and readiness assertions passed.');
