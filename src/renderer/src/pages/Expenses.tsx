import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Table, Modal, Form, Input, InputNumber, Select,
  DatePicker, Popconfirm, Tag, Space, Row, Col, Card
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Transaction, CreateTransactionDto } from '../../../shared/types'
import dayjs from 'dayjs'
import { downloadCSV } from '../utils/csv'

export default function Expenses(): JSX.Element {
  const qc = useQueryClient()
  const [form] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editRow, setEditRow] = useState<Transaction | null>(null)
  const [filterType, setFilterType] = useState<string | undefined>()
  const [filterCategory, setFilterCategory] = useState<number | undefined>()

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions', filterType, filterCategory],
    queryFn: () => window.electronAPI.getTransactions({ type: filterType as any, categoryId: filterCategory })
  })
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: () => window.electronAPI.getCategories() })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })
  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })

  const invalidate = () => { qc.invalidateQueries({ queryKey: ['transactions'] }); qc.invalidateQueries({ queryKey: ['dashboard-stats'] }) }
  const createMutation = useMutation({ mutationFn: (dto: CreateTransactionDto) => window.electronAPI.createTransaction(dto), onSuccess: invalidate })
  const updateMutation = useMutation({ mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateTransactionDto> }) => window.electronAPI.updateTransaction(id, dto), onSuccess: invalidate })
  const deleteMutation = useMutation({ mutationFn: (id: number) => window.electronAPI.deleteTransaction(id), onSuccess: invalidate })

  const openCreate = () => { setEditRow(null); form.resetFields(); form.setFieldsValue({ date: dayjs(), type: 'expense' }); setModalOpen(true) }
  const openEdit = (row: Transaction) => { setEditRow(row); form.setFieldsValue({ ...row, date: dayjs(row.date) }); setModalOpen(true) }

  const handleOk = async () => {
    const values = await form.validateFields()
    const dto: CreateTransactionDto = { ...values, date: (values.date as dayjs.Dayjs).format('YYYY-MM-DD'), amount: Number(values.amount) }
    if (editRow) await updateMutation.mutateAsync({ id: editRow.id, dto })
    else await createMutation.mutateAsync(dto)
    setModalOpen(false)
  }

  const columns: ColumnsType<Transaction> = [
    { title: 'Date', dataIndex: 'date', key: 'date', width: 120, sorter: (a, b) => a.date.localeCompare(b.date), defaultSortOrder: 'descend', render: (v: string) => dayjs(v).format('DD MMM YYYY') },
    { title: 'Description', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: 'Category', dataIndex: 'categoryName', key: 'categoryName', width: 140, render: (v: string, row: Transaction) => <Tag color={row.categoryColor ?? '#2563eb'} style={{ borderRadius: 4, fontSize: 11 }}>{v ?? '—'}</Tag> },
    { title: 'Type', dataIndex: 'type', key: 'type', width: 90, render: (v: string) => v === 'income' ? <Tag color="green">Income</Tag> : <Tag color="red">Expense</Tag> },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', width: 130, align: 'right', sorter: (a, b) => a.amount - b.amount, render: (v: number, row: Transaction) => <span style={{ fontWeight: 600, color: row.type === 'income' ? '#16a34a' : '#dc2626' }}>{row.type === 'income' ? '+' : '−'}{fmt(v)}</span> },
    {
      title: '', key: 'actions', width: 90, align: 'center',
      render: (_, row) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Popconfirm title="Delete this transaction?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => deleteMutation.mutate(row.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div className="page-content">
      <Row gutter={12} align="middle" style={{ marginBottom: 16 }}>
        <Col flex="1">
          <Space wrap>
            <Select allowClear placeholder="All types" style={{ width: 130 }} value={filterType} onChange={setFilterType} options={[{ label: 'Expense', value: 'expense' }, { label: 'Income', value: 'income' }]} />
            <Select allowClear placeholder="All categories" style={{ width: 170 }} value={filterCategory} onChange={setFilterCategory} options={categories.map((c) => ({ label: c.name, value: c.id }))} />
          </Space>
        </Col>
        <Col>
          <Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={() => {
                const rows = transactions.map((t) => ({
                  Date: dayjs(t.date).format('DD MMM YYYY'),
                  Description: t.description,
                  Category: t.categoryName ?? '',
                  Type: t.type,
                  Amount: t.amount,
                  Notes: t.notes ?? ''
                }))
                downloadCSV(rows, `transactions-${dayjs().format('YYYY-MM-DD')}`)
              }}
            >
              CSV
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Transaction</Button>
          </Space>
        </Col>
      </Row>
      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table rowKey="id" dataSource={transactions} columns={columns} loading={isLoading} pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (t) => `${t} records` }} size="middle" scroll={{ x: 700 }} />
      </Card>
      <Modal open={modalOpen} title={editRow ? 'Edit Transaction' : 'New Transaction'} onOk={handleOk} onCancel={() => setModalOpen(false)} okText={editRow ? 'Save' : 'Create'} confirmLoading={createMutation.isPending || updateMutation.isPending} destroyOnClose width={480}>
        <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="type" label="Type" rules={[{ required: true }]}><Select options={[{ label: 'Expense', value: 'expense' }, { label: 'Income', value: 'income' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="date" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} format="DD MMM YYYY" /></Form.Item></Col>
          </Row>
          <Form.Item name="description" label="Description" rules={[{ required: true }]}><Input placeholder="e.g. Office supplies" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="amount" label="Amount" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} min={0} precision={2} placeholder="0.00" /></Form.Item></Col>
            <Col span={12}><Form.Item name="categoryId" label="Category"><Select allowClear placeholder="Select..." options={categories.map((c) => ({ label: c.name, value: c.id }))} /></Form.Item></Col>
          </Row>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} placeholder="Optional notes..." /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
