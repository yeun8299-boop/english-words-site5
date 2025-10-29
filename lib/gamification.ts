// lib/gamification.ts - 게임화 시스템 핵심 로직

import prisma from './prisma'

// ============ 포인트 시스템 ============

export interface PointsAction {
  type:
    | 'word_review'
    | 'word_mastered'
    | 'speed_quiz_correct'
    | 'speed_quiz_combo'
    | 'subjective_correct'
    | 'sentence_complete'
    | 'reading_complete'
    | 'reading_retry'
    | 'daily_login'
    | 'unit_completion'
  value?: number // combo level, score 등
}

export function calculatePoints(action: PointsAction): number {
  switch (action.type) {
    case 'word_review':
      return 2
    case 'word_mastered':
      return 5
    case 'speed_quiz_correct':
      return 10
    case 'speed_quiz_combo':
      return (action.value || 1) * 2 // 연속 정답 x2
    case 'subjective_correct':
      return 15
    case 'sentence_complete':
      return 5
    case 'reading_complete':
      return 50
    case 'reading_retry':
      return 30
    case 'daily_login':
      return 10
    case 'unit_completion':
      return 50
    default:
      return 0
  }
}

// 포인트 추가 및 학습 로그 기록
export async function addPoints(
  studentId: number,
  action: PointsAction,
  metadata?: any
): Promise<{ newTotalPoints: number; earnedPoints: number }> {
  const earnedPoints = calculatePoints(action)

  // 1. 학생 포인트 업데이트
  const updatedStudent = await prisma.user.update({
    where: { id: studentId },
    data: {
      totalPoints: {
        increment: earnedPoints,
      },
    },
  })

  // 2. 학습 로그 기록
  await prisma.learningLog.create({
    data: {
      studentId,
      activityType: action.type,
      pointsEarned: earnedPoints,
      metadata: metadata ? JSON.stringify(metadata) : null,
    },
  })

  return {
    newTotalPoints: updatedStudent.totalPoints,
    earnedPoints,
  }
}

// ============ 레벨 시스템 ============

export const LEVEL_THRESHOLDS = [
  { level: 1, minPoints: 0, name: 'Beginner' },
  { level: 2, minPoints: 100, name: 'Learner' },
  { level: 3, minPoints: 300, name: 'Scholar' },
  { level: 4, minPoints: 600, name: 'Expert' },
  { level: 5, minPoints: 1000, name: 'Master' },
  { level: 6, minPoints: 1500, name: 'Grand Master' },
]

export function calculateLevel(totalPoints: number): {
  level: number
  levelName: string
  currentLevelPoints: number
  nextLevelPoints: number | null
  progressPercentage: number
} {
  let currentLevel = LEVEL_THRESHOLDS[0]

  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalPoints >= LEVEL_THRESHOLDS[i].minPoints) {
      currentLevel = LEVEL_THRESHOLDS[i]
      break
    }
  }

  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === currentLevel.level + 1)
  const nextLevelPoints = nextLevel ? nextLevel.minPoints : null

  const currentLevelPoints = totalPoints - currentLevel.minPoints
  const pointsToNextLevel = nextLevelPoints ? nextLevelPoints - totalPoints : 0
  const progressPercentage = nextLevelPoints
    ? Math.round((currentLevelPoints / (nextLevelPoints - currentLevel.minPoints)) * 100)
    : 100

  return {
    level: currentLevel.level,
    levelName: currentLevel.name,
    currentLevelPoints,
    nextLevelPoints,
    progressPercentage,
  }
}

