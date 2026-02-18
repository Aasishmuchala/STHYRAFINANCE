import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Table, Modal, Form, Input, InputNumber, Select, Popconfirm,
  Tag, Space, Row, Col, Card, Progress
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Category, CreateCategoryDto, Budget } from '../../../shared/types'
import dayjs from 'dayjs'

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#84cc16', '#f97316']

export default function Categories(): JSX.Element {
  const qc = useQueryClient()
  const [catForm] = Form.useForm()
  const [budgetForm] = Form.useForm()
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [budgetModalOpen, setBudgetModalOpen] = useState(false)
  const [editRow, setEditRow] = useState<Category | null>(null)

  const currentMonth = dayjs().format('YYYY-MM')

  const { data: categories = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: () => window.electronAPI.getCategories() })
  const { data: budgets = [] } = useQuery({ queryKey: ['budgets', currentMonth], queryFn: () => window.electronAPI.getBudgets(currentMonth) })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })
  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 0 })

  const invalidateCats = () => qc.invalidateQueries({ queryKey: ['categories'] })
  const createMutation = useMutation({ mutationFn: (dto: CreateCategoryDto) => window.electronAPI.createCategory(dto), onSuccess: invalidateCats })
  const updateMutation = useMutation({ mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateCategoryDto> }) => window.electronAPI.updateCategory(id, dto), onSuccess: invalidateCats })
  const deleteMutation = useMutation({ mutationFn: (id: number) => window.electronAPI.deleteCategory(id), onSuccess: invalidateCats })
  const upsertBudgetMutation = useMutation({
    mutationFn: (dto: { categoryId: number; month: string; amount: number }) =>
      window.electronAPI.upsertBudget(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] })
  })

  const openCreate = () => { setEditRow(null); catForm.resetFields(); catForm.setFieldsValue({ color: COLORS[0], type: 'expense' }); setCatModalOpen(true) }
  const openEdit = (row: Category) => { setEditRow(row); catForm.setFieldsValue(row); setCatModalOpen(true) }

  const openBudget = (row: Category) => {
    setEditRow(row)
    const existing = budgets.find((b) => b.categoryId === row.id)
    budgetForm.setFieldsValue({ amount: existing?.amount })
    setBudgetModalOpen(true)
  }

  const handleCatOk = async () => {
    const values = await catForm.validateFields()
    if (editRow) await updateMutation.mutateAsync({ id: editRow.id, dto: values })
    else await createMutation.mutateAsync(values as CreateCategoryDto)
    setCatModalOpen(false)
  }

  const handleBudgetOk = async () => {
    if (!editRow) return
    const values = await budgetForm.validateFields()
    await upsertBudgetMutation.mutateAsync({ categoryId: editRow.id, month: currentMonth, amount: Number(values.amount) })
    setBudgetModalOpen(false)
  }

  // Merge categories with their budgets for the current month
  type EnrichedCategory = Category & { budget?: Budget }
  const enriched: EnrichedCategory[] = categories.map((c) => ({
    ...c,
    budget: budgets.find((b) => b.categoryId === c.id)
  }))

  const topBudgets = enriched.filter((c) => c.budget)

  const columns: ColumnsType<EnrichedCategory> = [
    {
      title: 'Category', dataIndex: 'name', key: 'name',
      render: (v: string, row: EnrichedCategory) => (
        <Space>
          <div style={{ width: 12, height: 12, borderRadius: 3, background: row.color ?? '#2563eb' }} />
          <span style={{ fontWeight: 500 }}>{v}</span>
        </Space>
      )
    },
    {
      title: 'Type', dataIndex: 'type', key: 'type', width: 100,
      render: (v) => <Tag color={v === 'income' ? 'green' : v === 'salary' ? 'blue' : 'red'}>{String(v).charAt(0).toUpperCase() + String(v).slice(1)}</Tag>
    },
    {
      title: `Budget (${dayjs().format('MMM YYYY')})`, key: 'budget', width: 200,
      render: (_, row: EnrichedCategory) => row.budget
        ? (
          <Space direction="vertical" size={2} style={{ width: '100%' }}>
            <span style={{ fontSize: 12, color: '#6b7280' }}>{fmt(row.budget.amount)}</span>
          </Space>
        )
        : <span style={{ color: '#d1d5db', fontSize: 12 }}>No budget</span>
    },
    {
      title: '', key: 'actions', width: 120, align: 'center',
      render: (_, row: EnrichedCategory) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Button type="text" size="small" style={{ color: '#2563eb', fontSize: 11 }} onClick={() => openBudget(row)}>Budget</Button>
          <Popconfirm title="Delete this category?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => deleteMutation.mutate(row.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div className="page-content">
      {/* Budget progress cards */}
      {topBudgets.length > 0 && (
        <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
          {topBudgets.map((c) => (
            <Col key={c.id} xs={24} sm={12} xl={6}>
              <Card size="small" styles={{ body: { padding: '14px 16px' } }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: c.color }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{c.name}</span>
                </div>
                <Progress
                  percent={0}
                  strokeColor={c.color ?? '#2563eb'}
                  showInfo={false}
                  size="small"
                />
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                  Budget: {fmt(c.budget!.amount)}
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Row align="middle" style={{ marginBottom: 16 }}>
        <Col flex="1" />
        <Col><Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Category</Button></Col>
      </Row>

      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table rowKey="id" dataSource={enriched} columns={columns} loading={isLoading} pagination={false} size="middle" />
      </Card>

      {/* Category modal */}
      <Modal open={catModalOpen} title={editRow ? 'Edit Category' : 'New Category'} onOk={handleCatOk} onCancel={() => setCatModalOpen(false)} okText={editRow ? 'Save' : 'Create'} confirmLoading={createMutation.isPending || updateMutation.isPending} destroyOnClose width={420}>
        <Form form={catForm} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input placeholder="e.g. Marketing" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="type" label="Type" rules={[{ required: true }]}>
                <Select options={[{ label: 'Expense', value: 'expense' }, { label: 'Income', value: 'income' }, { label: 'Salary', value: 'salary' }]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="color" label="Color">
                <Select options={COLORS.map((c) => ({ label: <Space><div style={{ width: 12, height: 12, borderRadius: 3, background: c, display: 'inline-block' }} />{c}</Space>, value: c }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="icon" label="Icon (emoji)"><Input placeholder="💰" maxLength={2} /></Form.Item>
        </Form>
      </Modal>

      {/* Budget modal */}
      <Modal open={budgetModalOpen} title={`Set Budget — ${editRow?.name} (${dayjs().format('MMM YYYY')})`} onOk={handleBudgetOk} onCancel={() => setBudgetModalOpen(false)} okText="Save Budget" confirmLoading={upsertBudgetMutation.isPending} destroyOnClose width={360}>
        <Form form={budgetForm} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Form.Item name="amount" label="Monthly Budget Amount" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={0} precision={0} placeholder="e.g. 5000" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
