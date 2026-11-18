import DOMPurify from 'dompurify'

/** 参考答案与解析允许富文本，统一清理危险内容后展示。 */
const AnswerPanel = ({
  title,
  content,
  emptyText
}: {
  title: string
  content?: string
  emptyText: string
}) => (
  <section className='reading-answer-panel'>
    <h2>{title}</h2>
    {content?.trim() ? (
      <div
        className='reading-rich-text wang-editor-style'
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(content, { USE_PROFILES: { html: true } })
        }}
      />
    ) : (
      <p className='reading-empty'>{emptyText}</p>
    )}
  </section>
)

export default AnswerPanel
