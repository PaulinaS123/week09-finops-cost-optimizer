# AI Prompts and Initial Output Summary

## Exact prompt used

> Act as a senior AWS Cloud Solutions Architect and FinOps specialist.
>
> I am building a React + Vite FinOps Cost Optimizer Dashboard for my AD371 Week 09 assignment. The project is already initialized with Chart.js, react-chartjs-2, ESLint, and Vitest.
>
> For this phase, focus exclusively on architecture, financial modeling, and documentation. Do not implement the React dashboard yet.
>
> BASELINE WORKLOAD:
> - Region: AWS us-east-1.
> - 50,000 daily active users.
> - 15 million monthly API requests.
> - 4 always-on EC2 t3.xlarge instances at 18% average CPU utilization.
> - 730 operating hours per month.
> - RDS PostgreSQL db.m5.large, Multi-AZ, with 500 GB gp3 storage.
> - 3 TB monthly NAT Gateway data processing.
> - 2 TB monthly internet egress.
> - 5 TB S3 Standard storage.
> - 500,000 monthly S3 PUT requests.
> - 2 million monthly S3 GET requests.
> - No caching currently implemented.
> - Application Load Balancer across two Availability Zones.
>
> REQUIREMENTS:
> 1. Generate a detailed infrastructure Bill of Materials with monthly line-item costs, quantities, units, prices, formulas, and assumptions.
> 2. Include hidden costs such as NAT hourly and processing charges, cross-AZ data transfer, EBS, public IPv4 addresses, load balancing, and internet egress. Avoid double counting. Explicitly document any additional traffic assumptions.
> 3. Propose six optimization strategies: EC2 right-sizing, Compute Savings Plans, S3 Gateway Endpoint, CloudFront CDN, S3 lifecycle tiering, and Redis caching with database right-sizing.
> 4. Quantify individual and combined savings without double counting. Include new costs introduced by each optimization.
> 5. Preserve Multi-AZ database redundancy and application high availability. Explain latency, availability, and financial trade-offs.
> 6. Calculate monthly baseline cost, optimized cost, dollar savings, percentage savings, cost per daily active user, and cost per 10,000 API requests.
> 7. Clearly distinguish estimated AI-generated rates from independently verified AWS rates. Do not invent citations or claim prices were verified when they were not.
> 8. Create a Mermaid architecture diagram.
>
> FILES TO UPDATE:
> - docs/ARCHITECTURE.md: baseline architecture, workload, Mermaid diagram, and optimization architecture.
> - docs/PRICING_AUDIT.md: initial AI-generated pricing table, formulas, assumptions, and an audit table with verification status marked pending.
> - docs/AI_PROMPTS.md: preserve this exact prompt and summarize the initial AI output.
>
> Do not overwrite existing project configuration or implement the dashboard yet. Inspect the repository first. At completion, summarize all files created or modified, the initial estimated monthly cost, identified cost drivers, and pricing assumptions requiring independent verification.

## Initial AI output summary

The initial architecture/modeling pass produced the following planning result:

- Baseline estimate: **$1,403.88/month** in us-east-1.
- Combined estimate: **$920.27/month**, or **$483.61/month (34.45%)** lower under the stated assumptions.
- Largest baseline drivers: EC2 compute ($485.89), RDS Multi-AZ compute ($280.32), internet egress ($180.00), NAT processing ($135.00), and S3 storage ($115.00).
- Proposed architecture preserves an ALB and application capacity across two AZs and retains RDS Multi-AZ. It adds optional CloudFront, an S3 Gateway Endpoint, Redis, and S3 lifecycle tiering.
- The model avoids double counting by applying Savings Plan discounts after EC2 right-sizing, removing only an assumed S3 share from NAT processing, modeling only cacheable egress through CloudFront, and including Redis as a new cost.
- Rates, discount percentages, traffic splits, cache behavior, cross-AZ volume, ALB LCU usage, storage tier mix, and HA cache topology require independent verification. The companion pricing audit marks these items **Pending**.

## Exact correction and implementation prompt

