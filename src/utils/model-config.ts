import { useSyncExternalStore } from 'react'

export const modelConfigPath = '/personal-center/model-config'

const keyPrefix = 'xyclub:model:deepseek:'
const changeEvent = 'xyclub:model-config-change'

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === 'userInfo' || event.key.startsWith(keyPrefix)) onChange()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(changeEvent, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(changeEvent, onChange)
  }
}

export function getModelAccountId(): string {
  try {
    const user = JSON.parse(localStorage.getItem('userInfo') || 'null')
    const loginId = user?.loginId
    return user?.tokenValue && (typeof loginId === 'string' || typeof loginId === 'number') ? String(loginId) : ''
  } catch {
    return ''
  }
}

export function useModelAccountId() {
  return useSyncExternalStore(subscribe, getModelAccountId)
}

export function getDeepSeekKey(accountId: string): string {
  if (!accountId || accountId !== getModelAccountId()) return ''
  try {
    return localStorage.getItem(keyPrefix + accountId) || ''
  } catch {
    return ''
  }
}

export function useDeepSeekKeyConfigured(accountId: string) {
  return useSyncExternalStore(subscribe, () => Boolean(getDeepSeekKey(accountId)))
}

export function useDeepSeekKey(accountId: string) {
  return useSyncExternalStore(subscribe, () => getDeepSeekKey(accountId))
}

export function updateDeepSeekKey(accountId: string, key: string) {
  if (!accountId || accountId !== getModelAccountId()) throw new Error('请使用当前账号重新登录。')
  if (key) {
    localStorage.setItem(keyPrefix + accountId, key)
  } else {
    localStorage.removeItem(keyPrefix + accountId)
  }
  window.dispatchEvent(new Event(changeEvent))
}
