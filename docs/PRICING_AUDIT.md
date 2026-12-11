# Final Pricing Audit

## Verification policy

Audit date: **2026-12-11**. This is a mixed-evidence model. Official AWS pages establish pricing structure, billing rules, and service behavior; third-party databases corroborate the RDS regional estimate; illustrative discounts and assignment workload values remain clearly separate. No numeric rate is called officially verified unless the us-east-1 value was directly retrieved from AWS. Workload quantities are assignment assumptions, never AWS prices.

Evidence labels: **Official published** means an AWS page or documentation source was reviewed; **official example** means AWS examples support billing behavior or pricing structure; **third-party-corroborated** means independent pricing databases support the regional estimate but AWS’s numeric regional value was not directly retrieved; **pending** means independent confirmation is still required; **illustrative** means a scenario discount, not a quote.

## Preserved original AI analysis

The pre-review result is preserved in [INITIAL_AI_ESTIMATE.md](./INITIAL_AI_ESTIMATE.md): baseline **$1,403.88/month**, optimized **$920.27/month**, savings **$483.61/month**, and **34.45%**. Those figures are evidence of the initial AI output and are not verified AWS prices.

## Identified errors and corrections

| Initial limitation | Correction |
|---|---|
| Four public IPv4 addresses were assigned to EC2 instances | Removed; model uses two NAT public IPv4 addresses and two assumed ALB public IPv4 addresses |
| NAT optimization could imply fixed charges disappear | Two NAT Gateways and all hourly charges remain; endpoint removes only 1,000 GB of processing |
| RDS rate was multiplied as if it were single-AZ | Uses one direct Multi-AZ db.m5.large regional estimate; it is not multiplied again |
| RDS storage did not reflect Multi-AZ | Uses a direct Multi-AZ storage estimate; no RI discount applies |
| db.m5.medium was proposed | Removed; RDS remains db.m5.large Multi-AZ |
| Redis was added without a supplied HA topology | Replaced with a one-year db.m5.large RDS RI simulation at an illustrative 25% compute discount |
| CloudFront reduced viewer traffic through cache hits | Corrected: viewer bytes remain 2,000 GB; cache hits reduce origin requests/transfer |
| CloudFront compression was silently assumed | Compression is 0% by default and is a separate assumption |
| Free allowances were omitted | 100 GB internet egress allowance and CloudFront 1 TB/10 million monthly allowances are modeled |
| S3 lifecycle omitted transition/retrieval charges | Adds 2,000 transition objects and 200 GB Standard-IA retrieval assumptions |
| Average CPU alone justified t3.large | Adds CPU-credit, memory, burst, latency, JVM, and peak-load safety caveats |
| RDS Multi-AZ compute estimate was $0.384/hour | Subsequent audit correction uses $0.356/hour, corroborated by BeamReach and Finitizer; it is not claimed as directly retrieved from the official AWS page |

## Corrected bill of materials

The following values are the same centralized model used by [pricing.js](../src/data/pricing.js), [baseline.js](../src/data/baseline.js), and [costCalculator.js](../src/utils/costCalculator.js). `U` means unverified numeric estimate; `T` means third-party-corroborated estimate; `A` means assignment workload assumption.

| Line item | Quantity / unit | Unit rate | Formula | Baseline | All six enabled |
|---|---:|---:|---|---:|---:|
| EC2 compute | 2,920 instance-hours | U $0.1664/hour | 4 × 730 × rate | $485.89 | $194.36 |
| EBS gp3 boot volumes | 400 GB-month | U $0.08/GB-month | 4 × 100 × rate | $32.00 | $32.00 |
| Public IPv4 | 2 NAT + 2 ALB × 730 hours | U $0.005/address-hour | 4 × 730 × rate | $14.60 | $14.60 |
| ALB hourly | 730 hours | U $0.0225/hour | 1 × 730 × rate | $16.43 | $16.43 |
| ALB LCUs | 730 LCU-hours | U $0.008/LCU-hour | 1 × 730 × rate | $5.84 | $5.84 |
| RDS db.m5.large Multi-AZ compute | 730 DB-hours | T $0.356/DB-hour third-party-corroborated regional estimate | 730 × direct Multi-AZ rate | $259.88 | $194.91 |
| RDS gp3 Multi-AZ storage | 500 GB-month | U $0.23/GB-month direct Multi-AZ estimate | 500 × rate | $115.00 | $115.00 |
| NAT Gateway hourly | 1,460 gateway-hours | U $0.045/hour | 2 × 730 × rate | $65.70 | $65.70 |
| NAT processing | 3,000 GB / 2,000 GB | U $0.045/GB | baseline 3,000; endpoint 3,000 − 1,000 | $135.00 | $90.00 |
| Cross-AZ transfer | 500 GB | U $0.01/GB | 500 × rate | $5.00 | $5.00 |
| Internet egress | 1,900 billable GB | U $0.09/GB | 2,000 − 100 allowance | $171.00 | $0.00 |
| CloudFront viewer transfer | 0 / 1,000 billable GB | U $0.085/GB | 2,000 − 1,000 free allowance | $0.00 | $85.00 |
| CloudFront HTTPS requests | 0 / 500 units of 10,000 | U $0.0100/10,000 | (15m − 10m free) / 10,000 | $0.00 | $5.00 |
| S3 Standard storage | 5,000 / 3,000 GB-month | U $0.023/GB-month | GB × rate | $115.00 | $69.00 |
| S3 Standard-IA storage | 0 / 2,000 GB-month | U $0.0125/GB-month | GB × rate | $0.00 | $25.00 |
| S3 PUT requests | 500 units of 1,000 | U $0.005/1,000 | 500k / 1,000 × rate | $2.50 | $2.50 |
| S3 GET requests | 2,000 units of 1,000 | U $0.0004/1,000 | 2m / 1,000 × rate | $0.80 | $0.80 |
| S3 lifecycle transition | 0 / 2 units of 1,000 | U $0.01/1,000 | 2,000 objects / 1,000 × rate | $0.00 | $0.02 |
| S3 Standard-IA retrieval | 0 / 200 GB | U $0.01/GB | 200 × rate | $0.00 | $2.00 |
| **Total** |  |  |  | **$1,424.63** | **$923.15** |

