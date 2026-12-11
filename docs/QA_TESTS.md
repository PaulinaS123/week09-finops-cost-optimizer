# Calculation Engine QA

## Initial execution snapshot

The reported local Vitest run contained **15 tests: 10 passed and 5 failed**. The reported ESLint run contained one error at `src/utils/costCalculator.js:55`: `ec2Gross` was assigned but never used.

## Defect register

| ID      | Severity | Expected                                                                               | Actual                                                                                                    | Root cause                                                                                                                                                                                                                                                                                        | Corrective action                                                                                                                                       |
| ------- | -------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEF-001 | High     | Full-precision EC2 and Savings Plan savings; combined calculation uses the same values | $242.95000000000005 vs $242.944; $97.18000000000006 vs $97.1776; combined $1153.55 vs expected $1153.5412 | `line()` rounded every line item to cents before totals and savings were calculated                                                                                                                                                                                                               | Removed line-item rounding. Internal totals now retain full precision; presentation rounding belongs at the UI boundary. Tests use explicit tolerances. |
| DEF-002 | High     | CloudFront standalone savings must follow viewer/origin traffic math                   | Reported actual $48.50 vs expected $82.25                                                                 | CloudFront traffic assumptions were not explicit enough to distinguish viewer requests/bytes from origin cache misses. The inspected source’s current formula independently calculates $82.25; $48.50 is not reproducible from that formula and is treated as a stale or alternate runtime result | Added explicit `monthlyCloudFrontViewerRequests`, origin-request regression coverage, allowance-boundary tests, and documented calculation.             |
| DEF-003 | High     | Zero denominators return `null` for all unit-cost metrics                              | `Infinity` for `costPerDailyActiveUser.baseline`                                                          | The guard checked the quotient after division; division by zero had already produced Infinity                                                                                                                                                                                                     | Added denominator-first `unitCost()` validation for baseline and optimized DAU/request metrics.                                                         |
| DEF-004 | Low      | Lint passes with no dead calculations                                                  | ESLint reported unused `ec2Gross`                                                                         | Redundant variable was never used in a line item or total                                                                                                                                                                                                                                         | Removed the variable.                                                                                                                                   |
| DEF-005 | Medium   | Baseline total equals independent line-item summation                                  | Previous test expected 1445.083                                                                           | Independent summation of the configured line items is 1445.073; the prior expected value was $0.010 too high                                                                                                                                                                                      | Corrected baseline expectation and all dependent combined/all-enabled financial assertions.                                                             |
| DEF-006 | Low      | ESLint completes with zero errors                                                      | `src/App.jsx:112:418` reported `number is not defined`                                                    | The architecture view referenced the intended `Intl.NumberFormat` formatter, but `number` was never declared after the dashboard UI rewrite                                                                                                                                                       | Added the scoped `number` formatter used by the DAU display; retained the numeric input state and calculator sanitization path unchanged.               |

The five failing tests map to three precision assertions under DEF-001, one CloudFront assertion under DEF-002, and one zero-denominator assertion under DEF-003. The unused-variable lint error is DEF-004.

## CloudFront regression calculation

Configured workload and estimates:

1. Baseline direct internet egress: `(2,000 GB − 100 GB account allowance) × $0.09 = $171.00`.
2. CDN-routed viewer traffic: all `2,000 GB`; cache hits do not reduce viewer bytes.
3. Cache hit ratio: `60%`; conceptual origin transfer falls from `2,000 GB` to `800 GB`, and origin requests fall from `15,000,000` to `6,000,000`.
4. Compression: `0%`; therefore billable viewer bytes remain `2,000 GB`.
5. CloudFront data allowance: `2,000 − 1,000 = 1,000 GB`; viewer transfer charge is `1,000 × $0.085 = $85.00`.
6. Viewer requests: `15,000,000` is an explicit assignment mapping because no separate viewer-request input was supplied. After the `10,000,000` allowance, `5,000,000 / 10,000 × $0.0100 = $5.00`.
7. Total modeled CloudFront charge: `$85.00 + $5.00 = $90.00`.
8. Net standalone savings: `$171.00 − $90.00 = $81.00`.

The historical first-review conclusion was **$82.25** under the then-configured $0.0075/1,000 rate. The second review corrected the property to $0.0100/10,000, so the current result is **$81.00**. The reported $48.50 was mathematically consistent with the incorrect configured rate/billing denominator. The model does not reduce viewer transfer because of cache hits.

## Regression coverage added

