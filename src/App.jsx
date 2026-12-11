import { useMemo, useState } from 'react'
import { Bar } from 'react-chartjs-2'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { baselineWorkload, optimizationDefaults } from './data/baseline.js'
import { pricing } from './data/pricing.js'
import { calculateFinOpsCosts } from './utils/costCalculator.js'
import './App.css'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const sections = [
  { id: 'overview', label: 'Overview', icon: '▦' },
  { id: 'workload', label: 'Workload configuration', icon: '◌' },
  { id: 'breakdown', label: 'Cost breakdown', icon: '▤' },
  { id: 'audit', label: 'Pricing audit', icon: '✓' },
  { id: 'architecture', label: 'Architecture', icon: '⌘' },
]

const workloadFields = [
  ['dailyActiveUsers', 'Daily active users', 'users'],
  ['monthlyApiRequests', 'Monthly API requests', 'requests'],
  ['monthlyCloudFrontViewerRequests', 'CloudFront viewer requests', 'requests'],
  ['natProcessingTb', 'NAT processing volume', 'TB / month'],
  ['s3BoundNatTrafficGb', 'S3-bound NAT traffic', 'GB / month'],
  ['internetEgressTb', 'Internet egress', 'TB / month'],
  ['s3StorageGb', 'S3 storage volume', 'GB'],
  ['s3PutRequests', 'S3 PUT requests', 'requests / month'],
  ['s3GetRequests', 'S3 GET requests', 'requests / month'],
  ['lifecycleTieredStorageGb', 'Lifecycle-tiered storage', 'GB'],
  ['lifecycleTransitionObjects', 'Lifecycle transition objects', 'objects / month'],
  ['standardIaRetrievalGb', 'Standard-IA retrieval', 'GB / month'],
]

const optimizations = [
  ['ec2RightSizing', 'EC2 right-sizing', 'Move t3.xlarge to t3.large; validate CPU credits first.'],
  ['computeSavingsPlan', 'Compute Savings Plan', 'Apply the modeled 20% eligible compute discount.'],
  ['s3GatewayEndpoint', 'S3 Gateway Endpoint', 'Remove modeled S3-bound traffic from NAT processing.'],
  ['cloudFrontCdn', 'CloudFront CDN', 'Route modeled viewer traffic through CloudFront.'],
  ['s3LifecycleTiering', 'S3 lifecycle tiering', 'Move eligible storage to Standard-IA with transition and retrieval costs.'],
  ['rdsReservedInstance', 'RDS Reserved Instance', 'Model a one-year, 25% illustrative compute discount.'],
]

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const formatCurrency = (value) => (value === null ? 'N/A' : currency.format(value))
const formatPercent = (value) => (value === null ? 'N/A' : `${value.toFixed(2)}%`)
const formatUnitCost = (value) => (value === null ? 'N/A' : `$${value.toFixed(4)}`)

function MetricCard({ label, value, detail, tone = '' }) {
  return <article className={`metric-card ${tone}`}><p className="eyebrow">{label}</p><strong>{value}</strong><span>{detail}</span></article>
}

function SectionHeading({ eyebrow, title, description }) {
  return <div className="section-heading"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{description && <p className="muted">{description}</p>}</div>
}

