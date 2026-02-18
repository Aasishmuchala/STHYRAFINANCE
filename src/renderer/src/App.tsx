import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography } from 'antd'
import {
  DashboardOutlined,
  DollarOutlined,
  TeamOutlined,
  FileTextOutlined,
  TagsOutlined,
  BarChartOutlined,
  SettingOutlined,
  SyncOutlined,
  BellOutlined
} from '@ant-design/icons'
import { Badge, Tooltip } from 'antd'
import dayjs from 'dayjs'
import Dashboard from './pages/Dashboard'
import Expenses from './pages/Expenses'
import Salaries from './pages/Salaries'
import Invoices from './pages/Invoices'
import Categories from './pages/Categories'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import RecurringTransactions from './pages/RecurringTransactions'

const { Sider, Content } = Layout
const { Text } = Typography

const navItems = [
  { key: '/', label: 'Dashboard', icon: <DashboardOutlined /> },
  { key: '/expenses', label: 'Expenses & Income', icon: <DollarOutlined /> },
  { key: '/salaries', label: 'Salaries', icon: <TeamOutlined /> },
  { key: '/invoices', label: 'Invoices', icon: <FileTextOutlined /> },
  { key: '/recurring', label: 'Recurring', icon: <SyncOutlined /> },
  { key: '/categories', label: 'Categories & Budgets', icon: <TagsOutlined /> },
  { key: '/reports', label: 'Reports', icon: <BarChartOutlined /> },
  { key: '/settings', label: 'Settings', icon: <SettingOutlined /> }
]

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/expenses': 'Expenses & Income',
  '/salaries': 'Salaries & Payroll',
  '/invoices': 'Invoices',
  '/recurring': 'Recurring Transactions',
  '/categories': 'Categories & Budgets',
  '/reports': 'Reports',
  '/settings': 'Settings'
}

export default function App(): JSX.Element {
  const navigate = useNavigate()
  const location = useLocation()
  const currentPage = pageTitles[location.pathname] ?? 'Sthyra Finance'

  return (
    <Layout style={{ height: '100vh', overflow: 'hidden' }}>
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <Sider width={230} className="sthyra-sider" style={{ display: 'flex', flexDirection: 'column' }}>
        {/* Logo */}
        <div className="sider-logo">
          <div className="sider-logo-icon">SF</div>
          <div className="sider-logo-text">
            <span className="brand">STHYRA</span>
            <span className="tagline">Finance Manager</span>
          </div>
        </div>

        {/* Nav */}
        <Menu
          mode="inline"
          theme="dark"
          selectedKeys={[location.pathname]}
          className="sthyra-menu"
          items={navItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
            onClick: () => navigate(item.key)
          }))}
        />

        {/* Footer */}
        <div style={{ marginTop: 'auto', padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <Text style={{ fontSize: 11, color: '#475569' }}>
            {dayjs().format('dddd, D MMMM YYYY')}
          </Text>
        </div>
      </Sider>

      {/* ── Main ────────────────────────────────────────────────── */}
      <Layout style={{ flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top header */}
        <div className="sthyra-header">
          <div className="header-breadcrumb">{currentPage}</div>
          <div className="header-right">
            <span className="header-badge">sthyra.com</span>
          </div>
        </div>

        {/* Content */}
        <Content className="sthyra-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/salaries" element={<Salaries />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/recurring" element={<RecurringTransactions />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}
