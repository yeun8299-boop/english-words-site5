'use client'

import { CheckCircle, Circle, Lock } from 'lucide-react'
import { LEARNING_STAGES, LearningStage, isStageCompleted } from '@/types/vocabulary'

interface LearningProgressBarProps {
  currentStage: LearningStage
  completedStages: LearningStage[]
  onStageClick?: (stage: LearningStage) => void
}

export default function LearningProgressBar({
  currentStage,
  completedStages,
  onStageClick,
}: LearningProgressBarProps) {
  const stages: LearningStage[] = ['review', 'speed', 'subjective', 'sentence']

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-4 text-center">
        학습 진행 단계
      </h3>

      <div className="flex items-center justify-between">
        {stages.map((stageId, index) => {
          const stage = LEARNING_STAGES[stageId]
          const isCompleted = isStageCompleted(stageId, completedStages)
          const isCurrent = stageId === currentStage
          const isLocked = !isCompleted && !isCurrent

          return (
            <div key={stageId} className="flex items-center flex-1">
              {/* 단계 아이콘 */}
              <div className="flex flex-col items-center flex-1">
                <button
                  onClick={() => onStageClick && onStageClick(stageId)}
                  disabled={isLocked}
                  className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isCompleted
                      ? 'bg-green-500 text-white shadow-lg scale-110'
                      : isCurrent
                      ? 'bg-blue-600 text-white shadow-lg scale-110 ring-4 ring-blue-200 animate-pulse'
                      : isLocked
                      ? 'bg-gray-200 text-gray-400'
                      : 'bg-gray-300 text-gray-600'
                  } ${!isLocked && onStageClick ? 'cursor-pointer hover:scale-125' : 'cursor-default'}`}
                >
                  {isCompleted ? (
                    <CheckCircle size={28} />
                  ) : isLocked ? (
                    <Lock size={24} />
                  ) : (
                    <span className="text-2xl">{stage.emoji}</span>
                  )}
                </button>

                <div className="mt-2 text-center">
                  <p
                    className={`text-xs font-semibold ${
                      isCurrent
                        ? 'text-blue-600'
                        : isCompleted
                        ? 'text-green-600'
                        : 'text-gray-500'
                    }`}
                  >
                    {stage.name}
                  </p>
                  <p className="text-xs text-gray-500">{stage.description}</p>
                </div>
              </div>

              {/* 연결선 */}
              {index < stages.length - 1 && (
                <div
                  className={`h-1 w-full mx-2 -mt-10 transition-all ${
                    isStageCompleted(stages[index + 1], completedStages)
                      ? 'bg-green-500'
                      : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* 전체 진행률 */}
      <div className="mt-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>전체 진행률</span>
          <span className="font-semibold">
            {completedStages.length} / {stages.length} 단계 완료
          </span>
        </div>
        <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-green-500 to-purple-500 transition-all duration-500"
            style={{ width: `${(completedStages.length / stages.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}