> Act as a senior AWS Cloud Solutions Architect, FinOps specialist, and JavaScript software engineer.
>
> Review the existing repository, especially:
>
> - docs/ARCHITECTURE.md
> - docs/PRICING_AUDIT.md
> - docs/AI_PROMPTS.md
> An independent review identified several inaccuracies and limitations in the initial AI-generated financial model. Preserve the original estimate as evidence of AI usage before making corrections.
>
> **PHASE 1 — Preserve the original analysis**
>
> Create docs/INITIAL_AI_ESTIMATE.md containing the original pricing analysis, optimization assumptions, and financial results:
>
> - Baseline: $1,403.88/month
> - Optimized: $920.27/month
> - Savings: $483.61/month
> - Percentage savings: 34.45%
> Do not present these original estimates as verified AWS prices.
>
> **PHASE 2 — Correct the financial model**
>
> Apply the following corrections:
>
> 1. Remove the four public IPv4 addresses assigned to private EC2 instances. Model two NAT Gateway public IPv4 addresses and an assumed two ALB public IPv4 addresses at $0.005/address-hour.
> 2. Retain two NAT Gateways for AZ-local high availability. Use $0.045/hour per zonal gateway and $0.045/GB for processing.
> 3. Preserve the S3 Gateway Endpoint optimization. Only remove the assumed 1,000 GB of S3-bound traffic from the 3,000 GB of NAT processing. Retain the fixed NAT charges.
> 4. Account for Multi-AZ RDS compute and storage pricing. Verify the regional Multi-AZ rate directly rather than multiplying a rate that already includes the standby.
> 5. Remove db.m5.medium because it is not a supported RDS instance class.
> 6. Replace Redis plus database right-sizing with a one-year RDS Reserved Instance simulation. Retain db.m5.large Multi-AZ. Use a clearly labeled 25% illustrative compute discount unless an exact reservation quote is verified. Do not discount storage.
> 7. Retain the Compute Savings Plan simulation at an assumed 20% discount. Apply the discount after EC2 right-sizing, only to eligible compute usage.
> 8. Account for the 100 GB monthly internet egress allowance, assuming it is unused elsewhere in the account.
> 9. Correct CloudFront pricing logic. Cache hits reduce origin requests and origin transfer, not viewer traffic. Model compression separately, with zero compression as the default. Assume US viewers and HTTPS requests. Account for the applicable CloudFront pay-as-you-go free allowances and explicitly document any unverified unit rates.
> 10. Correct S3 lifecycle costs. Model 2,000 GB in Standard-IA and 3,000 GB in Standard. Include transition requests, retrieval volume, and changes in request charges. Document minimum object size and minimum storage duration requirements.
> 11. Include ALB hourly charges, LCU charges, EBS volumes, cross-AZ transfer, and public IPv4 costs.
> 12. Standardize the model to 1 TB = 1,000 GB as an explicit assignment assumption. Use consistent units throughout.
> 13. Document that right-sizing t3.xlarge to t3.large may increase CPU utilization and introduce surplus CPU credit charges. Explain why average CPU utilization alone does not establish that the optimization is safe.
> 14. Preserve the four application instances across two Availability Zones and the Multi-AZ database in every scenario.
>
> **PHASE 3 — Official AWS pricing references**
>
> Use these official sources for the audit:
>
> - https://aws.amazon.com/ec2/instance-types/t3/
> - https://aws.amazon.com/ec2/pricing/on-demand/
> - https://aws.amazon.com/rds/postgresql/pricing/
> - https://aws.amazon.com/vpc/pricing/
> - https://aws.amazon.com/s3/pricing/
> - https://aws.amazon.com/cloudfront/pricing/
> - https://aws.amazon.com/cloudfront/faqs/
> - https://aws.amazon.com/elasticloadbalancing/pricing/
> - https://aws.amazon.com/ebs/pricing/
> - https://aws.amazon.com/savingsplans/compute-pricing/
> - https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.DBInstanceClass.Summary.html
> - https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithReservedDBInstances.html
> - https://calculator.aws/
> Do not claim independent verification unless the actual regional rate was retrieved from an official source. Clearly distinguish verified rates, unverified estimates, and workload assumptions. Record source URLs, dates, and verification status.
>
> **PHASE 4 — Update documentation**
>
> Update docs/ARCHITECTURE.md with separate baseline and optimized Mermaid diagrams.
>
> Update docs/PRICING_AUDIT.md with:
>
> - Original AI assumptions.
> - Identified errors.
> - Corrected assumptions.
> - Official sources.
> - Verification status.
> - Revised bill of materials.
> - Revised optimization savings.
> - Monthly and annual cost estimates.
> - SLA trade-offs.
> - Unit economics.
> Append this exact prompt and a summary of your output to docs/AI_PROMPTS.md.
>
> **PHASE 5 — Implement the JavaScript calculation engine**
>
> Create:
>
> - src/data/pricing.js
> - src/data/baseline.js
> - src/utils/costCalculator.js
> - src/tests/costCalculator.test.js
> Centralize all rates and assumptions in the data files.
>
> Implement six optimization toggles:
>
> - EC2 right-sizing.
> - Compute Savings Plan.
> - S3 Gateway Endpoint.
> - CloudFront CDN.
> - S3 lifecycle tiering.
> - RDS Reserved Instance.
> The calculation engine must return:
>
> - Baseline monthly cost.
> - Optimized monthly cost.
> - Monthly dollar savings.
> - Annual dollar savings.
> - Percentage savings.
> - Cost per daily active user.
> - Cost per 10,000 API requests.
> - Detailed line-item breakdown.
> - Category-level cost breakdown.
> - Standalone and combined optimization savings.
> Calculate baseline and optimized costs using the same workload inputs. Prevent double counting and ensure that baseline cost equals optimized cost plus savings.
>
> Handle zero, negative, missing, non-numeric, and extreme workload inputs safely. Return an unavailable unit-cost value when the denominator is zero.
>
> Do not force savings to be positive. If an optimization increases costs, display the increase accurately.
>
> **PHASE 6 — Automated tests**
>
> Use Vitest to test:
>
> - Correct baseline total.
> - Each optimization independently.
> - All six optimizations combined.
> - Correct application of compounded compute discounts.
> - NAT Gateway fixed versus variable charges.
> - Internet egress free allowance.
> - CloudFront viewer versus origin traffic.
> - S3 lifecycle additional charges.
> - Multi-AZ database preservation.
> - Zero and negative inputs.
> - Extreme input values.
> - No NaN or Infinity.
> - Reset to baseline.
> - Cost reconciliation.
> Run npm test and npm run lint. Report actual results.
>
> Do not implement the React dashboard UI yet.
>
> At completion, summarize:
>
> 1. Files created or modified.
> 2. Revised baseline and optimized costs.
> 3. Identified AI errors and corrections.
> 4. Rates that remain unverified.
> 5. Automated test results.
> 6. Remaining implementation tasks.

