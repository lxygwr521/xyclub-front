import req from '@utils/request'
import { Button, Card, Checkbox, Descriptions } from 'antd'
import type { CardTabListType } from 'antd/es/card'
import type { CheckboxChangeEvent } from 'antd/es/checkbox'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './index.less'

interface SpecialPracticeLabel {
  assembleId: string
  labelName: string
}

interface SpecialPracticeCategory {
  categoryId: number
  categoryName: string
  labelList: SpecialPracticeLabel[]
}

interface SpecialPracticePrimaryCategory {
  primaryCategoryId: number
  primaryCategoryName: string
  categoryList: SpecialPracticeCategory[]
}

interface SpecialPracticeResponse {
  success: boolean
  data?: SpecialPracticePrimaryCategory[]
}

interface AddPracticeResponse {
  success: boolean
  data?: { setId: string | number }
}

interface CategoryCheckboxItem extends SpecialPracticeCategory {
  children: Array<{ label: string; value: string }>
}

type CheckedInfo = Record<number, string[]>

/**
 * 将接口返回的二级分类和标签转换为复选框需要的数据结构。
 */
const convertCategoryList = (
  categoryList: SpecialPracticeCategory[] = []
): CategoryCheckboxItem[] =>
  categoryList.map(item => ({
    ...item,
    children: item.labelList.map(label => ({
      label: label.labelName,
      value: label.assembleId
    }))
  }))

const apiName = {
  /**
   * 查询专项练习
   */
  getSpecialPracticeContent: '/practice/set/getSpecialPracticeContent',

  /**
   * 开始练习
   */
  addPractice: 'practice/set/addPractice'
}

const PracticeHome = () => {
  const navigate = useNavigate()

  const [primaryList, setPrimaryList] = useState<CardTabListType[]>([])
  const [sourceList, setSourceList] = useState<SpecialPracticePrimaryCategory[]>([])
  const [dataList, setDataList] = useState<CategoryCheckboxItem[]>([])
  const [currentCateId, setCurrentCateId] = useState<string>()
  const [checkedInfo, setCheckedInfo] = useState<CheckedInfo>({})

  const getContent = useCallback(() => {
    req(
      {
        method: 'post',
        url: apiName.getSpecialPracticeContent
      },
      '/practice'
    ).then(res => {
      const response = res as unknown as SpecialPracticeResponse
      const categoryList = response.data ?? []
      if (response.success && categoryList.length > 0) {
        const firstCategory = categoryList[0]
        setSourceList(categoryList)
        setPrimaryList(
          categoryList.map(category => ({
            tab: category.primaryCategoryName,
            key: String(category.primaryCategoryId)
          }))
        )
        setDataList(convertCategoryList(firstCategory.categoryList))
        setCurrentCateId(String(firstCategory.primaryCategoryId))
        setCheckedInfo({})
      }
    })
  }, [])

  useEffect(() => {
    getContent()
  }, [getContent])

  const onCheckAllChange = (e: CheckboxChangeEvent, categoryId: number) => {
    const checked = e.target.checked
    const checkedInfoNew = { ...checkedInfo }
    const category = dataList.find(item => item.categoryId === categoryId)
    checkedInfoNew[categoryId] = checked && category ? category.children.map(item => item.value) : []
    setCheckedInfo({ ...checkedInfoNew })
  }

  const changeItem = (id: number, value: string[]) => {
    setCheckedInfo({
      ...checkedInfo,
      [id]: value
    })
  }

  /**
   * 切换一级分类时，展示该分类下的二级分类和标签，并清空上一分类的选择。
   */
  const onTabChange = (key: string) => {
    const currentCategory = sourceList.find(
      item => String(item.primaryCategoryId) === String(key)
    )
    if (!currentCategory) return

    setCurrentCateId(String(key))
    setDataList(convertCategoryList(currentCategory.categoryList))
    setCheckedInfo({})
  }

  const startPractice = () => {
    console.log(checkedInfo)
    const params = {
      assembleIds: Object.values(checkedInfo).flat()
    }
    req(
      {
        method: 'post',
        url: apiName.addPractice,
        data: params
      },
      '/practice'
    ).then(res => {
      const response = res as unknown as AddPracticeResponse
      if (response.success && response.data) {
        navigate('/practise-detail/' + response.data.setId)
      }
    })
  }

  return (
    <div>
      <Card
        tabList={primaryList}
        activeTabKey={currentCateId}
        onTabChange={onTabChange}
      >
        {dataList.map(item => {
          return (
            <Descriptions
              title={item.categoryName}
              extra={
                <Checkbox
                  onChange={e => onCheckAllChange(e, item.categoryId)}
                  checked={checkedInfo?.[item.categoryId]?.length === item.children.length}
                  indeterminate={
                    checkedInfo?.[item.categoryId]?.length > 0 &&
                    checkedInfo?.[item.categoryId]?.length < item.children.length
                  }
                >
                  全选
                </Checkbox>
              }
              key={item.categoryId}
            >
              <Descriptions.Item>
                <Checkbox.Group
                  value={checkedInfo[item.categoryId]}
                  options={item.children}
                  onChange={value => changeItem(item.categoryId, value)}
                />
              </Descriptions.Item>
            </Descriptions>
          )
        })}
      </Card>
      <div className='bottom-btn1'>
        <Button
          onClick={startPractice}
          type='primary'
          shape='round'
          size='large'
          disabled={Object.values(checkedInfo).flat().length === 0}
        >
          开始练习
        </Button>
      </div>
    </div>
  )
}

export default PracticeHome