// 레벨업 체크 및 처리
export async function checkAndUpdateLevel(
  studentId: number
): Promise<{ leveledUp: boolean; newLevel: number; oldLevel: number }> {
  const student = await prisma.user.findUnique({
    where: { id: studentId },
  })

  if (!student) {
    throw new Error('Student not found')
  }

  const levelInfo = calculateLevel(student.totalPoints)
  const oldLevel = student.level
  const newLevel = levelInfo.level

  if (newLevel > oldLevel) {
    // 레벨업!
    await prisma.user.update({
      where: { id: studentId },
      data: { level: newLevel },
    })

    // 레벨업 로그
    await prisma.learningLog.create({
      data: {
        studentId,
        activityType: 'level_up',
        pointsEarned: 0,
        metadata: JSON.stringify({ oldLevel, newLevel }),
      },
    })

    return { leveledUp: true, newLevel, oldLevel }
  }

  return { leveledUp: false, newLevel, oldLevel }
}

// ============ 스트릭 (연속 학습) 시스템 ============

export async function updateDailyStreak(
  studentId: number,
  studyTime: number = 0,
  pointsEarned: number = 0
): Promise<{
  currentStreak: number
  isNewDay: boolean
  bonusPoints: number
}> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // 오늘 이미 기록이 있는지 확인
  const todayRecord = await prisma.dailyStreak.findFirst({
    where: {
      studentId,
      date: {
        gte: today,
        lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
      },
    },
  })

  if (todayRecord) {
    // 오늘 이미 기록됨 - 업데이트만
    await prisma.dailyStreak.update({
      where: { id: todayRecord.id },
      data: {
        studyTime: {
          increment: studyTime,
        },
        pointsEarned: {
          increment: pointsEarned,
        },
        activitiesCompleted: {
          increment: 1,
        },
      },
    })

    return {
      currentStreak: 0, // 이미 카운트됨
      isNewDay: false,
      bonusPoints: 0,
    }
  }

  // 새로운 날 - 스트릭 체크
  const student = await prisma.user.findUnique({
    where: { id: studentId },
  })

  if (!student) {
    throw new Error('Student not found')
  }

  const yesterdayRecord = await prisma.dailyStreak.findFirst({
    where: {
      studentId,
      date: {
        gte: yesterday,
        lt: today,
      },
    },
  })

  let newStreak = 1
  if (yesterdayRecord) {
    // 어제도 학습했으면 스트릭 증가
    newStreak = student.currentStreak + 1
  }

  // 스트릭 보너스 계산
  let bonusPoints = 0
  if (newStreak === 3) bonusPoints = 20
  else if (newStreak === 7) bonusPoints = 50
  else if (newStreak === 14) bonusPoints = 100
  else if (newStreak === 30) bonusPoints = 200

  // 학생 정보 업데이트
  await prisma.user.update({
    where: { id: studentId },
    data: {
      currentStreak: newStreak,
      longestStreak: Math.max(student.longestStreak, newStreak),
      totalPoints: {
        increment: bonusPoints,
      },
    },
  })

  // 오늘 기록 생성
  await prisma.dailyStreak.create({
    data: {
      studentId,
      date: today,
      studyTime,
      pointsEarned: pointsEarned + bonusPoints,
      activitiesCompleted: 1,
    },
  })

  if (bonusPoints > 0) {
    await prisma.learningLog.create({
      data: {
        studentId,
        activityType: 'streak_bonus',
        pointsEarned: bonusPoints,
        metadata: JSON.stringify({ streak: newStreak }),
      },
    })
  }

  return {
    currentStreak: newStreak,
    isNewDay: true,
    bonusPoints,
  }
}

// ============ 배지 시스템 ============

export const BADGES = {
  first_step: {
    name: '첫 걸음',
    description: '첫 단어 학습 완료',
    icon: '🎯',
  },
  speed_runner: {
    name: '스피드 러너',
    description: '스피드 퀴즈 90% 이상',
    icon: '⚡',
  },
  perfectionist: {
    name: '완벽주의자',
    description: '주관식 테스트 만점',
    icon: '💯',
  },
  consistent_learner: {
    name: '꾸준함의 힘',
    description: '7일 연속 학습',
    icon: '🔥',
  },
  reading_master: {
    name: '독해 마스터',
    description: '독해 10개 완료',
    icon: '📚',
  },
  hundred_victories: {
    name: '백전백승',
    description: '스피드 퀴즈 100문제 정답',
    icon: '🏆',
  },
  persistent: {
    name: '성장의 증거',
    description: '같은 문제 3회 이상 도전',
    icon: '🌱',
  },
  time_saver: {
    name: '시간 단축왕',
    description: '2회차에서 시간 50% 단축',
    icon: '⏱️',
  },
  monthly_champion: {
    name: '월간 챔피언',
    description: '월간 최다 포인트',
    icon: '👑',
  },
  vocabulary_king: {
    name: '단어왕',
    description: '500개 단어 학습 완료',
    icon: '📖',
  },
}