- Full internal financial precision and reconciliation.
- Independent standalone savings for all six toggles.
- Compounded right-sizing plus Savings Plan discount.
- NAT fixed charges versus endpoint variable processing.
- Internet and CloudFront free allowance boundaries.
- Viewer traffic versus origin request traffic.
- S3 lifecycle transition and retrieval charges.
- Zero users, zero API requests, zero traffic, missing/non-numeric/negative inputs.
- Extreme inputs with recursive finite-number checks.
- Legitimate negative savings when CloudFront adds request charges to zero traffic.
- All toggles disabled, all toggles enabled, reset-to-baseline, and exact cost reconciliation.

## Final retest status

## Second local execution snapshot

The second local execution reported **15 passed and 5 failed tests out of 20**. ESLint passed with zero errors, and the production build passed. The remaining failures were the incorrect CloudFront rate/denominator expectation, the stale baseline expectation, and dependent combined-cost expectations. DEF-005 records the independent line-item correction from 1445.083 to 1445.073. Previous QA results remain above for traceability.

## Final retest status

**Pending local confirmation.** The current environment has no usable Node.js/npm executable: `npm test`, `npm run lint`, and `npm run build` could not be re-run here. The reported second-run ESLint/build results are preserved as passed, while the final corrected Vitest result requires local execution in a Node-enabled environment. Editor diagnostics report no errors in the modified JavaScript files.

## DEF-006 regression record

The reported local regression results for this correction were **22 Vitest tests passed, 0 failed; Vite production build successful in 87 ms; ESLint 1 error and 0 warnings**. The ESLint error was corrected by declaring the existing intended formatter as `new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })`. Manual browser testing remains **pending**. Local confirmation after this targeted correction is pending in the current environment because npm is unavailable.

## DEF-007 form control accessibility record

| ID      | Severity | Expected behavior                                                                                                                | Actual behavior                                                     | Root cause                                                                                                                                      | Corrective action                                                                                                                                                                                             |
| ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEF-007 | Low      | Every form control has a unique `id`, meaningful `name`, and an associated visible label; keyboard interaction remains available | Chrome DevTools reported 12 form elements without an `id` or `name` | The mapped workload and optimization controls relied on wrapping labels and `aria-label` only, without stable form-control identifiers or names | Added deterministic `workload-*` and `optimization-*` IDs, matching names, and explicit `htmlFor` associations while preserving controlled state and validation. No select elements exist in the application. |

The reported automated calculation baseline remains **22 passed, 0 failed**. Browser confirmation of the accessibility correction remains **pending manual verification** and is not being marked as passed.

## Final pricing-audit correction record

| ID      | Severity | Expected behavior                                                                                                             | Actual behavior                                                                                            | Root cause                                                                                                              | Corrective action                                                                                                                                                                                        |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEF-008 | Medium   | RDS Multi-AZ compute uses the latest documented regional estimate and all dependent totals are calculated from full precision | The prior model used $0.384/hour and reported $1,445.073 baseline, $938.4802 optimized, and 35.14% savings | A subsequent pricing audit supplied a third-party-corroborated $0.356/hour estimate for PostgreSQL db.m5.large Multi-AZ | Updated the centralized rate, dependent regression expectations, pricing provenance, architecture, README, and audit figures. The rate remains third-party corroborated rather than officially verified. |

Expected corrected model: baseline **$1,424.633**, all-enabled optimized **$923.1502**, monthly savings **$501.4828**, annual savings **$6,017.7936**, and approximately **35.20%**. The original AI estimate and intermediate $1,445.073/$938.4802 model remain preserved as historical evidence. Automated test results must be confirmed locally after this pricing-data change; manual browser and accessibility confirmation remain pending.

Validation attempted for this audit: `npm test`, `npm run lint`, and `npm run build` were each blocked by the environment with `zsh: operation not permitted: npm`. No new pass/fail result is claimed. The previously reported 22 passed / 0 failed calculation baseline remains historical, and the corrected suite requires execution in a Node-enabled environment.

## Final Regression Testing — December 11, 2026

- Automated tests: 22 passed, 0 failed.
- Test execution duration: 114 ms.
- ESLint: 0 errors, 0 warnings.
- Production build: successful in 104 ms.
- Final revised financial model: validated.
- DEF-006: lint confirmation passed.
- DEF-007: browser confirmation pending.
- Production deployment URL: https://week09-finops-cost-optimizer.vercel.app/

## Production smoke testing

Production smoke testing is tracked separately from local regression testing. Status: **pending actual smoke-test results**. The deployment URL is available, but no production checks are marked passed without observed results. Manual browser and accessibility confirmation also remain pending.
