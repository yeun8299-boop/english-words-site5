import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import ReadingResults from '@/components/student/reading/ReadingResults'

export default async function ReadingResultsPage({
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

  return <ReadingResults studentId={user.id} passageId={passageId} />
}
