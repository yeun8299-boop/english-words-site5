# CSV 단어 업로드 가이드

## 개요

VocabQuest는 두 가지 CSV 업로드 방식을 지원합니다:
1. **기본 형식**: 기존 단원에 단어 추가
2. **확장 형식**: 교재와 단원을 자동으로 생성하면서 단어 추가

---

## 형식 1: 기본 형식 (현재 단원에 추가)

### 사용 시나리오
- 이미 교재와 단원이 생성되어 있는 경우
- 특정 단원에만 단어를 추가하고 싶은 경우

### 필수 컬럼
- `word`: 영어 단어
- `meaning`: 한국어 의미 (쉼표로 여러 의미 구분 가능)

### 선택 컬럼
- `problem_number`: 문제 번호 (빈칸 가능)
- `example_sentence`: 영어 예문
- `sentence_translation`: 예문 한국어 해석
- `part_of_speech`: 품사 (명사, 동사 등)
- `pronunciation`: 발음 기호

### 예시 파일: `sample_vocabulary_basic.csv`

```csv
word,meaning,example_sentence,sentence_translation,problem_number
run,달리다, 운영하다,He runs every morning.,그는 매일 아침 달린다.,1
make,만들다,She made a cake.,그녀는 케이크를 만들었다.,1
beautiful,아름다운,She is beautiful.,그녀는 아름답다.,2
happy,행복한,They are happy together.,그들은 함께 행복하다.,
book,책,I read a book yesterday.,나는 어제 책을 읽었다.,
```

### 업로드 방법
1. 관리자 > 교재 관리 > 특정 교재 선택
2. 단원 선택
3. "일괄 업로드" > "CSV 파일" 선택
4. CSV 파일 업로드

---

## 형식 2: 확장 형식 (교재/단원 자동 생성)

### 사용 시나리오
- 교재와 단원이 아직 생성되지 않은 경우
- 여러 교재/단원의 단어를 한 번에 업로드하고 싶은 경우
- 대량의 데이터를 처음 입력할 때

### 필수 컬럼
- `textbook`: 교재명
- `unit_number`: 단원 번호 (숫자)
- `unit_title`: 단원 제목
- `word`: 영어 단어
- `meaning`: 한국어 의미

### 선택 컬럼
- `problem_number`: 문제 번호 (빈칸 가능)
- `example_sentence`: 영어 예문
- `sentence_translation`: 예문 한국어 해석
- `part_of_speech`: 품사
- `pronunciation`: 발음 기호

### 예시 파일: `sample_vocabulary_extended.csv`

```csv
textbook,unit_number,unit_title,problem_number,word,meaning,example_sentence,sentence_translation
모의고사1회,1,Unit 01,1,achieve,달성하다,She achieved her goal.,그녀는 목표를 달성했다.
모의고사1회,1,Unit 01,1,success,성공,Success requires hard work.,성공은 노력을 필요로 한다.
모의고사1회,1,Unit 01,2,challenge,도전,This is a big challenge.,이것은 큰 도전이다.
모의고사1회,1,Unit 01,,important,중요한,This is very important.,이것은 매우 중요하다.
모의고사1회,2,Unit 02,1,environment,환경,We must protect the environment.,우리는 환경을 보호해야 한다.
모의고사2회,1,Unit 01,1,technology,기술,Technology is changing rapidly.,기술이 빠르게 변화하고 있다.
```

### 자동 생성 규칙
1. **교재가 없으면**: 새 교재 자동 생성
2. **단원이 없으면**: 새 단원 자동 생성
3. **이미 있으면**: 기존 교재/단원에 단어 추가

### 업로드 방법
1. 관리자 > 교재 관리
2. "CSV 대량 등록" 버튼 클릭
3. CSV 파일 업로드 (unitId 없이도 작동)

---

## 단원 번호 vs 단원 제목

### 단원 번호 (unit_number)
- 숫자 식별자
- 정렬 및 순서 지정용
- 예: `1`, `2`, `3`

### 단원 제목 (unit_title)
- 실제 화면에 표시되는 이름
- 자유로운 형식
- 예: `"Unit 01"`, `"명사편"`, `"기초 문법"`, `"Chapter 1: Introduction"`

### 예시

