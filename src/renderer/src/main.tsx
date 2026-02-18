import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter } from 'react-router-dom'
import { ConfigProvider, theme } from 'antd'
import enUS from 'antd/locale/en_US'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000
    }
  }
})

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        locale={enUS}
        theme={{
          algorithm: theme.defaultAlgorithm,
          token: {
            colorPrimary: '#2563eb',
            colorBgContainer: '#ffffff',
            colorBgLayout: '#f0f2f5',
            borderRadius: 6,
            borderRadiusLG: 8,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            fontSize: 14,
            colorTextHeading: '#0f1629',
            colorText: '#374151',
            colorTextSecondary: '#6b7280',
            colorBorder: '#e5e7eb',
            boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
            boxShadowSecondary: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
          },
          components: {
            Card: {
              headerBg: 'transparent',
              paddingLG: 20
            },
            Table: {
              headerBg: '#f8fafc',
              headerColor: '#374151',
              rowHoverBg: '#f8fafc'
            },
            Menu: {
              darkItemBg: '#0f1629',
              darkSubMenuItemBg: '#0f1629',
              darkItemSelectedBg: '#2563eb',
              darkItemHoverBg: '#1e2a4a',
              darkItemColor: '#94a3b8',
              darkItemSelectedColor: '#ffffff'
            },
            Button: {
              primaryShadow: 'none'
            }
          }
        }}
      >
        <HashRouter>
          <App />
        </HashRouter>
      </ConfigProvider>
    </QueryClientProvider>
  </React.StrictMode>
)
