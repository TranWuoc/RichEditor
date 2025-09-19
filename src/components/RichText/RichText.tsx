import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { 
  Slate, 
  Editable, 
  withReact,
  useSlate,
  ReactEditor
} from 'slate-react'
import {
  Editor,
  Element as SlateElement,
  Transforms,
  createEditor,
  type Descendant,
  type BaseEditor
} from 'slate'
import { withHistory } from 'slate-history'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import './RichText.css'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { faBold, faCode, faItalic, faUnderline, faQuoteLeft, faListOl, faList, faListCheck, faPaintRoller, faBrush } from '@fortawesome/free-solid-svg-icons'
import ColorTablePicker from '../TableColorPicker/ColorTablePicker'
import { useHtmlOutput } from '../EditorCoding/EditorCoding'

type CustomElement = {
  type: 'paragraph' | 'heading-one' | 'heading-two' | 'block-quote' | 'bulleted-list' | 'numbered-list' | 'list-item' | 'check-list-item' 
  children: CustomText[]
  checked?: boolean 
}

type CustomText = {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  code?: boolean
  color?: string 
  background?: string
}

type CustomEditor = BaseEditor & ReactEditor

declare module 'slate' {
  interface CustomTypes {
    Editor: CustomEditor
    Element: CustomElement
    Text: CustomText
  }
}

const HOTKEYS: { [key: string]: string } = {
  'mod+b': 'bold',
  'mod+i': 'italic',
  'mod+u': 'underline',
  'mod+`': 'code',
}

const isMarkActive = (editor: Editor, format: string) => {
  const marks = Editor.marks(editor)
  return marks ? (marks as any)[format] === true : false
}

const isBlockActive = (editor: Editor, format: string) => {
  const { selection } = editor
  if (!selection) return false

  const [match] = Array.from(
    Editor.nodes(editor, {
      at: Editor.unhangRange(editor, selection),
      match: n =>
        !Editor.isEditor(n) && SlateElement.isElement(n) && n.type === format,
    })
  )

  return !!match
}

const toggleMark = (editor: Editor, format: string) => {
  const isActive = isMarkActive(editor, format)
  
  if (isActive) {
    Editor.removeMark(editor, format)
  } else {
    Editor.addMark(editor, format, true)
  }
}

const toggleBlock = (editor: Editor, format: string) => {
  const isActive = isBlockActive(editor, format)
  const isList = ['numbered-list', 'bulleted-list'].includes(format)
  const isCheckList = format === 'check-list-item'

  Transforms.unwrapNodes(editor, {
    match: n =>
      !Editor.isEditor(n) &&
      SlateElement.isElement(n) &&
      ['bulleted-list', 'numbered-list'].includes(n.type),
    split: true,
  })

  let newProperties: Partial<SlateElement>
  if (isActive) {
    newProperties = {
      type: 'paragraph',
    }
  } else if (isList) {
    newProperties = {
      type: 'list-item',
    }
  } else if(isCheckList){
    newProperties = {
      type: 'check-list-item',
      checked: false,
    }
  } else {
    newProperties = {
      type: format as CustomElement['type'],
    }
  }

  Transforms.setNodes<SlateElement>(editor, newProperties)

  if (!isActive && isList) {
    const block = { type: format as CustomElement['type'], children: [] }
    Transforms.wrapNodes(editor, block)
  }
}

interface ButtonProps {
  active: boolean
  onMouseDown: (event: React.MouseEvent) => void
  children: React.ReactNode
}

const Button = React.forwardRef<HTMLSpanElement, ButtonProps>(
  ({ active, onMouseDown, children }, ref) => (
    <span
      ref={ref}
      className={`toolbar-button ${active ? 'active' : ''}`}
      onMouseDown={onMouseDown}
    >
      {children}
    </span>
  )
)
Button.displayName = 'Button'


const MarkButton = ({ format, icon }: { format: string; icon: IconDefinition}) => {
  const editor = useSlate()
  return (
    <Button
      active={isMarkActive(editor, format)}
      onMouseDown={(event) => {
        event.preventDefault()
        toggleMark(editor, format)
      }}
    >
      <FontAwesomeIcon icon={icon} />
    </Button>
  )
}

const BlockButton = ({ format, icon }: { format: string; icon: IconDefinition | string }) => {
  const editor = useSlate()
  return (
    <Button
      active={isBlockActive(editor, format)}
      onMouseDown={(event) => {
        event.preventDefault()
        toggleBlock(editor, format)
      }}
    >
      {typeof icon === 'string' ? icon : <FontAwesomeIcon icon={icon} />}
    </Button>
  )
}

const ColorPickerButton = ({icon, type} : {icon: IconDefinition, type: 'color' | 'background'}) => {
  const editor = useSlate()
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const marks = Editor.marks(editor)
  const currentColor = marks?.[type] || ''
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if(containerRef.current && !containerRef.current.contains(e.target as Node)){
        setIsPickerOpen(false)
      }}

      if(isPickerOpen){
        document.addEventListener('mousedown', handleClickOutside)
      }

      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
  },[isPickerOpen])

  const handleColorSelect = (color: string) => {
    if(color){
      Editor.addMark(editor, type, color)
    } else {
      Editor.removeMark(editor, type)
    }
  }

  const handleButtonClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsPickerOpen(!isPickerOpen)
  }

  return (
    <div ref={containerRef} style={{position: 'relative'}}>
      <Button
        active = {!!currentColor}
        onMouseDown={handleButtonClick}
      >
        <FontAwesomeIcon 
        icon={icon} 
        style={{
          color: currentColor 
        }}/>
      </Button>
      {isPickerOpen && (
        <ColorTablePicker
          isOpen={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          onColorSelect={handleColorSelect}
          selectedColor={currentColor}
        />
      )}
    </div>
  )
}

