'use client'

import { useEffect, useState } from 'react'
import { BookOpen, Target, Trophy, TrendingUp, Calendar, Clock, Award } from 'lucide-react'
import { format } from 'date-fns'

interface QuizResult {
  id: number
  quizType: string
  score: number
  totalQuestions: number
  correctAnswers: number
  pointsEarned: number
  createdAt: string
  unit: {
    title: string
    textbook: {
      title: string
    }
  }
}

interface VocabularyProgress {
  id: number
  status: string
  studyCount: number
  lastStudiedAt: string
  vocabulary: {
    word: string
    meanings: string
    unit: {
      title: string
    }
  }
}

interface LearningLog {
  id: number
  activityType: string
  pointsEarned: number
  createdAt: string
}

interface Achievement {
  id: number
  badgeType: string
  badgeName: string
  earnedAt: string
}

interface StudentProgressProps {
  studentId: number
}

export default function StudentProgress({ studentId }: StudentProgressProps) {
  const [quizResults, setQuizResults] = useState<QuizResult[]>([])
  const [vocabularyProgress, setVocabularyProgress] = useState<VocabularyProgress[]>([])
  const [learningLogs, setLearningLogs] = useState<LearningLog[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'quizzes' | 'vocabulary' | 'logs' | 'achievements'>('quizzes')

  useEffect(() => {
    fetchProgressData()
  }, [studentId])

  const fetchProgressData = async () => {
    try {
      setLoading(true)

      // 퀴즈 결과 조회
      const quizzesRes = await fetch(`/api/vocabulary/quiz?studentId=${studentId}`)
      if (quizzesRes.ok) {
        const data = await quizzesRes.json()
        setQuizResults(data.results || [])
      }

      // 단어 학습 진도
      const progressRes = await fetch(`/api/vocabulary/progress?studentId=${studentId}`)
      if (progressRes.ok) {
        const data = await progressRes.json()
        setVocabularyProgress(data.progress || [])
      }

      // 학습 로그 (간단한 구현 - 실제로는 별도 API 필요)
      // const logsRes = await fetch(`/api/students/${studentId}/logs`)
      // if (logsRes.ok) {
      //   const data = await logsRes.json()
      //   setLearningLogs(data.logs || [])
      // }

      // 배지 (간단한 구현)
      // const achievementsRes = await fetch(`/api/students/${studentId}/achievements`)
      // if (achievementsRes.ok) {
      //   const data = await achievementsRes.json()
      //   setAchievements(data.achievements || [])
      // }

    } catch (error) {
      console.error('Failed to fetch progress data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getQuizTypeLabel = (type: string) => {
    switch (type) {
      case 'speed':
        return '스피드 퀴즈'
      case 'subjective':
        return '주관식 테스트'
      case 'sentence':
        return '문장 연습'
      default:
        return type
    }
  }

  const stats = {
    totalQuizzes: quizResults.length,
    totalVocabulary: vocabularyProgress.length,
    masteredWords: vocabularyProgress.filter((p) => p.status === 'mastered').length,
    averageScore: quizResults.length > 0
      ? Math.round(quizResults.reduce((sum, r) => sum + r.score, 0) / quizResults.length)
      : 0,
    totalPoints: quizResults.reduce((sum, r) => sum + r.pointsEarned, 0),
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">총 퀴즈 횟수</p>
              <p className="text-3xl font-bold text-gray-800 mt-1">{stats.totalQuizzes}</p>
            </div>
            <Target className="w-10 h-10 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">학습한 단어</p>
              <p className="text-3xl font-bold text-gray-800 mt-1">{stats.totalVocabulary}</p>
              <p className="text-xs text-green-600 mt-1">
                암기 완료: {stats.masteredWords}개
              </p>
            </div>
            <BookOpen className="w-10 h-10 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">평균 점수</p>
              <p className="text-3xl font-bold text-gray-800 mt-1">{stats.averageScore}%</p>
            </div>
            <TrendingUp className="w-10 h-10 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">획득 포인트</p>
              <p className="text-3xl font-bold text-gray-800 mt-1">{stats.totalPoints}</p>
            </div>
            <Trophy className="w-10 h-10 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b">
          <div className="flex gap-2 p-2">
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'quizzes'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              퀴즈 기록
            </button>
            <button
              onClick={() => setActiveTab('vocabulary')}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'vocabulary'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              단어 학습 진도
            </button>
            {/* <button
              onClick={() => setActiveTab('logs')}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'logs'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              활동 로그
            </button>
            <button
              onClick={() => setActiveTab('achievements')}
              className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === 'achievements'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              배지
            </button> */}
          </div>
        </div>

        <div className="p-6">
          {/* Quiz Results */}
          {activeTab === 'quizzes' && (
            <div className="space-y-4">
              {quizResults.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  아직 퀴즈 기록이 없습니다.
                </div>
              ) : (
                quizResults.map((result) => (
                  <div key={result.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                            {getQuizTypeLabel(result.quizType)}
                          </span>
                          <span className={`text-2xl font-bold ${
                            result.score >= 80 ? 'text-green-600' : result.score >= 60 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {result.score}점
                          </span>
                        </div>

                        <p className="text-gray-700 font-medium">
                          {result.unit?.textbook?.title} - {result.unit?.title}
                        </p>

                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                          <span>정답: {result.correctAnswers}/{result.totalQuestions}</span>
                          <span>획득 포인트: +{result.pointsEarned}pt</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(result.createdAt), 'yyyy-MM-dd HH:mm')}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <Trophy className={`w-8 h-8 ${
                          result.score >= 80 ? 'text-yellow-500' : 'text-gray-400'
                        }`} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Vocabulary Progress */}
          {activeTab === 'vocabulary' && (
            <div className="space-y-3">
              {vocabularyProgress.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  아직 학습한 단어가 없습니다.
                </div>
              ) : (
                <div className="space-y-2">
                  {vocabularyProgress.map((progress) => {
                    const meanings = JSON.parse(progress.vocabulary.meanings)
                    return (
                      <div
                        key={progress.id}
                        className={`border rounded-lg p-4 ${
                          progress.status === 'mastered' ? 'bg-green-50 border-green-200' : 'bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-bold text-gray-800">
                                {progress.vocabulary.word}
                              </span>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                progress.status === 'mastered'
                                  ? 'bg-green-600 text-white'
                                  : 'bg-gray-600 text-white'
                              }`}>
                                {progress.status === 'mastered' ? '알고 있어요' : '학습 중'}
                              </span>
                            </div>

                            <p className="text-gray-600 mt-1">{meanings.join(', ')}</p>

                            <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
                              <span>{progress.vocabulary.unit.title}</span>
                              <span>학습 횟수: {progress.studyCount}회</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(progress.lastStudiedAt), 'yyyy-MM-dd')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Activity Logs (구현 예정) */}
          {activeTab === 'logs' && (
            <div className="text-center py-12 text-gray-500">
              활동 로그 기능은 곧 추가될 예정입니다.
            </div>
          )}

          {/* Achievements (구현 예정) */}
          {activeTab === 'achievements' && (
            <div className="text-center py-12 text-gray-500">
              배지 시스템은 곧 추가될 예정입니다.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
