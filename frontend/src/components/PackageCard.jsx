import { ClockCircleOutlined, EnvironmentOutlined } from '@ant-design/icons'
import { Card, Tag, Typography } from 'antd'
import { Link } from 'react-router-dom'
import { formatINR } from '../utils/format'

const { Text } = Typography

export default function PackageCard({ pkg }) {
  return (
    <Link to={`/packages/${pkg.slug}`}>
      <Card
        hoverable
        style={{ height: '100%' }}
        cover={
          pkg.cover_image ? (
            <img
              alt={pkg.title}
              src={pkg.cover_image}
              style={{ height: 180, objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                height: 180,
                background: '#e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 40,
              }}
            >
              🏝
            </div>
          )
        }
      >
        <Card.Meta
          title={pkg.title}
          description={
            <div>
              <div style={{ color: '#64748b', marginBottom: 8 }}>
                <EnvironmentOutlined /> {pkg.country_name}
                {pkg.state_name ? `, ${pkg.state_name}` : ''}
              </div>
              <div style={{ marginBottom: 8 }}>
                <Tag icon={<ClockCircleOutlined />}>
                  {pkg.duration_days}D / {pkg.duration_nights}N
                </Tag>
                {pkg.is_featured && <Tag color="gold">Featured</Tag>}
              </div>
              <Text strong style={{ color: '#0f766e', fontSize: 16 }}>
                {formatINR(pkg.price)}
              </Text>
            </div>
          }
        />
      </Card>
    </Link>
  )
}
