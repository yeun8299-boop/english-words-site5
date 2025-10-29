import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { processLearningActivity } from '@/lib/gamification'

export async function POST(request: NextRequest) {
  try {
    const {
      studentId,
      quizType,
      score,
      totalQuestions,
      correctAnswers,
      comboMax,
      timeTaken,
      unitId,
    } = await request.json()

    if (!studentId || !quizType || score === undefined || !totalQuestions) {
      return NextResponse.json(
        { error: '필수 정보가 누락되었습니다.' },
        { status: 400 }
      )
    }

    // 포인트 계산 (정답 수 기준)
    const basePoints = correctAnswers * 10
    const comboBonus = comboMax > 1 ? (comboMax - 1) * 5 : 0
    const calculatedPoints = basePoints + comboBonus

    // 퀴즈 결과 저장
    const quizResult = await prisma.quizResult.create({
      data: {
        studentId: parseInt(studentId),
        unitId: unitId ? parseInt(unitId) : 1,
        quizType,
        score: parseInt(score),
        totalQuestions: parseInt(totalQuestions),
        correctAnswers: parseInt(correctAnswers),
        comboMax: comboMax || 0,
        timeTaken: timeTaken || 0,
        pointsEarned: calculatedPoints,
      },
    })

    // 게임화 시스템 처리 (포인트, 레벨업, 스트릭, 배지)
    const gamificationResult = await processLearningActivity(
      parseInt(studentId),
      { type: 'speed_quiz_correct', value: correctAnswers },
      {
        quizType,
        score,
        totalQuestions,
        correctAnswers,
        comboMax,
        timeTaken,
      }
    )

    return NextResponse.json({
      success: true,
      quizResult,
      gamification: gamificationResult,
    })
  } catch (error) {
    console.error('Quiz result error:', error)
    return NextResponse.json(
      { error: '퀴즈 결과 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

// 학생의 퀴즈 기록 조회
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const studentId = searchParams.get('studentId')
    const quizType = searchParams.get('quizType')

    if (!studentId) {
      return NextResponse.json(
        { error: '학생 ID가 필요합니다.' },
        { status: 400 }
      )
    }

    const whereClause: any = {
      studentId: parseInt(studentId),
    }

    if (quizType) {
      whereClause.quizType = quizType
    }

    const quizResults = await prisma.quizResult.findMany({
      where: whereClause,
      include: {
        unit: {
          include: {
            textbook: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 20, // 최근 20개
    })

    return NextResponse.json({ results: quizResults })
  } catch (error) {
    console.error('Get quiz results error:', error)
    return NextResponse.json(
      { error: '퀴즈 기록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
