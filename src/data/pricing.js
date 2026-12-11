/**
 * Assignment pricing model. Evidence status is tracked per rate because the
 * audit intentionally mixes AWS-published rules, corroborated estimates, and
 * illustrative simulations.
 */
export const pricing = Object.freeze({
  hoursPerMonth: 730,
  gbPerTb: 1000,
  sourceStatus: 'mixed-evidence',
  auditDate: '2026-12-11',
  evidence: Object.freeze({
    officialPublished: 'AWS published pricing or service rules reviewed; regional numeric values may still require a quote.',
    officialExamples: 'AWS examples support billing behavior and pricing structure, not necessarily this exact workload.',
    thirdPartyCorroborated: 'Regional estimate corroborated by independent pricing databases; not directly retrieved from the AWS pricing page.',
    pending: 'Numeric rate remains pending independent us-east-1 confirmation.',
    illustrative: 'Simulation assumption for scenario analysis, not a quote or contract.',
    workload: 'Assignment workload assumption, not a provider price.',
  }),
  rateEvidence: Object.freeze({
    ec2: 'third-party-corroborated',
    ebs: 'official-published-structure-rate-pending',
    publicIpv4: 'official-published-structure-rate-pending',
    alb: 'official-published-structure-rate-pending',
    natGateway: 'official-published-structure-rate-pending',
    rdsCompute: 'third-party-corroborated-regional-estimate',
    rdsStorage: 'pending-independent-confirmation',
    transfer: 'official-published-structure-rate-pending',
    s3: 'official-examples-rate-pending',
    cloudFront: 'official-examples-rate-pending',
    savingsPlan: 'illustrative-simulation',
    rdsReservation: 'illustrative-simulation',
  }),
  sources: Object.freeze([
    Object.freeze({ label: 'AWS RDS PostgreSQL pricing', url: 'https://aws.amazon.com/rds/postgresql/pricing/', status: 'official rules reviewed; numeric rate not directly retrieved' }),
    Object.freeze({ label: 'RDS rate corroboration: BeamReach', url: 'https://beamreach.ai/docs/aws-usage-types/rds/multi-azusage-instance-type.html', status: 'third-party corroboration' }),
    Object.freeze({ label: 'RDS rate corroboration: Finitizer', url: 'https://tools.finitizer.com/rds-cost-calculator', status: 'third-party corroboration' }),
    Object.freeze({ label: 'AWS CloudFront pricing', url: 'https://aws.amazon.com/cloudfront/pricing/', status: 'official source; numeric model rate pending confirmation' }),
    Object.freeze({ label: 'AWS CloudFront FAQs', url: 'https://aws.amazon.com/cloudfront/faqs/', status: 'official allowance and behavior source' }),
  ]),
  rates: Object.freeze({
    ec2: Object.freeze({
      t3xlargeHourly: 0.1664,
      t3largeHourly: 0.0832,
      savingsPlanDiscount: 0.20,
    }),
    ebs: Object.freeze({ gp3PerGbMonth: 0.08 }),
    publicIpv4: Object.freeze({ perAddressHour: 0.005 }),
    alb: Object.freeze({
      hourly: 0.0225,
      lcuHourly: 0.008,
    }),
    natGateway: Object.freeze({
      hourly: 0.045,
      processingPerGb: 0.045,
    }),
    rds: Object.freeze({
      // Third-party-corroborated us-east-1 estimate; do not multiply this by two.
      dbM5LargeMultiAzHourly: 0.356,
      reservedInstanceDiscount: 0.25,
      multiAzStoragePerGbMonth: 0.23,
    }),
    transfer: Object.freeze({
      crossAzPerGb: 0.01,
      internetEgressPerGb: 0.09,
      monthlyFreeInternetGb: 100,
    }),
    s3: Object.freeze({
      standardStoragePerGbMonth: 0.023,
      standardIaStoragePerGbMonth: 0.0125,
      putPerThousand: 0.005,
      getPerThousand: 0.0004,
      lifecycleTransitionPerThousand: 0.01,
      standardIaRetrievalPerGb: 0.01,
    }),
    cloudFront: Object.freeze({
      usHttpsPerTenThousandRequests: 0.0100,
      usDataTransferPerGb: 0.085,
      freeDataTransferGb: 1000,
      freeHttpsRequests: 10_000_000,
      cacheHitRate: 0.60,
      compressionRate: 0,
    }),
  }),
});
