# AD371 Week 09 — Corrected FinOps Architecture

## Scope and workload

This document describes the corrected financial model and target architecture used by the React dashboard. The application remains four instances distributed two per Availability Zone behind one ALB, with an RDS PostgreSQL db.m5.large Multi-AZ deployment in every scenario.

| Input | Value |
|---|---:|
| Region | us-east-1 |
| Daily active users | 50,000 |
| Monthly API requests | 15,000,000 |
| Application instances | 4 × t3.xlarge baseline; 4 × t3.large right-sized scenario |
| Average CPU utilization | 18% (not sufficient alone to prove safe right-sizing) |
| Operating hours | 730/month |
| NAT processing | 3 TB/month = 3,000 GB using assignment convention 1 TB = 1,000 GB |
| Internet egress | 2 TB/month; 100 GB allowance assumed unused elsewhere |
| S3 | 5,000 GB total; lifecycle scenario uses 3,000 GB Standard + 2,000 GB Standard-IA |
| Database | db.m5.large PostgreSQL Multi-AZ; 500 GB gp3; retained in all scenarios |
| Availability | 2 NAT Gateways, ALB across two AZs, 4 application instances across two AZs |

## Baseline architecture

```mermaid
architecture-beta
    group users(cloud)[Internet users]
    service clients(internet)[50k daily users] in users
    group edge(cloud)[AWS us-east-1 edge]
    service alb(server)[Application Load Balancer] in edge
    group app(cloud)[Two-AZ application tier]
    service az1(server)[AZ-1: 2 EC2 t3.xlarge] in app
    service az2(server)[AZ-2: 2 EC2 t3.xlarge] in app
    service ebs(disk)[4 EBS gp3 boot volumes] in app
    service nat(server)[2 NAT Gateways] in edge
    group data(cloud)[Durable data]
    service rds(database)[RDS PostgreSQL db.m5.large Multi-AZ] in data
    service s3(disk)[S3 Standard] in data

    clients:R --> L:alb
    alb:R --> L:az1
    alb:R --> L:az2
    az1:B -- T:ebs
    az2:B -- T:ebs
    az1:R --> L:rds
    az2:R --> L:rds
    az1:B --> T:nat
    az2:B --> T:nat
    nat:R --> L:s3
```

The baseline has no S3 Gateway Endpoint or CloudFront distribution. Private EC2 instances do not receive public IPv4 addresses. The cost model includes two NAT public IPv4 addresses and two assumed ALB public IPv4 addresses.

## Optimized architecture

```mermaid
architecture-beta
    group users(cloud)[Internet users]
    service clients(internet)[50k daily users] in users
    group edge(cloud)[AWS us-east-1 edge]
    service cloudfront(cloud)[CloudFront: US HTTPS] in edge
    service alb(server)[Application Load Balancer] in edge
    group app(cloud)[Two-AZ application tier]
    service az1(server)[AZ-1: 2 EC2 t3.large] in app
    service az2(server)[AZ-2: 2 EC2 t3.large] in app
    service ebs(disk)[4 EBS gp3 boot volumes] in app
    service nat(server)[2 NAT Gateways] in edge
    service endpoint(cloud)[S3 Gateway Endpoint] in app
    group data(cloud)[Durable data]
    service rds(database)[RDS PostgreSQL db.m5.large Multi-AZ + 1yr RI] in data
    service s3(disk)[S3: Standard + Standard-IA] in data

    clients:R --> L:cloudfront
    cloudfront:R --> L:alb
    alb:R --> L:az1
    alb:R --> L:az2
    az1:B -- T:ebs
    az2:B -- T:ebs
    az1:R --> L:rds
    az2:R --> L:rds
    az1:B --> T:nat
    az2:B --> T:nat
    endpoint:R --> L:s3
    nat:R --> L:s3
```

The optimized architecture applies right-sizing and a 20% illustrative Compute Savings Plan discount to eligible EC2 compute, uses the S3 endpoint for 1,000 GB of assumed S3-bound traffic, routes viewer traffic through CloudFront, tiers 2,000 GB to Standard-IA, and applies a one-year RDS Reserved Instance simulation to the existing db.m5.large Multi-AZ compute. It does not add Redis or change database class. The current RDS compute estimate is $0.356/hour, third-party corroborated but not directly retrieved from AWS.

## Trade-offs and safety gates

- **Right-sizing:** t3.large halves the modeled hourly rate but may increase CPU utilization and produce surplus CPU credit charges in Unlimited mode. An 18% average CPU reading does not establish safety: memory pressure, p95/p99 latency, network throughput, burst-credit balance, JVM heap/GC behavior, and peak concurrency must be checked. Keep four instances and two per AZ; use rollback thresholds.
- **Savings Plans:** the 20% value is illustrative and applies after right-sizing only to eligible EC2 compute. It creates a commitment and must be checked against utilization and term.
- **S3 Gateway Endpoint:** retains both NAT Gateways and their fixed hourly charges; it removes only 1,000 GB of S3-bound variable NAT processing. Endpoint policies should restrict bucket access.
- **CloudFront:** cache hits reduce origin requests and origin transfer, not viewer traffic. The model assumes 60% cache hits, zero compression by default, US viewers, HTTPS, 1 TB data-transfer and 10 million request monthly free allowances, and $0.0100 per 10,000 HTTPS requests. Compression is applied before the free data allowance. Personalized and mutation-heavy requests must not be cached; all numeric rates remain subject to audit.
- **S3 Standard-IA:** 2,000 GB is tiered only if objects meet the 128 KB minimum billable size and 30-day minimum storage duration. Retrieval and transition charges are included as workload assumptions.
- **RDS Reserved Instance:** the database remains db.m5.large Multi-AZ. The 25% one-year discount is illustrative, not a reservation quote; storage is not discounted. Multi-AZ failover and synchronous durability are preserved.

## Corrected financial summary

Using the current assignment assumptions in [PRICING_AUDIT.md](./PRICING_AUDIT.md) and the calculation engine in [costCalculator.js](../src/utils/costCalculator.js):

| Metric | Corrected estimate |
|---|---:|
| Baseline monthly | **$1,424.633** |
| All-six-optimizations monthly | **$923.1502** |
| Monthly savings | **$501.4828** |
| Annual baseline / optimized | **$17,095.596 / $11,077.8024** |
| Annual savings | **$6,017.7936** |
| Percentage savings | **35.20%** |
| Baseline cost / daily active user | **$0.0285** |
| Optimized cost / daily active user | **$0.0185** |
| Baseline cost / 10,000 API requests | **$0.9498** |
| Optimized cost / 10,000 API requests | **$0.6154** |

These are modeled attribution metrics, not AWS billing dimensions. Rates are not all independently verified; see the audit status table.
