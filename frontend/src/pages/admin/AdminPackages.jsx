import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Image,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd'
import { EditOutlined, PlusOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { deletePackage, getPackages } from '../../api/catalog'
import { asRows, formatINR } from '../../utils/format'

const { Title } = Typography

export default function AdminPackages() {
  const qc = useQueryClient()
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['packages', 'admin'],
    queryFn: () => getPackages({ ordering: '-created_at' }),
  })

  const remove = useMutation({
    mutationFn: (slug) => deletePackage(slug),
    onSuccess: () => {
      message.success('Package deleted')
      qc.invalidateQueries({ queryKey: ['packages'] })
    },
    onError: () => message.error('Delete failed'),
  })

  const columns = [
    {
      title: '',
      dataIndex: 'cover_image',
      width: 64,
      render: (src) =>
        src ? (
          <Image src={src} width={48} height={36} style={{ objectFit: 'cover' }} />
        ) : (
          <span>🏝</span>
        ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      render: (t, r) => <Link to={`/admin/packages/${r.slug}/edit`}>{t}</Link>,
    },
    {
      title: 'Destination',
      render: (_, r) =>
        `${r.country_name}${r.state_name ? ', ' + r.state_name : ''}`,
    },
    {
      title: 'Price',
      dataIndex: 'price',
      render: (p) => formatINR(p),
    },
    {
      title: 'Duration',
      render: (_, r) => `${r.duration_days}D / ${r.duration_nights}N`,
    },
    {
      title: 'Status',
      render: (_, r) => (
        <Space>
          {r.is_featured && <Tag color="gold">Featured</Tag>}
          <Tag color={r.is_active ? 'green' : 'default'}>
            {r.is_active ? 'Active' : 'Hidden'}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Actions',
      width: 160,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/admin/packages/${r.slug}/edit`)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete this package?"
            okType="danger"
            onConfirm={() => remove.mutate(r.slug)}
          >
            <Button size="small" danger>
              Delete
            </Button>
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
          Packages
        </Title>
        <Link to="/admin/packages/new">
          <Button type="primary" icon={<PlusOutlined />}>
            New package
          </Button>
        </Link>
      </div>
      <Table
        rowKey="id"
        size="small"
        loading={isLoading}
        columns={columns}
        dataSource={asRows(data)}
        pagination={{ pageSize: 20 }}
      />
    </div>
  )
}