## Correction output summary

- Preserved the original model in [INITIAL_AI_ESTIMATE.md](./INITIAL_AI_ESTIMATE.md).
- Corrected baseline estimate: **$1,445.08/month**.
- Corrected all-six optimized estimate: **$937.23/month** after removing line-item rounding from internal calculations.
- Modeled savings: **$507.85/month**, **$6,094.23/year**, or **35.14%**.
- Removed private EC2 public IPv4 addresses, removed unsupported db.m5.medium and Redis, retained Multi-AZ RDS and four application instances, and separated fixed NAT from variable processing charges.
- Implemented centralized calculation data, six toggles, detailed/category line items, safe input normalization, unavailable unit costs, standalone/combined savings, and reconciliation.
- Official AWS source pages and their 2026-12-11 review statuses are recorded in [PRICING_AUDIT.md](./PRICING_AUDIT.md). Numeric us-east-1 rates remain unverified where the regional value was not directly retrieved.

## Exact QA and precision prompt

> Act as a senior JavaScript software engineer, FinOps specialist, and QA engineer.
>
> The FinOps calculation engine has been implemented, but local testing identified five failing Vitest tests and one ESLint error.
>
> Inspect the following files before making changes:
>
> - src/data/pricing.js
> - src/data/baseline.js
> - src/utils/costCalculator.js
> - src/tests/costCalculator.test.js
> - docs/PRICING_AUDIT.md
> - docs/ARCHITECTURE.md
> - docs/AI_PROMPTS.md
> - docs/QA_TESTS.md
> Do not implement the React dashboard yet.
>
> **ACTUAL TEST RESULTS**
>
> 15 total tests:
>
> - 10 passed
> - 5 failed
>
> Failures:
>
> 1. EC2 right-sizing savings:
>
> - Expected: 242.944
> - Actual: 242.95000000000005
> 2. Compute Savings Plan savings:
>
> - Expected: 97.1776
> - Actual: 97.18000000000006
> 3. CloudFront CDN standalone savings:
>
> - Expected: 82.25
> - Actual: 48.50
> 4. Combined EC2 right-sizing and Savings Plan:
>
> - Expected optimized cost: 1153.5412
> - Actual optimized cost: 1153.55
> 5. Zero denominator handling:
>
> - Expected: null
> - Actual: Infinity
> - Affected metric: costPerDailyActiveUser.baseline
> - Also inspect costPerTenThousandApiRequests and all optimized unit-cost metrics.
> ESLint error:
>
> src/utils/costCalculator.js, line 55:
> 'ec2Gross' is assigned a value but never used.
>
> **TASK 1 — Root cause analysis**
>
> Identify the actual root cause of each failing test before making changes. Do not modify test expectations merely to make tests pass.
>
> **TASK 2 — Financial precision**
>
> Establish a consistent financial precision policy.
>
> - Preserve full numerical precision throughout internal calculations.
> - Avoid rounding individual line items before calculating totals and savings.
> - Round monetary values for presentation at the UI boundary.
> - Use appropriate floating-point tolerances in tests.
> - Ensure optimized cost plus savings reconciles with baseline cost.
> - Ensure standalone and combined savings use consistent precision.
> - Update the documented financial estimates if corrected calculations change the totals.
> **TASK 3 — CloudFront calculation**
>
> Independently calculate the expected standalone CloudFront savings using the configured workload and pricing assumptions.
>
> Show the mathematical breakdown of:
>
> - Baseline internet egress.
> - Cacheable or CDN-routed traffic.
> - Remaining direct-origin internet egress.
> - CloudFront viewer transfer.
> - Viewer request volumes.
> - Applicable free allowances.
> - HTTPS request charges.
> - Cache hit ratio.
> - Compression, if enabled.
> - Total CloudFront charges.
> - Net monthly savings.
> Determine whether the expected $82.25 or actual $48.50 is mathematically correct, or whether both are incorrect.
>
> Do not confuse API requests with CloudFront viewer requests unless the workload explicitly establishes their relationship.
>
> Do not reduce viewer transfer simply because the cache hit ratio increases.
>
> Only update test expectations when supported by an independently documented calculation.
>
> **TASK 4 — Input validation**
>
> Correct all division-by-zero issues.
>
> - Return null for unavailable unit-cost metrics.
> - Sanitize negative and non-numeric inputs according to the existing input policy.
> - Ensure no returned numerical metrics contain NaN or Infinity.
> - Test zero users, zero requests, zero traffic, missing inputs, and extreme values.
> - Preserve legitimate negative savings when an optimization increases costs.
> **TASK 5 — ESLint**
>
> Review the unused ec2Gross variable. Remove it if redundant or correctly integrate it if it represents missing financial logic.
>
> **TASK 6 — Expand automated testing**
>
> Retain existing meaningful tests and add regression tests for:
>
> - Financial precision.
> - CloudFront free allowance boundaries.
> - Viewer traffic versus origin traffic.
> - Zero denominators.
> - All optimizations disabled.
> - All optimizations enabled.
> - Reset to baseline.
> - Cost reconciliation.
> - Negative savings scenarios.
> - No NaN or Infinity in any returned numerical metric.
> Do not weaken existing tests to hide defects.
>
> **TASK 7 — QA documentation**
>
> Update docs/QA_TESTS.md with:
>
> - Initial test execution results: 10 passed, 5 failed.
> - Defect IDs DEF-001 through DEF-004.
> - Expected and actual behavior.
> - Severity.
> - Root cause.
> - Corrective action.
> - Regression tests.
> - Final retest status.
> If tests cannot run in your environment, mark retest status as pending local execution.
> Append this exact prompt and a summary of your output to docs/AI_PROMPTS.md.
>
> Update docs/PRICING_AUDIT.md and docs/ARCHITECTURE.md if the corrected financial calculations change the reported estimates.
>
> Do not claim regional AWS pricing has been verified unless supported by an official retrieved source.
>
> **VALIDATION**
>
> Attempt to execute:
>
> - npm test
> - npm run lint
> - npm run build
> If Node.js or npm is unavailable, state that explicitly.
>
> At completion, provide:
>
> 1. Root cause of each failure.
> 2. Files modified.
> 3. Corrected CloudFront calculation.
> 4. Revised financial summary.
> 5. Tests added or corrected.
> 6. Actual test and lint results.
> 7. Remaining limitations.
> Do not implement the React dashboard UI yet.

