import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  Button, Table, Select, Row, Col, Card, Statistic, Space, message, Dropdown
} from 'antd'
import { DownloadOutlined, FileExcelOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { downloadCSV } from '../utils/csv'

interface MonthlySummary {
  month: string
  income: number
  expenses: number
  net: number
  salaries: number
}

export default function Reports(): JSX.Element {
  const currentMonth = dayjs().format('YYYY-MM')
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)

  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })
  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', 'report', selectedMonth],
    queryFn: () => window.electronAPI.getTransactions({ month: selectedMonth })
  })

  const exportExcelMutation = useMutation({
    mutationFn: () => window.electronAPI.exportReportExcel(selectedMonth),
    onSuccess: () => message.success('Excel report exported successfully'),
    onError: () => message.error('Failed to export Excel report')
  })

  const exportCSV = () => {
    const rows = transactions.map((t) => ({
      Date: dayjs(t.date).format('DD MMM YYYY'),
      Description: t.description,
      Category: t.categoryName ?? '',
      Type: t.type,
      Amount: t.amount,
      Notes: t.notes ?? ''
    }))
    downloadCSV(rows, `transactions-${selectedMonth}`)
    message.success('CSV downloaded')
  }

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = dayjs().subtract(i, 'month')
    return { label: d.format('MMMM YYYY'), value: d.format('YYYY-MM') }
  })

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpenses = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const net = totalIncome - totalExpenses

  const columns: ColumnsType<typeof transactions[0]> = [
    { title: 'Date', dataIndex: 'date', key: 'date', width: 120, render: (v: string) => dayjs(v).format('DD MMM YYYY') },
    { title: 'Description', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: 'Category', dataIndex: 'categoryName', key: 'categoryName', width: 140 },
    { title: 'Type', dataIndex: 'type', key: 'type', width: 90, render: (v) => <span style={{ color: v === 'income' ? '#16a34a' : '#dc2626', fontWeight: 500, textTransform: 'capitalize' }}>{v}</span> },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', width: 130, align: 'right', render: (v: number, row: any) => <span style={{ fontWeight: 600, color: row.type === 'income' ? '#16a34a' : '#dc2626' }}>{row.type === 'income' ? '+' : '−'}{fmt(v)}</span> }
  ]

  return (
    <div className="page-content">
      <Row gutter={12} align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Select value={selectedMonth} onChange={setSelectedMonth} options={months} style={{ width: 180 }} />
        </Col>
        <Col flex="1" />
        <Col>
          <Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={exportCSV}
            >
              CSV
            </Button>
            <Button
              icon={<FileExcelOutlined />}
              onClick={() => exportExcelMutation.mutate()}
              loading={exportExcelMutation.isPending}
            >
              Excel
            </Button>
          </Space>
        </Col>
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size="small"><Statistic title="Total Income" value={totalIncome} formatter={(v) => fmt(Number(v))} valueStyle={{ color: '#16a34a', fontSize: 20 }} /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small"><Statistic title="Total Expenses" value={totalExpenses} formatter={(v) => fmt(Number(v))} valueStyle={{ color: '#dc2626', fontSize: 20 }} /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small"><Statistic title="Net" value={net} formatter={(v) => fmt(Number(v))} valueStyle={{ color: net >= 0 ? '#16a34a' : '#dc2626', fontSize: 20 }} /></Card>
        </Col>
      </Row>

      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table
          rowKey="id"
          dataSource={transactions}
          columns={columns}
          pagination={{ pageSize: 25, showTotal: (t) => `${t} transactions` }}
          size="middle"
          scroll={{ x: 600 }}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={4}><strong>Total</strong></Table.Summary.Cell>
              <Table.Summary.Cell index={4} align="right"><strong style={{ color: net >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(net)}</strong></Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
      </Card>
    </div>
  )
}
