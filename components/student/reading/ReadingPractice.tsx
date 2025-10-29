'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Send, ArrowLeft, Clock, AlertCircle } from 'lucide-react'

interface Line {
  lineIndex: number
  english: string
  korean: string
}

interface ReadingPassage {
  id: number
  title: string | null
  problemNumber: number
  fullText: string
  lines: Line[]
  unit: {
    title: string
    textbook: {
      title: string
    }
  }
}

interface Translation {
  lineIndex: number
  english: string
  studentTranslation: string
}

interface ReadingPracticeProps {
  studentId: number
  passageId: number
}

export default function ReadingPractice({ studentId, passageId }: ReadingPracticeProps) {
  const router = useRouter()
  const [passage, setPassage] = useState<ReadingPassage | null>(null)
  const [translations, setTranslations] = useState<Translation[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [autoSaveStatus, setAutoSaveStatus] = useState<string>('')
  const [startTime] = useState(Date.now())
  const [hasExistingAnswer, setHasExistingAnswer] = useState(false)

  const autoSaveTimerRef = useRef<NodeJS.Timeout>()

  // 독해 지문 로드
  useEffect(() => {
    fetchPassage()
  }, [passageId])

  const fetchPassage = async () => {
    try {
      setLoading(true)

      // 독해 지문 정보
      const passageRes = await fetch(`/api/reading/${passageId}`)
      if (!passageRes.ok) {
        throw new Error('Failed to fetch passage')
      }

      const { passage: passageData } = await passageRes.json()
      setPassage(passageData)

      // 기존 답안 확인
      const answerRes = await fetch(`/api/reading/${passageId}/submit?studentId=${studentId}`)
      if (answerRes.ok) {
        const { answer } = await answerRes.json()

        if (answer) {
          setHasExistingAnswer(true)
          const versions = answer.versions
          const latestVersion = versions[versions.length - 1]

          // 최신 버전이 제출되지 않았으면 (작성 중) 불러오기
          if (!latestVersion.submittedAt) {
            setTranslations(latestVersion.translations)
            return
          }
        }
      }

      // localStorage에서 임시 저장된 답안 불러오기
      const savedDraft = localStorage.getItem(`reading_draft_${passageId}_${studentId}`)
      if (savedDraft) {
        const draft = JSON.parse(savedDraft)
        setTranslations(draft.translations)
        setAutoSaveStatus('저장된 답안을 불러왔습니다')
      } else {
        // 새로 시작
        initializeTranslations(passageData.lines)
      }
    } catch (error) {
      console.error('Failed to load passage:', error)
      alert('독해 지문을 불러오는 중 오류가 발생했습니다.')
      router.push('/student/reading')
    } finally {
      setLoading(false)
    }
  }

  const initializeTranslations = (lines: Line[]) => {
    const initialTranslations: Translation[] = lines
      .filter((_, index) => index % 2 === 0) // 영어 라인만 (짝수 인덱스)
      .map((line, index) => ({
        lineIndex: index,
        english: line.english,
        studentTranslation: '',
      }))

    setTranslations(initialTranslations)
  }

  // Auto-save (debounced)
  const autoSave = useCallback(() => {
    if (translations.length === 0) return

    const draftData = {
      translations,
      lastSaved: new Date().toISOString(),
    }

    localStorage.setItem(
      `reading_draft_${passageId}_${studentId}`,
      JSON.stringify(draftData)
    )

    setAutoSaveStatus('자동 저장됨 💾 방금 전')

    // 3초 후 상태 메시지 지우기
    setTimeout(() => setAutoSaveStatus(''), 3000)
  }, [translations, passageId, studentId])

  // 번역 입력 변경 시 auto-save 트리거
  useEffect(() => {
    if (translations.length === 0 || loading) return

    // 기존 타이머 취소
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
    }

    // 3초 후 auto-save
    autoSaveTimerRef.current = setTimeout(() => {
      autoSave()
    }, 3000)

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current)
      }
    }
  }, [translations, autoSave, loading])

  const handleTranslationChange = (lineIndex: number, value: string) => {
    setTranslations((prev) =>
      prev.map((t) =>
        t.lineIndex === lineIndex ? { ...t, studentTranslation: value } : t
      )
    )
  }

  const handleSubmit = async () => {
    // 모든 번역이 입력되었는지 확인
    const emptyTranslations = translations.filter((t) => !t.studentTranslation.trim())
    if (emptyTranslations.length > 0) {
      const confirm = window.confirm(
        `${emptyTranslations.length}개의 미입력 항목이 있습니다. 그래도 제출하시겠습니까?`
      )
      if (!confirm) return
    }

    try {
      setSubmitting(true)

      const timeSpent = Math.floor((Date.now() - startTime) / 1000) // 초 단위

      const response = await fetch(`/api/reading/${passageId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          translations,
          timeSpent,
          versionType: hasExistingAnswer ? 'retry' : 'first_attempt',
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit answer')
      }

      const { answer } = await response.json()

      // localStorage 임시 저장 삭제
      localStorage.removeItem(`reading_draft_${passageId}_${studentId}`)

      // 결과 페이지로 이동
      alert('답안이 제출되었습니다! 결과를 확인하세요.')
      router.push(`/student/reading/${passageId}/results`)
    } catch (error) {
      console.error('Failed to submit answer:', error)
      alert('답안 제출 중 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">독해 지문을 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!passage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg">독해 지문을 찾을 수 없습니다.</p>
          <button
            onClick={() => router.push('/student/reading')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            목록으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  const progressPercentage =
    (translations.filter((t) => t.studentTranslation.trim()).length / translations.length) * 100

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/student/reading')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-800">
                  {passage.title || `문제 ${passage.problemNumber}`}
                </h1>
                <p className="text-sm text-gray-500">
                  {passage.unit.textbook.title} - {passage.unit.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {autoSaveStatus && (
                <span className="text-sm text-green-600 flex items-center gap-1">
                  <Save className="w-4 h-4" />
                  {autoSaveStatus}
                </span>
              )}

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? '제출 중...' : '답안 제출'}
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>작성 진행률</span>
              <span>{Math.round(progressPercentage)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-2">📝 안내</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• 영어 문장을 읽고 한국어로 번역하세요</li>
              <li>• 작성 중인 내용은 3초마다 자동 저장됩니다</li>
              <li>• 모든 번역을 완료한 후 "답안 제출" 버튼을 클릭하세요</li>
            </ul>
          </div>

          <div className="space-y-6">
            {passage.lines
              .filter((_, index) => index % 2 === 0) // 영어 라인만 표시
              .map((line, idx) => {
                const translation = translations.find((t) => t.lineIndex === idx)
                const koreanLine = passage.lines[idx * 2 + 1]

                return (
                  <div key={idx} className="border-l-4 border-blue-400 pl-4 py-2">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold flex-shrink-0">
                        {idx + 1}
                      </span>
                      <p className="text-lg text-gray-800 flex-1">{line.english}</p>
                    </div>

                    <textarea
                      value={translation?.studentTranslation || ''}
                      onChange={(e) => handleTranslationChange(idx, e.target.value)}
                      placeholder="여기에 한국어 번역을 입력하세요..."
                      className="w-full mt-2 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      rows={2}
                    />

                    {/* 정답은 제출 후 결과 페이지에서만 표시 */}
                  </div>
                )
              })}
          </div>

          <div className="mt-8 flex justify-between items-center">
            <button
              onClick={() => router.push('/student/reading')}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              목록으로
            </button>

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 text-lg font-semibold transition-colors"
            >
              <Send className="w-5 h-5" />
              {submitting ? '제출 중...' : '답안 제출'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
