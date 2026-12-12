import { updateDeepSeekKey, useDeepSeekKey, useModelAccountId } from '@utils/model-config'
import { Alert, Button, Card, Input, Space, Tag } from 'antd'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './index.module.less'

function DeepSeekConfig({ accountId }: { accountId: string }) {
  const savedKey = useDeepSeekKey(accountId)
  const [draftKey, setDraftKey] = useState<string>()
  const inputValue = draftKey ?? savedKey
  const configured = Boolean(savedKey)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  function update(remove: boolean) {
    setError('')
    setNotice('')
    const key = inputValue.trim()
    if (!remove && !/^[a-zA-Z0-9_-]{8,256}$/.test(key)) {
      setError('请输入有效格式的 DeepSeek API Key。')
      return
    }
    try {
      updateDeepSeekKey(accountId, remove ? '' : key)
      setDraftKey(undefined)
      setNotice(remove ? '已清除本机保存的 Key。' : 'Key 已保存在此浏览器，可以返回模拟面试。')
    } catch {
      setError('操作失败，请确认仍在使用当前账号，并允许此站点使用浏览器存储。')
    }
  }

  return (
    <Card title='DeepSeek' extra={<Tag color={configured ? 'success' : 'default'}>{configured ? '已保存' : '未配置'}</Tag>}>
      <form className={styles.form} onSubmit={event => {
        event.preventDefault()
        update(false)
      }}>
        <div>
          <label htmlFor='deepseek-api-key'>DeepSeek API Key</label>
          <Input.Password
            id='deepseek-api-key'
            autoComplete='off'
            visibilityToggle={false}
            maxLength={256}
            aria-describedby='deepseek-key-storage'
            placeholder={configured ? '输入新的 Key 以替换' : '粘贴你的 DeepSeek API Key'}
            value={inputValue}
            onChange={event => setDraftKey(event.target.value)}
          />
        </div>
        <p id='deepseek-key-storage' className={styles.hint}>Key 以明文保存在当前浏览器。出题和评分时会使用这把 Key，费用由你的 DeepSeek 账号承担。</p>
        {error && <Alert type='error' message={error} showIcon />}
        {notice && <Alert type='success' message={notice} role='status' showIcon />}
        <Space wrap>
          <Button type='primary' htmlType='submit' disabled={!inputValue.trim()}>保存 Key</Button>
          {configured && <Button onClick={() => update(true)}>清除 Key</Button>}
        </Space>
      </form>
    </Card>
  )
}

export default function ModelConfig() {
  const accountId = useModelAccountId()

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h1>模型配置</h1>
      </div>
      {accountId ? <DeepSeekConfig key={accountId} accountId={accountId} /> : (
        <Alert type='info' showIcon message='请登录后配置 DeepSeek API Key。' action={<Link to='/login'>去登录</Link>} />
      )}
    </main>
  )
}
