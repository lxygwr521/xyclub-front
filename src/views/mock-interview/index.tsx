import { useState, FC, useEffect, useCallback, useMemo } from 'react'
import { Button, Card, Divider, Empty, Input, message, Modal, Rate, Steps, Tag, Upload } from 'antd'
import { InboxOutlined } from '@ant-design/icons'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'
import 'react-pdf/dist/esm/Page/TextLayer.css'
import req from '@utils/request'

import styles from './index.module.less'
import { debounce } from '../../utils/index'

pdfjs.GlobalWorkerOptions.workerSrc =
  '//cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.mjs'

const { Dragger } = Upload

type QuestionItem = {
  labelName: string
  subjectName: string
  userAnswer: string
  userScore: number
}

const desc = ['1分', '2分', '3分', '4分', '5分']

const MockInterView: FC<any> = props => {
  const userInfoStorage = localStorage.getItem('userInfo')
  const { tokenValue = '' } = userInfoStorage ? JSON.parse(userInfoStorage) : {}

  const [pdfUrl, setPdfUrl] = useState()
  // 'http://117.72.10.84:9000/user/icon/_【高级前端工程 师 _ 北京25-35K】刘畅 5年.pdf'

  const [pageNum, setPageNum] = useState(1)
  const [keywords, setKeywords] = useState([])
  const [mockList, setMockList] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answerList, setAnswerList] = useState<QuestionItem[]>([])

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
      if (res.success && res.data && Array.isArray(res.data.questionList)) {
        setKeywords(res.data.questionList)
      } else {
        setKeywords([])
      }
    })
  }

  const getInterQuestion = useCallback(async () => {
    const res = await req(
      {
        method: 'post',
        url: '/interview/start',
        data: {
          engine: 'JI_CHI',
          questionList: keywords
        }
      },
      '/interview'
    )
    if (res.data?.questionList?.length) {
      setMockList(res.data?.questionList || [])
    }
    console.log(res)
  }, [keywords])

  useEffect(() => {
    if (keywords.length) {
      getInterQuestion()
    }
  }, [keywords, getInterQuestion])

  const [inputValue, setInputValue] = useState('')

  const changeAnswer = e => {
    const value = e.target.value
    setInputValue(value)
    setAnswerList(pre => {
      if (pre[currentIndex]) {
        // pre[currentIndex].userAnswer = value
        const newItem = { ...pre[currentIndex] }
        newItem.userAnswer = value
        return pre.splice(currentIndex, 1, newItem)
      } else {
        const list = [...pre]
        list.push({
          userAnswer: value,
          labelName: mockList[currentIndex].labelName,
          subjectName: mockList[currentIndex].subjectName,
          userScore: 0
        })
        return list
      }
    })
  }

  const changeScore = (score: number) => {
    setAnswerList(pre => {
      if (pre[currentIndex]) {
        pre[currentIndex].userScore = score
        const newItem = { ...pre[currentIndex] }
        newItem.userScore = score
        return pre.splice(currentIndex, 1, newItem)
      } else {
        const list = [...pre]
        list.push({
          userAnswer: '',
          labelName: mockList[currentIndex].labelName,
          subjectName: mockList[currentIndex].subjectName,
          userScore: score
        })
        return list
      }
    })
  }

  const showRightAnswer = () => {
    Modal.info({
      title: '正确答案',
      content: (
        <div dangerouslySetInnerHTML={{ __html: mockList[currentIndex].subjectAnswer }}></div>
      )
    })
  }

  const submitAnswer = async () => {
    const res = await req(
      {
        method: 'post',
        url: '/interview/submit',
        data: {
          interviewUrl: pdfUrl,
          engine: 'JI_CHI',
          questionList: answerList
        }
      },
      '/interview'
    )
    if (res.success) {
      Modal.info({
        title: '面试结果',
        content: (
          <div>
            <div>平均分：{res.data.avgScore}</div>
            <div>各项内容结果：{res.data.avgTips}</div>
            <div>总结：{res.data.tips}</div>
          </div>
        )
      })
    }
  }

  const changeStep = (step: number) => {
    setCurrentIndex(step)
    setInputValue(answerList?.[step]?.userAnswer ?? '')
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
        <Divider style={{ margin: '4px 0' }} />
        {mockList.length > 0 && (
          <Card title='根据简历关键字，为您推荐如下模拟面试题目'>
            <Steps
              items={mockList.map((_, index) => ({
                status: index <= currentIndex ? 'process' : 'wait'
              }))}
              type='navigation'
              onChange={changeStep}
              current={currentIndex}
            />
            <div className={styles.questionWrapper}>
              <div className={styles.questionTitle}>
                <div className={styles.title}>
                  {currentIndex + 1}、{mockList[currentIndex].subjectName}
                </div>
                <div className={styles.tag}>
                  <Tag>{mockList[currentIndex].keyWord}</Tag>
                </div>
              </div>
              <div className={styles.label}>你的答案：</div>
              <div className={styles.answerContent}>
                <Input.TextArea
                  placeholder='请输入答案~~'
                  rows={8}
                  onChange={changeAnswer}
                  value={inputValue}
                ></Input.TextArea>
                <div className={styles.bottomAction}>
                  <div className={styles.rateBox}>
                    自我评分：
                    <Rate
                      tooltips={desc}
                      onChange={changeScore}
                      value={answerList[currentIndex]?.userScore ?? 0}
                    ></Rate>
                  </div>
                  <Button type='primary' onClick={showRightAnswer}>
                    查看参考答案
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}
        {mockList.length > 0 && (
          <div className={styles.submit}>
            <Button type='primary' size='large' onClick={submitAnswer}>
              提交面试
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
export default MockInterView
