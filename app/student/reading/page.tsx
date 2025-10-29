import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import ReadingList from '@/components/student/reading/ReadingList'

export default async function StudentReadingPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/student/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">독해 학습</h1>
          <p className="text-gray-600 mt-2">
            할당된 독해 지문을 확인하고 번역 연습을 시작하세요
          </p>
        </div>

        <ReadingList studentId={user.id} />
      </div>
    </div>
  )
}
