import { HistoryOutlined, LikeOutlined, LoginOutlined, SettingOutlined, UserOutlined } from '@ant-design/icons'
import TopMenu from '@components/top-menu'
import HeadImg from '@imgs/head.jpg'
import LoginQrcode from '@imgs/personal_qr_code.jpg'
import { modelConfigPath } from '@utils/model-config'
import req from '@utils/request'
import { Button, Dropdown, Input, Modal, Popover, Space, message } from 'antd'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'

import './index.less'

const { Search } = Input

const menuItems = [
  {
    label: '个人中心',
    key: 1,
    icon: <UserOutlined style={{ fontSize: '16px' }} />,
    path: '/user-info'
  },
  {
    label: '模型配置',
    key: 'model-config',
    icon: <SettingOutlined style={{ fontSize: '16px' }} />,
    path: modelConfigPath
  },
  {
    label: '我的点赞',
    key: 3,
    icon: <LikeOutlined style={{ fontSize: '16px' }} />,
    path: '/personal-center/1'
  },
  {
    label: '历史面试',
    key: 6,
    icon: <HistoryOutlined style={{ fontSize: '16px' }} />,
    path: '/inter-history'
  },
  {
    type: 'divider'
  },
  {
    label: '退出',
    key: 4,
    icon: <LoginOutlined style={{ fontSize: '16px' }} />
  }
]

const discoverItems = [
  {
    title: '联系我',
    subTitle: '一键添加鸡哥微信',
    key: 'wechat'
  },
  {
    title: '跟我做',
    subTitle: '从0到1做鸡翅Club项目',
    key: 'club',
    path: 'https://www.yuque.com/jingdianjichi/gb9bgl/zod2490hhixazf6n?singleDoc#%20%E3%80%8A%E9%B8%A1%E7%BF%85Club%E9%A1%B9%E7%9B%AE%E4%BB%8B%E7%BB%8D%E3%80%8B'
  },
  {
    title: '更深入',
    subTitle: '从0到1做企业级框架项目',
    key: 'deep',
    path: 'https://www.yuque.com/jingdianjichi/gb9bgl/rliblb1tvthnl6k3?singleDoc#%20%E3%80%8Aape-frame%E9%A1%B9%E7%9B%AE%E4%BB%8B%E7%BB%8D%E3%80%8B'
  },
  {
    title: '加星球',
    subTitle: '一键进入鸡哥的知识星球',
    key: 'star',
    path: 'https://www.yuque.com/jingdianjichi/gb9bgl/ko3bclqhtuu8uif0?singleDoc#%20%E3%80%8A%E7%9F%A5%E8%AF%86%E6%98%9F%E7%90%83%E5%AE%A3%E4%BC%A0%E3%80%8B'
  }
]

const Header = () => {
  const { pathname } = window.location
  const navigate = useNavigate()

  const { userInfo } = useSelector(store => store.userInfo)

  const handleMenuClick = e => {
    const userInfoStorage = localStorage.getItem('userInfo')
    if (!userInfoStorage) {
      return message.info('请登录')
    }
    const { loginId } = JSON.parse(userInfoStorage)
    if (e.key == 4) {
      Modal.confirm({
        title: '退出提示',
        content: '确定退出当前用户登录吗？',
        okText: '确定',
        cancelText: '取消',
        onOk: () => {
          req(
            {
              method: 'get',
              url: '/user/logOut',
              params: {
                userName: loginId
              }
            },
            '/auth'
          ).then(res => {
            if (res.success) {
              localStorage.removeItem('userInfo')
              message.info('退出成功')
              setTimeout(() => {
                navigate('/login')
              }, 500)
            }
          })
        }
      })
    } else {
      const path = menuItems.find(item => String(item.key) === e.key)?.path
      if (path) navigate(path)
    }
  }

  const handleJump = value => {
    if (!value) {
      return message.warning('请输入想搜索的东西哦~~')
    }
    navigate('/search-detail?t=' + value)
  }

  const goPath = item => {
    if (item.path) {
      window.open(item.path, '_blank')
    }
  }

  return (
    <div className='head-navigator-box'>
      <div className='head-navigator'>
        <div className='head-navigator-left'>
          <div className='head-navigator-logo'>xyClub</div>
          <TopMenu />
        </div>
        <div className='head-navigator-user-box'>
          <Dropdown
            placement='bottom'
            destroyPopupOnHide
            dropdownRender={() => {
              return (
                <div className='drop-down-box'>
                  <Space size='large'>
                    {discoverItems.map(item => {
                      return (
                        <div className='drop-down-item' key={item.key} onClick={() => goPath(item)}>
                          {item.key === 'wechat' ? (
                            <>
                              <Popover
                                zIndex={2000}
                                placement='bottom'
                                content={() => {
                                  return (
                                    <div>
                                      <img src={LoginQrcode} />
                                    </div>
                                  )
                                }}
                              >
                                <div className='drop-down-item-title'>{item.title}</div>
                                <div className='drop-down-item-content'>{item.subTitle}</div>
                              </Popover>
                            </>
                          ) : (
                            <>
                              <div className='drop-down-item-title'>{item.title}</div>
                              <div className='drop-down-item-content'>{item.subTitle}</div>
                            </>
                          )}
                        </div>
                      )
                    })}
                  </Space>
                </div>
              )
            }}
          >
            {/* <Button type='link'>升职加薪必看</Button> */}
          </Dropdown>
          {'/question-bank' == pathname && (
            <div className='head-navigator-input-box'>
              <Search
                placeholder='请输入感兴趣的内容～'
                onSearch={value => {
                  handleJump(value)
                }}
                style={{ width: 300, borderRadius: '10px' }}
              />
            </div>
          )}
          {'/login' !== pathname && (
            <div className='head-navigator-user-img'>
              <Dropdown
                menu={{
                  items: menuItems,
                  onClick: handleMenuClick
                }}
                placement='bottomRight'
                trigger={['click']}
                destroyPopupOnHide
                getPopupContainer={trigger => trigger.parentElement ?? document.body}
                overlayClassName='head-avatar-dropdown'
              >
                <button type='button' className='head-avatar-trigger' aria-label='打开用户菜单'>
                  <img src={userInfo.avatar || HeadImg} alt='' />
                </button>
              </Dropdown>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
export default Header
