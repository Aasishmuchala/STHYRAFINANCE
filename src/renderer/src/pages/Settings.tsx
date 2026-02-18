import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Button, Form, Input, Select, Card, Row, Col, message, Divider, Space, Typography
} from 'antd'
import { SaveOutlined, SyncOutlined } from '@ant-design/icons'
import { useEffect } from 'react'

const { Title, Text } = Typography

export default function Settings(): JSX.Element {
  const qc = useQueryClient()
  const [form] = Form.useForm()

  const { data: settings, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => window.electronAPI.getSettings() })

  useEffect(() => {
    if (settings) form.setFieldsValue(settings)
  }, [settings, form])

  const saveMutation = useMutation({
    mutationFn: (values: Record<string, string>) => window.electronAPI.saveSettings(values),
    onSuccess: () => { message.success('Settings saved'); qc.invalidateQueries({ queryKey: ['settings'] }) },
    onError: () => message.error('Failed to save settings')
  })

  const syncMutation = useMutation({
    mutationFn: () => window.electronAPI.syncNow(),
    onSuccess: (res) => message.success(`Sync complete — ${res?.pushed ?? 0} records synced`),
    onError: () => message.error('Sync failed — check your API URL and connection')
  })

  return (
    <div className="page-content">
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="General Settings" loading={isLoading}>
            <Form form={form} layout="vertical" requiredMark={false} onFinish={(values) => saveMutation.mutate(values)}>
              <Form.Item name="companyName" label="Company Name">
                <Input placeholder="sthyra.com" />
              </Form.Item>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item name="currency" label="Currency">
                    <Select options={[
                      { label: 'USD — US Dollar', value: 'USD' },
                      { label: 'EUR — Euro', value: 'EUR' },
                      { label: 'GBP — Pound Sterling', value: 'GBP' },
                      { label: 'INR — Indian Rupee', value: 'INR' },
                      { label: 'AUD — Australian Dollar', value: 'AUD' },
                      { label: 'CAD — Canadian Dollar', value: 'CAD' },
                      { label: 'SGD — Singapore Dollar', value: 'SGD' },
                      { label: 'AED — UAE Dirham', value: 'AED' }
                    ]} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="fiscalYearStart" label="Fiscal Year Start (MM-DD)">
                    <Input placeholder="01-01" />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="invoicePrefix" label="Invoice Number Prefix">
                <Input placeholder="INV" style={{ width: 160 }} />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saveMutation.isPending}>
                  Save Settings
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="Cloud Sync">
            <Form form={form} layout="vertical" requiredMark={false}>
              <Form.Item name="syncApiUrl" label="API Endpoint URL">
                <Input placeholder="https://api.sthyra.com/sync" />
              </Form.Item>
              <Form.Item name="syncApiKey" label="API Key">
                <Input.Password placeholder="Your secret API key" />
              </Form.Item>
            </Form>
            <Divider />
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button block icon={<SyncOutlined />} onClick={() => syncMutation.mutate()} loading={syncMutation.isPending}>
                Sync Now
              </Button>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Data is synced to your sthyra.com account. All records are encrypted in transit.
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
