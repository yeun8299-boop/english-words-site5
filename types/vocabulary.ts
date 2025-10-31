// 학습 단계 타입 정의
export type LearningStage = 'review' | 'speed' | 'subjective' | 'sentence'

// 학습 흐름 정보
export interface LearningFlow {
  currentStage: LearningStage
  completedStages: LearningStage[]
  nextStage: LearningStage | null
}

// 학습 단계 메타데이터
export interface StageMetadata {
  id: LearningStage
  name: string
  emoji: string
  description: string
  route: string
  order: number
}

// 학습 단계 정의
export const LEARNING_STAGES: Record<LearningStage, StageMetadata> = {
  review: {
    id: 'review',
    name: '단어 복습',
    emoji: '🎧',
    description: 'TTS로 듣고 분류하기',
    route: '/student/vocabulary/review',
    order: 1,
  },
  speed: {
    id: 'speed',
    name: '스피드 퀴즈',
    emoji: '⚡',
    description: '4지선다 빠른 문제',
    route: '/student/vocabulary/speed',
    order: 2,
  },
  subjective: {
    id: 'subjective',
    name: '주관식 테스트',
    emoji: '✍️',
    description: '단어 직접 입력',
    route: '/student/vocabulary/subjective',
    order: 3,
  },
  sentence: {
    id: 'sentence',
    name: '문장 연습',
    emoji: '📝',
    description: '문장 해석 연습',
    route: '/student/vocabulary/sentence',
    order: 4,
  },
}

// 다음 단계 가져오기
export function getNextStage(currentStage: LearningStage): LearningStage | null {
  const stages: LearningStage[] = ['review', 'speed', 'subjective', 'sentence']
  const currentIndex = stages.indexOf(currentStage)

  if (currentIndex === -1 || currentIndex === stages.length - 1) {
    return null
  }

  return stages[currentIndex + 1]
}

// 이전 단계 가져오기
export function getPreviousStage(currentStage: LearningStage): LearningStage | null {
  const stages: LearningStage[] = ['review', 'speed', 'subjective', 'sentence']
  const currentIndex = stages.indexOf(currentStage)

  if (currentIndex <= 0) {
    return null
  }

  return stages[currentIndex - 1]
}

// 진행률 계산
export function calculateProgress(completedStages: LearningStage[]): number {
  const totalStages = 4
  return (completedStages.length / totalStages) * 100
}

// 학습 단계 완료 여부 확인
export function isStageCompleted(stage: LearningStage, completedStages: LearningStage[]): boolean {
  return completedStages.includes(stage)
}
