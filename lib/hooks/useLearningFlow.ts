'use client'

import { useState, useEffect } from 'react'
import { LearningStage, getNextStage, getPreviousStage } from '@/types/vocabulary'

const STORAGE_KEY = 'vocabquest_learning_flow'

interface LearningFlowState {
  currentStage: LearningStage
  completedStages: LearningStage[]
  sessionId: string // 학습 세션 ID (날짜별로 구분)
}

export function useLearningFlow(userId: number, initialStage: LearningStage) {
  const [completedStages, setCompletedStages] = useState<LearningStage[]>([])
  const [sessionId, setSessionId] = useState<string>('')

  // LocalStorage에서 학습 진행 상태 불러오기
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    const storageKey = `${STORAGE_KEY}_${userId}_${today}`

    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const state: LearningFlowState = JSON.parse(saved)
        setCompletedStages(state.completedStages || [])
        setSessionId(state.sessionId || today)
      } else {
        setSessionId(today)
      }
    } catch (error) {
      console.error('Failed to load learning flow state:', error)
      setSessionId(today)
    }
  }, [userId])

  // 학습 진행 상태 저장
  const saveState = (completed: LearningStage[]) => {
    const today = new Date().toISOString().split('T')[0]
    const storageKey = `${STORAGE_KEY}_${userId}_${today}`

    const state: LearningFlowState = {
      currentStage: initialStage,
      completedStages: completed,
      sessionId: sessionId || today,
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch (error) {
      console.error('Failed to save learning flow state:', error)
    }
  }

  // 현재 단계 완료 표시
  const completeCurrentStage = () => {
    if (!completedStages.includes(initialStage)) {
      const newCompleted = [...completedStages, initialStage]
      setCompletedStages(newCompleted)
      saveState(newCompleted)
    }
  }

  // 학습 흐름 초기화
  const resetFlow = () => {
    setCompletedStages([])
    const today = new Date().toISOString().split('T')[0]
    const storageKey = `${STORAGE_KEY}_${userId}_${today}`
    try {
      localStorage.removeItem(storageKey)
    } catch (error) {
      console.error('Failed to reset learning flow:', error)
    }
  }

  // 다음 단계 정보
  const nextStage = getNextStage(initialStage)
  const previousStage = getPreviousStage(initialStage)
  const isCurrentStageCompleted = completedStages.includes(initialStage)

  return {
    completedStages,
    completeCurrentStage,
    resetFlow,
    nextStage,
    previousStage,
    isCurrentStageCompleted,
    sessionId,
  }
}
