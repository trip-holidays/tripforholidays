import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd'
import dayjs from 'dayjs'
import { deleteEnquiry, getEnquiries, updateEnquiry } from '../../api/enquiries'
import { asRows } from '../../utils/format'

const { Title } = Typography

const STATUS_COLORS = { New: 'red', Contacted: 'gold', Closed: 'green' }

export default function AdminEnquiries() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['enquiries'],
    queryFn: () => getEnquiries({ ordering: '-created_at' }),
  })

  const setStatus = useMutation({
    mutationFn: ({ id, status }) => updateEnquiry(id, { status }),
    onSuccess: () => {
      message.success('Status updated')
      qc.invalidateQueries({ queryKey: ['enquiries'] })
    },
    onError: () => message.error('Update failed'),
  })

  const remove = useMutation({
    mutationFn: (id) => deleteEnquiry(id),
    onSuccess: () => {
      message.success('Enquiry deleted')
      qc.invalidateQueries({ queryKey: ['enquiries'] })
    },
  })

  const columns = [
    {
      title: 'Received',
      dataIndex: 'created_at',
      render: (d) => dayjs(d).format('DD MMM YYYY, HH:mm'),
      width: 170,
    },
    { title: 'Name', dataIndex: 'name' },
    {
      title: 'Contact',
      render: (_, r) => (
        <div>
          <div>{r.email}</div>
          {r.phone && <div style={{ color: '#888' }}>{r.phone}</div>}
        </div>
      ),
    },
    {
      title: 'Package',
      dataIndex: 'package_title',
      render: (t) => t || <Tag>General</Tag>,
    },
    {
      title: 'Travellers',
      dataIndex: 'num_travelers',
      width: 90,
    },
    {
      title: 'Message',
      dataIndex: 'message',
      ellipsis: true,
    },
    {
      title: 'Status',
      width: 140,
      render: (_, r) => (
        <Select
          size="small"
          value={r.status}
          style={{ width: 120 }}
          onChange={(status) => setStatus.mutate({ id: r.id, status })}
          options={['New', 'Contacted', 'Closed'].map((s) => ({
            value: s,
            label: <Tag color={STATUS_COLORS[s]}>{s}</Tag>,
          }))}
        />
      ),
    },
    {
      title: '',
      width: 60,
      render: (_, r) => (
        <Popconfirm
          title="Delete enquiry?"
          okType="danger"
          onConfirm={() => remove.mutate(r.id)}
        >
          <a style={{ color: '#dc2626' }}>Delete</a>
        </Popconfirm>
      ),
    },
  ]

  return (
    <div>
      <Title level={3}>Enquiries</Title>
      <Table
        rowKey="id"
        size="small"
        loading={isLoading}
        columns={columns}
        dataSource={asRows(data)}
        pagination={{ pageSize: 20 }}
        expandable={{
          expandedRowRender: (r) => (
            <div style={{ padding: 8 }}>
              <Space direction="vertical">
                <span>
                  <strong>Message:</strong> {r.message || '—'}
                </span>
                {r.travel_date && (
                  <span>
                    <strong>Travel date:</strong>{' '}
                    {dayjs(r.travel_date).format('DD MMM YYYY')}
                  </span>
                )}
              </Space>
            </div>
          ),
        }}
      />
    </div>
  )
}
