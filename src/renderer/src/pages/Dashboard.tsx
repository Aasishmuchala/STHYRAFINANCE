import { useQuery } from '@tanstack/react-query'
import { Col, Row, Skeleton, Card, Progress, Table, Tag, Alert, Space } from 'antd'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  FileTextOutlined,
  TeamOutlined,
  RiseOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts'
import type { ColumnsType } from 'antd/es/table'
import { Transaction } from '../../../shared/types'
import dayjs from 'dayjs'

const CORPORATE_COLORS = ['#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0891b2', '#db2777']

interface KpiProps {
  label: string
  value: string
  delta?: string
  positive?: boolean
  accent: string
  icon: React.ReactNode
  loading?: boolean
}

function KpiCard({ label, value, delta, positive, accent, icon, loading }: KpiProps) {
  return (
    <div className="kpi-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="kpi-label">{label}</div>
          {loading ? (
            <Skeleton.Input active size="large" style={{ width: 120, marginBottom: 6 }} />
          ) : (
            <div className="kpi-value">{value}</div>
          )}
          {delta && (
            <div className={`kpi-delta ${positive ? 'positive' : 'negative'}`}>
              {positive ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              {delta}
            </div>
          )}
        </div>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: `${accent}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            color: accent,
            flexShrink: 0
          }}
        >
          {icon}
        </div>
      </div>
      <div className="kpi-accent-bar" style={{ background: accent, marginTop: 16 }} />
    </div>
  )
}

const CustomTooltip = ({ active, payload, label, currency }: any) => {
  if (!active || !payload?.length) return null
  const fmt = (n: number) =>
    n.toLocaleString(undefined, { style: 'currency', currency: currency || 'INR', minimumFractionDigits: 0 })
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 14px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
      <div style={{ fontWeight: 600, color: '#0f1629', marginBottom: 6, fontSize: 13 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ fontSize: 12, color: p.color, marginBottom: 2 }}>
          {p.name}: <b>{fmt(p.value)}</b>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard(): JSX.Element {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => window.electronAPI.getDashboardStats()
  })

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => window.electronAPI.getSettings()
  })

  const { data: recentTransactions = [] } = useQuery({
    queryKey: ['transactions', 'recent'],
    queryFn: () => window.electronAPI.getTransactions({ limit: 6 })
  })

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => window.electronAPI.getInvoices()
  })

  const currentMonth = dayjs().format('YYYY-MM')
  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets', currentMonth],
    queryFn: () => window.electronAPI.getBudgets(currentMonth)
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => window.electronAPI.getCategories()
  })

  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) =>
    n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 0 })

  const displayMonth = dayjs().format('MMMM YYYY')
  const net = (stats?.totalIncomeThisMonth ?? 0) - (stats?.totalExpensesThisMonth ?? 0)

  // Overdue invoices
  const overdueInvoices = invoices.filter((inv) => inv.status === 'overdue')

  // Already fetched sorted DESC and limited to 6 from the DB
  const recent = recentTransactions

  // Budget utilization: merge budgets with category spend data
  const budgetRows = budgets.map((b) => {
    const spent = stats?.categoryBreakdown?.find((c) => c.categoryId === b.categoryId)?.total ?? 0
    const cat = categories.find((c) => c.id === b.categoryId)
    return { ...b, spent, color: cat?.color ?? '#2563eb', pct: Math.min(100, Math.round((spent / b.amount) * 100)) }
  })

  const recentCols: ColumnsType<Transaction> = [
    {
      title: 'Date',
      dataIndex: 'date',
      width: 100,
      render: (v: string) => <span style={{ fontSize: 12, color: '#6b7280' }}>{dayjs(v).format('DD MMM')}</span>
    },
    {
      title: 'Description',
      dataIndex: 'description',
      ellipsis: true,
      render: (v: string) => <span style={{ fontSize: 13, fontWeight: 500 }}>{v}</span>
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      width: 110,
      align: 'right',
      render: (v: number, row: Transaction) => (
        <span style={{ fontWeight: 600, fontSize: 13, color: row.type === 'income' ? '#16a34a' : '#dc2626' }}>
          {row.type === 'income' ? '+' : '−'}{fmt(v)}
        </span>
      )
    }
  ]

  return (
    <div className="page-content">
      {/* Overdue alert */}
      {overdueInvoices.length > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<ExclamationCircleOutlined />}
          message={`${overdueInvoices.length} overdue invoice${overdueInvoices.length > 1 ? 's' : ''} — ${overdueInvoices.map((i) => i.invoiceNumber).join(', ')}`}
          style={{ marginBottom: 16, borderRadius: 8 }}
          closable
        />
      )}

      {/* KPI row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard label={`Expenses · ${displayMonth}`} value={fmt(stats?.totalExpensesThisMonth ?? 0)} accent="#dc2626" icon={<ArrowDownOutlined />} loading={isLoading} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard label={`Income · ${displayMonth}`} value={fmt(stats?.totalIncomeThisMonth ?? 0)} accent="#16a34a" icon={<ArrowUpOutlined />} loading={isLoading} positive />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard label="Outstanding Invoices" value={fmt(stats?.outstandingInvoices ?? 0)} accent="#d97706" icon={<FileTextOutlined />} loading={isLoading} />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <KpiCard label={`Salary Paid · ${displayMonth}`} value={fmt(stats?.salaryPaidThisMonth ?? 0)} accent="#2563eb" icon={<TeamOutlined />} loading={isLoading} />
        </Col>
      </Row>

      {/* Net summary banner */}
      {stats && (
        <div className="net-banner">
          <RiseOutlined style={{ color: '#60a5fa', fontSize: 18 }} />
          <span className="net-label">Net this month:</span>
          <span className="net-value" style={{ color: net >= 0 ? '#4ade80' : '#f87171' }}>
            {fmt(net)}
          </span>
          <span style={{ color: '#334155', marginLeft: 'auto', fontSize: 12 }}>
            Updated {dayjs().format('HH:mm')}
          </span>
        </div>
      )}

      {/* Charts row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} xl={15}>
          <Card
            className="chart-card"
            title="Monthly Income vs Expenses"
            extra={<span style={{ fontSize: 12, color: '#6b7280' }}>Last 12 months</span>}
          >
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={[...(stats?.monthlySummary ?? [])].reverse()}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <RTooltip content={<CustomTooltip currency={currency} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#16a34a" fill="url(#incGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#dc2626" fill="url(#expGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card
            className="chart-card"
            title="Spending by Category"
            extra={<span style={{ fontSize: 12, color: '#6b7280' }}>This month</span>}
            style={{ height: '100%' }}
          >
            {stats?.categoryBreakdown?.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={stats.categoryBreakdown}
                    dataKey="total"
                    nameKey="categoryName"
                    cx="50%"
                    cy="46%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {stats.categoryBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color || CORPORATE_COLORS[idx % CORPORATE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RTooltip formatter={(v: number) => fmt(v)} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', fontSize: 13 }}>
                No expense data for this month
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Bottom row: recent transactions + budget progress */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card
            className="chart-card"
            title="Recent Transactions"
            extra={<a href="#/expenses" style={{ fontSize: 12, color: '#2563eb' }}>View all →</a>}
          >
            {recent.length ? (
              <Table
                rowKey="id"
                dataSource={recent}
                columns={recentCols}
                pagination={false}
                size="small"
                showHeader={false}
                style={{ marginTop: -8 }}
              />
            ) : (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                No transactions yet
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={10}>
          <Card
            className="chart-card"
            title="Budget Utilization"
            extra={<span style={{ fontSize: 12, color: '#6b7280' }}>{displayMonth}</span>}
            style={{ height: '100%' }}
          >
            {budgetRows.length ? (
              <Space direction="vertical" style={{ width: '100%' }} size={14}>
                {budgetRows.map((b) => (
                  <div key={b.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>{b.categoryName}</span>
                      <span style={{ fontSize: 12, color: b.pct >= 90 ? '#dc2626' : '#6b7280' }}>
                        {fmt(b.spent)} / {fmt(b.amount)}
                        {b.pct >= 100 && <Tag color="red" style={{ marginLeft: 6, fontSize: 10, padding: '0 4px' }}>OVER</Tag>}
                      </span>
                    </div>
                    <Progress
                      percent={b.pct}
                      strokeColor={b.pct >= 100 ? '#dc2626' : b.pct >= 80 ? '#d97706' : b.color}
                      showInfo={false}
                      size="small"
                    />
                  </div>
                ))}
              </Space>
            ) : (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                No budgets set — add them in Categories & Budgets
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}
