import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Table, Modal, Form, Input, InputNumber, Select,
  DatePicker, Popconfirm, Tag, Space, Row, Col, Card, Divider, message
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, FilePdfOutlined, MinusCircleOutlined, DownloadOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { Invoice, CreateInvoiceDto } from '../../../shared/types'
import dayjs from 'dayjs'
import { downloadCSV } from '../utils/csv'

const STATUS_COLORS: Record<string, string> = { draft: 'default', sent: 'blue', paid: 'green', overdue: 'red' }

export default function Invoices(): JSX.Element {
  const qc = useQueryClient()
  const [form] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editRow, setEditRow] = useState<Invoice | null>(null)
  const [filterStatus, setFilterStatus] = useState<string | undefined>()
  const [pdfLoading, setPdfLoading] = useState<number | null>(null)

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', filterStatus],
    queryFn: () => window.electronAPI.getInvoices({ status: filterStatus as any })
  })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })
  const currency = settings?.currency ?? 'INR'
  const fmt = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['invoices'] })
  const createMutation = useMutation({ mutationFn: (dto: CreateInvoiceDto) => window.electronAPI.createInvoice(dto), onSuccess: invalidate })
  const updateMutation = useMutation({ mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateInvoiceDto> }) => window.electronAPI.updateInvoice(id, dto), onSuccess: invalidate })
  const deleteMutation = useMutation({ mutationFn: (id: number) => window.electronAPI.deleteInvoice(id), onSuccess: invalidate })
  const statusMutation = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => window.electronAPI.updateInvoice(id, { status: status as any }), onSuccess: invalidate })

  const openCreate = () => {
    setEditRow(null)
    form.resetFields()
    form.setFieldsValue({ issueDate: dayjs(), dueDate: dayjs().add(30, 'day'), status: 'draft', items: [{ description: '', quantity: 1, unitPrice: 0 }] })
    setModalOpen(true)
  }

  const openEdit = (row: Invoice) => {
    setEditRow(row)
    form.setFieldsValue({ ...row, issueDate: dayjs(row.issueDate), dueDate: dayjs(row.dueDate), items: row.items?.length ? row.items : [{ description: '', quantity: 1, unitPrice: 0 }] })
    setModalOpen(true)
  }

  const handleOk = async () => {
    const values = await form.validateFields()
    const items = (values.items ?? []).map((it: any) => ({ description: it.description, quantity: Number(it.quantity), unitPrice: Number(it.unitPrice) }))
    const total = items.reduce((s: number, it: any) => s + it.quantity * it.unitPrice, 0)
    const dto: CreateInvoiceDto = {
      ...values,
      issueDate: (values.issueDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      dueDate: (values.dueDate as dayjs.Dayjs).format('YYYY-MM-DD'),
      total,
      taxRate: Number(values.taxRate ?? 0),
      items
    }
    if (editRow) await updateMutation.mutateAsync({ id: editRow.id, dto })
    else await createMutation.mutateAsync(dto)
    setModalOpen(false)
  }

  const exportPdf = async (id: number) => {
    setPdfLoading(id)
    try {
      await window.electronAPI.exportInvoicePDF(id)
      message.success('Invoice PDF exported')
    } catch {
      message.error('Failed to export PDF')
    } finally {
      setPdfLoading(null)
    }
  }

  const columns: ColumnsType<Invoice> = [
    { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber', width: 140, render: (v) => <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{v}</span> },
    { title: 'Client', dataIndex: 'clientName', key: 'clientName', ellipsis: true },
    { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate', width: 120, render: (v: string) => dayjs(v).format('DD MMM YYYY') },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate', width: 120, render: (v: string) => dayjs(v).format('DD MMM YYYY') },
    { title: 'Status', dataIndex: 'status', key: 'status', width: 90, render: (v: string) => <Tag color={STATUS_COLORS[v] ?? 'default'}>{String(v).toUpperCase()}</Tag> },
    { title: 'Total', dataIndex: 'total', key: 'total', width: 130, align: 'right', sorter: (a, b) => a.total - b.total, render: (v) => <span style={{ fontWeight: 600 }}>{fmt(v)}</span> },
    {
      title: '', key: 'actions', width: 140, align: 'center',
      render: (_, row) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Select
            size="small"
            value={row.status}
            style={{ width: 80 }}
            onChange={(v) => statusMutation.mutate({ id: row.id, status: v })}
            options={[{ label: 'Draft', value: 'draft' }, { label: 'Sent', value: 'sent' }, { label: 'Paid', value: 'paid' }, { label: 'Overdue', value: 'overdue' }]}
          />
          <Button type="text" size="small" icon={<FilePdfOutlined />} loading={pdfLoading === row.id} onClick={() => exportPdf(row.id)} />
          <Popconfirm title="Delete invoice?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => deleteMutation.mutate(row.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div className="page-content">
      <Row gutter={12} align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Select allowClear placeholder="All statuses" style={{ width: 140 }} value={filterStatus} onChange={setFilterStatus}
            options={[{ label: 'Draft', value: 'draft' }, { label: 'Sent', value: 'sent' }, { label: 'Paid', value: 'paid' }, { label: 'Overdue', value: 'overdue' }]}
          />
        </Col>
        <Col flex="1" />
        <Col>
          <Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={() => {
                const rows = invoices.map((inv) => ({
                  'Invoice #': inv.invoiceNumber,
                  Client: inv.clientName,
                  Email: inv.clientEmail ?? '',
                  'Issue Date': dayjs(inv.issueDate).format('DD MMM YYYY'),
                  'Due Date': dayjs(inv.dueDate).format('DD MMM YYYY'),
                  Status: inv.status,
                  Subtotal: inv.subtotal,
                  'Tax Rate %': inv.taxRate,
                  Total: inv.total
                }))
                downloadCSV(rows, `invoices-${dayjs().format('YYYY-MM-DD')}`)
              }}
            >
              CSV
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Invoice</Button>
          </Space>
        </Col>
      </Row>

      <Card className="table-card" styles={{ body: { padding: 0 } }}>
        <Table rowKey="id" dataSource={invoices} columns={columns} loading={isLoading} pagination={{ pageSize: 20, showTotal: (t) => `${t} invoices` }} size="middle" scroll={{ x: 800 }} />
      </Card>

      <Modal open={modalOpen} title={editRow ? `Edit ${editRow.invoiceNumber}` : 'New Invoice'} onOk={handleOk} onCancel={() => setModalOpen(false)} okText={editRow ? 'Save' : 'Create Invoice'} confirmLoading={createMutation.isPending || updateMutation.isPending} destroyOnClose width={640}>
        <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="clientName" label="Client Name" rules={[{ required: true }]}><Input placeholder="Acme Corp" /></Form.Item></Col>
            <Col span={12}><Form.Item name="clientEmail" label="Client Email"><Input placeholder="billing@example.com" /></Form.Item></Col>
          </Row>
          <Form.Item name="clientAddress" label="Client Address"><Input.TextArea rows={2} /></Form.Item>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="issueDate" label="Issue Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} format="DD MMM YYYY" /></Form.Item></Col>
            <Col span={8}><Form.Item name="dueDate" label="Due Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} format="DD MMM YYYY" /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="Status"><Select options={[{ label: 'Draft', value: 'draft' }, { label: 'Sent', value: 'sent' }, { label: 'Paid', value: 'paid' }]} /></Form.Item></Col>
          </Row>

          <Divider orientation="left" style={{ fontSize: 13 }}>Line Items</Divider>
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...rest }) => (
                  <Row gutter={8} key={key} align="middle" style={{ marginBottom: 8 }}>
                    <Col flex="1">
                      <Form.Item {...rest} name={[name, 'description']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                        <Input placeholder="Description" />
                      </Form.Item>
                    </Col>
                    <Col style={{ width: 80 }}>
                      <Form.Item {...rest} name={[name, 'quantity']} style={{ marginBottom: 0 }}>
                        <InputNumber placeholder="Qty" min={0} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col style={{ width: 110 }}>
                      <Form.Item {...rest} name={[name, 'unitPrice']} style={{ marginBottom: 0 }}>
                        <InputNumber placeholder="Price" min={0} precision={2} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col>
                      <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} disabled={fields.length === 1} />
                    </Col>
                  </Row>
                ))}
                <Button type="dashed" onClick={() => add({ description: '', quantity: 1, unitPrice: 0 })} icon={<PlusOutlined />} block>
                  Add Line Item
                </Button>
              </>
            )}
          </Form.List>

          <Divider />
          <Row gutter={12}>
            <Col span={12}><Form.Item name="taxRate" label="Tax Rate (%)"><InputNumber style={{ width: '100%' }} min={0} max={100} precision={1} placeholder="0" /></Form.Item></Col>
            <Col span={12}><Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}