function App() {
  const [activeSection, setActiveSection] = useState('overview')
  const [workload, setWorkload] = useState({ ...baselineWorkload })
  const [toggles, setToggles] = useState({ ...optimizationDefaults })
  const result = useMemo(() => calculateFinOpsCosts(workload, toggles), [workload, toggles])
  const activeOptimizations = Object.values(result.toggles).filter(Boolean).length
  const savingsIsNegative = result.monthlyDollarSavings < 0

  const categoryNames = useMemo(() => Array.from(new Set([...Object.keys(result.baseline.categoryTotals), ...Object.keys(result.optimized.categoryTotals)])), [result])
  const chartData = useMemo(() => ({
    labels: categoryNames,
    datasets: [
      { label: 'Baseline', data: categoryNames.map((category) => result.baseline.categoryTotals[category] ?? 0), backgroundColor: '#CBD5E1', borderRadius: 4 },
      { label: 'Optimized', data: categoryNames.map((category) => result.optimized.categoryTotals[category] ?? 0), backgroundColor: '#059669', borderRadius: 4 },
    ],
  }), [categoryNames, result])
  const lineItems = useMemo(() => {
    const optimizedById = Object.fromEntries(result.optimized.lines.map((line) => [line.id, line]))
    return result.baseline.lines.map((line) => ({ baseline: line, optimized: optimizedById[line.id] })).filter(({ baseline, optimized }) => baseline.monthlyCost !== 0 || optimized?.monthlyCost !== 0).sort((a, b) => b.baseline.monthlyCost - a.baseline.monthlyCost)
  }, [result])

  const updateWorkload = (key, value) => setWorkload((current) => ({ ...current, [key]: value }))
  const resetModel = () => { setWorkload({ ...baselineWorkload }); setToggles({ ...optimizationDefaults }); setActiveSection('overview') }
  const navigate = (section) => { setActiveSection(section); document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">$</div><div><strong>CloudLedger</strong><span>FinOps optimizer</span></div></div>
        <nav aria-label="Primary navigation">{sections.map((section) => <button className={activeSection === section.id ? 'nav-item active' : 'nav-item'} key={section.id} type="button" aria-current={activeSection === section.id ? 'page' : undefined} onClick={() => navigate(section.id)}><span aria-hidden="true">{section.icon}</span>{section.label}</button>)}</nav>
        <div className="sidebar-note"><p className="eyebrow">Model status</p><strong>Assignment estimate</strong><span>All rates require independent AWS verification.</span></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div><p className="eyebrow">AD371 · Week 09</p><h1>FinOps Cost Optimizer</h1></div><div className="topbar-actions"><span className="region-badge">AWS · {result.workload.region}</span><span className="status-badge"><i /> Pricing estimates</span><button className="button secondary" type="button" onClick={resetModel}>Reset model</button></div></header>
        <div className="content-wrap">
          <section id="overview" className="page-section overview-section">
            <SectionHeading eyebrow="Executive overview" title="Make every cloud dollar visible" description="Compare your current AWS footprint with the selected optimization plan. Values are modeled monthly estimates, not an invoice." />
            <div className="metric-grid primary-metrics"><MetricCard label="Baseline monthly cost" value={formatCurrency(result.baselineMonthlyCost)} detail="Current workload model" /><MetricCard label="Optimized monthly cost" value={formatCurrency(result.optimizedMonthlyCost)} detail={`${activeOptimizations} of 6 optimizations active`} tone="accent" /><MetricCard label={savingsIsNegative ? 'Monthly increase' : 'Monthly savings'} value={formatCurrency(Math.abs(result.monthlyDollarSavings))} detail={savingsIsNegative ? 'Selected plan costs more' : 'Modeled recurring reduction'} tone={savingsIsNegative ? 'negative' : 'accent'} /><MetricCard label="Savings rate" value={formatPercent(result.percentageSavings)} detail="Relative to baseline" tone={savingsIsNegative ? 'negative' : ''} /></div>
            <div className="overview-grid"><article className="card annual-card"><div><p className="eyebrow">Annualized view</p><h3>{formatCurrency(result.annualDollarSavings)}</h3><p className="muted">Estimated annual savings at this workload.</p></div><div className="annual-bar"><span style={{ width: `${Math.max(0, Math.min(100, result.percentageSavings ?? 0))}%` }} /></div><div className="annual-footer"><span>Baseline {formatCurrency(result.baseline.annualCost)}</span><span>Optimized {formatCurrency(result.optimized.annualCost)}</span></div></article><article className="card safeguard-card"><div className="card-title-row"><div><p className="eyebrow">Availability safeguards</p><h3>Resilience stays on</h3></div><span className="check-mark">✓</span></div><ul className="safeguard-list"><li><b>✓</b> {result.workload.applicationInstances} application instances across {result.workload.availabilityZones} AZs</li><li><b>✓</b> {result.workload.natGatewayCount} zonal NAT Gateways retained</li><li><b>✓</b> RDS PostgreSQL Multi-AZ preserved</li></ul></article></div>
            <article className="card unit-card"><div className="card-title-row"><div><p className="eyebrow">Unit economics</p><h3>Efficiency at the current scale</h3></div><span className="muted">Same workload inputs in both scenarios</span></div><div className="unit-grid"><div><span>Cost / daily active user</span><strong>{formatUnitCost(result.costPerDailyActiveUser.baseline)}</strong><em>baseline</em><strong className="optimized-value">{formatUnitCost(result.costPerDailyActiveUser.optimized)}</strong><em>optimized</em></div><div><span>Cost / 10,000 API requests</span><strong>{formatUnitCost(result.costPerTenThousandApiRequests.baseline)}</strong><em>baseline</em><strong className="optimized-value">{formatUnitCost(result.costPerTenThousandApiRequests.optimized)}</strong><em>optimized</em></div></div></article>
          </section>

          <section id="workload" className="page-section"><SectionHeading eyebrow="Workload configuration" title="Tune the scenario" description="Change workload assumptions to see the cost model update immediately. Negative, missing, and non-numeric inputs are sanitized by the calculation engine." /><div className="configuration-layout"><article className="card input-card"><div className="card-title-row"><h3>Workload inputs</h3><span className="region-badge">1 TB = 1,000 GB</span></div><div className="input-grid">{workloadFields.map(([key, label, unit]) => { const inputId = `workload-${key}`; return <label className="field" htmlFor={inputId} key={key}><span>{label}<small>{unit}</small></span><input id={inputId} name={key} type="number" min="0" step="any" value={workload[key]} onChange={(event) => updateWorkload(key, event.target.value)} /></label> })}</div></article><article className="card optimization-card"><div className="card-title-row"><div><h3>Optimization plan</h3><p className="muted">Toggle changes to model their combined effect.</p></div><span className="count-badge">{activeOptimizations}/6</span></div><div className="optimization-list">{optimizations.map(([key, label, description]) => { const toggleId = `optimization-${key}`; return <label className="optimization-row" htmlFor={toggleId} key={key}><span className="toggle-copy"><strong>{label}</strong><small>{description}</small></span><input id={toggleId} name={key} type="checkbox" checked={result.toggles[key]} onChange={(event) => setToggles((current) => ({ ...current, [key]: event.target.checked }))} /><span className="switch" aria-hidden="true" /></label> })}</div></article></div></section>

          <section id="breakdown" className="page-section"><SectionHeading eyebrow="Cost breakdown" title="See where the model spends" description="Categories and line items are returned directly from the calculation engine. No pricing formulas are duplicated in the interface." /><div className="breakdown-grid"><article className="card chart-card"><div className="card-title-row"><h3>Baseline vs optimized</h3><span className="muted">Monthly USD</span></div><div className="chart-wrap"><Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 18 } } }, scales: { y: { beginAtZero: true, grid: { color: '#E2E8F0' }, ticks: { callback: (value) => `$${value}` } }, x: { grid: { display: false } } } }} /></div></article><article className="card driver-card"><p className="eyebrow">Top cost drivers</p><h3>Where to look first</h3>{lineItems.slice(0, 5).map(({ baseline: line }) => <div className="driver-row" key={line.id}><span>{line.description}</span><strong>{formatCurrency(line.monthlyCost)}</strong></div>)}</article></div><article className="card table-card"><div className="card-title-row"><h3>Line-item comparison</h3><span className="muted">Full precision retained internally</span></div><div className="table-scroll"><table><thead><tr><th>Line item</th><th>Category</th><th>Baseline</th><th>Optimized</th><th>Change</th></tr></thead><tbody>{lineItems.map(({ baseline: base, optimized: optimizedLine }) => { const optimizedCost = optimizedLine?.monthlyCost ?? 0; const change = optimizedCost - base.monthlyCost; return <tr key={base.id}><td><strong>{base.description}</strong><small>{base.notes}</small></td><td>{base.category}</td><td>{formatCurrency(base.monthlyCost)}</td><td>{formatCurrency(optimizedCost)}</td><td className={change < 0 ? 'positive-change' : change > 0 ? 'negative-change' : ''}>{change === 0 ? '—' : `${change > 0 ? '+' : ''}${formatCurrency(change)}`}</td></tr> })}</tbody></table></div></article></section>

          <section id="audit" className="page-section"><SectionHeading eyebrow="Pricing audit" title="Know what is modeled" description="The model combines official AWS billing rules, third-party regional corroboration, illustrative discounts, and assignment workload assumptions. It is not an invoice or a verified AWS Pricing Calculator quote." /><article className="card audit-card"><div className="audit-banner"><span className="status-badge"><i /> {pricing.sourceStatus}</span><p>Research date: {pricing.auditDate}. Evidence is tracked per pricing family; unsupported regional numbers remain pending.</p></div><div className="audit-grid"><div><p className="eyebrow">Latest estimate</p><h3>{formatCurrency(result.baselineMonthlyCost)} → {formatCurrency(result.optimizedMonthlyCost)}</h3><p className="muted">Original AI estimate: $1,403.88 baseline / $920.27 optimized. Historical intermediate model: $1,445.073 / $938.4802. Latest correction uses the third-party-corroborated RDS Multi-AZ compute estimate of $0.356/hour.</p></div><div><p className="eyebrow">Evidence categories</p><ul className="audit-list"><li>{pricing.evidence.officialPublished}</li><li>{pricing.evidence.thirdPartyCorroborated}</li><li>{pricing.evidence.illustrative}</li><li>{pricing.evidence.pending}</li></ul></div></div><div className="audit-sources"><p className="eyebrow">Reviewed sources</p>{pricing.sources.map((source) => <a href={source.url} key={source.url} target="_blank" rel="noreferrer">{source.label}<small>{source.status}</small></a>)}</div><div className="audit-corrections"><span><b>RDS</b> $0.356/hour estimate; Multi-AZ storage remains $0.23/GB-month.</span><span><b>CloudFront</b> $0.0100 per 10,000 HTTPS requests; viewer transfer remains separate from cache-hit origin traffic.</span><span><b>Commitments</b> Compute Savings Plan 20% and RDS RI 25% remain illustrative simulations.</span></div></article></section>

          <section id="architecture" className="page-section"><SectionHeading eyebrow="Architecture" title="High availability remains the guardrail" description="Optimization changes cost paths while preserving the four-instance application tier and Multi-AZ database design." /><article className="card architecture-card"><div className="architecture-flow"><div className="arch-node primary-node"><b>Users</b><span>{number.format(result.workload.dailyActiveUsers)} DAU</span></div><div className="arch-line" /><div className="arch-node"><b>ALB</b><span>{result.workload.availabilityZones} AZs</span></div><div className="arch-line" /><div className="arch-node app-node"><b>EC2 application tier</b><span>{result.workload.instancesPerAvailabilityZone} × per AZ</span></div><div className="arch-line" /><div className="arch-node"><b>RDS PostgreSQL</b><span>{result.workload.rdsInstanceType} · Multi-AZ</span></div></div><div className="architecture-notes"><div><b>Network controls</b><span>Two AZ-local NAT Gateways, cross-AZ traffic tracked separately, and S3 Gateway Endpoint available as a toggle.</span></div><div><b>Edge path</b><span>CloudFront routes modeled internet egress; personalized and mutation-heavy requests must remain uncached.</span></div><div><b>Storage path</b><span>S3 Standard is the baseline; lifecycle tiering introduces Standard-IA transition and retrieval charges.</span></div></div></article></section>
        </div>
      </main>
    </div>
  )
}

export default App
