import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { useState } from 'react'
import {
  createCountry,
  createState,
  deleteCountry,
  deleteState,
  getCountries,
  updateCountry,
} from '../../api/catalog'
import { asRows } from '../../utils/format'

const { Title } = Typography

function StatesManager({ country }) {
  const qc = useQueryClient()
  const [name, setName] = useState('')

  const add = useMutation({
    mutationFn: () => createState({ country: country.id, name }),
    onSuccess: () => {
      setName('')
      qc.invalidateQueries({ queryKey: ['countries'] })
    },
    onError: () => message.error('Could not add state'),
  })
  const remove = useMutation({
    mutationFn: (id) => deleteState(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['countries'] }),
  })

  return (
    <div style={{ padding: '8px 0' }}>
      <Space wrap style={{ marginBottom: 8 }}>
        {country.states?.length === 0 && (
          <span style={{ color: '#999' }}>No states yet.</span>
        )}
        {country.states?.map((s) => (
          <Tag
            key={s.id}
            closable
            onClose={(e) => {
              e.preventDefault()
              remove.mutate(s.id)
            }}
          >
            {s.name}
          </Tag>
        ))}
      </Space>
      <Space.Compact style={{ display: 'flex', maxWidth: 320 }}>
        <Input
          placeholder="Add a state / region"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onPressEnter={() => name && add.mutate()}
        />
        <Button type="primary" onClick={() => name && add.mutate()} loading={add.isPending}>
          Add
        </Button>
      </Space.Compact>
    </div>
  )
}

export default function AdminCountries() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form] = Form.useForm()

  const { data, isLoading } = useQuery({
    queryKey: ['countries'],
    queryFn: () => getCountries(),
  })

  // Build a payload; if a new image File was picked, send multipart.
  const buildPayload = (values) => {
    const file = values.image?.[0]?.originFileObj
    const base = { ...values }
    delete base.image
    if (file) {
      const fd = new FormData()
      Object.entries(base).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, v)
      })
      fd.append('image', file)
      return fd
    }
    return base
  }

  const save = useMutation({
    mutationFn: (values) => {
      const payload = buildPayload(values)
      return editing
        ? updateCountry(editing.slug, payload)
        : createCountry(payload)
    },
    onSuccess: () => {
      message.success(editing ? 'Country updated' : 'Country added')
      setOpen(false)
      qc.invalidateQueries({ queryKey: ['countries'] })
    },
    onError: (err) =>
      message.error(err.response?.data?.name?.[0] || 'Save failed'),
  })

  const remove = useMutation({
    mutationFn: (slug) => deleteCountry(slug),
    onSuccess: () => {
      message.success('Country deleted')
      qc.invalidateQueries({ queryKey: ['countries'] })
    },
    onError: () =>
      message.error('Delete failed (packages may still reference it)'),
  })

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ is_active: true, order: 0 })
    setOpen(true)
  }
  const openEdit = (row) => {
    setEditing(row)
    // eslint-disable-next-line no-unused-vars
    const { image, states, ...rest } = row
    form.setFieldsValue(rest)
    setOpen(true)
  }

  const columns = [
    { title: 'Name', dataIndex: 'name' },
    {
      title: 'Regions',
      render: (_, r) => <Tag>{r.states?.length || 0}</Tag>,
    },
    {
      title: 'Packages',
      render: (_, r) => <Tag color="purple">{r.package_count}</Tag>,
    },
    { title: 'Order', dataIndex: 'order' },
    {
      title: 'Status',
      render: (_, r) => (
        <Tag color={r.is_active ? 'green' : 'default'}>
          {r.is_active ? 'Active' : 'Hidden'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      width: 160,
      render: (_, r) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this country?"
            okType="danger"
            onConfirm={() => remove.mutate(r.slug)}
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Title level={3} style={{ margin: 0 }}>
          Countries & States
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          New country
        </Button>
      </div>

      <Table
        rowKey="id"
        size="small"
        loading={isLoading}
        columns={columns}
        dataSource={asRows(data)}
        pagination={false}
        expandable={{
          expandedRowRender: (r) => <StatesManager country={r} />,
          rowExpandable: () => true,
        }}
      />

      <Modal
        open={open}
        title={editing ? 'Edit country' : 'New country'}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(v) => save.mutate(v)}
          preserve={false}
        >
          <Form.Item name="name" label="Country name" rules={[{ required: true }]}>
            <Input placeholder="e.g. India" />
          </Form.Item>
          <Form.Item
            name="image"
            label="Image (optional)"
            valuePropName="fileList"
            getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
          >
            <Upload
              beforeUpload={() => false}
              maxCount={1}
              listType="picture"
              accept="image/*"
            >
              <Button icon={<UploadOutlined />}>Select image</Button>
            </Upload>
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Space size="large">
            <Form.Item name="order" label="Sort order">
              <InputNumber min={0} />
            </Form.Item>
            <Form.Item name="is_active" label="Active" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  )
}
