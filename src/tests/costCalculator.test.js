import { describe, expect, it } from 'vitest';
import { baselineWorkload, optimizationDefaults } from '../data/baseline.js';
import { calculateFinOpsCosts, calculateViewerTransferGb, resetToBaseline } from '../utils/costCalculator.js';

const withToggle = (name) => ({ ...optimizationDefaults, [name]: true });

const numericValues = (value) => {
  if (typeof value === 'number') return [value];
  if (Array.isArray(value)) return value.flatMap(numericValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(numericValues);
  return [];
};

describe('cost calculator', () => {
  it('calculates the corrected baseline total', () => {
    const result = resetToBaseline();
    expect(result.baselineMonthlyCost).toBeCloseTo(1424.633, 10);
    expect(result.optimizedMonthlyCost).toBe(result.baselineMonthlyCost);
  });

  it.each([
    ['ec2RightSizing', 242.944],
    ['computeSavingsPlan', 97.1776],
    ['s3GatewayEndpoint', 45],
    ['cloudFrontCdn', 81.00],
    ['s3LifecycleTiering', 18.98],
    ['rdsReservedInstance', 64.97],
  ])('calculates standalone %s savings', (toggle, expectedSavings) => {
    const result = calculateFinOpsCosts({}, withToggle(toggle));
    expect(result.monthlyDollarSavings).toBeCloseTo(expectedSavings, 6);
  });

  it('compounds the EC2 right-size and Savings Plan discounts', () => {
    const rightSized = calculateFinOpsCosts({}, withToggle('ec2RightSizing'));
    const combined = calculateFinOpsCosts({}, { ec2RightSizing: true, computeSavingsPlan: true });
    expect(combined.optimizedMonthlyCost).toBeCloseTo(1133.1002, 10);
    expect(combined.optimizedMonthlyCost).toBeCloseTo(rightSized.optimizedMonthlyCost - 48.5888, 10);
    expect(combined.combinedOptimizations.computeSavingsPlan.incrementalMonthlySavings).toBeCloseTo(48.5888, 10);
  });

  it('keeps NAT fixed charges and removes only S3 variable processing', () => {
    const baseline = resetToBaseline();
    const optimized = calculateFinOpsCosts({}, withToggle('s3GatewayEndpoint'));
    const baselineNat = baseline.baseline.lines.filter(({ id }) => id.startsWith('nat-')).reduce((sum, item) => sum + item.monthlyCost, 0);
    const optimizedNat = optimized.optimized.lines.filter(({ id }) => id.startsWith('nat-')).reduce((sum, item) => sum + item.monthlyCost, 0);
    expect(baselineNat - optimizedNat).toBeCloseTo(45, 6);
    expect(optimized.optimized.lines.find(({ id }) => id === 'nat-hours').monthlyCost).toBeCloseTo(65.7, 6);
  });

  it('applies the 100 GB internet allowance and separates CloudFront viewer traffic', () => {
    const baseline = resetToBaseline();
    const egress = baseline.baseline.lines.find(({ id }) => id === 'internet-egress');
    expect(egress.quantity).toBe(1900);
    const cloudFront = calculateFinOpsCosts({}, withToggle('cloudFrontCdn'));
    expect(cloudFront.optimized.lines.find(({ id }) => id === 'cloudfront').quantity).toBe(1000);
    expect(cloudFront.optimized.lines.find(({ id }) => id === 'internet-egress').quantity).toBe(0);
    expect(cloudFront.optimized.lines.find(({ id }) => id === 'cloudfront-origin-requests').quantity).toBe(6_000_000);
    expect(cloudFront.monthlyDollarSavings).toBeCloseTo(81.00, 10);
    expect(cloudFront.optimized.lines.find(({ id }) => id === 'cloudfront-requests').monthlyCost).toBeCloseTo(5, 10);
  });

  it('preserves full precision internally and rounds only for presentation', () => {
    const result = resetToBaseline();
    expect(result.baseline.lines.find(({ id }) => id === 'ec2').monthlyCost).toBeCloseTo(485.888, 10);
    expect(result.baselineMonthlyCost).toBeCloseTo(1424.633, 10);
    expect(result.reconciliation).toBe(0);
  });

  it('handles CloudFront free allowance boundaries', () => {
    const result = calculateFinOpsCosts({ internetEgressTb: 1, monthlyCloudFrontViewerRequests: 10_000_000 }, withToggle('cloudFrontCdn'));
    expect(result.optimized.lines.find(({ id }) => id === 'cloudfront').quantity).toBe(0);
    expect(result.optimized.lines.find(({ id }) => id === 'cloudfront-requests').quantity).toBe(0);
  });

  it('applies compression before subtracting the CloudFront free allowance', () => {
    expect(calculateViewerTransferGb(2, 1000, {
      compressionRate: 0.25,
      freeDataTransferGb: 1000,
    })).toBe(500);
  });

  it('includes lifecycle storage, transition, and retrieval charges', () => {
    const result = calculateFinOpsCosts({}, withToggle('s3LifecycleTiering'));
    expect(result.optimized.lines.find(({ id }) => id === 's3-standard').quantity).toBe(3000);
    expect(result.optimized.lines.find(({ id }) => id === 's3-standard-ia').quantity).toBe(2000);
    expect(result.optimized.lines.find(({ id }) => id === 's3-transition').monthlyCost).toBeCloseTo(0.02, 6);
    expect(result.optimized.lines.find(({ id }) => id === 's3-retrieval').monthlyCost).toBeCloseTo(2, 6);
  });

  it('preserves four application instances and RDS Multi-AZ', () => {
    const result = calculateFinOpsCosts({}, { ec2RightSizing: true, rdsReservedInstance: true });
    expect(result.workload.applicationInstances).toBe(4);
    expect(result.workload.instancesPerAvailabilityZone).toBe(2);
    expect(result.workload.rdsMultiAz).toBe(true);
    expect(result.optimized.lines.find(({ id }) => id === 'rds-compute').quantity).toBe(730);
  });

  it('returns unavailable unit costs for zero denominators and sanitizes negative/non-numeric values', () => {
    const result = calculateFinOpsCosts({ dailyActiveUsers: 0, monthlyApiRequests: 0, natProcessingTb: -1, internetEgressTb: 'not-a-number' });
    expect(result.workload.natProcessingTb).toBe(0);
    expect(result.workload.internetEgressTb).toBe(baselineWorkload.internetEgressTb);
    expect(result.costPerDailyActiveUser.baseline).toBeNull();
    expect(result.costPerDailyActiveUser.optimized).toBeNull();
    expect(result.costPerTenThousandApiRequests.baseline).toBeNull();
    expect(result.costPerTenThousandApiRequests.optimized).toBeNull();
  });

  it('handles zero traffic and missing inputs without invalid metrics', () => {
    const result = calculateFinOpsCosts({
      dailyActiveUsers: 0,
      monthlyApiRequests: 0,
      monthlyCloudFrontViewerRequests: 0,
      natProcessingTb: 0,
      internetEgressTb: 0,
    });
    expect(result.costPerDailyActiveUser.baseline).toBeNull();
    expect(result.costPerTenThousandApiRequests.optimized).toBeNull();
    expect(numericValues(result).every(Number.isFinite)).toBe(true);
  });

  it('handles extreme values without NaN or Infinity', () => {
    const result = calculateFinOpsCosts({
      dailyActiveUsers: Number.MAX_SAFE_INTEGER,
      monthlyApiRequests: Number.MAX_SAFE_INTEGER,
      natProcessingTb: Number.MAX_SAFE_INTEGER,
      internetEgressTb: Number.MAX_SAFE_INTEGER,
      s3StorageGb: Number.MAX_SAFE_INTEGER,
    }, { cloudFrontCdn: true, s3GatewayEndpoint: true });
    expect(numericValues(result).every(Number.isFinite)).toBe(true);
  });

  it('allows legitimate negative savings when CloudFront adds request cost to zero traffic', () => {
    const result = calculateFinOpsCosts({ internetEgressTb: 0, monthlyCloudFrontViewerRequests: 15_000_000 }, withToggle('cloudFrontCdn'));
    expect(result.monthlyDollarSavings).toBeLessThan(0);
    expect(result.optimizedMonthlyCost).toBeGreaterThan(result.baselineMonthlyCost);
  });

  it('keeps all optimizations disabled by default and reset to baseline', () => {
    const defaultResult = calculateFinOpsCosts();
    const resetResult = resetToBaseline();
    expect(defaultResult.toggles).toEqual(optimizationDefaults);
    expect(defaultResult.optimizedMonthlyCost).toBe(defaultResult.baselineMonthlyCost);
    expect(resetResult.optimizedMonthlyCost).toBe(resetResult.baselineMonthlyCost);
  });

  it('reconciles baseline, optimized cost, and savings exactly', () => {
    const result = calculateFinOpsCosts({}, {
      ec2RightSizing: true,
      computeSavingsPlan: true,
      s3GatewayEndpoint: true,
      cloudFrontCdn: true,
      s3LifecycleTiering: true,
      rdsReservedInstance: true,
    });
    expect(result.reconciliation).toBe(0);
    expect(result.baselineMonthlyCost).toBeCloseTo(result.optimizedMonthlyCost + result.monthlyDollarSavings, 10);
    expect(result.annualDollarSavings).toBeCloseTo(result.monthlyDollarSavings * 12, 10);
  });

  it('matches the corrected all-enabled financial result', () => {
    const result = calculateFinOpsCosts({}, {
      ec2RightSizing: true,
      computeSavingsPlan: true,
      s3GatewayEndpoint: true,
      cloudFrontCdn: true,
      s3LifecycleTiering: true,
      rdsReservedInstance: true,
    });
    expect(result.baselineMonthlyCost).toBeCloseTo(1424.633, 10);
    expect(result.optimizedMonthlyCost).toBeCloseTo(923.1502, 10);
    expect(result.monthlyDollarSavings).toBeCloseTo(501.4828, 10);
    expect(result.annualDollarSavings).toBeCloseTo(6017.7936, 10);
    expect(result.percentageSavings).toBeCloseTo(35.20, 2);
  });
});