## QA correction output summary

- Removed internal line-item rounding, fixed denominator-first unit-cost guards, removed `ec2Gross`, and made CloudFront viewer-request volume explicit.
- The documented CloudFront calculation is `$171.00` baseline egress versus `$88.75` CloudFront charges, yielding **$82.25** standalone savings. The reported `$48.50` cannot be reproduced from the inspected formula without an undocumented alternate charge or traffic assumption.
- Revised full-precision results: baseline **$1,445.083**, all-six optimized **$937.2302**, savings **$507.8528/month**, **$6,094.2336/year**, and **35.1435%**. Presentation values are $1,445.08, $937.23, and $507.85.
- Added precision, allowance-boundary, viewer/origin, zero-denominator, disabled/enabled, reset, reconciliation, negative-savings, and finite-number tests.
- QA retest is pending because Node.js/npm is unavailable in the current environment; editor diagnostics show no JavaScript errors.

## Exact second QA correction prompt

> Act as a senior JavaScript developer and FinOps QA engineer.
>
> The second local test execution returned 15 passed and 5 failed tests out of 20. ESLint passed with zero errors, and the production build succeeded.
>
> An independent review of pricing.js, baseline.js, and costCalculator.js has identified the remaining issues.
>
> Make the following targeted corrections. Do not redesign the calculation engine or implement the React UI yet.
>
> **1. Correct CloudFront HTTPS pricing**
>
> In src/data/pricing.js, replace:
>
> `usHttpsPerThousandRequests: 0.0075`
>
> with:
>
> `usHttpsPerTenThousandRequests: 0.0100`
>
> The US HTTPS request pricing is modeled at $0.0100 per 10,000 requests.
>
> Official reference:
> https://aws.amazon.com/cloudfront/pricing/
>
> Update all references to this property in the calculation engine, tests, and documentation.
>
> **2. Correct CloudFront request calculation**
>
> In costCalculator.js, divide billable HTTPS viewer requests by 10,000 instead of 1,000.
>
> The corrected standalone calculation is:
>
> - Baseline internet egress: (2,000 - 100) × 0.09 = $171.00.
> - CloudFront viewer transfer: (2,000 - 1,000) × 0.085 = $85.00.
> - HTTPS requests: (15,000,000 - 10,000,000) / 10,000 × 0.0100 = $5.00.
> - Total CloudFront cost: $90.00.
> - CloudFront standalone savings: $81.00.
> Update the formula description and all relevant test expectations.
>
> The previous $82.25 expectation was based on an incorrect rate and billing denominator. The $48.50 actual result was mathematically consistent with the incorrect configured rate.
>
> Document this as an AI pricing audit correction.
>
> **3. Correct compression calculation order**
>
> Apply compression to gross viewer traffic before subtracting the free data transfer allowance.
>
> Correct formula:
>
> Math.max(0, workload.internetEgressTb * pricing.gbPerTb * (1 - rates.cloudFront.compressionRate) - rates.cloudFront.freeDataTransferGb)
>
> Keep compression at 0% by default.
>
> Add a regression test that verifies compression is applied before the free allowance, using an injectable pricing assumption or a pure helper function.
>
> **4. Correct independently calculated test expectations**
>
> The baseline raw total is 1445.073, not 1445.083.
>
> Independent line-item calculation:
>
> - EC2: 485.888
> - EBS: 32
> - IPv4: 14.60
> - ALB hours: 16.425
> - ALB LCU: 5.84
> - RDS compute: 280.32
> - RDS storage: 115
> - NAT hours: 65.70
> - NAT processing: 135
> - Cross-AZ: 5
> - Internet egress: 171
> - S3 storage: 115
> - S3 PUT: 2.50
> - S3 GET: 0.80
> Update the expected baseline total to 1445.073.
>
> Update combined EC2 right-sizing and Savings Plan expected cost to 1153.5402.
>
> Update standalone CloudFront savings expectations from 82.25 to 81.00.
>
> Preserve full internal numerical precision. Do not introduce early rounding or loosen test tolerances to hide calculation discrepancies.
>
> **5. Validate the combined scenario**
>
> Expected financial results under the current assumptions:
>
> - Baseline raw cost: 1445.073
> - Optimized raw cost: 938.4802
> - Monthly savings: 506.5928
> - Annual savings: 6079.1136
> - Percentage savings: approximately 35.06%
> Add or update an automated regression test for the all-enabled scenario.
>
> **6. Clarify remaining modeling limitations**
>
> - Combined incremental optimization savings currently represent the sequential all-enabled scenario, not necessarily the user's selected optimization subset. Clearly document this distinction.
> - CloudFront routes all modeled internet egress through the CDN, but personalized and mutation-heavy requests must not be cached.
> - Standard-IA GET request pricing differs from S3 Standard. Document the missing request-class distribution as a limitation rather than inventing a workload assumption.
> - ALB LCU consumption remains an estimate.
> - Exact RDS regional rates and commitment discounts remain pending verification.
> - Do not claim that all AWS rates are verified.
> **7. Update documentation**
>
> Update:
>
> - docs/PRICING_AUDIT.md
> - docs/ARCHITECTURE.md
> - docs/QA_TESTS.md
> - docs/AI_PROMPTS.md
> Record the second local test execution: 15 passed, 5 failed, ESLint passed, and production build passed.
>
> Document DEF-005 as an incorrect expected baseline value identified through independent line-item summation.
>
> Preserve previous QA results for traceability. Append this exact prompt and a summary of changes to AI_PROMPTS.md.
>
> **8. Validation**
>
> Attempt npm test, npm run lint, and npm run build.
>
> If npm or Node is unavailable, mark local confirmation testing as pending.
>
> Do not modify unrelated files or implement the dashboard UI.
>
> Return a concise summary of corrected formulas, files modified, expected financial results, and remaining validation tasks.

