import { useQuery } from '@tanstack/react-query'
import { Card, Col, Row, Statistic, Typography } from 'antd'
import {
  AppstoreOutlined,
  GlobalOutlined,
  MailOutlined,
  StarOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { getCountries, getPackages } from '../../api/catalog'
import { getEnquiries } from '../../api/enquiries'

const { Title } = Typography

export default function Dashboard() {
  const { data: packages } = useQuery({
    queryKey: ['packages', 'admin'],
    queryFn: () => getPackages(),
  })
  const { data: countries } = useQuery({
    queryKey: ['countries'],
    queryFn: () => getCountries(),
  })
  const { data: enquiries } = useQuery({
    queryKey: ['enquiries'],
    queryFn: () => getEnquiries(),
  })

  const newEnquiries =
    (enquiries?.results || enquiries || []).filter((e) => e.status === 'New')
      .length

  const stats = [
    {
      title: 'Packages',
      value: packages?.count ?? 0,
      icon: <AppstoreOutlined />,
      to: '/admin/packages',
    },
    {
      title: 'Countries',
      value: countries?.count ?? (countries?.length || 0),
      icon: <GlobalOutlined />,
      to: '/admin/countries',
    },
    {
      title: 'New enquiries',
      value: newEnquiries,
      icon: <MailOutlined />,
      to: '/admin/enquiries',
    },
    {
      title: 'Total enquiries',
      value: enquiries?.count ?? (enquiries?.length || 0),
      icon: <StarOutlined />,
      to: '/admin/enquiries',
    },
  ]

  return (
    <div>
      <Title level={3}>Dashboard</Title>
      <Row gutter={[16, 16]}>
        {stats.map((s) => (
          <Col xs={12} md={6} key={s.title}>
            <Link to={s.to}>
              <Card hoverable>
                <Statistic title={s.title} value={s.value} prefix={s.icon} />
              </Card>
            </Link>
          </Col>
        ))}
      </Row>
    </div>
  )
}
