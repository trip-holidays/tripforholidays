import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Image,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Switch,
  Typography,
  Upload,
  message,
} from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  MinusCircleOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  createPackage,
  getCountries,
  getPackage,
  updatePackage,
} from '../api/catalog'
import { uploadFile } from '../api/uploads'

const { Title } = Typography

const fileListFromEvent = (e) => (Array.isArray(e) ? e : e?.fileList)

// A repeatable list of plain strings.
function StringList({ name, label, placeholder }) {
  return (
    <Form.List name={name}>
      {(fields, { add, remove }) => (
        <div>
          <Divider orientation="left" plain>{label}</Divider>
          {fields.map((field) => (
            <Space key={field.key} style={{ display: 'flex', marginBottom: 8 }}>
              <Form.Item {...field} noStyle>
                <Input placeholder={placeholder} style={{ width: 420 }} />
              </Form.Item>
              <MinusCircleOutlined onClick={() => remove(field.name)} />
            </Space>
          ))}
          <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
            Add {label.toLowerCase()}
          </Button>
        </div>
      )}
    </Form.List>
  )
}

export default function PackageForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [form] = Form.useForm()
  const [selectedCountry, setSelectedCountry] = useState(null)
  const [existingCover, setExistingCover] = useState('')
  const [gallery, setGallery] = useState([]) // array of URLs
  const [saving, setSaving] = useState(false)

  const { data: countriesData } = useQuery({
    queryKey: ['countries'],
    queryFn: getCountries,
  })
  const { data: pkg } = useQuery({
    queryKey: ['package', id],
    queryFn: () => getPackage(id),
    enabled: isEdit,
  })

  useEffect(() => {
    if (pkg) {
      form.setFieldsValue({
        title: pkg.title,
        country_id: pkg.country_id,
        state: pkg.state || undefined,
        price: Number(pkg.price),
        duration_days: pkg.duration_days,
        duration_nights: pkg.duration_nights,
        summary: pkg.summary,
        description: pkg.description,
        highlights: pkg.highlights || [],
        inclusions: pkg.inclusions || [],
        exclusions: pkg.exclusions || [],
        itinerary: pkg.itinerary || [],
        is_featured: pkg.is_featured,
        is_active: pkg.is_active,
      })
      setSelectedCountry(pkg.country_id)
      setExistingCover(pkg.cover_url || '')
      setGallery(pkg.gallery_urls || [])
    }
  }, [pkg, form])

  const countries = countriesData?.results || []
  const countryOptions = countries.map((c) => ({ value: c.id, label: c.name }))
  const stateOptions = (
    countries.find((c) => String(c.id) === String(selectedCountry))?.states || []
  ).map((s) => ({ value: s.name, label: s.name }))

  const save = useMutation({
    mutationFn: (payload) =>
      isEdit ? updatePackage(id, payload) : createPackage(payload),
    onSuccess: () => {
      message.success(isEdit ? 'Package updated' : 'Package created')
      qc.invalidateQueries({ queryKey: ['packages'] })
      navigate('/packages')
    },
  })

  const onFinish = async (values) => {
    setSaving(true)
    try {
      // Upload a new cover file if one was picked; else keep existing URL.
      let cover_url = existingCover
      const coverFile = values.cover_image?.[0]?.originFileObj
      if (coverFile) cover_url = await uploadFile(coverFile)

      // Upload any newly added gallery files, append to existing URLs.
      const newFiles = (values.gallery_images || [])
        .map((f) => f.originFileObj)
        .filter(Boolean)
      const uploaded = []
      for (const f of newFiles) uploaded.push(await uploadFile(f))
      const gallery_urls = [...gallery, ...uploaded]

      const payload = {
        title: values.title,
        country_id: values.country_id,
        state: values.state || '',
        price: values.price,
        duration_days: values.duration_days,
        duration_nights: values.duration_nights,
        summary: values.summary || '',
        description: values.description || '',
        cover_url,
        gallery_urls,
        highlights: (values.highlights || []).filter(Boolean),
        inclusions: (values.inclusions || []).filter(Boolean),
        exclusions: (values.exclusions || []).filter(Boolean),
        itinerary: (values.itinerary || []).filter((i) => i && i.title),
        is_featured: !!values.is_featured,
        is_active: values.is_active !== false,
      }
      await save.mutateAsync(payload)
    } catch (err) {
      message.error(err.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ maxWidth: 860 }}>
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/packages')}
        style={{ paddingLeft: 0 }}
      >
        Back to packages
      </Button>
      <Title level={3}>{isEdit ? 'Edit package' : 'New package'}</Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          is_active: true, is_featured: false, duration_days: 1, duration_nights: 0,
          highlights: [], inclusions: [], exclusions: [], itinerary: [],
        }}
      >
        <Card style={{ marginBottom: 16 }}>
          <Form.Item name="title" label="Title" rules={[{ required: true }]}>
            <Input placeholder="e.g. Golden Triangle Tour" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="country_id" label="Country" rules={[{ required: true }]}>
                <Select
                  placeholder="Select country"
                  options={countryOptions}
                  onChange={(v) => {
                    setSelectedCountry(v)
                    form.setFieldsValue({ state: undefined })
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="state" label="State / Region">
                <Select
                  placeholder="Select state (optional)"
                  options={stateOptions}
                  allowClear
                  disabled={!selectedCountry}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="price" label="Price (₹)" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="duration_days" label="Days">
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="duration_nights" label="Nights">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="summary" label="Summary (shown on cards)">
            <Input maxLength={300} placeholder="One-line teaser" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={4} placeholder="Full description…" />
          </Form.Item>
          <Space size="large">
            <Form.Item name="is_featured" label="Featured" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="is_active" label="Active (visible)" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Card>

        <Card style={{ marginBottom: 16 }} title="Images">
          {existingCover && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ color: '#888', marginBottom: 4 }}>Current cover:</div>
              <Image src={existingCover} width={160} />
            </div>
          )}
          <Form.Item
            name="cover_image"
            label="Cover image (upload to replace)"
            valuePropName="fileList"
            getValueFromEvent={fileListFromEvent}
          >
            <Upload beforeUpload={() => false} maxCount={1} listType="picture" accept="image/*">
              <Button icon={<UploadOutlined />}>Select cover</Button>
            </Upload>
          </Form.Item>

          <Form.Item
            name="gallery_images"
            label="Add gallery images"
            valuePropName="fileList"
            getValueFromEvent={fileListFromEvent}
          >
            <Upload beforeUpload={() => false} multiple listType="picture-card" accept="image/*">
              <div><PlusOutlined /><div style={{ marginTop: 4 }}>Add</div></div>
            </Upload>
          </Form.Item>

          {gallery.length > 0 && (
            <>
              <Divider orientation="left" plain>Existing gallery</Divider>
              <Space wrap>
                {gallery.map((url, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <Image src={url} width={100} height={80} style={{ objectFit: 'cover' }} />
                    <Button
                      size="small" danger icon={<DeleteOutlined />}
                      onClick={() => setGallery(gallery.filter((_, j) => j !== i))}
                      style={{ position: 'absolute', top: 2, right: 2 }}
                    />
                  </div>
                ))}
              </Space>
            </>
          )}
        </Card>

        <Card style={{ marginBottom: 16 }} title="Details">
          <StringList name="highlights" label="Highlights" placeholder="e.g. Visit the Taj Mahal" />
          <StringList name="inclusions" label="Inclusions" placeholder="e.g. Breakfast included" />
          <StringList name="exclusions" label="Exclusions" placeholder="e.g. Airfare not included" />

          <Divider orientation="left" plain>Itinerary</Divider>
          <Form.List name="itinerary">
            {(fields, { add, remove }) => (
              <div>
                {fields.map((field) => (
                  <Row gutter={8} key={field.key} style={{ marginBottom: 8 }} align="middle">
                    <Col span={3}>
                      <Form.Item {...field} name={[field.name, 'day']} noStyle>
                        <InputNumber min={1} placeholder="Day" style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col span={7}>
                      <Form.Item {...field} name={[field.name, 'title']} noStyle>
                        <Input placeholder="Title" />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item {...field} name={[field.name, 'detail']} noStyle>
                        <Input placeholder="Detail" />
                      </Form.Item>
                    </Col>
                    <Col span={2}>
                      <MinusCircleOutlined onClick={() => remove(field.name)} />
                    </Col>
                  </Row>
                ))}
                <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                  Add day
                </Button>
              </div>
            )}
          </Form.List>
        </Card>

        <Space>
          <Button type="primary" htmlType="submit" loading={saving} size="large">
            {isEdit ? 'Save changes' : 'Create package'}
          </Button>
          <Button onClick={() => navigate('/packages')} size="large">Cancel</Button>
        </Space>
      </Form>
    </div>
  )
}