## Second QA correction output summary

- Updated CloudFront pricing to `$0.0100 / 10,000` HTTPS requests and corrected billable request division to `10,000`.
- Corrected CloudFront standalone cost to `$90.00` and savings to **$81.00**.
- Applied compression before the free data allowance through an injectable pure helper and added a regression test.
- Corrected raw baseline to **$1,445.073**, all-enabled optimized cost to **$938.4802**, monthly savings to **$506.5928**, annual savings to **$6,079.1136**, and percentage savings to approximately **35.06%**.
- Added DEF-005 for the incorrect prior baseline expectation and preserved the second-run result of 15 passed / 5 failed, ESLint passed, and build passed.
- Final npm confirmation remains pending because Node/npm is unavailable in this environment.

## Dashboard lint correction prompt

> Act as a senior React developer and QA engineer.
>
> The dashboard implementation has completed local regression testing with the following results:
>
> - Vitest: 22 passed, 0 failed.
> - Vite production build: successful in 87 ms.
> - ESLint: 1 error, 0 warnings.
> The ESLint error is:
>
> src/App.jsx
> 112:418 error 'number' is not defined no-undef
>
> Inspect line 112 and the surrounding component logic. Identify the root cause of the undefined identifier and correct it using the appropriate variable, function, or JSX attribute.
>
> Do not suppress the ESLint rule or introduce an arbitrary variable merely to eliminate the error.
>
> Preserve the existing dashboard design, calculation engine, and all 22 automated tests.
>
> Also:
>
> - Verify that numeric input handling remains correct.
> - Review App.jsx for similar undefined identifiers.
> - Record this issue as DEF-006 in docs/QA_TESTS.md.
> - Record the actual local regression testing results.
> - Append this exact prompt and correction summary to docs/AI_PROMPTS.md.
> - Keep manual browser testing marked as pending.
> Do not make unrelated architectural or financial model changes.
>
> Report the root cause, exact correction, and files modified.
>
> @/Users/student/victoria-salomon/week09-finops-cost-optimizer/src/tests/costCalculator.test.js

