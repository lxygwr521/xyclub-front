import { Alert, Card, Empty, List, Pagination, Tag } from 'antd'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { interviewRequest, Session, sessionLabels } from '../api'
import styles from '../index.module.less'

export default function MockInterviewHistory() {
  const [records, setRecords] = useState<Session[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    interviewRequest<{ records: Session[]; total: number }>(`?pageNo=${page}&pageSize=20`)
      .then(data => { if (active) { setRecords(data.records); setTotal(data.total) } })
      .catch(cause => { if (active) setError(cause.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page])

  return (
    <main className={styles.page} aria-busy={loading}>
      <div className={styles.heading}><h1>面试历史</h1><Link to='/inter-list'>开始新面试</Link></div>
      {error ? <Alert type='error' message={error} showIcon /> : <Card>
        <List loading={loading} dataSource={records} rowKey='id' locale={{ emptyText: <Empty description='暂无面试记录' /> }}
          renderItem={item => (
            <List.Item>
              <List.Item.Meta title={<Link to={`/inter-detail/${item.id}`}>{item.targetRole}</Link>}
                description={new Date(item.createdTime).toLocaleString()} />
              <Tag>{sessionLabels[item.status]}{item.status === 'COMPLETED' && ` · ${item.totalScore} 分`}</Tag>
            </List.Item>
          )} />
        {total > 20 && <Pagination current={page} total={total} pageSize={20} showSizeChanger={false} onChange={setPage} />}
      </Card>}
    </main>
  )
}
