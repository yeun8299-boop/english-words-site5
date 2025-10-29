'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, XCircle, Edit, RotateCcw, Trophy, Clock } from 'lucide-react'

interface Line {
  lineIndex: number
  english: string
  korean: string
}

interface ReadingPassage {
  id: number
  title: string | null
  problemNumber: number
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

interface Version {
  version: number
  translations: Translation[]
  submittedAt: string
  timeSpent: number
  type: 'first_attempt' | 'revision' | 'retry'
}

interface ReadingAnswer {
  id: number
  versions: Version[]
  currentVersion: number
  totalAttempts: number
}

interface ReadingResultsProps {
  studentId: number
  passageId: number
}

export default function ReadingResults({ studentId, passageId }: ReadingResultsProps) {
  const router = useRouter()
  const [passage, setPassage] = useState<ReadingPassage | null>(null)
  const [answer, setAnswer] = useState<ReadingAnswer | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<number>(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [passageId, studentId])

  const fetchData = async () => {
    try {
      setLoading(true)

      // 독해 지문 정보
      const passageRes = await fetch(`/api/reading/${passageId}`)
      if (!passageRes.ok) throw new Error('Failed to fetch passage')
      const { passage: passageData } = await passageRes.json()
      setPassage(passageData)

      // 학생 답안
      const answerRes = await fetch(`/api/reading/${passageId}/submit?studentId=${studentId}`)
      if (answerRes.ok) {
        const { answer: answerData } = await answerRes.json()
        if (answerData) {
          setAnswer(answerData)
          setSelectedVersion(answerData.currentVersion)
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
      alert('데이터를 불러오는 중 오류가 발생했습니다.')
      router.push('/student/reading')
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = () => {
    router.push(`/student/reading/${passageId}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">결과를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!passage || !answer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-700 text-lg mb-4">제출한 답안이 없습니다.</p>
          <button
            onClick={() => router.push('/student/reading')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            목록으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  const currentVersionData = answer.versions.find((v) => v.version === selectedVersion)

  if (!currentVersionData) {
    return <div>버전 데이터를 찾을 수 없습니다.</div>
  }

  // 정답률 계산
  const calculateAccuracy = (version: Version) => {
    let correct = 0
    const total = version.translations.length

    version.translations.forEach((translation) => {
      const correctAnswer = passage.lines.find(
        (line, idx) => idx % 2 === 1 && Math.floor(idx / 2) === translation.lineIndex
      )

      if (correctAnswer && translation.studentTranslation.trim()) {
        // 간단한 유사도 체크 (실제로는 더 정교한 비교가 필요)
        const studentText = translation.studentTranslation.toLowerCase().trim()
        const correctText = correctAnswer.korean.toLowerCase().trim()

        if (studentText === correctText) {
          correct++
        }
      }
    })

    return Math.round((correct / total) * 100)
  }

  const accuracy = calculateAccuracy(currentVersionData)
  const timeMinutes = Math.floor(currentVersionData.timeSpent / 60)
  const timeSeconds = currentVersionData.timeSpent % 60

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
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
                  {passage.title || `문제 ${passage.problemNumber}`} - 결과
                </h1>
                <p className="text-sm text-gray-500">
                  {passage.unit.textbook.title} - {passage.unit.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleRetry}
                className="px-5 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                다시 풀기
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Score Card */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-lg p-8 text-white mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">
                <Trophy className="inline w-6 h-6 mr-2" />
                버전 {currentVersionData.version} 결과
              </h2>
              <p className="text-blue-100">
                {currentVersionData.type === 'first_attempt' && '첫 시도'}
                {currentVersionData.type === 'revision' && '수정본'}
                {currentVersionData.type === 'retry' && '재도전'}
              </p>
            </div>

            <div className="text-right">
              <div className="text-5xl font-bold mb-2">{accuracy}%</div>
              <div className="text-blue-100 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                소요 시간: {timeMinutes}분 {timeSeconds}초
              </div>
            </div>
          </div>
        </div>

        {/* Version Selector */}
        {answer.versions.length > 1 && (
          <div className="bg-white rounded-lg shadow-md p-4 mb-6">
            <h3 className="font-semibold text-gray-700 mb-3">제출 기록</h3>
            <div className="flex gap-3 flex-wrap">
              {answer.versions.map((version) => (
                <button
                  key={version.version}
                  onClick={() => setSelectedVersion(version.version)}
                  className={`px-4 py-2 rounded-lg border-2 transition-all ${
                    selectedVersion === version.version
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                      : 'border-gray-300 text-gray-600 hover:border-blue-400'
                  }`}
                >
                  v{version.version} ({calculateAccuracy(version)}%)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Comparison */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <h3 className="text-xl font-bold text-gray-800 mb-6">답안 비교</h3>

          <div className="space-y-8">
            {currentVersionData.translations.map((translation) => {
              const correctAnswer = passage.lines.find(
                (line, idx) => idx % 2 === 1 && Math.floor(idx / 2) === translation.lineIndex
              )

              const isCorrect =
                translation.studentTranslation.toLowerCase().trim() ===
                correctAnswer?.korean.toLowerCase().trim()

              return (
                <div key={translation.lineIndex} className="border-l-4 border-blue-400 pl-4 py-2">
                  <div className="flex items-start gap-2 mb-3">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold flex-shrink-0">
                      {translation.lineIndex + 1}
                    </span>
                    <p className="text-lg text-gray-800 flex-1">{translation.english}</p>
                    {isCorrect ? (
                      <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                    )}
                  </div>

                  <div className="space-y-2 ml-8">
                    {/* 학생 답안 */}
                    <div className={`p-3 rounded-lg ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                      <p className="text-sm text-gray-600 mb-1">내 답안:</p>
                      <p className={`${isCorrect ? 'text-green-900' : 'text-red-900'} font-medium`}>
                        {translation.studentTranslation || '(작성하지 않음)'}
                      </p>
                    </div>

                    {/* 정답 */}
                    {!isCorrect && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-gray-600 mb-1">정답:</p>
                        <p className="text-blue-900 font-medium">{correctAnswer?.korean}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex justify-between items-center pt-6 border-t">
            <button
              onClick={() => router.push('/student/reading')}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              목록으로
            </button>

            <button
              onClick={handleRetry}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-lg font-semibold transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
              다시 도전하기
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
