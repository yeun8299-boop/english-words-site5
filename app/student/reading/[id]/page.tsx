import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import ReadingPractice from '@/components/student/reading/ReadingPractice'

export default async function ReadingPracticePage({
  params,
}: {
  params: { id: string }
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/student/login')
  }

  const passageId = parseInt(params.id)

  if (isNaN(passageId)) {
    redirect('/student/reading')
  }

  return <ReadingPractice studentId={user.id} passageId={passageId} />
}
