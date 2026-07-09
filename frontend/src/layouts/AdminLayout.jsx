import {
  AppstoreOutlined,
  DashboardOutlined,
  GlobalOutlined,
  LogoutOutlined,
  MailOutlined,
} from '@ant-design/icons'
import { Avatar, Dropdown, Layout, Menu } from 'antd'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const { Sider, Header, Content } = Layout

const menuItems = [
  { key: '/admin', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/admin/packages', icon: <AppstoreOutlined />, label: 'Packages' },
  { key: '/admin/countries', icon: <GlobalOutlined />, label: 'Countries & States' },
  { key: '/admin/enquiries', icon: <MailOutlined />, label: 'Enquiries' },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  // Pick the longest matching menu key so /admin/packages/new selects Packages.
  const selected =
    menuItems
      .map((i) => i.key)
      .filter((k) => location.pathname === k || location.pathname.startsWith(k + '/'))
      .sort((a, b) => b.length - a.length)[0] || '/admin'

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={220}>
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#5eead4',
            fontWeight: 700,
            fontSize: 16,
          }}
        >
          ✈ TFH Admin
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selected]}
          onClick={({ key }) => navigate(key)}
          items={menuItems}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            paddingInline: 24,
            borderBottom: '1px solid #eee',
          }}
        >
          <Dropdown
            menu={{
              items: [
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: 'Logout',
                  onClick: handleLogout,
                },
              ],
            }}
          >
            <span style={{ cursor: 'pointer' }}>
              <Avatar style={{ background: '#0f766e', marginRight: 8 }}>
                {user?.username?.[0]?.toUpperCase() || 'A'}
              </Avatar>
              {user?.username}
            </span>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
