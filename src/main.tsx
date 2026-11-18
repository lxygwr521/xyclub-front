import router from '@/router'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router-dom'
import store from './store/index.ts'

import './main.less'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <ConfigProvider
    locale={zhCN}
    theme={{
      token: {
        colorPrimary: '#315fce',
        colorText: '#24334b',
        colorTextSecondary: '#596980',
        colorBorder: '#e3e8f0',
        borderRadius: 8,
        controlHeight: 36,
        fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif'
      }
    }}
  >
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </ConfigProvider>
)