| unit_number | unit_title |
|-------------|------------|
| 1 | Unit 01 |
| 2 | 명사편 |
| 3 | 형용사와 부사 |
| 4 | Chapter 4: Advanced Grammar |

---

## 문제 번호 (problem_number)

### 특징
- **선택 사항**: 비워둘 수 있음
- 교재에 문제 번호가 있는 경우에만 사용
- 같은 문제 번호로 여러 단어를 그룹화할 수 있음

### 사용 예시

```csv
word,meaning,problem_number
run,달리다,1
jog,조깅하다,1
sprint,전력질주하다,1
walk,걷다,2
stroll,산책하다,2
beautiful,아름다운,
```

위 예시에서:
- 문제 1번: run, jog, sprint
- 문제 2번: walk, stroll
- 문제 번호 없음: beautiful

---

## 의미 다중 입력

쉼표로 구분하여 여러 의미를 입력할 수 있습니다:

```csv
word,meaning
run,"달리다, 운영하다, 흐르다"
make,"만들다, 하게 하다"
```

화면에서 표시:
- run: 달리다, 운영하다, 흐르다
- make: 만들다, 하게 하다

---

## 주의사항

1. **CSV 인코딩**: UTF-8로 저장
2. **쉼표 포함 텍스트**: 큰따옴표로 감싸기
   ```csv
   word,meaning,example_sentence
   run,"달리다, 운영하다","He runs a company, not just jogs."
   ```
3. **빈 셀**: 선택 컬럼은 비워둘 수 있음
4. **중복 단어**: `skipDuplicates: true`로 자동 처리
5. **대소문자**: 단어는 입력한 그대로 저장

---

## 테스트 방법

### 1. 기본 형식 테스트
1. 샘플 파일 다운로드: `sample_vocabulary_basic.csv`
2. 관리자로 로그인
3. 교재와 단원 생성
4. 단원 페이지에서 CSV 업로드
5. 단어 목록 확인

### 2. 확장 형식 테스트
1. 샘플 파일 다운로드: `sample_vocabulary_extended.csv`
2. 관리자로 로그인
3. 교재 관리 페이지에서 "CSV 대량 등록"
4. CSV 업로드
5. 자동 생성된 교재와 단원 확인

---

## 오류 처리

### 파싱 오류
- 필수 컬럼 누락: "필수 컬럼 'word'이(가) 없습니다."
- 잘못된 형식: 행 번호와 함께 오류 메시지 표시

### 경고
- 숫자가 아닌 unit_number/problem_number: 해당 필드 무시

### 성공 메시지
- 기본 형식: "15개의 단어가 추가되었습니다."
- 확장 형식: "32개의 단어가 추가되었습니다. (5개 단원)"

---

## 기술 구현

### 파일 구조
- `lib/csv-parser.ts`: CSV 파싱 로직
- `app/api/vocabulary/upload/route.ts`: 업로드 API
- `components/admin/CSVUploader.tsx`: UI 컴포넌트

### API 동작
```typescript
// 모드 1: unitId 제공
POST /api/vocabulary/upload
{ unitId: 123, vocabularyItems: [...] }

// 모드 2: CSV에 메타데이터 포함
POST /api/vocabulary/upload
{ vocabularyItems: [{ textbook, unitNumber, unitTitle, ... }] }
```

---

## FAQ

**Q: 기존 교재에 새 단원을 추가하려면?**
A: 확장 형식 CSV에서 기존 교재명과 새로운 unit_number를 사용하세요.

**Q: 단어가 중복되면 어떻게 되나요?**
A: `skipDuplicates: true` 설정으로 자동 무시됩니다.

**Q: problem_number를 나중에 추가할 수 있나요?**
A: 네, 단어 수정 페이지에서 개별 편집 가능합니다.

**Q: 엑셀에서 CSV로 변환하는 방법은?**
A: 엑셀에서 "다른 이름으로 저장" > "CSV UTF-8(쉼표로 분리)"

**Q: 대량 데이터 업로드 제한은?**
A: 파일 크기 5MB, 권장 500단어/파일

---

## 샘플 파일

프로젝트 루트에 포함된 샘플 파일:
- `sample_vocabulary_basic.csv`: 기본 형식 예제
- `sample_vocabulary_extended.csv`: 확장 형식 예제

즐거운 단어 등록 되세요! 📚✨
