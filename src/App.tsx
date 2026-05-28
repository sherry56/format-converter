import { useMemo, useState } from 'react'
import { Clipboard, Eraser, FileText, Sparkles, Wand2 } from 'lucide-react'

type ConversionResult = {
  content: string
  type: string
}

const formatPlainText = (value: string) =>
  value
    .replace(/\r\n?/g, '\n')
    .trim()
    .split('\n')
    .map((line) => line.trim().replace(/[ \t]{2,}/g, ' '))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')

const parseQueryString = (value: string) => {
  const candidate = value.trim().replace(/^\?/, '')

  if (!candidate.includes('=') || candidate.includes('\n')) {
    return null
  }

  const params = new URLSearchParams(candidate)
  const entries = Array.from(params.entries())

  if (entries.length === 0 || entries.some(([key]) => key.length === 0)) {
    return null
  }

  return entries.reduce<Record<string, string | string[]>>((result, [key, item]) => {
    const existing = result[key]

    if (Array.isArray(existing)) {
      existing.push(item)
    } else if (typeof existing === 'string') {
      result[key] = [existing, item]
    } else {
      result[key] = item
    }

    return result
  }, {})
}

const convertText = (value: string): ConversionResult => {
  const normalized = value.replace(/\r\n?/g, '\n')
  const trimmed = normalized.trim()

  if (!trimmed) {
    return { content: '', type: '待转换' }
  }

  try {
    return {
      content: JSON.stringify(JSON.parse(trimmed), null, 2),
      type: 'JSON',
    }
  } catch {
    const queryData = parseQueryString(trimmed)

    if (queryData) {
      return {
        content: JSON.stringify(queryData, null, 2),
        type: 'URL 参数',
      }
    }

    return { content: formatPlainText(normalized), type: '文本' }
  }
}

const copyToClipboard = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Fall back for browsers that block the async clipboard API.
    }
  }

  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.style.position = 'fixed'
  textArea.style.left = '-9999px'
  textArea.style.top = '0'
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()

  const copied = document.execCommand('copy')
  document.body.removeChild(textArea)

  if (!copied) {
    throw new Error('Copy failed')
  }
}

function App() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [resultType, setResultType] = useState('待转换')
  const [copyState, setCopyState] = useState('复制结果')

  const outputStats = useMemo(() => {
    const lines = output.length > 0 ? output.split('\n').length : 0

    return {
      characters: output.length,
      lines,
    }
  }, [output])

  const handleConvert = () => {
    const result = convertText(input)

    setOutput(result.content)
    setResultType(result.type)
    setCopyState('复制结果')
  }

  const handleCopy = async () => {
    if (!output) {
      return
    }

    try {
      await copyToClipboard(output)
      setCopyState('已复制')
      window.setTimeout(() => setCopyState('复制结果'), 1500)
    } catch {
      setCopyState('复制失败')
    }
  }

  const handleClear = () => {
    setInput('')
    setOutput('')
    setResultType('待转换')
    setCopyState('复制结果')
  }

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="border-b border-slate-200 pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-sky-700">
                Format Converter
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-950 sm:text-4xl">
                格式转换工具
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                在线文本整理、JSON 美化、URL 参数转换。
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>前端本地转换</span>
            </div>
          </div>
        </header>

        <section className="grid flex-1 gap-4 py-5 lg:grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] lg:items-stretch">
          <div className="flex min-h-[320px] flex-col rounded-md border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <label
                htmlFor="source-text"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900"
              >
                <FileText className="h-4 w-4 text-sky-700" aria-hidden="true" />
                原始文本
              </label>
              <span className="text-xs text-slate-500">{input.length} 字符</span>
            </div>
            <textarea
              id="source-text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="在这里粘贴需要转换的内容"
              className="min-h-[320px] flex-1 resize-none border-0 bg-white p-4 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-sky-500"
              spellCheck={false}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 shadow-sm lg:justify-center">
            <button
              type="button"
              onClick={handleConvert}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={!input.trim()}
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              开始转换
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:text-slate-400"
              disabled={!output}
            >
              <Clipboard className="h-4 w-4" aria-hidden="true" />
              {copyState}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:text-slate-400"
              disabled={!input && !output}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
              清空内容
            </button>
          </div>

          <div className="flex min-h-[320px] flex-col rounded-md border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                整理结果
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>{resultType}</span>
                <span>{outputStats.lines} 行</span>
                <span>{outputStats.characters} 字符</span>
              </div>
            </div>
            <textarea
              value={output}
              readOnly
              placeholder="转换结果将显示在这里"
              className="min-h-[320px] flex-1 resize-none border-0 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-900 outline-none placeholder:font-sans placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-emerald-500"
              aria-label="整理结果"
            />
            <p className="sr-only" aria-live="polite">
              {copyState}
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default App
