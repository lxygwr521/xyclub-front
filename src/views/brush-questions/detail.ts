export interface SubjectOption {
  optionType?: number
  optionContent?: string
  isCorrect?: number
}

export interface QuestionDetail {
  id: number
  subjectType: number
  subjectName: string
  subjectDifficult?: number
  labelName?: string[]
  optionList?: SubjectOption[]
  subjectAnswer?: string
  subjectParse?: string
}

export const questionTypes: Record<number, string> = {
  1: '单选题',
  2: '多选题',
  3: '判断题',
  4: '简答题'
}

/** 将详情转换为只读选项和答案，避免判断题的 0 被当作空答案。 */
export const normalizeQuestionDetail = (question: QuestionDetail) => {
  const options = [...(question.optionList || [])].sort(
    (a, b) => (a.optionType ?? 0) - (b.optionType ?? 0)
  )
  if (question.subjectType === 3) {
    const answer = options.length === 1 ? options[0].isCorrect : undefined
    const valid = answer === 0 || answer === 1
    return {
      options: [1, 0].map(value => ({
        key: value,
        label: value === 1 ? '正确' : '错误',
        content: '',
        correct: valid && answer === value
      })),
      answer: valid ? (answer === 1 ? '正确' : '错误') : '答案数据异常'
    }
  }
  const displayOptions = options.map((option, index) => ({
    key: option.optionType ?? index,
    label: String.fromCharCode(65 + index),
    content: option.optionContent || '',
    correct: option.isCorrect === 1
  }))
  const correct = displayOptions.filter(option => option.correct)
  const valid =
    options.length > 0 &&
    options.every(
      option => option.optionType != null && (option.isCorrect === 0 || option.isCorrect === 1)
    ) &&
    new Set(options.map(option => option.optionType)).size === options.length &&
    (question.subjectType === 1 ? correct.length === 1 : correct.length > 0)
  return {
    options: displayOptions,
    answer: valid
      ? correct.map(option => `${option.label}：${option.content}`).join('；')
      : '答案数据异常'
  }
}
