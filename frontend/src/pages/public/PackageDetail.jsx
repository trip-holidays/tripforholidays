import { useMutation, useQuery } from '@tanstack/react-query'
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  List,
  Row,
  Spin,
  Steps,
  Tag,
  Typography,
  message,
} from 'antd'
import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { Link, useParams } from 'react-router-dom'
import { getPackage } from '../../api/catalog'
import { createEnquiry } from '../../api/enquiries'
import { formatINR } from '../../utils/format'

const { Title, Paragraph, Text } = Typography

export default function PackageDetail() {
  const { slug } = useParams()
  const [form] = Form.useForm()

  const { data: pkg, isLoading } = useQuery({
    queryKey: ['package', slug],
    queryFn: () => getPackage(slug),
  })

  const enquiry = useMutation({
    mutationFn: (values) =>
      createEnquiry({
        ...values,
        package: pkg.id,
        travel_date: values.travel_date
          ? values.travel_date.format('YYYY-MM-DD')
          : null,
      }),
    onSuccess: () => {
      message.success('Thank you! Your enquiry has been sent.')
      form.resetFields()
    },
    onError: (err) =>
      message.error(err.response?.data?.detail || 'Could not send enquiry'),
  })

  if (isLoading) return <Spin style={{ margin: 40 }} />
  if (!pkg) return <Empty description="Package not found" style={{ margin: 40 }} />

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '104px 24px 48px' }}>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/packages">Packages</Link> },
          {
            title: (
              <Link to={`/destinations/${pkg.country}`}>{pkg.country_name}</Link>
            ),
          },
          { title: pkg.title },
        ]}
      />

      <Row gutter={32}>
        {/* Main content */}
        <Col xs={24} md={15}>
          {pkg.cover_image && (
            <Image
              src={pkg.cover_image}
              alt={pkg.title}
              width="100%"
              style={{ borderRadius: 12, maxHeight: 380, objectFit: 'cover' }}
            />
          )}

          <Title level={2} style={{ marginTop: 20 }}>
            {pkg.title}
          </Title>
          <div style={{ marginBottom: 12 }}>
            <Tag color="teal">
              {pkg.country_name}
              {pkg.state_name ? `, ${pkg.state_name}` : ''}
            </Tag>
            <Tag>
              {pkg.duration_days} Days / {pkg.duration_nights} Nights
            </Tag>
          </div>

          {pkg.summary && <Paragraph strong>{pkg.summary}</Paragraph>}
          {pkg.description && (
            <Paragraph style={{ whiteSpace: 'pre-line' }}>
              {pkg.description}
            </Paragraph>
          )}

          {pkg.highlights?.length > 0 && (
            <>
              <Divider orientation="left">Highlights</Divider>
              <List
                size="small"
                dataSource={pkg.highlights}
                renderItem={(h) => (
                  <List.Item>
                    <CheckOutlined style={{ color: '#0f766e', marginRight: 8 }} />
                    {h}
                  </List.Item>
                )}
              />
            </>
          )}

          {pkg.itinerary?.length > 0 && (
            <>
              <Divider orientation="left">Itinerary</Divider>
              <Steps
                direction="vertical"
                current={-1}
                items={pkg.itinerary.map((d) => ({
                  title: `Day ${d.day}: ${d.title}`,
                  description: d.detail,
                  status: 'process',
                }))}
              />
            </>
          )}

          <Row gutter={16}>
            {pkg.inclusions?.length > 0 && (
              <Col xs={24} sm={12}>
                <Divider orientation="left">Inclusions</Divider>
                <List
                  size="small"
                  dataSource={pkg.inclusions}
                  renderItem={(i) => (
                    <List.Item>
                      <CheckOutlined style={{ color: '#16a34a', marginRight: 8 }} />
                      {i}
                    </List.Item>
                  )}
                />
              </Col>
            )}
            {pkg.exclusions?.length > 0 && (
              <Col xs={24} sm={12}>
                <Divider orientation="left">Exclusions</Divider>
                <List
                  size="small"
                  dataSource={pkg.exclusions}
                  renderItem={(i) => (
                    <List.Item>
                      <CloseOutlined style={{ color: '#dc2626', marginRight: 8 }} />
                      {i}
                    </List.Item>
                  )}
                />
              </Col>
            )}
          </Row>

          {pkg.images?.length > 0 && (
            <>
              <Divider orientation="left">Gallery</Divider>
              <Image.PreviewGroup>
                <Row gutter={[8, 8]}>
                  {pkg.images.map((img) => (
                    <Col xs={12} sm={8} key={img.id}>
                      <Image
                        src={img.image}
                        alt={img.caption}
                        style={{
                          borderRadius: 8,
                          height: 120,
                          width: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </Col>
                  ))}
                </Row>
              </Image.PreviewGroup>
            </>
          )}
        </Col>

        {/* Enquiry sidebar */}
        <Col xs={24} md={9}>
          <Card style={{ position: 'sticky', top: 88 }}>
            <Text type="secondary">Starting from</Text>
            <Title level={2} style={{ margin: '4px 0 16px', color: '#0f766e' }}>
              {formatINR(pkg.price)}
            </Title>
            <Divider>Enquire about this trip</Divider>
            <Form
              form={form}
              layout="vertical"
              onFinish={(v) => enquiry.mutate(v)}
            >
              <Form.Item
                name="name"
                rules={[{ required: true, message: 'Please enter your name' }]}
              >
                <Input placeholder="Your name" />
              </Form.Item>
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  { type: 'email', message: 'Enter a valid email' },
                ]}
              >
                <Input placeholder="Email" />
              </Form.Item>
              <Form.Item name="phone">
                <Input placeholder="Phone (optional)" />
              </Form.Item>
              <Row gutter={8}>
                <Col span={14}>
                  <Form.Item name="travel_date">
                    <DatePicker style={{ width: '100%' }} placeholder="Travel date" />
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item name="num_travelers" initialValue={1}>
                    <InputNumber
                      min={1}
                      style={{ width: '100%' }}
                      addonAfter="pax"
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="message">
                <Input.TextArea rows={3} placeholder="Anything specific?" />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={enquiry.isPending}
              >
                Send enquiry
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