## Dashboard lint correction summary

- Root cause: the architecture section used `number.format(...)` to present daily active users, but the intended `Intl.NumberFormat` instance had not been declared in `src/App.jsx`.
- Correction: declared `const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })` beside the existing currency formatter.
- Numeric inputs and `calculateFinOpsCosts()` integration were unchanged.
- Recorded DEF-006 and the reported 22-pass/0-fail Vitest, successful 87 ms production build, and one-error ESLint results in `docs/QA_TESTS.md`.
- Manual browser testing remains pending; npm confirmation is also pending in the current environment.

## Final pricing audit update prompt

> Act as a senior AWS Cloud Architect, FinOps analyst, React developer, and software QA engineer.
>
> Perform the final pricing audit update for the existing week09-finops-cost-optimizer project.
>
> Preserve the application design, architecture, existing features, QA history, and calculation precision.
>
> **1. Update RDS pricing**
>
> In src/data/pricing.js, replace:
>
> dbM5LargeMultiAzHourly: 0.384
>
> with:
>
> dbM5LargeMultiAzHourly: 0.356
>
> The revised rate is corroborated by recent independent pricing databases reporting AWS Price List API data for PostgreSQL db.m5.large Multi-AZ in us-east-1.
>
> Supporting evidence:
>
> https://beamreach.ai/docs/aws-usage-types/rds/multi-azusage-instance-type.html
>
> https://tools.finitizer.com/rds-cost-calculator
>
> https://aws.amazon.com/rds/postgresql/pricing/
>
> Do not claim that the numeric RDS rate was directly retrieved from the official AWS pricing page. Label it as a third-party-corroborated regional estimate.
>
> Keep Multi-AZ storage at $0.23/GB-month.
>
> Keep the illustrative RDS reservation discount at 25%.
>
> **2. Update expected financial results**
>
> Recalculate all financial results independently using the updated RDS hourly rate.
>
> Expected raw values:
>
> - RDS baseline compute: 259.88
> - RDS optimized compute: 194.91
> - RDS standalone savings: 64.97
> - Baseline monthly cost: 1424.633
> - Optimized monthly cost: 923.1502
> - Monthly savings: 501.4828
> - Annual savings: 6017.7936
> - Combined EC2 right-sizing and Savings Plan optimized cost: 1133.1002
> - Percentage savings: calculate directly from unrounded totals, approximately 35.20%.
>
> Preserve all other optimization formulas and expected standalone savings.
>
> Update hardcoded regression expectations where appropriate. Preserve all 22 existing tests and their strict precision requirements.
>
> Do not change test values merely to match unexplained actual output.
>
> **3. Improve pricing provenance**
>
> Replace the blanket unverified-estimate presentation with a mixed-evidence pricing model.
>
> Distinguish:
>
> - Official AWS published pricing.
> - Rates supported by official AWS pricing examples.
> - Third-party-corroborated regional estimates.
> - Numeric rates still pending independent confirmation.
> - Illustrative simulation discounts.
> - Assignment workload assumptions.
>
> Official evidence reviewed:
>
> https://docs.aws.amazon.com/prescriptive-guidance/latest/optimize-costs-microsoft-workloads/right-size-selection.html
>
> https://aws.amazon.com/ebs/general-purpose/
>
> https://aws.amazon.com/vpc/pricing/
>
> https://aws.amazon.com/blogs/networking-and-content-delivery/identify-and-optimize-public-ipv4-address-usage-on-aws/
>
> https://aws.amazon.com/elasticloadbalancing/pricing/
>
> https://aws.amazon.com/blogs/big-data/build-an-amazon-redshift-data-warehouse-using-an-amazon-redshift-single-table-design/
>
> https://docs.aws.amazon.com/solutions/latest/prebid-server-deployment-on-aws/cost1.html
>
> https://aws.amazon.com/cloudfront/faqs/
>
> Audit date: December 11, 2026.
>
> Do not mark all rates as officially verified. Any numeric rate without sufficient evidence must remain explicitly unverified.
>
> **4. Update financial documentation**
>
> Update:
>
> - docs/PRICING_AUDIT.md
> - docs/ARCHITECTURE.md
> - docs/QA_TESTS.md
> - docs/AI_PROMPTS.md
> - docs/VIDEO_SCRIPT.md, if it contains outdated totals.
> - README.md
> Correct the stale 35.14% value in PRICING_AUDIT.md.
>
> Preserve the original AI-generated estimate:
>
> - Baseline: $1,403.88.
> - Optimized: $920.27.
> - Monthly savings: $483.61.
> - Savings percentage: 34.45%.
> Preserve the intermediate corrected model of $1,445.073 baseline and $938.4802 optimized as historical audit evidence.
>
> Document the revised RDS rate as a subsequent pricing-audit correction.
>
> Keep original and current results clearly separated.
>
> Calculate all monthly, annual, percentage, and unit-economics figures from full-precision values.
>
> **5. Update dashboard pricing audit**
>
> Ensure the dashboard displays the latest calculation engine results dynamically.
>
> Include:
>
> - Pricing evidence status.
> - Date of pricing research.
> - Clickable official AWS sources.
> - Original AI estimate versus latest corrected estimate.
> - RDS pricing correction.
> - CloudFront pricing correction.
> - Illustrative commitment discounts.
> - Remaining limitations.
> Avoid claiming that these estimates represent an actual AWS invoice or a fully verified AWS Pricing Calculator quote.
>
> Preserve decimal TB/GB assumptions and document that they simplify provider billing units.
>
> **6. Finalize README.md**
>
> Create a complete project README containing:
>
> - Project overview and problem statement.
> - Live demo link placeholder, clearly marked pending deployment.
> - Architecture and workload assumptions.
> - Baseline and optimized architecture diagrams.
> - Bill of materials.
> - Pricing sources and evidence statuses.
> - Six optimization strategies with financial and SLA trade-offs.
> - Final monthly and annual cost comparison.
> - Unit economics.
> - Technology stack.
> - Local installation and execution instructions.
> - Automated testing instructions.
> - QA summary and defect register.
> - AI-assisted development and pricing audit.
> - Links to complete AI prompts and supporting documentation.
> - Known limitations.
> Remove any remaining generic Vite starter README content.
>
> **7. Validation**
>
> Run, if permitted:
>
> npm test
>
> npm run lint
>
> npm run build
>
> Record actual results only.
>
> Keep manual browser and accessibility confirmation pending unless independently performed.
>
> Append this exact prompt and a summary of changes to docs/AI_PROMPTS.md.
>
> Do not deploy the application yet.
>
> Return a summary of files modified, final financial values, pricing evidence, test results, and remaining deployment tasks.
>
> @/Users/student/victoria-salomon/week09-finops-cost-optimizer/src/tests/costCalculator.test.js

