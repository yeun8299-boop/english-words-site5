import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import StudentProgress from '@/components/student/StudentProgress'

export default async function ProgressPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/student/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">학습 기록</h1>
          <p className="text-gray-600 mt-2">
            나의 학습 활동과 진도를 확인하세요
          </p>
        </div>

        <StudentProgress studentId={user.id} />
      </div>
    </div>
  )
}
