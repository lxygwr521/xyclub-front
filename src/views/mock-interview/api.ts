import { getDeepSeekKey } from '@utils/model-config'

type SessionStatus = 'DRAFT' | 'ANSWERING' | 'SUBMITTED' | 'COMPLETED'

export interface Session {
  id: number
  targetRole: string
  resumeSummary?: string
  status: SessionStatus
  version: number
  totalScore: number | null
  reportSummary?: string
  createdTime: string
}

interface Question {
  id: number
  sortNo: number
  topic: string
  questionText: string
  evidence: string
  userAnswer?: string
  score?: number
  rubric?: string[]
  feedback?: { matchedPoints?: string[]; missingPoints?: string[]; suggestion: string }
}

export interface InterviewView {
  session: Session
  questions: Question[]
  operation?: {
    operationId: string
    status: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'UNKNOWN'
    errorCode?: string
  }
}

export const sessionLabels: Record<SessionStatus, string> = {
  DRAFT: '待出题',
  ANSWERING: '答题中',
  SUBMITTED: '待评分',
  COMPLETED: '已完成'
}

const errors: Record<string, string> = {
  INTERVIEW_LOGIN_REQUIRED: '请登录 xyClub 后继续。',
  INTERVIEW_INVALID_INPUT: '请检查输入内容。',
  INTERVIEW_CONFLICT: '面试状态已更新。请刷新页面后继续。',
  INTERVIEW_NOT_FOUND: '找不到该场面试。',
  MODEL_DISABLED: '智能面试暂未开放。',
  MODEL_KEY_REQUIRED: '请点击右上角头像，在「模型配置」中保存 DeepSeek API Key。',
  MODEL_KEY_INVALID: 'DeepSeek API Key 无效，请在头像菜单的「模型配置」中更换。',
  MODEL_BALANCE_INSUFFICIENT: 'DeepSeek 余额不足，请检查账户余额。',
  MODEL_BUSY: '模型调用繁忙，请稍后重试。',
  MODEL_RATE_UNAVAILABLE: '模型服务暂不可用，请稍后重试。',
  MODEL_RESULT_UNKNOWN: '上次调用结果未知，可能已经计费。',
  MODEL_INVALID_RESULT: '模型返回的内容未通过检查。',
  MODEL_UPSTREAM_ERROR: 'DeepSeek 请求失败，请稍后重试。',
  INSECURE_CONTEXT: '请通过 HTTPS 或本机地址提交 Key。',
  NETWORK: '请求未收到响应。请核对当前面试状态后继续。'
}

export function errorMessage(code?: string) {
  return code && errors[code] ? errors[code] : '操作失败，请稍后重试。'
}

export class InterviewError extends Error {
  constructor(readonly code: string, readonly reference?: string) {
    super(errorMessage(code))
  }
}

export async function interviewRequest<T>(
  path = '', method = 'GET', body?: object, model?: { accountId: string; keyRequired: boolean }
): Promise<T> {
  const user = JSON.parse(localStorage.getItem('userInfo') || '{}')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (user.tokenValue) headers[user.tokenName || 'satoken'] = `xyclub ${user.tokenValue}`
  if (model && (!model.accountId || !user.tokenValue || String(user.loginId ?? '') !== model.accountId)) {
    throw new InterviewError('INTERVIEW_LOGIN_REQUIRED')
  }
  if (model?.keyRequired) {
    if (!window.isSecureContext) throw new InterviewError('INSECURE_CONTEXT')
    const key = getDeepSeekKey(model.accountId)
    if (!key) throw new InterviewError('MODEL_KEY_REQUIRED')
    headers['X-Model-Api-Key'] = key
  }
  const timeout = new AbortController()
  const timer = window.setTimeout(() => timeout.abort(), 60000)
  try {
    const response = await fetch(`/practice/interview/sessions${path}`, {
      method,
      headers,
      redirect: 'error',
      cache: 'no-store',
      body: body ? JSON.stringify(body) : undefined,
      signal: timeout.signal
    })
    const result = await response.json().catch(() => null)
    if (response.ok && result?.success) return result.data
    if (response.status === 401 || result?.code === 401) throw new InterviewError('INTERVIEW_LOGIN_REQUIRED')
    throw new InterviewError(result?.data?.errorCode || (response.status >= 500 ? 'NETWORK' : 'INTERVIEW_ERROR'), result?.data?.reference)
  } catch (error) {
    if (error instanceof InterviewError) throw error
    throw new InterviewError('NETWORK')
  } finally {
    window.clearTimeout(timer)
  }
}
