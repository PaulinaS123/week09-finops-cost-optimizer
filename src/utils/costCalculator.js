import { baselineWorkload, optimizationDefaults } from '../data/baseline.js';
import { pricing } from '../data/pricing.js';

const optimizationOrder = [
  'ec2RightSizing',
  'computeSavingsPlan',
  's3GatewayEndpoint',
  'cloudFrontCdn',
  's3LifecycleTiering',
  'rdsReservedInstance',
];

const roundCurrency = (value) => Math.round(value * 100) / 100;

const safeNumber = (value, fallback) => {
  if (value === null || value === undefined || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(Math.max(0, number), Number.MAX_SAFE_INTEGER) : fallback;
};

const normalizeWorkload = (overrides = {}) => Object.fromEntries(
  Object.entries(baselineWorkload).map(([key, defaultValue]) => [
    key,
    typeof defaultValue === 'number' ? safeNumber(overrides[key], defaultValue) : (overrides[key] ?? defaultValue),
  ]),
);

const normalizeToggles = (toggles = {}) => Object.fromEntries(
  Object.keys(optimizationDefaults).map((key) => [key, toggles[key] === true]),
);

const line = (id, category, description, quantity, unitPrice, formula, notes = '') => ({
  id,
  category,
  description,
  quantity,
  unitPrice,
  formula,
  notes,
  monthlyCost: quantity * unitPrice,
});

const unitCost = (cost, denominator) => (
  denominator > 0 && Number.isFinite(cost) && Number.isFinite(denominator)
    ? cost / denominator
    : null
);

const sumLines = (lines) => lines.reduce((total, item) => total + item.monthlyCost, 0);

const categoryTotals = (lines) => lines.reduce((totals, item) => {
  totals[item.category] = (totals[item.category] ?? 0) + item.monthlyCost;
  return totals;
}, {});

export const calculateViewerTransferGb = (internetEgressTb, gbPerTb, cloudFrontRates) => Math.max(
  0,
  internetEgressTb * gbPerTb * (1 - cloudFrontRates.compressionRate)
    - cloudFrontRates.freeDataTransferGb,
);

const calculateScenarioLines = (workload, toggles) => {
  const { rates } = pricing;
  const ec2Hourly = toggles.ec2RightSizing ? rates.ec2.t3largeHourly : rates.ec2.t3xlargeHourly;
  const ec2Discount = toggles.computeSavingsPlan ? rates.ec2.savingsPlanDiscount : 0;
  const tieredGb = toggles.s3LifecycleTiering
    ? Math.min(workload.lifecycleTieredStorageGb, workload.s3StorageGb)
    : 0;
  const standardGb = workload.s3StorageGb - tieredGb;
  const natProcessingGb = toggles.s3GatewayEndpoint
    ? Math.max(0, workload.natProcessingTb * pricing.gbPerTb - workload.s3BoundNatTrafficGb)
    : workload.natProcessingTb * pricing.gbPerTb;
  const billableInternetGb = Math.max(
    0,
    workload.internetEgressTb * pricing.gbPerTb - rates.transfer.monthlyFreeInternetGb,
  );
  const cloudFrontViewerGb = toggles.cloudFrontCdn
    ? calculateViewerTransferGb(workload.internetEgressTb, pricing.gbPerTb, rates.cloudFront)
    : 0;
  const cloudFrontOriginRequests = toggles.cloudFrontCdn
    ? workload.monthlyCloudFrontViewerRequests * (1 - rates.cloudFront.cacheHitRate)
    : 0;

  const lines = [
    line('ec2', 'Compute', `EC2 ${toggles.ec2RightSizing ? 't3.large' : 't3.xlarge'} compute`, workload.applicationInstances * workload.operatingHours, ec2Hourly * (1 - ec2Discount), `${workload.applicationInstances} × ${workload.operatingHours} × hourly rate × (1 - ${ec2Discount})`, 'Savings Plan applies only to eligible EC2 compute.'),
    line('ebs', 'Storage', 'EBS gp3 boot volumes', workload.applicationInstances * workload.ebsVolumeGbPerInstance, rates.ebs.gp3PerGbMonth, `${workload.applicationInstances} × ${workload.ebsVolumeGbPerInstance} GB × gp3 rate`),
    line('ipv4', 'Networking', 'Public IPv4: 2 NAT + assumed 2 ALB addresses', (workload.natGatewayCount + 2) * workload.operatingHours, rates.publicIpv4.perAddressHour, `(${workload.natGatewayCount} + 2) × ${workload.operatingHours} × IPv4 hourly rate`, 'Private EC2 instances have no public IPv4 addresses.'),
    line('alb-hours', 'Load balancing', 'Application Load Balancer hours', workload.albCount * workload.operatingHours, rates.alb.hourly, `${workload.albCount} × ${workload.operatingHours} × ALB hourly rate`),
    line('alb-lcu', 'Load balancing', 'Application Load Balancer LCUs', workload.albCount * workload.operatingHours * workload.averageAlbLcus, rates.alb.lcuHourly, `${workload.albCount} × ${workload.operatingHours} × ${workload.averageAlbLcus} LCU × LCU rate`),
    line('rds-compute', 'Database', 'RDS PostgreSQL db.m5.large Multi-AZ compute', workload.operatingHours, rates.rds.dbM5LargeMultiAzHourly * (toggles.rdsReservedInstance ? 1 - rates.rds.reservedInstanceDiscount : 1), `${workload.operatingHours} × direct Multi-AZ rate × reservation factor`, 'Multi-AZ is preserved; the direct regional rate already represents the deployment.'),
    line('rds-storage', 'Database', 'RDS gp3 Multi-AZ storage', workload.rdsStorageGb, rates.rds.multiAzStoragePerGbMonth, `${workload.rdsStorageGb} GB × direct Multi-AZ storage rate`, 'Reserved Instance discount is not applied to storage.'),
    line('nat-hours', 'Networking', 'NAT Gateway hourly', workload.natGatewayCount * workload.operatingHours, rates.natGateway.hourly, `${workload.natGatewayCount} × ${workload.operatingHours} × NAT hourly rate`, 'Two zonal gateways are retained for AZ-local high availability.'),
    line('nat-processing', 'Networking', 'NAT Gateway data processing', natProcessingGb, rates.natGateway.processingPerGb, `${natProcessingGb} GB × NAT processing rate`, toggles.s3GatewayEndpoint ? 'S3 Gateway Endpoint removes only the assumed S3-bound 1,000 GB.' : ''),
    line('cross-az', 'Networking', 'Cross-AZ data transfer', workload.crossAzTransferGb, rates.transfer.crossAzPerGb, `${workload.crossAzTransferGb} GB × cross-AZ rate`),
    line('internet-egress', 'Networking', toggles.cloudFrontCdn ? 'Residual direct internet egress' : 'Internet egress after 100 GB allowance', toggles.cloudFrontCdn ? 0 : billableInternetGb, rates.transfer.internetEgressPerGb, toggles.cloudFrontCdn ? '0 GB modeled as direct origin internet egress when CloudFront is enabled' : `max(0, ${workload.internetEgressTb * pricing.gbPerTb} - ${rates.transfer.monthlyFreeInternetGb}) × egress rate`, 'The 100 GB monthly allowance is assumed unused elsewhere in the account.'),
    line('cloudfront', 'CDN', 'CloudFront US HTTPS viewer transfer', cloudFrontViewerGb, rates.cloudFront.usDataTransferPerGb, toggles.cloudFrontCdn ? `${cloudFrontViewerGb} billable viewer GB × CloudFront data rate` : 'disabled', 'Cache hits reduce origin requests/transfer, not viewer traffic. Compression is 0% by default.'),
    line('cloudfront-requests', 'CDN', 'CloudFront HTTPS requests after allowance', toggles.cloudFrontCdn ? Math.max(0, workload.monthlyCloudFrontViewerRequests - rates.cloudFront.freeHttpsRequests) / 10_000 : 0, rates.cloudFront.usHttpsPerTenThousandRequests, toggles.cloudFrontCdn ? `max(0, ${workload.monthlyCloudFrontViewerRequests} - ${rates.cloudFront.freeHttpsRequests}) / 10,000 × request rate` : 'disabled', 'US viewers and HTTPS are assumed; viewer volume is an explicit assignment input.'),
    line('cloudfront-origin-requests', 'CDN', 'CloudFront modeled origin requests after cache hits', cloudFrontOriginRequests, 0, toggles.cloudFrontCdn ? `${workload.monthlyCloudFrontViewerRequests} × (1 - ${rates.cloudFront.cacheHitRate})` : 'disabled', 'Informational workload line; origin request price is not modeled separately.'),
    line('s3-standard', 'Object storage', 'S3 Standard storage', standardGb, rates.s3.standardStoragePerGbMonth, `${standardGb} GB × S3 Standard rate`),
    line('s3-standard-ia', 'Object storage', 'S3 Standard-IA storage', tieredGb, rates.s3.standardIaStoragePerGbMonth, `${tieredGb} GB × S3 Standard-IA rate`, 'Minimum 128 KB object size and 30-day minimum duration must be respected.'),
    line('s3-put', 'Object storage', 'S3 PUT requests', workload.s3PutRequests / 1000, rates.s3.putPerThousand, `${workload.s3PutRequests} / 1,000 × PUT rate`),
    line('s3-get', 'Object storage', 'S3 GET requests', workload.s3GetRequests / 1000, rates.s3.getPerThousand, `${workload.s3GetRequests} / 1,000 × GET rate`),
    line('s3-transition', 'Object storage', 'S3 lifecycle transition requests', toggles.s3LifecycleTiering ? workload.lifecycleTransitionObjects / 1000 : 0, rates.s3.lifecycleTransitionPerThousand, toggles.s3LifecycleTiering ? `${workload.lifecycleTransitionObjects} / 1,000 × transition rate` : 'disabled'),
    line('s3-retrieval', 'Object storage', 'S3 Standard-IA retrieval', toggles.s3LifecycleTiering ? workload.standardIaRetrievalGb : 0, rates.s3.standardIaRetrievalPerGb, toggles.s3LifecycleTiering ? `${workload.standardIaRetrievalGb} GB × retrieval rate` : 'disabled'),
  ];

  return lines;
};

const calculateScenario = (workload, toggles) => {
  const lines = calculateScenarioLines(workload, toggles);
  const monthlyCost = sumLines(lines);
  return {
    monthlyCost,
    annualCost: monthlyCost * 12,
    lines,
    categoryTotals: categoryTotals(lines),
  };
};

export const calculateFinOpsCosts = (workloadOverrides = {}, toggleOverrides = {}) => {
  const workload = normalizeWorkload(workloadOverrides);
  const toggles = normalizeToggles(toggleOverrides);
  const baseline = calculateScenario(workload, optimizationDefaults);
  const optimized = calculateScenario(workload, toggles);
  const savings = baseline.monthlyCost - optimized.monthlyCost;
  const standaloneOptimizations = Object.fromEntries(optimizationOrder.map((key) => {
    const scenario = calculateScenario(workload, { ...optimizationDefaults, [key]: true });
    return [key, {
      monthlySavings: baseline.monthlyCost - scenario.monthlyCost,
      annualSavings: (baseline.monthlyCost - scenario.monthlyCost) * 12,
      optimizedMonthlyCost: scenario.monthlyCost,
    }];
  }));
  const combinedSavings = optimizationOrder.reduce((results, key, index) => {
    const before = calculateScenario(workload, Object.fromEntries(optimizationOrder.slice(0, index).map((name) => [name, true]))).monthlyCost;
    const after = calculateScenario(workload, Object.fromEntries(optimizationOrder.slice(0, index + 1).map((name) => [name, true]))).monthlyCost;
    results[key] = {
      incrementalMonthlySavings: before - after,
      incrementalAnnualSavings: (before - after) * 12,
    };
    return results;
  }, {});

  return {
    workload,
    toggles,
    baselineMonthlyCost: baseline.monthlyCost,
    optimizedMonthlyCost: optimized.monthlyCost,
    monthlyDollarSavings: savings,
    annualDollarSavings: savings * 12,
    percentageSavings: baseline.monthlyCost > 0 ? (savings / baseline.monthlyCost) * 100 : null,
    costPerDailyActiveUser: {
      baseline: unitCost(baseline.monthlyCost, workload.dailyActiveUsers),
      optimized: unitCost(optimized.monthlyCost, workload.dailyActiveUsers),
    },
    costPerTenThousandApiRequests: {
      baseline: unitCost(baseline.monthlyCost, workload.monthlyApiRequests / 10_000),
      optimized: unitCost(optimized.monthlyCost, workload.monthlyApiRequests / 10_000),
    },
    baseline: {
      monthlyCost: baseline.monthlyCost,
      annualCost: baseline.annualCost,
      lines: baseline.lines,
      categoryTotals: baseline.categoryTotals,
    },
    optimized: {
      monthlyCost: optimized.monthlyCost,
      annualCost: optimized.annualCost,
      lines: optimized.lines,
      categoryTotals: optimized.categoryTotals,
    },
    standaloneOptimizations,
    combinedOptimizations: combinedSavings,
    reconciliation: baseline.monthlyCost - (optimized.monthlyCost + savings),
    roundCurrency,
  };
};

export const resetToBaseline = (workloadOverrides = {}) => calculateFinOpsCosts(workloadOverrides, optimizationDefaults);
