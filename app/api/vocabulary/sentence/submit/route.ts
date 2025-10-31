import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { studentId, studentName, submissions, submittedAt } = body

    console.log('Received submission request:', { studentId, studentName, submissionsCount: submissions?.length })

    // Validation
    if (!studentId || !submissions || !Array.isArray(submissions)) {
      console.error('Validation failed:', { studentId, hasSubmissions: !!submissions, isArray: Array.isArray(submissions) })
      return NextResponse.json(
        { error: 'Invalid request data' },
        { status: 400 }
      )
    }

    // Save sentence practice submission to database
    // Convert submissions array to JSON string for storage
    const submission = await prisma.sentenceSubmission.create({
      data: {
        studentId,
        studentName,
        submissions: JSON.stringify(submissions),
        submittedAt: new Date(submittedAt),
      },
    })

    console.log('Submission saved successfully:', submission.id)

    return NextResponse.json({
      success: true,
      submissionId: submission.id,
    })
  } catch (error) {
    console.error('Error saving sentence submission:', error)
    // Return more detailed error for debugging
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    console.error('Error details:', errorMessage)

    return NextResponse.json(
      {
        error: 'Failed to save submission',
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve student's sentence submissions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    if (!studentId) {
      return NextResponse.json(
        { error: 'Student ID is required' },
        { status: 400 }
      )
    }

    const submissions = await prisma.sentenceSubmission.findMany({
      where: {
        studentId: parseInt(studentId),
      },
      orderBy: {
        submittedAt: 'desc',
      },
    })

    return NextResponse.json({ submissions })
  } catch (error) {
    console.error('Error fetching sentence submissions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch submissions' },
      { status: 500 }
    )
  }
}
