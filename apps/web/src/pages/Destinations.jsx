import { useQuery } from '@tanstack/react-query'
import { Card, Col, Empty, Row, Spin, Tag, Typography } from 'antd'
import { Link } from 'react-router-dom'
import { getCountries } from '../api/client'
import { asRows } from '../utils/format'

const { Title } = Typography

export default function Destinations() {
  const { data, isLoading } = useQuery({
    queryKey: ['countries'],
    queryFn: () => getCountries(),
  })
  const countries = asRows(data)

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '104px 24px 48px' }}>
      <Title level={2}>Destinations</Title>
      {isLoading ? (
        <Spin />
      ) : countries.length === 0 ? (
        <Empty description="No destinations yet" />
      ) : (
        <Row gutter={[16, 16]}>
          {countries.map((c) => (
            <Col xs={24} sm={12} md={8} key={c.id}>
              <Link to={`/destinations/${c.slug}`}>
                <Card
                  hoverable
                  cover={
                    c.image_url ? (
                      <img
                        alt={c.name}
                        src={c.image_url}
                        style={{ height: 160, objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        style={{
                          height: 160,
                          background: '#e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 40,
                        }}
                      >
                        🌍
                      </div>
                    )
                  }
                >
                  <Card.Meta
                    title={c.name}
                    description={
                      <div>
                        <Tag color="teal">{c.package_count} packages</Tag>
                        {c.states?.length > 0 && (
                          <div style={{ marginTop: 8, color: '#64748b' }}>
                            {c.states.map((s) => s.name).join(' · ')}
                          </div>
                        )}
                      </div>
                    }
                  />
                </Card>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </div>
  )
}