The model uses 1 TB = 1,000 GB everywhere. CloudFront routes all 2,000 GB of modeled internet egress through the CDN; 60% cache hits reduce origin requests from 15,000,000 to 6,000,000 and conceptual origin transfer from 2,000 GB to 800 GB, but do not reduce viewer transfer. With zero compression, 2,000 GB viewer traffic minus the 1,000 GB allowance leaves 1,000 billable GB ($85.00). Fifteen million assumed HTTPS viewer requests minus the 10,000,000 allowance leaves 5,000,000 requests; at the corrected $0.0100 per 10,000 requests, the request charge is $5.00. Total modeled CloudFront cost is therefore $90.00, versus baseline direct internet egress of (2,000 − 100) × $0.09 = $171.00, for $81.00 standalone savings. Compression, when enabled, is applied to gross viewer traffic before subtracting the allowance. Personalized and mutation-heavy requests must not be cached. The 15,000,000 viewer-request mapping is explicit because the workload supplied API requests but no separate viewer-request volume. This is an AI pricing-audit correction; the [official CloudFront pricing page](https://aws.amazon.com/cloudfront/pricing/) remains the source for independent rate verification.

## Optimization savings

| Toggle | Standalone monthly savings | Combined incremental savings | New or retained cost |
|---|---:|---:|---|
| EC2 right-sizing | $242.94 | $242.94 | Four instances remain; t3.large burst-credit risk is not priced |
| Compute Savings Plan | $97.18 | $48.59 | 20% illustrative discount after right-sizing |
| S3 Gateway Endpoint | $45.00 | $45.00 | NAT $65.70 hourly remains |
| CloudFront CDN | $81.00 | $81.00 | $85 transfer + $5.00 request charge after allowances; corrected $0.0100/10,000 rate |
| S3 lifecycle tiering | $18.98 | $18.98 | $0.02 transition + $2.00 retrieval charges added |
| RDS Reserved Instance | $64.97 | $64.97 | db.m5.large Multi-AZ retained; storage unchanged; 25% discount illustrative |
| **All six** |  | **$501.48** | **$923.15/month optimized** |

Combined incremental savings currently represent the sequential all-enabled scenario in the fixed optimization order, not necessarily the user's selected optimization subset. The Savings Plan is applied only to right-sized EC2 compute, the endpoint affects only variable NAT processing, CloudFront affects viewer/origin paths rather than multiplying cache savings into viewer bytes, lifecycle changes only the selected storage tier, and the RI affects only RDS compute.

## Monthly and annual results

| Metric | Baseline | Optimized | Difference |
|---|---:|---:|---:|
| Monthly | $1,424.633 | $923.1502 | $501.4828 |
| Annualized | $17,095.596 | $11,077.8024 | $6,017.7936 |
| Cost / DAU | $0.0285 | $0.0185 | $0.0100 |
| Cost / 10,000 API requests | $0.9498 | $0.6154 | $0.3344 |
| Savings percentage |  |  | 35.20% |

## SLA, latency, and availability trade-offs

The model keeps four application instances across two AZs, two NAT Gateways, ALB distribution, and RDS Multi-AZ for every toggle combination. CloudFront improves cacheable viewer latency but personalized and mutation-heavy requests must bypass caching. S3 Gateway Endpoint improves the S3 network path but does not remove NAT redundancy. Standard-IA lowers storage cost at the expense of retrieval cost and potentially different access latency. Standard-IA GET request pricing can differ from Standard; the request-class distribution was not supplied and is intentionally not invented in this model. The RDS RI changes billing commitment, not runtime topology. ALB LCU consumption remains an estimate. The $0.356 RDS compute rate is third-party-corroborated, not directly retrieved from the official AWS page, and the 25% RI discount remains illustrative. EC2 right-sizing can reduce headroom; validate p95/p99 latency, memory, JVM GC, CPU credit balance, and failover behavior before production rollout.

## Subsequent RDS pricing correction

The original AI estimate and the intermediate corrected model remain historical evidence. This subsequent audit replaces the direct Multi-AZ db.m5.large compute estimate of **$0.384/hour** with **$0.356/hour**. The revised value is corroborated by [BeamReach’s AWS usage-type reference](https://beamreach.ai/docs/aws-usage-types/rds/multi-azusage-instance-type.html) and the [Finitizer RDS calculator](https://tools.finitizer.com/rds-cost-calculator), with the [official AWS RDS PostgreSQL pricing page](https://aws.amazon.com/rds/postgresql/pricing/) retained as the authoritative source for final confirmation. This project does **not** claim the numeric rate was directly retrieved from AWS. Multi-AZ storage remains the $0.23/GB-month assignment estimate and is not discounted by the reservation simulation.

## Official sources and verification status

The URLs below are the requested official references. Pages were reviewed on **2026-12-11**. Status is deliberately conservative.

| Source | Review result | Status |
|---|---|---|
| [EC2 T3 instances](https://aws.amazon.com/ec2/instance-types/t3/) | Instance family and burst-credit context | Structural rule reviewed; rate unverified |
| [AWS Prescriptive Guidance right-size selection](https://docs.aws.amazon.com/prescriptive-guidance/latest/optimize-costs-microsoft-workloads/right-size-selection.html) | Right-sizing and utilization guidance | Official guidance reviewed; not a regional quote |
| [EC2 On-Demand pricing](https://aws.amazon.com/ec2/pricing/on-demand/) | Regional On-Demand pricing source | Rate unverified |
| [RDS PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/) | Multi-AZ one-standby billing and storage sections | Billing rule reviewed; numeric us-east-1 rate unverified |
| [BeamReach RDS usage type](https://beamreach.ai/docs/aws-usage-types/rds/multi-azusage-instance-type.html) | Corroborates the revised db.m5.large PostgreSQL Multi-AZ estimate | Third-party corroboration; not official verification |
| [Finitizer RDS calculator](https://tools.finitizer.com/rds-cost-calculator) | Independent calculator cross-check for the revised RDS estimate | Third-party corroboration; not official verification |
| [VPC pricing](https://aws.amazon.com/vpc/pricing/) | NAT Gateway and IPv4 pricing source | Rate unverified |
| [S3 pricing](https://aws.amazon.com/s3/pricing/) | Request, retrieval, lifecycle, minimum-size/duration rules | Rules reviewed; rates unverified |
| [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/) | Viewer transfer and request pricing source | Rate unverified |
| [CloudFront FAQs](https://aws.amazon.com/cloudfront/faqs/) | 1 TB / 10m free allowances and AWS-origin transfer behavior | Allowance/rule verified; rate unverified |
| [Elastic Load Balancing pricing](https://aws.amazon.com/elasticloadbalancing/pricing/) | ALB hourly and LCU pricing source | Rate unverified |
| [EBS pricing](https://aws.amazon.com/ebs/pricing/) | gp3 pricing source | Rate unverified |
| [EBS gp3 general purpose](https://aws.amazon.com/ebs/general-purpose/) | gp3 product and pricing context | Official product page reviewed; numeric rate unverified |
| [Compute Savings Plans pricing](https://aws.amazon.com/savingsplans/compute-pricing/) | Discount/commitment source | 20% model discount unverified |
| [RDS DB instance class summary](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.DBInstanceClass.Summary.html) | db.m5 supported-class table; db.m5.large listed | db.m5.medium not used; class evidence reviewed |
| [RDS Reserved DB Instances](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithReservedDBInstances.html) | One- or three-year commitment and regional/type tie | Rule reviewed; 25% quote unverified |
| [AWS Pricing Calculator](https://calculator.aws/) | Required final regional quote workflow | Not run; no claim of verification |
| [IPv4 usage optimization blog](https://aws.amazon.com/blogs/networking-and-content-delivery/identify-and-optimize-public-ipv4-address-usage-on-aws/) | Public IPv4 billing and inventory context | Official guidance reviewed; numeric rate unverified |
| [S3 pricing example](https://aws.amazon.com/blogs/big-data/build-an-amazon-redshift-data-warehouse-using-an-amazon-redshift-single-table-design/) | S3 storage pricing example context | Official example reviewed; workload rates unverified |
| [CloudFront pricing example](https://docs.aws.amazon.com/solutions/latest/prebid-server-deployment-on-aws/cost1.html) | CloudFront transfer/request example context | Official example reviewed; workload rates unverified |

The calculation engine intentionally exposes the rates as editable estimates so a future audit can replace them with a saved regional quote without changing formulas.