const Toolbar = ({ children }: { children: React.ReactNode }) => (
  <div className="toolbar">
    {children}
  </div>
)

const Leaf = ({ attributes, children, leaf }: any) => {

  let style: React.CSSProperties = {}
  
  if (leaf.color){
    style.color = leaf.color
  }

  if(leaf.background){
    style.background = leaf.background
  }

  if (leaf.bold) {
    children = <strong>{children}</strong>
  }

  if (leaf.code) {
    children = <code>{children}</code>
  }

  if (leaf.italic) {
    children = <em>{children}</em>
  }

  if (leaf.underline) {
    children = <u>{children}</u>
  }

  return <span {...attributes} style={style}>{children}</span>
}

// Element component for rendering blocks
const Element = ({ attributes, children, element }: any) => {

  const editor = useSlate()

  const toggleCheckbox = () => {
    const path = ReactEditor.findPath(editor, element)
    Transforms.setNodes(
      editor,
      { checked: !element.checked },
      { at: path }
    )
  }

  switch (element.type) {
    case 'block-quote':
      return <blockquote {...attributes}>{children}</blockquote>
    case 'bulleted-list':
      return <ul {...attributes}>{children}</ul>
    case 'heading-one':
      return <h1 {...attributes}>{children}</h1>
    case 'heading-two':
      return <h2 {...attributes}>{children}</h2>
    case 'list-item':
      return <li {...attributes}>{children}</li>
    case 'numbered-list':
      return <ol {...attributes}>{children}</ol>
    case 'check-list-item':
        return (
          <div
            {...attributes}
            className='check-list-item'
            >
            <input
              type="checkbox"
              checked={element.checked}
              onChange={toggleCheckbox}
              contentEditable={false}
              style={{ pointerEvents:'auto'}}
            />
            <span contentEditable={true} style={{ textDecoration: element.checked ? 'line-through' : 'none', opacity: element.checked ? 0.6 : 1 }}>
              {children}
            </span>
          </div>
        )
    default:
      return <p {...attributes}>{children}</p>
  }
}

const initialValue: Descendant[] = [
  {
    type: 'list-item',
    children: [{ text: '' }],
  },
]

const RichText = () => {
  const [value, setValue] = useState<Descendant[]>(initialValue)
  console.log("🚀 ~ RichText ~ value:", value)
  const [showHtml, setShowHtml] = useState(false)
  const renderElement = useCallback((props: any) => <Element {...props} />, [])
  const renderLeaf = useCallback((props: any) => <Leaf {...props} />, [])
  const editor = useMemo(() => withHistory(withReact(createEditor())), [])

  const handleKeyDown = (event: React.KeyboardEvent) => {
    for (const hotkey in HOTKEYS) {
      if (isHotkey(hotkey, event as any)) {
        event.preventDefault()
        const mark = HOTKEYS[hotkey]
        toggleMark(editor, mark)
      }
    }
  }
  
  const htmlOutput = useHtmlOutput(value)
  

  return (
    <div className="rich-text-editor">
      <Slate editor={editor} initialValue={value} onChange={setValue}>
        <Toolbar>
          <MarkButton format="bold" icon={faBold} />
          <MarkButton format="italic" icon={faItalic}  />
          <MarkButton format="underline" icon={faUnderline} />
          <MarkButton format="code" icon={faCode} />
          <ColorPickerButton icon={faPaintRoller} type='color'/>
          <ColorPickerButton icon={faBrush} type='background'/>
          <BlockButton format="heading-one" icon="H1" />
          <BlockButton format="heading-two" icon="H2" />
          <BlockButton format="block-quote" icon={faQuoteLeft} />
          <BlockButton format="numbered-list" icon={faListOl} />
          <BlockButton format="bulleted-list" icon={faList} />
          <BlockButton format="check-list-item" icon={faListCheck} />

          <Button active={showHtml}  onMouseDown={(e) => {
            e.preventDefault()
            setShowHtml(!showHtml)
          }}>HTML</Button>
        </Toolbar>
        <div className="editor-container">
          <Editable
            renderElement={renderElement}
            renderLeaf={renderLeaf}
            placeholder="Enter some rich text…"
            spellCheck
            autoFocus
            onKeyDown={handleKeyDown}
            className="editor"
          />
        </div>
      </Slate>

      {showHtml && (
        <div className="html-output">
          <h3>HTML Output:</h3>
          <pre style={{ 
            background: '#f5f5f5', 
            padding: '16px', 
            borderRadius: '4px',
            overflow: 'auto',
            fontSize: '14px',
            border: '1px solid #ddd'
          }}>
            <code>{htmlOutput}</code>
          </pre>
        </div>
      )}
    </div>
  )
}

// Simple hotkey detection function
function isHotkey(hotkey: string, event: KeyboardEvent): boolean {
  const keys = hotkey.split('+')
  let ctrl = false
  let meta = false
  let shift = false
  let alt = false
  let key = ''

  keys.forEach(k => {
    if (k === 'mod') {
      // Use Ctrl on Windows/Linux, Cmd on Mac
      if (navigator.platform.toLowerCase().includes('mac')) {
        meta = true
      } else {
        ctrl = true
      }
    } else if (k === 'ctrl') {
      ctrl = true
    } else if (k === 'meta') {
      meta = true
    } else if (k === 'shift') {
      shift = true
    } else if (k === 'alt') {
      alt = true
    } else {
      key = k
    }
  })

  return (
    event.ctrlKey === ctrl &&
    event.metaKey === meta &&
    event.shiftKey === shift &&
    event.altKey === alt &&
    (event.key.toLowerCase() === key.toLowerCase() || event.code.toLowerCase() === key.toLowerCase())
  )
}

export default RichText