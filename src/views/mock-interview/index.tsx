import { useState, FC } from 'react'
import { Button, Card, Empty, message, Tag, Upload } from 'antd'
import { InboxOutlined } from '@ant-design/icons'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'
import 'react-pdf/dist/esm/Page/TextLayer.css'
import req from '@utils/request'

import styles from './index.module.less'

pdfjs.GlobalWorkerOptions.workerSrc =
  '//cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.mjs'

const { Dragger } = Upload

const MockInterView: FC<any> = props => {
  const userInfoStorage = localStorage.getItem('userInfo')
  const { tokenValue = '' } = userInfoStorage ? JSON.parse(userInfoStorage) : {}

  const [pdfUrl, setPdfUrl] = useState()
  // 'http://117.72.10.84:9000/user/icon/_【高级前端工程 师 _ 北京25-35K】刘畅 5年.pdf'

  const [pageNum, setPageNum] = useState(1)
  const [keywords, setKeywords] = useState([])

  const changeUpload = info => {
    const { status, response } = info.file
    if (status === 'error') {
      message.error('文件上传失败，请重试')
      return
    }
    if (status === 'done' && response.success) {
      setPdfUrl(response.data)
    }
  }

  const renderEmptyPage = () => {
    return (
      <div className='empty-page-box'>
        <Empty description='暂无简历' />
      </div>
    )
  }

  const toAnalyse = () => {
    req(
      {
        method: 'post',
        url: '/interview/analyse',
        data: {
          url: pdfUrl
        }
      },
      '/interview'
    ).then(res => {
      console.log(res)
      if (res.success && res.data && Array.isArray(res.data.questionList)) {
        setKeywords(res.data.questionList)
      } else {
        setKeywords([])
      }
    })
  }

  return (
    <div className={styles.container}>
      <div className={styles.leftBox}>
        {pdfUrl ? (
          <div className={styles.pdfBox}>
            <Document
              file={pdfUrl?.replace('http:', '')} //文件路径
              onLoadSuccess={page => setPageNum(page.numPages)} //成功加载文档后调用
              loading='正在努力加载中' //加载时提示语句
              noData={() => renderEmptyPage()}
            >
              {Array.from(new Array(pageNum), (_, index) => (
                <Page key={`page_${index + 1}`} pageNumber={index + 1} scale={0.9} />
              ))}
            </Document>
          </div>
        ) : (
          <Dragger
            name='uploadFile'
            className='avatar-uploader'
            accept='.pdf'
            showUploadList={false}
            withCredentials
            action='/oss/upload'
            headers={{
              satoken: 'jichi ' + tokenValue
            }}
            data={{
              bucket: 'user',
              objectName: 'icon'
            }}
            onDrop={e => {
              console.log(e)
            }}
            onChange={changeUpload}
          >
            <p className='ant-upload-drag-icon'>
              <InboxOutlined />
            </p>
            <p className='ant-upload-text'>点击或拖拽上传简历，仅支持pdf</p>
          </Dragger>
        )}
        {pdfUrl ? (
          <div className={styles.floatBtn}>
            <Button onClick={toAnalyse} type='primary'>
              分析简历
            </Button>
          </div>
        ) : null}
      </div>
      <div className={styles.rightBox}>
        <Card title='简历关键字' className={styles.rightTop}>
          {keywords.length > 0
            ? keywords.map(item => {
                return <Tag key={item.labelId}>{item.keyWord}</Tag>
              })
            : '分析简历后展示关键字'}
        </Card>
      </div>
    </div>
  )
}
export default MockInterView
