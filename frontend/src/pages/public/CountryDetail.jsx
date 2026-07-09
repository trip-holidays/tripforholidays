import { useQuery } from '@tanstack/react-query'
import { Breadcrumb, Col, Empty, Radio, Row, Spin, Typography } from 'antd'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCountry, getPackages } from '../../api/catalog'
import { asRows } from '../../utils/format'
import PackageCard from '../../components/PackageCard'

const { Title, Paragraph } = Typography

export default function CountryDetail() {
  const { countrySlug } = useParams()
  const [stateFilter, setStateFilter] = useState(null)

  const { data: country, isLoading: loadingCountry } = useQuery({
    queryKey: ['country', countrySlug],
    queryFn: () => getCountry(countrySlug),
  })

  const { data: packages, isLoading: loadingPkgs } = useQuery({
    queryKey: ['packages', { country: country?.id, state: stateFilter }],
    queryFn: () =>
      getPackages({
        country: country.id,
        ...(stateFilter ? { state: stateFilter } : {}),
      }),
    enabled: !!country?.id,
  })

  if (loadingCountry) return <Spin style={{ margin: 40 }} />
  if (!country) return <Empty description="Destination not found" style={{ margin: 40 }} />

  const rows = asRows(packages)

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '104px 24px 48px' }}>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/destinations">Destinations</Link> },
          { title: country.name },
        ]}
      />
      <Title level={2}>{country.name}</Title>
      {country.description && (
        <Paragraph style={{ color: '#475569', maxWidth: 760 }}>
          {country.description}
        </Paragraph>
      )}

      {country.states?.length > 0 && (
        <Radio.Group
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          style={{ marginBottom: 24 }}
          buttonStyle="solid"
        >
          <Radio.Button value={null}>All</Radio.Button>
          {country.states.map((s) => (
            <Radio.Button key={s.id} value={s.id}>
              {s.name}
            </Radio.Button>
          ))}
        </Radio.Group>
      )}

      {loadingPkgs ? (
        <Spin />
      ) : rows.length === 0 ? (
        <Empty description="No packages here yet" />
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