## Final pricing audit correction summary

- Changed the RDS PostgreSQL db.m5.large Multi-AZ compute estimate from $0.384/hour to $0.356/hour.
- Labeled the revised RDS rate third-party-corroborated rather than officially retrieved; retained AWS’s official RDS page for final confirmation.
- Updated all dependent full-precision tests and financial documentation: baseline $1,424.633, optimized $923.1502, monthly savings $501.4828, annual savings $6,017.7936, and approximately 35.20% savings.
- Preserved the original AI estimate and the intermediate $1,445.073/$938.4802 model as historical evidence.
- Added per-rate evidence metadata and clickable audit sources to the dashboard pricing-audit panel.
- Replaced the generic README with project architecture, BOM, optimization, pricing evidence, QA, setup, and limitation documentation.
- Added DEF-008 to the QA defect register. Manual browser and accessibility verification remain pending; no deployment was performed.

## Form control accessibility prompt

> Act as a senior React developer, accessibility specialist, and QA engineer.
>
> During manual browser testing of the FinOps Cost Optimizer Dashboard, Chrome DevTools reported 12 form elements with the following issue:
>
> "A form field element has neither an id nor a name attribute."
>
> Inspect App.jsx and all form controls throughout the application.
>
> Correct the following:
>
> - Add unique, stable id attributes to all form inputs.
> - Add meaningful name attributes.
> - Associate visible labels with their corresponding inputs using React's htmlFor attribute or another valid labeling mechanism.
> - Inspect numeric inputs, checkboxes, optimization toggles, and any select elements.
> - Ensure no duplicate IDs exist.
> - Preserve controlled input behavior and existing validation.
> - Ensure controls remain keyboard accessible.
> - Preserve the existing visual design and financial calculation engine.
> Record this finding as DEF-007 in docs/QA_TESTS.md with low severity, expected and actual behavior, root cause, and corrective action.
>
> Append this exact prompt and correction summary to docs/AI_PROMPTS.md.
>
> Preserve all 22 existing automated calculation tests.
>
> Do not mark browser confirmation testing as passed until manually verified.
>
> Do not make unrelated changes.
>
> Report the files modified and corrections implemented.
>
> @/Users/student/victoria-salomon/week09-finops-cost-optimizer/src/tests/costCalculator.test.js

