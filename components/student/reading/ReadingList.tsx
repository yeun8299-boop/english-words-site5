'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, CheckCircle, Clock, Edit } from 'lucide-react'

interface ReadingPassage {
  id: number
  title: string | null
  problemNumber: number
  unitId: number
  status?: 'not_started' | 'in_progress' | 'submitted'
  currentVersion?: number
  totalAttempts?: number
  unitTitle?: string
  textbookTitle?: string
}

interface ReadingListProps {
  studentId: number
}

export default function ReadingList({ studentId }: ReadingListProps) {
  const router = useRouter()
  const [passages, setPassages] = useState<ReadingPassage[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReadingPassages()
  }, [])

  const fetchReadingPassages = async () => {
    try {
      setLoading(true)

      // 1. 학생의 과제 목록 가져오기
      const assignmentsRes = await fetch(`/api/assignments?studentId=${studentId}`)
      if (!assignmentsRes.ok) throw new Error('Failed to fetch assignments')

      const { assignments } = await assignmentsRes.json()

      // 독해 과제만 필터링
      const readingAssignments = assignments.filter(
        (a: any) => a.assignmentType === 'reading' || a.assignmentType === 'both'
      )

      if (readingAssignments.length === 0) {
        setPassages([])
        setLoading(false)
        return
      }

      // 2. 모든 독해 지문 ID 수집
      const allPassageIds = new Set<number>()
      readingAssignments.forEach((assignment: any) => {
        if (assignment.readingPassageIds) {
          assignment.readingPassageIds.forEach((id: number) => allPassageIds.add(id))
        }
      })

      // 3. 각 독해 지문 정보 및 제출 상태 가져오기
      const passagesData = await Promise.all(
        Array.from(allPassageIds).map(async (passageId) => {
          // 독해 지문 정보
          const passageRes = await fetch(`/api/reading/${passageId}`)
          if (!passageRes.ok) return null

          const { passage } = await passageRes.json()

          // 제출 상태 확인
          const answerRes = await fetch(`/api/reading/${passageId}?studentId=${studentId}`)
          let status: 'not_started' | 'in_progress' | 'submitted' = 'not_started'
          let currentVersion = 0
          let totalAttempts = 0

          if (answerRes.ok) {
            const { answer } = await answerRes.json()
            if (answer) {
              currentVersion = answer.currentVersion
              totalAttempts = answer.totalAttempts

              const versions = JSON.parse(answer.versions)
              const latestVersion = versions[versions.length - 1]

              if (latestVersion?.submittedAt) {
                status = 'submitted'
              } else {
                status = 'in_progress'
              }
            }
          }

          return {
            ...passage,
            status,
            currentVersion,
            totalAttempts,
          }
        })
      )

      const validPassages = passagesData.filter((p) => p !== null) as ReadingPassage[]
      setPassages(validPassages)
    } catch (error) {
      console.error('Failed to fetch reading passages:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'not_started':
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
            <Clock className="w-4 h-4" />
            시작 전
          </span>
        )
      case 'in_progress':
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm">
            <Edit className="w-4 h-4" />
            작성 중
          </span>
        )
      case 'submitted':
        return (
          <span className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
            <CheckCircle className="w-4 h-4" />
            제출 완료
          </span>
        )
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (passages.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          할당된 독해 과제가 없습니다
        </h3>
        <p className="text-gray-500">
          선생님이 독해 지문을 할당하면 여기에 표시됩니다.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {passages.map((passage) => (
        <div
          key={passage.id}
          onClick={() => router.push(`/student/reading/${passage.id}`)}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-blue-500"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                  문제 {passage.problemNumber}
                </span>
                {getStatusBadge(passage.status || 'not_started')}
              </div>

              <h3 className="text-xl font-bold text-gray-800 mb-2">
                {passage.title || `독해 문제 ${passage.problemNumber}`}
              </h3>

              {passage.status === 'submitted' && passage.totalAttempts > 0 && (
                <p className="text-sm text-gray-600">
                  제출 횟수: {passage.totalAttempts}회 | 현재 버전: v{passage.currentVersion}
                </p>
              )}

              {passage.status === 'in_progress' && (
                <p className="text-sm text-yellow-600">
                  작성 중인 답안이 있습니다. 계속 작성하려면 클릭하세요.
                </p>
              )}

              {passage.status === 'not_started' && (
                <p className="text-sm text-gray-500">
                  아직 시작하지 않은 문제입니다. 클릭하여 시작하세요.
                </p>
              )}
            </div>

            <BookOpen className="w-8 h-8 text-blue-500" />
          </div>
        </div>
      ))}
    </div>
  )
}
