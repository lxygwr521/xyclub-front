import { getDeepSeekKey, useDeepSeekKeyConfigured, useModelAccountId } from '@utils/model-config'
import { Alert, Button, Card, Checkbox, Input, Modal, Space, Tag } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { errorMessage, InterviewError, interviewRequest, InterviewView, sessionLabels } from './api'
import styles from './index.module.less'

function InterviewRoom({ id, accountId, onCreate }: { id: string; accountId: string; onCreate: (id: number) => void }) {
  const [view, setView] = useState<InterviewView>()
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [role, setRole] = useState('')
  const [summary, setSummary] = useState('')
  const [consent, setConsent] = useState(false)
  const keyConfigured = useDeepSeekKeyConfigured(accountId)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const running = useRef(false)
  const createRequest = useRef<{ role: string; summary: string; id: string }>()
  const pending = useRef<{ action: string; operationId: string; retryOf?: string }>()
  const viewRef = useRef<InterviewView>()

  function accept(data: InterviewView) {
    viewRef.current = data
    setView(data)
    const saved: Record<number, string> = {}
    data.questions.forEach(question => { saved[question.id] = question.userAnswer || '' })
    setAnswers(saved)
  }

  async function read(sessionId: number | string) {
    const data = await interviewRequest<InterviewView>(`/${sessionId}`)
    return data.session.status === 'COMPLETED' ? interviewRequest<InterviewView>(`/${sessionId}/report`) : data
  }

  function showError(cause: unknown) {
    setError(cause instanceof InterviewError && cause.reference ? `${cause.message}（排障号 ${cause.reference}）`
      : cause instanceof Error ? cause.message : errorMessage())
  }

  useEffect(() => {
    if (!id || viewRef.current?.session.id.toString() === id) return
    let active = true
    read(id).then(data => { if (active) accept(data) }).catch(cause => { if (active) showError(cause) })
    return () => { active = false }
  }, [id])

  const sessionId = view?.session.id
  const operation = view?.operation
  useEffect(() => {
    if (!sessionId || operation?.status !== 'RUNNING') return
    let active = true
    let timer: number
    const poll = async () => {
      try {
        const data = await read(sessionId)
        if (!active) return
        accept(data)
        if (data.operation?.status === 'RUNNING') timer = window.setTimeout(poll, 2000)
      } catch (cause) {
        if (active) showError(cause)
      }
    }
    timer = window.setTimeout(poll, 2000)
    return () => { active = false; window.clearTimeout(timer) }
  }, [sessionId, operation?.status])

  async function run(action: () => Promise<void>) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (cause) {
      showError(cause)
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  async function callModel(current: InterviewView, action: 'generate' | 'score') {
    const last = current.operation
    if (last?.status === 'RUNNING') return
    if (last && ['FAILED', 'UNKNOWN'].includes(last.status) && !window.confirm('重试会发送新的请求，可能产生额外费用。是否继续？')) return
    if (pending.current?.action !== action || pending.current.retryOf !== last?.operationId) {
      pending.current = { action, operationId: crypto.randomUUID(), retryOf: last?.operationId }
    }
    const { operationId, retryOf } = pending.current
    try {
      let data = await interviewRequest<InterviewView>(`/${current.session.id}/${action}`, 'POST', { operationId, retryOf }, {
        accountId,
        keyRequired: action === 'generate' || hasAnswer(current)
      })
      if (data.session.status === 'COMPLETED') data = await read(current.session.id)
      accept(data)
      pending.current = undefined
    } catch (cause) {
      if (cause instanceof InterviewError && cause.code === 'NETWORK') {
        // 只查状态。请求超时后交由用户确认，再决定是否发起新的计费操作。
        try { accept(await read(current.session.id)) } catch { /* 保留本次操作 ID */ }
      }
      throw cause
    }
  }

  function start() {
    return run(async () => {
      if (view) return callModel(view, 'generate')
      if (!createRequest.current || createRequest.current.role !== role || createRequest.current.summary !== summary) {
        createRequest.current = { role, summary, id: crypto.randomUUID() }
      }
      const draft = await interviewRequest<InterviewView>('', 'POST', {
        clientRequestId: createRequest.current.id,
        targetRole: role,
        resumeSummary: summary
      })
      accept(draft)
      onCreate(draft.session.id)
      await callModel(draft, 'generate')
    })
  }

  function save(submit: boolean) {
    return run(async () => {
      if (!view) return
      const updated = await interviewRequest<InterviewView>(`/${view.session.id}/${submit ? 'submit' : 'answers'}`, submit ? 'POST' : 'PUT', {
        version: view.session.version,
        answers: view.questions.map(question => ({ questionId: question.id, answer: answers[question.id] || '' }))
      })
      accept(updated)
      setConfirmSubmit(false)
      if (submit && updated.session.status === 'SUBMITTED' && (!hasAnswer(updated) || getDeepSeekKey(accountId))) {
        await callModel(updated, 'score')
      } else {
        setNotice(submit ? '作答已提交。' : '草稿已保存。')
      }
    })
  }

  const status = view?.session.status
  const waiting = busy || operation?.status === 'RUNNING'
  const needKey = Boolean(view && hasAnswer(view))
  const transportReady = window.isSecureContext && typeof crypto.randomUUID === 'function'

  return (
    <main className={styles.page} aria-busy={waiting}>
      <div className={styles.heading}>
        <h1>{view?.session.targetRole || '智能模拟面试'}</h1>
        <Link to='/inter-history'>面试历史</Link>
      </div>
      {status && <Tag>{sessionLabels[status]}</Tag>}
      {!transportReady && <Alert type='warning' message='请通过 HTTPS 或本机地址使用智能面试。' showIcon />}
      {error && <Alert type='error' message={error} showIcon />}
      {notice && <Alert type='success' message={notice} role='status' showIcon />}
      {operation?.errorCode && <Alert type='warning' message={errorMessage(operation.errorCode)} showIcon />}
      {waiting && <p role='status'>正在处理，请稍候。</p>}
      {id && !view && !error && <p role='status'>正在读取面试记录。</p>}

      {(!id && !view || status === 'DRAFT') && (
        <Card title='根据简历出题'>
          {!view && <>
            <div className={styles.field}>
              <label htmlFor='interview-role'>目标岗位</label>
              <Input id='interview-role' placeholder='例如 Java 后端开发' maxLength={80} value={role} onChange={event => setRole(event.target.value)} disabled={waiting} />
            </div>
            <div className={styles.field}>
              <label htmlFor='interview-resume'>脱敏简历摘要</label>
              <Input.TextArea id='interview-resume' placeholder='填写项目经历、个人职责及相关技术。请移除姓名、电话等个人信息。' rows={6} showCount maxLength={3000} value={summary} onChange={event => setSummary(event.target.value)} disabled={waiting} />
            </div>
            <Checkbox checked={consent} onChange={event => setConsent(event.target.checked)} disabled={waiting}>确认将以上摘要和岗位发送给 DeepSeek 出题</Checkbox>
          </>}
          {view && <details><summary>查看将发送给 DeepSeek 的摘要</summary><p className={styles.text}>{view.session.resumeSummary}</p></details>}
          {!keyConfigured && <p className={styles.modelConfigHint}>{errorMessage('MODEL_KEY_REQUIRED')}</p>}
          <Space wrap>
            <Button type='primary' loading={waiting} disabled={!transportReady || !keyConfigured || !view && (!role.trim() || !summary.trim() || !consent)} onClick={start}>
              {operation?.errorCode ? '重新生成题目' : '生成 5 道面试题'}
            </Button>
            {view && <Button disabled={busy} onClick={() => run(async () => accept(await read(view.session.id)))}>查询状态</Button>}
          </Space>
        </Card>
      )}

      {status === 'ANSWERING' && <>
        {view?.questions.map(question => (
          <Card key={question.id} title={`第 ${question.sortNo} 题 · ${question.topic}`}>
            <p className={styles.text}>{question.questionText}</p>
            <label htmlFor={`answer-${question.id}`}>你的作答</label>
            <Input.TextArea id={`answer-${question.id}`} rows={4} showCount maxLength={1500} value={answers[question.id] || ''} disabled={waiting}
              onChange={event => setAnswers(previous => ({ ...previous, [question.id]: event.target.value }))} />
          </Card>
        ))}
        <Space wrap>
          <Button onClick={() => save(false)} disabled={waiting}>保存草稿</Button>
          <Button type='primary' onClick={() => setConfirmSubmit(true)} disabled={waiting}>交卷</Button>
        </Space>
        <Modal title='确认交卷' open={confirmSubmit} onCancel={() => setConfirmSubmit(false)} onOk={() => save(true)} confirmLoading={busy} okText='确认交卷' cancelText='继续答题'>
          交卷后答案将锁定。DeepSeek 评分时会收到题目、评分要点及你的作答。
        </Modal>
      </>}

      {status === 'SUBMITTED' && view && (
        <Card title='生成面试报告'>
          <p>作答已保存。点击评分后，题目、评分要点和作答会发送给 DeepSeek。</p>
          {needKey && !keyConfigured && <p className={styles.modelConfigHint}>{errorMessage('MODEL_KEY_REQUIRED')}</p>}
          <Space wrap>
            <Button type='primary' loading={waiting} disabled={!transportReady || (needKey && !keyConfigured)} onClick={() => run(() => callModel(view, 'score'))}>
              {operation?.errorCode ? '重新评分' : '开始评分'}
            </Button>
            <Button disabled={busy} onClick={() => run(async () => accept(await read(view.session.id)))}>查询状态</Button>
          </Space>
        </Card>
      )}

      {status === 'COMPLETED' && view && <>
        <Card title={`面试报告 · ${view.session.totalScore ?? 0} / 100`}><p className={styles.text}>{view.session.reportSummary}</p></Card>
        {view.questions.map(question => (
          <Card key={question.id} title={`第 ${question.sortNo} 题 · ${question.topic}`} extra={<Tag>{question.score} / 5</Tag>}>
            <p className={styles.text}>{question.questionText}</p>
            <p className={styles.text}>简历依据：{question.evidence}</p>
            <h3>你的作答</h3><p className={styles.text}>{question.userAnswer?.trim() || '未作答'}</p>
            <h3>评分要点</h3><ul>{question.rubric?.map((point, index) => <li key={index}>{point}</li>)}</ul>
            {Boolean(question.feedback?.matchedPoints?.length) && <p>命中：{question.feedback?.matchedPoints?.join('；')}</p>}
            {Boolean(question.feedback?.missingPoints?.length) && <p>遗漏：{question.feedback?.missingPoints?.join('；')}</p>}
            <p className={styles.text}>建议：{question.feedback?.suggestion}</p>
          </Card>
        ))}
        <Link to='/inter-list'>开始新面试</Link>
      </>}
    </main>
  )
}

function hasAnswer(view: InterviewView) {
  return view.questions.some(question => Boolean(question.userAnswer?.trim()))
}

export default function MockInterview() {
  const accountId = useModelAccountId()
  const { id: routeId } = useParams()
  const [search, setSearch] = useSearchParams()
  const location = useLocation()
  const createdHere = useRef<{ id: string; mountKey: string }>()
  const id = routeId || search.get('session') || ''
  const mountKey = id ? (createdHere.current?.id === id ? createdHere.current.mountKey : `session-${id}`) : location.key
  return <InterviewRoom key={JSON.stringify([mountKey, accountId])} id={id} accountId={accountId} onCreate={created => {
    createdHere.current = { id: String(created), mountKey }
    setSearch({ session: String(created) }, { replace: true })
  }} />
}
