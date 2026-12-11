# CloudLedger FinOps Cost Optimizer

CloudLedger is an AD371 Week 09 React + Vite dashboard that models AWS workload costs and compares a resilient baseline architecture with six FinOps optimization strategies. It is an educational estimator, not an AWS invoice or a verified AWS Pricing Calculator quote.

Live demo: [week09-finops-cost-optimizer.vercel.app](https://week09-finops-cost-optimizer.vercel.app/)

Repository: [github.com/PaulinaS123/week09-finops-cost-optimizer](https://github.com/PaulinaS123/week09-finops-cost-optimizer)

## Problem statement

The project makes hidden AWS infrastructure costs visible—compute, storage, networking, load balancing, database redundancy, data transfer, and public IPv4—and lets users test optimization choices without weakening the availability design.

## Architecture and workload

The modeled workload runs in `us-east-1` with 50,000 daily active users, 15 million monthly API requests, four always-on EC2 instances across two Availability Zones, an ALB, two NAT Gateways, RDS PostgreSQL `db.m5.large` Multi-AZ with 500 GB gp3, 3 TB NAT processing, 2 TB internet egress, and 5 TB S3 Standard storage. The assignment convention is **1 TB = 1,000 GB**.

Baseline and optimized Mermaid diagrams are maintained in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The application tier and RDS Multi-AZ redundancy are preserved in every scenario.

## Bill of materials and financial result

The complete line-item bill of materials, formulas, assumptions, and source statuses is in [docs/PRICING_AUDIT.md](docs/PRICING_AUDIT.md). The calculation engine is [src/utils/costCalculator.js](src/utils/costCalculator.js), with centralized rates in [src/data/pricing.js](src/data/pricing.js) and workload values in [src/data/baseline.js](src/data/baseline.js).

| Metric | Baseline | All six enabled | Difference |
|---|---:|---:|---:|
| Monthly cost | $1,424.633 | $923.1502 | $501.4828 |
| Annual cost | $17,095.596 | $11,077.8024 | $6,017.7936 |
| Savings percentage | — | — | 35.20% |
| Cost / daily active user | $0.0285 | $0.0185 | $0.0100 |
| Cost / 10,000 API requests | $0.9498 | $0.6154 | $0.3344 |

Values are calculated from full precision and rounded only for presentation.

## Optimization strategies

1. **EC2 right-sizing:** models `t3.xlarge` to `t3.large`. Four instances remain, but CPU credit balance, memory, p95/p99 latency, and peak behavior must be validated.
2. **Compute Savings Plan:** models a 20% eligible-compute discount after right-sizing. This is an illustrative commitment simulation.
3. **S3 Gateway Endpoint:** removes only the modeled 1,000 GB of S3-bound NAT processing; both NAT Gateways and hourly costs remain.
4. **CloudFront CDN:** models viewer transfer and HTTPS request allowances separately. Cache hits reduce origin requests and origin transfer, not viewer traffic; personalized and mutation-heavy requests must bypass caching.
5. **S3 lifecycle tiering:** moves 2,000 GB to Standard-IA and includes transition and retrieval charges. Object size and minimum-duration requirements apply.
6. **RDS Reserved Instance:** retains `db.m5.large` Multi-AZ and models a 25% one-year compute discount without discounting storage. The commitment is illustrative.

## Pricing evidence

The pricing model uses mixed evidence, recorded by rate family:

- AWS-published pages and documentation establish pricing rules and billing behavior.
- AWS examples support selected pricing structures and allowances.
- The current RDS compute estimate of **$0.356/hour** is corroborated by [BeamReach](https://beamreach.ai/docs/aws-usage-types/rds/multi-azusage-instance-type.html) and [Finitizer](https://tools.finitizer.com/rds-cost-calculator), but was not directly retrieved from the official AWS pricing page.
- EC2, EBS, IPv4, NAT, ALB, S3, CloudFront, transfer, and RDS storage numeric rates remain pending independent regional confirmation where noted in the audit.
- Savings Plan and RDS reservation discounts are illustrative simulations.

Primary sources include [AWS RDS pricing](https://aws.amazon.com/rds/postgresql/pricing/), [EC2 On-Demand pricing](https://aws.amazon.com/ec2/pricing/on-demand/), [VPC pricing](https://aws.amazon.com/vpc/pricing/), [S3 pricing](https://aws.amazon.com/s3/pricing/), [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/), [CloudFront FAQs](https://aws.amazon.com/cloudfront/faqs/), [ELB pricing](https://aws.amazon.com/elasticloadbalancing/pricing/), [EBS pricing](https://aws.amazon.com/ebs/pricing/), [Compute Savings Plans](https://aws.amazon.com/savingsplans/compute-pricing/), and the [AWS Pricing Calculator](https://calculator.aws/). Research date: **December 11, 2026**.

## Technology stack

- React 19 and Vite
- Chart.js and react-chartjs-2
- JavaScript ES modules
- Vitest
- ESLint

## Local development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Testing and QA

Run the calculation tests and quality checks:

```bash
npm test
npm run lint
npm run build
```

The calculation suite contains 22 regression tests covering precision, each optimization, combined scenarios, allowances, lifecycle charges, Multi-AZ preservation, input sanitization, zero denominators, negative savings, reconciliation, and finite outputs. QA history and defects DEF-001 through DEF-008 are recorded in [docs/QA_TESTS.md](docs/QA_TESTS.md). Final local confirmation: 22 passed, 0 failed in 114 ms; ESLint reported zero errors and warnings; the Vite production build succeeded in 104 ms. Production smoke testing remains pending.

## AI-assisted development

The original AI estimate is preserved in [docs/INITIAL_AI_ESTIMATE.md](docs/INITIAL_AI_ESTIMATE.md): $1,403.88 baseline, $920.27 optimized, $483.61 savings, and 34.45%. The intermediate corrected model of $1,445.073 baseline and $938.4802 optimized is also retained in the audit history. Exact prompts and correction summaries are in [docs/AI_PROMPTS.md](docs/AI_PROMPTS.md).

Supporting documentation:

- [Architecture](docs/ARCHITECTURE.md)
- [Pricing audit](docs/PRICING_AUDIT.md)
- [QA tests](docs/QA_TESTS.md)
- [Video script](docs/VIDEO_SCRIPT.md)

## Known limitations

- Numeric rates are not uniformly verified against a saved regional AWS quote.
- The RDS $0.356/hour value is third-party corroboration, not direct AWS numeric retrieval.
- ALB LCU consumption, cross-AZ volume, cacheability, viewer-request mapping, lifecycle transitions, and Standard-IA request-class distribution are workload assumptions or estimates.
- Decimal TB/GB units simplify provider billing units for the assignment.
- Combined incremental savings follow the calculator’s fixed optimization order and do not necessarily represent every selected subset’s marginal savings.
- The deployed URL is available, but production smoke testing and manual browser/accessibility confirmation remain pending until actual results are recorded.
