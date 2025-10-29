import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { processLearningActivity } from '@/lib/gamification'

// POST /api/reading/[id]/submit - 독해 답안 제출
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const passageId = parseInt(params.id)
    const body = await request.json()
    const { studentId, translations, timeSpent, versionType } = body

    if (isNaN(passageId) || !studentId || !translations) {
      return NextResponse.json(
        { error: '필수 정보가 누락되었습니다.' },
        { status: 400 }
      )
    }

    // 독해 지문 존재 확인
    const passage = await prisma.readingPassage.findUnique({
      where: { id: passageId },
    })

    if (!passage) {
      return NextResponse.json(
        { error: '독해 지문을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 기존 답안 조회
    const existingAnswer = await prisma.readingAnswer.findUnique({
      where: {
        studentId_passageId: {
          studentId: parseInt(studentId),
          passageId,
        },
      },
    })

    let answer
    let isFirstAttempt = false

    if (existingAnswer) {
      // 기존 답안이 있으면 새 버전 추가
      const currentVersions = JSON.parse(existingAnswer.versions)
      const newVersion = {
        version: existingAnswer.currentVersion + 1,
        translations,
        submittedAt: new Date().toISOString(),
        timeSpent: timeSpent || 0,
        type: versionType || 'revision',
      }

      currentVersions.push(newVersion)

      answer = await prisma.readingAnswer.update({
        where: {
          studentId_passageId: {
            studentId: parseInt(studentId),
            passageId,
          },
        },
        data: {
          versions: JSON.stringify(currentVersions),
          currentVersion: existingAnswer.currentVersion + 1,
          totalAttempts: existingAnswer.totalAttempts + 1,
        },
      })
    } else {
      // 첫 제출
      isFirstAttempt = true
      const firstVersion = {
        version: 1,
        translations,
        submittedAt: new Date().toISOString(),
        timeSpent: timeSpent || 0,
        type: 'first_attempt',
      }

      answer = await prisma.readingAnswer.create({
        data: {
          studentId: parseInt(studentId),
          passageId,
          versions: JSON.stringify([firstVersion]),
          currentVersion: 1,
          totalAttempts: 1,
        },
      })
    }

    // 게임화 시스템 처리
    const actionType = isFirstAttempt ? 'reading_complete' : 'reading_retry'
    const gamificationResult = await processLearningActivity(
      parseInt(studentId),
      { type: actionType },
      {
        passageId,
        timeSpent,
        version: answer.currentVersion,
        type: versionType,
      }
    )

    return NextResponse.json({
      message: '답안이 제출되었습니다.',
      answer: {
        ...answer,
        versions: JSON.parse(answer.versions),
      },
      gamification: gamificationResult,
    })
  } catch (error) {
    console.error('Submit reading answer error:', error)
    return NextResponse.json(
      { error: '답안 제출 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// GET /api/reading/[id]/submit?studentId=X - 학생의 답안 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const passageId = parseInt(params.id)
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    if (isNaN(passageId) || !studentId) {
      return NextResponse.json(
        { error: '필수 정보가 누락되었습니다.' },
        { status: 400 }
      )
    }

    const answer = await prisma.readingAnswer.findUnique({
      where: {
        studentId_passageId: {
          studentId: parseInt(studentId),
          passageId,
        },
      },
    })

    if (!answer) {
      return NextResponse.json({ answer: null })
    }

    return NextResponse.json({
      answer: {
        ...answer,
        versions: JSON.parse(answer.versions),
      },
    })
  } catch (error) {
    console.error('Get reading answer error:', error)
    return NextResponse.json(
      { error: '답안 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
