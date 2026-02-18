import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Table, Modal, Form, Input, InputNumber, Select,
  DatePicker, Popconfirm, Tag, Space, Row, Col, Card, Switch, Tooltip, Badge
} from 'antd'
import { PlusOutlined, DeleteOutlined, SyncOutlined, ClockCircleOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { RecurringTransaction, CreateRecurringDto } from '../../../shared/types'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const FREQ_COLORS: Record<string, string> = { daily: 'purple', weekly: 'blue', monthly: 'cyan', yearly: 'gold' }

export default function RecurringTransactions(): JSX.Element {
  const qc = useQueryClient()
  const [form] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)

  const { data: recurring = [], isLoading } = useQuery({
    queryKey: ['recurring'],
    queryFn: () => window.electronAPI.getRecurring()
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => window.electronAPI.getCategories()
  })

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => window.electronAPI.getSettings()
  })

  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['recurring'] })

  const createMutation = useMutation({
    mutationFn: (dto: CreateRecurringDto) => window.electronAPI.createRecurring(dto),
    onSuccess: () => { invalidate(); setModalOpen(false) }
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      window.electronAPI.toggleRecurring(id, active),
    onSuccess: invalidate
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => window.electronAPI.deleteRecurring(id),
    onSuccess: invalidate
  })

  const openCreate = () => {
    form.resetFields()
    form.setFieldsValue({ type: 'expense', frequency: 'monthly', startDate: dayjs() })
    setModalOpen(true)
  }

  const handleOk = async () => {
    const values = await form.validateFields()
    await createMutation.mutateAsync({
      ...values,
      startDate: (values.startDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      amount: Number(values.amount)
    })
  }

  const activeCount = recurring.filter((r) => r.active).length

  const columns: ColumnsType<RecurringTransaction> = [
    {
      title: 'Rule',
      dataIndex: 'title',
      key: 'title',
      render: (v: string, row: RecurringTransaction) => (
        <Space direction="vertical" size={2}>
          <span style={{ fontWeight: 600, color: '#0f1629' }}>{v}</span>
          <span style={{ fontSize: 11, color: '#9ca3af' }}>
            {row.type === 'income' ? '+' : '−'}{fmt(row.amount)}
            {' · '}
            <Tag color={FREQ_COLORS[row.frequency]} style={{ fontSize: 10, padding: '0 5px', lineHeight: '16px', borderRadius: 4 }}>
              {row.frequency.toUpperCase()}
            </Tag>
          </span>
        </Space>
      )
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 90,
      render: (v: string) => v === 'income' ? <Tag color="green">Income</Tag> : <Tag color="red">Expense</Tag>
    },
    {
      title: 'Next Run',
      dataIndex: 'nextRunAt',
      key: 'nextRunAt',
      width: 150,
      render: (v: string, row: RecurringTransaction) => {
        if (!row.active) return <span style={{ color: '#9ca3af', fontSize: 12 }}>Paused</span>
        const d = dayjs(v)
        const isOverdue = d.isBefore(dayjs())
        return (
          <Tooltip title={d.format('DD MMM YYYY HH:mm')}>
            <Space size={4}>
              <ClockCircleOutlined style={{ color: isOverdue ? '#dc2626' : '#2563eb', fontSize: 12 }} />
              <span style={{ fontSize: 12, color: isOverdue ? '#dc2626' : '#374151' }}>
                {d.fromNow()}
              </span>
            </Space>
          </Tooltip>
        )
      }
    },
    {
      title: 'Last Run',
      dataIndex: 'lastRunAt',
      key: 'lastRunAt',
      width: 130,
      render: (v?: string) => v
        ? <span style={{ fontSize: 12, color: '#6b7280' }}>{dayjs(v).format('DD MMM YYYY')}</span>
        : <span style={{ color: '#d1d5db', fontSize: 12 }}>Never</span>
    },
    {
      title: 'Active',
      dataIndex: 'active',
      key: 'active',
      width: 80,
      align: 'center',
      render: (v: number, row: RecurringTransaction) => (
        <Switch
          checked={!!v}
          size="small"
          loading={toggleMutation.isPending}
          onChange={(checked) => toggleMutation.mutate({ id: row.id, active: checked })}
        />
      )
    },
    {
      title: '',
      key: 'actions',
      width: 60,
      align: 'center',
      render: (_, row) => (
        <Popconfirm
          title="Delete this recurring rule?"
          description="Future transactions will not be created."
          okText="Delete"
          okButtonProps={{ danger: true }}
          onConfirm={() => deleteMutation.mutate(row.id)}
        >
          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      )
    }
  ]

  return (
    <div className="page-content">
      {/* Summary bar */}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #2563eb' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Active Rules</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#0f1629' }}>{activeCount}</div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #16a34a' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Total Rules</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#0f1629' }}>{recurring.length}</div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #d97706' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Monthly Auto-charges</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#0f1629' }}>
              {fmt(recurring.filter((r) => r.active && r.frequency === 'monthly' && r.type === 'expense').reduce((s, r) => s + r.amount, 0))}
            </div>
          </Card>
        </Col>
      </Row>

      <Row align="middle" style={{ marginBottom: 16 }}>
        <Col flex="1">
          <span style={{ fontSize: 13, color: '#6b7280' }}>
            Recurring rules are automatically applied every hour. Pausing stops future runs.
          </span>
        </Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            New Rule
          </Button>
        </Col>
      </Row>

      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table
          rowKey="id"
          dataSource={recurring}
          columns={columns}
          loading={isLoading}
          pagination={false}
          size="middle"
          rowClassName={(row) => (!row.active ? 'row-muted' : '')}
          locale={{
            emptyText: (
              <div className="empty-state">
                <SyncOutlined style={{ fontSize: 36, color: '#d1d5db', marginBottom: 12 }} />
                <div style={{ fontWeight: 600, color: '#374151', marginBottom: 4 }}>No recurring rules yet</div>
                <div style={{ color: '#9ca3af', fontSize: 13 }}>Set up automatic transactions — subscriptions, payroll, rent, etc.</div>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} style={{ marginTop: 16 }}>
                  Create First Rule
                </Button>
              </div>
            )
          }}
        />
      </Card>

      <Modal
        open={modalOpen}
        title="New Recurring Rule"
        onOk={handleOk}
        onCancel={() => setModalOpen(false)}
        okText="Create Rule"
        confirmLoading={createMutation.isPending}
        destroyOnClose
        width={460}
      >
        <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Form.Item name="title" label="Rule Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Office Rent, AWS Subscription" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="type" label="Type" rules={[{ required: true }]}>
                <Select options={[{ label: 'Expense', value: 'expense' }, { label: 'Income', value: 'income' }]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="frequency" label="Frequency" rules={[{ required: true }]}>
                <Select options={[
                  { label: 'Daily', value: 'daily' },
                  { label: 'Weekly', value: 'weekly' },
                  { label: 'Monthly', value: 'monthly' },
                  { label: 'Yearly', value: 'yearly' }
                ]} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="amount" label="Amount" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} min={0} precision={2} placeholder="0.00" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="categoryId" label="Category">
                <Select
                  allowClear
                  placeholder="Select..."
                  options={categories.map((c) => ({ label: c.name, value: c.id }))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="startDate" label="Start Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