## Form control accessibility correction summary

- Added stable `workload-*` IDs and matching field names to all 12 numeric workload inputs.
- Added stable `optimization-*` IDs and matching names to all six optimization checkboxes.
- Added explicit `htmlFor` associations to the visible labels.
- Confirmed there are no select elements in the current application and no duplicate generated IDs in the mapped control definitions.
- Controlled values, `onChange` handlers, calculator sanitization, and visual styling were preserved.
- Recorded DEF-007 in `docs/QA_TESTS.md`; browser confirmation remains pending manual verification.

## Final documentation prompt

> Finalize the documentation for the completed Week 09 FinOps Cost Optimizer assignment.
>
> Production URL:
> https://week09-finops-cost-optimizer.vercel.app/
>
> GitHub repository:
> https://github.com/PaulinaS123/week09-finops-cost-optimizer
>
> Final confirmed local regression results:
>
> - 22 automated tests passed.
> - 0 failed tests.
> - Test execution duration: 114 ms.
> - ESLint: zero errors and warnings.
> - Vite production build: successful in 104 ms.
> Update README.md to include the live deployment and repository links. Remove any pending-deployment placeholders.
>
> Update docs/QA_TESTS.md with the confirmed local regression results and production deployment URL.
>
> Record production smoke testing separately. Do not mark manual tests as passed unless actual results have been provided.
>
> Update docs/AI_PROMPTS.md with this exact prompt and a summary of the documentation changes.
>
> Preserve all historical AI pricing corrections, defect reports, financial assumptions, and limitations.
>
> Do not change the application code, pricing model, or existing automated tests.
>
> @/Users/student/victoria-salomon/week09-finops-cost-optimizer/docs/QA_TESTS.md

## Final documentation update summary

- Added the live Vercel deployment link and GitHub repository link to `README.md`, removing the pending-deployment placeholder.
- Recorded the confirmed local results: 22 tests passed, 0 failed in 114 ms; ESLint zero errors/warnings; Vite build successful in 104 ms.
- Added the production deployment URL to `docs/QA_TESTS.md` and created a separate production smoke-testing section.
- Kept production smoke testing and manual browser/accessibility testing pending because no observed smoke-test results were supplied.
- Preserved all historical pricing corrections, financial assumptions, limitations, and DEF-001 through DEF-008 records.
- No application code, pricing model, or automated test files were changed.
