import { useMutation } from '@tanstack/react-query'
import { Button, Card, Form, Input, Typography, message } from 'antd'
import { createEnquiry } from '../../api/enquiries'

const { Title, Paragraph } = Typography

export default function Contact() {
  const [form] = Form.useForm()

  const enquiry = useMutation({
    mutationFn: (values) => createEnquiry(values),
    onSuccess: () => {
      message.success('Thanks for reaching out! We will get back to you soon.')
      form.resetFields()
    },
    onError: (err) =>
      message.error(err.response?.data?.detail || 'Could not send message'),
  })

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '104px 24px 48px' }}>
      <Title level={2}>Contact us</Title>
      <Paragraph type="secondary">
        Have a question or a custom trip in mind? Send us a message.
      </Paragraph>
      <Card>
        <Form form={form} layout="vertical" onFinish={(v) => enquiry.mutate(v)}>
          <Form.Item
            name="name"
            label="Name"
            rules={[{ required: true, message: 'Please enter your name' }]}
          >
            <Input placeholder="Your name" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Enter a valid email' },
            ]}
          >
            <Input placeholder="Email" />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input placeholder="Phone (optional)" />
          </Form.Item>
          <Form.Item
            name="message"
            label="Message"
            rules={[{ required: true, message: 'Please enter a message' }]}
          >
            <Input.TextArea rows={4} placeholder="How can we help?" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={enquiry.isPending}>
            Send message
          </Button>
        </Form>
      </Card>
    </div>
  )
}
