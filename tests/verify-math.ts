import assert from 'node:assert/strict';
import {
  calculateAgeTermCap,
  calculateIMT,
  calculatePurchaseStampDuty,
  calculateScenario,
  evaluateReadiness,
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

const jovem800k2027 = calculatePurchaseStampDuty({
  taxYear: '2027',
  region: 'mainland',
  profile: 'resident-jovem',
  taxableBase: 800000,
});
assertClose(jovem800k2027.creditApplied, 2705.13, '2027 Mainland Jovem Stamp Credit above 2nd bracket');
assertClose(jovem800k2027.stampDuty, 3694.87, '2027 Mainland Jovem Net Stamp Duty €800k');

// 3. Age-Based Term Caps (BdP Macroprudential Rec. 1/2026)
assert.equal(calculateAgeTermCap(28), 40, 'Age 28 cap = 40y');
assert.equal(calculateAgeTermCap(34), 37, 'Age 34 cap = 37y');
assert.equal(calculateAgeTermCap(38), 35, 'Age 38 cap = 35y');
assert.equal(calculateAgeTermCap(50), 25, 'Age 50 cap = 25y (75 - 50)');

// 4. Appraisal Gap Cash Injection & BdP 45% DSTI Stress Check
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
assertClose(appraisalScenario.potentialTwoYearImtRefund, 11763.35, '2-year relocation refund difference');
assertClose(appraisalScenario.purchaseStampDuty, 3200, 'Purchase Stamp Duty 0.8% €400k');
assertClose(appraisalScenario.loanStampDuty, 1512, 'Loan Stamp Duty 0.6% €252k');
assertClose(appraisalScenario.stressedInterestRatePct, 5.65, 'Variable stress rate = +1.5%');
assert.equal(appraisalScenario.dstiPass, true, 'Scenario should pass 45% DSTI ceiling');

// Failing DSTI scenario under tightened 45% Rec. 1/2026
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
assert.equal(tightDsti.dstiPass, false, 'High debt + haircut exceeds 45% DSTI limit');

// 5. Readiness Diagnostic Verdicts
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
  cpcvStatus: 'draft-with-financing-clause',
});
assert.equal(readyCase.verdictLevel, 'ok');
assert.equal(readyCase.readyScorePct, 100);

console.log('All deterministic tax, BdP stress-test, and readiness assertions passed.');
