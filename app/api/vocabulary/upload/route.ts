import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

interface VocabularyItem {
  textbook?: string
  unitNumber?: number
  unitTitle?: string
  problemNumber?: number
  word: string
  meanings: string[]
  partOfSpeech?: string
  pronunciation?: string
  exampleSentence?: string
  sentenceTranslation?: string
}

// POST /api/vocabulary/upload - CSV/텍스트 일괄 업로드
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { unitId, vocabularyItems } = body

    if (!vocabularyItems || !Array.isArray(vocabularyItems) || vocabularyItems.length === 0) {
      return NextResponse.json(
        { error: '업로드할 단어 데이터가 없습니다.' },
        { status: 400 }
      )
    }

    // 모드 1: unitId가 제공된 경우 (기존 단원에 추가)
    if (unitId) {
      const unit = await prisma.unit.findUnique({
        where: { id: parseInt(unitId) },
      })

      if (!unit) {
        return NextResponse.json(
          { error: '단원을 찾을 수 없습니다.' },
          { status: 404 }
        )
      }

      const createdVocabulary = await prisma.vocabulary.createMany({
        data: vocabularyItems.map((item: VocabularyItem) => ({
          unitId: parseInt(unitId),
          word: item.word.trim(),
          meanings: JSON.stringify(item.meanings),
          partOfSpeech: item.partOfSpeech?.trim() || null,
          pronunciation: item.pronunciation?.trim() || null,
          exampleSentence: item.exampleSentence?.trim() || null,
          sentenceTranslation: item.sentenceTranslation?.trim() || null,
          problemNumber: item.problemNumber || null,
        })),
        skipDuplicates: true,
      })

      return NextResponse.json({
        message: `${createdVocabulary.count}개의 단어가 추가되었습니다.`,
        count: createdVocabulary.count,
      }, { status: 201 })
    }

    // 모드 2: CSV에 교재/단원 정보가 포함된 경우 (자동 생성)
    const hasMetadata = vocabularyItems.some(
      (item) => item.textbook || item.unitNumber || item.unitTitle
    )

    if (!hasMetadata) {
      return NextResponse.json(
        { error: '단원 ID 또는 CSV 내 교재/단원 정보가 필요합니다.' },
        { status: 400 }
      )
    }

    // 교재/단원별로 그룹화
    const groupedByUnit = new Map<string, VocabularyItem[]>()

    for (const item of vocabularyItems) {
      if (!item.textbook || !item.unitNumber || !item.unitTitle) {
        return NextResponse.json(
          { error: '모든 단어에 교재명, 단원 번호, 단원 제목이 필요합니다.' },
          { status: 400 }
        )
      }

      const key = `${item.textbook}|${item.unitNumber}|${item.unitTitle}`
      if (!groupedByUnit.has(key)) {
        groupedByUnit.set(key, [])
      }
      groupedByUnit.get(key)!.push(item)
    }

    let totalCreated = 0

    // 교재/단원별로 처리
    for (const [key, items] of groupedByUnit) {
      const [textbookTitle, unitNumberStr, unitTitle] = key.split('|')
      const unitNumber = parseInt(unitNumberStr)

      // 교재 찾기 또는 생성
      let textbook = await prisma.textbook.findFirst({
        where: { title: textbookTitle },
      })

      if (!textbook) {
        textbook = await prisma.textbook.create({
          data: { title: textbookTitle },
        })
      }

      // 단원 찾기 또는 생성
      let unit = await prisma.unit.findFirst({
        where: {
          textbookId: textbook.id,
          unitNumber,
        },
      })

      if (!unit) {
        unit = await prisma.unit.create({
          data: {
            textbookId: textbook.id,
            unitNumber,
            title: unitTitle,
          },
        })
      }

      // 단어 일괄 생성
      const created = await prisma.vocabulary.createMany({
        data: items.map((item) => ({
          unitId: unit.id,
          word: item.word.trim(),
          meanings: JSON.stringify(item.meanings),
          partOfSpeech: item.partOfSpeech?.trim() || null,
          pronunciation: item.pronunciation?.trim() || null,
          exampleSentence: item.exampleSentence?.trim() || null,
          sentenceTranslation: item.sentenceTranslation?.trim() || null,
          problemNumber: item.problemNumber || null,
        })),
        skipDuplicates: true,
      })

      totalCreated += created.count
    }

    return NextResponse.json({
      message: `${totalCreated}개의 단어가 추가되었습니다. (${groupedByUnit.size}개 단원)`,
      count: totalCreated,
      units: groupedByUnit.size,
    }, { status: 201 })
  } catch (error) {
    console.error('Upload vocabulary error:', error)
    return NextResponse.json(
      { error: '단어 업로드 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