export async function checkAndAwardBadges(
  studentId: number
): Promise<{ newBadges: string[] }> {
  const newBadges: string[] = []

  // 기존 배지 조회
  const existingAchievements = await prisma.achievement.findMany({
    where: { studentId },
  })

  const existingBadgeTypes = new Set(existingAchievements.map((a) => a.badgeType))

  // 학생 정보 및 통계 조회
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    include: {
      vocabularyProgress: true,
      quizResults: true,
      readingAnswers: true,
    },
  })

  if (!student) return { newBadges: [] }

  // 배지 체크 로직
  const badgeChecks: Array<{ type: string; condition: boolean }> = [
    {
      type: 'first_step',
      condition: student.vocabularyProgress.length >= 1,
    },
    {
      type: 'consistent_learner',
      condition: student.currentStreak >= 7,
    },
    {
      type: 'speed_runner',
      condition: student.quizResults.some((r) => r.quizType === 'speed' && r.score >= 90),
    },
    {
      type: 'perfectionist',
      condition: student.quizResults.some((r) => r.quizType === 'subjective' && r.score === 100),
    },
    {
      type: 'reading_master',
      condition: student.readingAnswers.length >= 10,
    },
    {
      type: 'hundred_victories',
      condition:
        student.quizResults
          .filter((r) => r.quizType === 'speed')
          .reduce((sum, r) => sum + r.correctAnswers, 0) >= 100,
    },
    {
      type: 'vocabulary_king',
      condition: student.vocabularyProgress.length >= 500,
    },
  ]

  // 새로운 배지 부여
  for (const check of badgeChecks) {
    if (check.condition && !existingBadgeTypes.has(check.type)) {
      const badge = BADGES[check.type as keyof typeof BADGES]

      await prisma.achievement.create({
        data: {
          studentId,
          badgeType: check.type,
          badgeName: badge.name,
        },
      })

      newBadges.push(badge.name)

      // 배지 획득 로그
      await prisma.learningLog.create({
        data: {
          studentId,
          activityType: 'badge_earned',
          pointsEarned: 0,
          metadata: JSON.stringify({ badgeType: check.type, badgeName: badge.name }),
        },
      })
    }
  }

  return { newBadges }
}

// ============ 통합 활동 처리 ============

export async function processLearningActivity(
  studentId: number,
  action: PointsAction,
  metadata?: any
): Promise<{
  pointsEarned: number
  totalPoints: number
  leveledUp: boolean
  newLevel?: number
  streakBonus?: number
  newBadges?: string[]
}> {
  // 1. 포인트 추가
  const { newTotalPoints, earnedPoints } = await addPoints(studentId, action, metadata)

  // 2. 레벨업 체크
  const { leveledUp, newLevel } = await checkAndUpdateLevel(studentId)

  // 3. 스트릭 업데이트
  const { bonusPoints: streakBonus } = await updateDailyStreak(studentId, 0, earnedPoints)

  // 4. 배지 체크
  const { newBadges } = await checkAndAwardBadges(studentId)

  return {
    pointsEarned: earnedPoints,
    totalPoints: newTotalPoints,
    leveledUp,
    newLevel: leveledUp ? newLevel : undefined,
    streakBonus: streakBonus > 0 ? streakBonus : undefined,
    newBadges: newBadges.length > 0 ? newBadges : undefined,
  }
}
