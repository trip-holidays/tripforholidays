import { useQuery } from '@tanstack/react-query'
import { Col, Empty, Input, Row, Select, Spin, Typography } from 'antd'
import { useState } from 'react'
import { getCountries, getPackages } from '../../api/catalog'
import { asRows } from '../../utils/format'
import PackageCard from '../../components/PackageCard'

const { Title } = Typography

export default function Packages() {
  const [search, setSearch] = useState('')
  const [country, setCountry] = useState(null)

  const { data: countries } = useQuery({
    queryKey: ['countries'],
    queryFn: () => getCountries(),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['packages', { search, country }],
    queryFn: () =>
      getPackages({
        ...(search ? { search } : {}),
        ...(country ? { country } : {}),
      }),
  })

  const rows = asRows(data)
  const countryOptions = asRows(countries).map((c) => ({
    value: c.id,
    label: c.name,
  }))

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '104px 24px 48px' }}>
      <Title level={2}>All packages</Title>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={14} md={16}>
          <Input.Search
            placeholder="Search packages…"
            allowClear
            onSearch={setSearch}
            onChange={(e) => !e.target.value && setSearch('')}
          />
        </Col>
        <Col xs={24} sm={10} md={8}>
          <Select
            placeholder="Filter by country"
            allowClear
            style={{ width: '100%' }}
            options={countryOptions}
            onChange={(v) => setCountry(v ?? null)}
          />
        </Col>
      </Row>

      {isLoading ? (
        <Spin />
      ) : rows.length === 0 ? (
        <Empty description="No packages match your search" />
      ) : (
        <Row gutter={[16, 16]}>
          {rows.map((pkg) => (
            <Col xs={24} sm={12} md={8} key={pkg.id}>
              <PackageCard pkg={pkg} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  )
}
