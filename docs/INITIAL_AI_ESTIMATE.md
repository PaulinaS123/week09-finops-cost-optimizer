# Initial AI Estimate — Preserved Evidence

This file preserves the original AI-generated analysis before the independent review. These values were planning estimates only, not independently verified AWS prices.

## Original baseline assumptions

- Region: us-east-1; 730 hours/month; 1 TB modeled as 1,000 GB.
- Four always-on EC2 t3.xlarge instances, modeled at $0.1664/hour.
- Four assumed 100 GB EBS gp3 boot volumes at $0.08/GB-month.
- RDS PostgreSQL db.m5.large Multi-AZ, modeled as 1,460 DB-hours at $0.192/hour and 500 GB at $0.115/GB-month.
- Two NAT Gateways: 1,460 gateway-hours at $0.045/hour and 3,000 GB processed at $0.045/GB.
- Six public IPv4 addresses were modeled: four EC2 plus two NAT addresses at $0.005/address-hour.
- ALB: $0.0225/hour plus one assumed LCU at $0.008/LCU-hour.
- 500 GB cross-AZ traffic at $0.01/GB and 2,000 GB internet egress at $0.09/GB.
- 5,000 GB S3 Standard at $0.023/GB-month, 500,000 PUTs at $0.005/1,000, and 2,000,000 GETs at $0.0004/1,000.

## Original baseline bill of materials

| Item | Original formula | Original monthly estimate |
|---|---|---:|
| EC2 compute | 4 × 730 × $0.1664 | $485.89 |
| EBS gp3 | 4 × 100 GB × $0.08 | $32.00 |
| Public IPv4 | 6 × 730 × $0.005 | $21.90 |
| ALB hours and LCU | (730 × $0.0225) + (730 × $0.008) | $22.27 |
| RDS Multi-AZ compute | 2 × 730 × $0.192 | $280.32 |
| RDS storage | 500 × $0.115 | $57.50 |
| NAT hours and processing | (2 × 730 × $0.045) + (3,000 × $0.045) | $200.70 |
| Cross-AZ transfer | 500 × $0.01 | $5.00 |
| Internet egress | 2,000 × $0.09 | $180.00 |
| S3 storage and requests | (5,000 × $0.023) + $2.50 + $0.80 | $118.30 |
| **Original baseline total** |  | **$1,403.88** |

## Original optimization assumptions

1. EC2 right-sizing changed four t3.xlarge instances to t3.large.
2. A Compute Savings Plan added an assumed 20% discount after right-sizing.
3. An S3 Gateway Endpoint removed 1,000 GB of assumed S3-bound NAT processing, saving $45 while retaining NAT hourly charges.
4. CloudFront modeled 1.2 TB as cacheable and assumed compression/cache behavior reduced billed viewer bytes by 40%; CloudFront delivery and request charges were added.
5. S3 lifecycle tiering moved 2,000 GB from Standard to Standard-IA without retrieval or transition charges.
6. Redis cache.t4g.medium was added and RDS was changed to db.m5.medium Multi-AZ.

## Original financial result

| Metric | Original AI estimate |
|---|---:|
| Baseline | **$1,403.88/month** |
| Optimized | **$920.27/month** |
| Savings | **$483.61/month** |
| Percentage savings | **34.45%** |

The original result must not be used as verified AWS pricing. The independent review identified public IPv4 placement, RDS Multi-AZ pricing treatment, unsupported db.m5.medium, CloudFront traffic logic, S3 lifecycle charges, and free allowances as limitations. The corrected model is documented in [PRICING_AUDIT.md](./PRICING_AUDIT.md) and implemented in [costCalculator.js](../src/utils/costCalculator.js).
