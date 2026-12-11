import { Popover } from 'antd'
import type { ReactNode } from 'react'
import './index.less'

const emojiStr =
  '😑 😶 😏 😒 🙄 😬 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠ * 🤡 👹 👺 👻 👽 👾 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🙈 🙉 🙊 💋 💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣ 💔 ❤ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💯 💢 💥 💫 💦 💨 🕳 💣 💬 👁‍🗨 🗨 🗯 💭 '

const emojiList = emojiStr.trim().split(' ')

interface EmojiPickerProps {
  children: ReactNode
  onChoose: (emoji: string) => void
}

const EmojiPicker = ({ onChoose, children }: EmojiPickerProps) => {
  const content = (
    <div className='emoji-wrapper'>
      {emojiList.map(item => {
        return (
          <div key={item} className='emoji-item' onClick={() => onChoose(item)}>
            {item}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className='emoji-picker-anchor'>
      <Popover
        trigger='click'
        placement='rightTop'
        content={content}
        getPopupContainer={trigger => trigger.parentElement ?? document.body}
        classNames={{ root: 'emoji-picker-popover' }}
        arrow={false}
      >
        <button className='emoji-picker-trigger' type='button' aria-label='选择表情'>
          {children}
        </button>
      </Popover>
    </div>
  )
}
export default EmojiPicker
