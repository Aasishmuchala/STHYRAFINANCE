import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Table, Modal, Form, Input, InputNumber, Select,
  DatePicker, Popconfirm, Tag, Space, Row, Col, Card, message
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Salary, CreateSalaryDto } from '../../../shared/types'
import dayjs from 'dayjs'
import { downloadCSV } from '../utils/csv'

export default function Salaries(): JSX.Element {
  const qc = useQueryClient()
  const [form] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editRow, setEditRow] = useState<Salary | null>(null)
  const [filterMonth, setFilterMonth] = useState<string | undefined>()

  const { data: salaries = [], isLoading } = useQuery({
    queryKey: ['salaries', filterMonth],
    queryFn: () => window.electronAPI.getSalaries(filterMonth)
  })

  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })
  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })

  const invalidate = () => { qc.invalidateQueries({ queryKey: ['salaries'] }); qc.invalidateQueries({ queryKey: ['dashboard-stats'] }) }
  const createMutation = useMutation({ mutationFn: (dto: CreateSalaryDto) => window.electronAPI.createSalary(dto), onSuccess: invalidate })
  const updateMutation = useMutation({ mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateSalaryDto> }) => window.electronAPI.updateSalary(id, dto), onSuccess: invalidate })
  const deleteMutation = useMutation({ mutationFn: (id: number) => window.electronAPI.deleteSalary(id), onSuccess: invalidate })

  const openCreate = () => {
    setEditRow(null)
    form.resetFields()
    form.setFieldsValue({
      month: dayjs().format('YYYY-MM'),
      status: 'pending',
      paymentDate: dayjs()
    })
    setModalOpen(true)
  }

  const openEdit = (row: Salary) => {
    setEditRow(row)
    form.setFieldsValue({
      ...row,
      paymentDate: row.paymentDate ? dayjs(row.paymentDate) : null
    })
    setModalOpen(true)
  }

  const handleOk = async () => {
    const values = await form.validateFields()
    const dto: CreateSalaryDto = {
      ...values,
      paymentDate: values.paymentDate ? (values.paymentDate as dayjs.Dayjs).format('YYYY-MM-DD') : undefined,
      amount: Number(values.amount)
    }
    if (editRow) await updateMutation.mutateAsync({ id: editRow.id, dto })
    else await createMutation.mutateAsync(dto)
    setModalOpen(false)
  }

  const totalPaid = salaries.filter((s) => s.status === 'paid').reduce((acc, s) => acc + s.amount, 0)
  const totalPending = salaries.filter((s) => s.status === 'pending').reduce((acc, s) => acc + s.amount, 0)

  const columns: ColumnsType<Salary> = [
    { title: 'Employee', dataIndex: 'employeeName', key: 'employeeName', render: (v) => <span style={{ fontWeight: 600 }}>{v}</span> },
    { title: 'Role', dataIndex: 'role', key: 'role', render: (v) => v ?? '—' },
    { title: 'Month', dataIndex: 'month', key: 'month', width: 110, render: (v: string) => dayjs(v).format('MMM YYYY') },
    { title: 'Pay Date', dataIndex: 'paymentDate', key: 'paymentDate', width: 120, render: (v?: string) => v ? dayjs(v).format('DD MMM YYYY') : '—' },
    {
      title: 'Status', dataIndex: 'status', key: 'status', width: 90,
      render: (v: string) => v === 'paid'
        ? <Tag color="green">Paid</Tag>
        : <Tag color="orange">Pending</Tag>
    },
    {
      title: 'Amount', dataIndex: 'amount', key: 'amount', width: 130, align: 'right',
      sorter: (a, b) => a.amount - b.amount,
      render: (v: number) => <span style={{ fontWeight: 600 }}>{fmt(v)}</span>
    },
    {
      title: '', key: 'actions', width: 90, align: 'center',
      render: (_, row) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Popconfirm title="Delete salary record?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => deleteMutation.mutate(row.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div className="page-content">
      {/* Summary cards */}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #16a34a' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Paid</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#0f1629' }}>{fmt(totalPaid)}</div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #d97706' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Pending</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#0f1629' }}>{fmt(totalPending)}</div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ borderLeft: '3px solid #2563eb' }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Total Payroll</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#0f1629' }}>{fmt(totalPaid + totalPending)}</div>
          </Card>
        </Col>
      </Row>

      {/* Toolbar */}
      <Row gutter={12} align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Select
            allowClear
            placeholder="All months"
            style={{ width: 150 }}
            value={filterMonth}
            onChange={setFilterMonth}
            options={Array.from({ length: 12 }, (_, i) => {
              const d = dayjs().subtract(i, 'month')
              return { label: d.format('MMMM YYYY'), value: d.format('YYYY-MM') }
            })}
          />
        </Col>
        <Col flex="1" />
        <Col>
          <Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={() => {
                const rows = salaries.map((s) => ({
                  Employee: s.employeeName,
                  Role: s.role ?? '',
                  Month: s.month,
                  'Payment Date': s.paymentDate ?? '',
                  Status: s.status,
                  Amount: s.amount,
                  Notes: s.notes ?? ''
                }))
                downloadCSV(rows, `salaries-${dayjs().format('YYYY-MM')}`)
              }}
            >
              CSV
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Salary</Button>
          </Space>
        </Col>
      </Row>

      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table
          rowKey="id"
          dataSource={salaries}
          columns={columns}
          loading={isLoading}
          pagination={{ pageSize: 20, showTotal: (t) => `${t} records` }}
          size="middle"
          scroll={{ x: 700 }}
        />
      </Card>

      <Modal
        open={modalOpen}
        title={editRow ? 'Edit Salary Record' : 'New Salary Record'}
        onOk={handleOk}
        onCancel={() => setModalOpen(false)}
        okText={editRow ? 'Save' : 'Create'}
        confirmLoading={createMutation.isPending || updateMutation.isPending}
        destroyOnClose
        width={480}
      >
        <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Form.Item name="employeeName" label="Employee Name" rules={[{ required: true }]}>
            <Input placeholder="Full name" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="role" label="Role"><Input placeholder="e.g. Developer" /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="month" label="Pay Month" rules={[{ required: true }]}>
                <Input placeholder="YYYY-MM (e.g. 2025-01)" />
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
              <Form.Item name="paymentDate" label="Payment Date">
                <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="Status">
            <Select options={[{ label: 'Paid', value: 'paid' }, { label: 'Pending', value: 'pending' }]} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
