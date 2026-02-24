# 📊 데이터베이스 사용 가이드

## 개요

YOUNIBUS 프로젝트는 **두 가지 데이터베이스 모드**를 지원합니다:
1. **RESTful API 모드** (기본값) - 온라인 배포 시 사용
2. **로컬 JSON 파일 모드** - 오프라인 개발 시 사용

---

## 📁 데이터 파일 구조

```
data/
├── inquiries.json      # 문의 데이터
├── reviews.json        # 리뷰 데이터
└── references.json     # 레퍼런스 데이터
```

각 JSON 파일은 다음 구조를 가집니다:
```json
{
  "schema": { ... },    // 테이블 스키마 정의
  "data": [ ... ]       // 실제 데이터 배열
}
```

---

## 🔧 사용 방법

### 1. API 모드 (기본)

배포된 환경에서는 자동으로 RESTful API를 사용합니다.

```javascript
// 자동으로 API를 통해 데이터 로드
const reviews = await db.getData('reviews');
```

### 2. 로컬 파일 모드로 전환

개발 환경이나 오프라인 환경에서 사용:

**방법 1: JavaScript 콘솔에서**
```javascript
db.enableLocalMode();  // 로컬 파일 모드 활성화
```

**방법 2: database.js 파일 수정**
```javascript
// js/database.js 파일 3번째 줄
this.useLocalFiles = true;  // false → true로 변경
```

---

## 💾 데이터 관리

### 데이터 조회

```javascript
// 모든 리뷰 가져오기
const reviews = await db.getData('reviews');

// 옵션과 함께 조회
const references = await db.getData('references', {
    limit: 10,
    sort: '-created_date',  // '-'는 내림차순
    filter: (item) => item.category === '강의'
});
```

### 데이터 추가 (API 모드만)

```javascript
const newReview = {
    author_name: "홍길동",
    author_title: "ABC 회사 PM",
    rating: 5,
    content: "훌륭한 강의였습니다!",
    course_name: "서비스 기획 과정",
    is_approved: false,
    created_date: new Date().toISOString()
};

const result = await db.addData('reviews', newReview);
```

### 데이터 업데이트 (API 모드만)

```javascript
await db.updateData('reviews', 'review-id', {
    is_approved: true
});
```

### 데이터 삭제 (API 모드만)

```javascript
await db.deleteData('reviews', 'review-id');
```

---

## 📝 데이터 스키마

### 1. inquiries (문의)

```javascript
{
    id: "문의 고유 ID",
    name: "문의자 이름",
    email: "이메일 주소",
    phone: "연락처",
    subject: "문의 제목",
    message: "문의 내용",
    status: "pending|in_progress|completed",
    created_date: "2026-02-14T10:00:00.000Z"
}
```

### 2. reviews (리뷰)

```javascript
{
    id: "리뷰 고유 ID",
    author_name: "작성자 이름",
    author_title: "직함/소속",
    rating: 5,  // 1-5
    content: "리뷰 내용",
    course_name: "수강한 강의명",
    is_approved: true,  // 승인 여부
    created_date: "2026-02-14T10:00:00.000Z"
}
```

### 3. references (레퍼런스)

```javascript
{
    id: "레퍼런스 고유 ID",
    title: "프로젝트 제목",
    company: "회사/기관명",
    description: "프로젝트 설명",
    category: "강의|컨설팅|워크샵|서비스기획",
    date: "2025.01 - 2025.03",
    image_url: "이미지 URL",
    tags: ["태그1", "태그2"],
    order: 1  // 표시 순서
}
```

---

## 🔄 데이터 동기화

### 로컬 파일 → API로 데이터 마이그레이션

1. 로컬 JSON 파일 편집
2. API 모드로 전환
3. 각 데이터를 `db.addData()`로 추가

```javascript
// 예시
const localData = await fetch('data/reviews.json').then(r => r.json());
for (const item of localData.data) {
    await db.addData('reviews', item);
}
```

### API → 로컬 파일로 데이터 백업

1. API에서 데이터 조회
2. JSON 형식으로 저장
3. `data/` 폴더에 파일로 저장

---

## 🛠️ 개발 팁

### 1. 콘솔에서 데이터 확인

```javascript
// 브라우저 콘솔에서
const allReviews = await db.getData('reviews');
console.table(allReviews);
```

### 2. 샘플 데이터 추가

`data/*.json` 파일의 `data` 배열에 직접 추가:

```json
{
  "schema": { ... },
  "data": [
    {
      "id": "new-001",
      "title": "새로운 레퍼런스",
      ...
    }
  ]
}
```

### 3. 자동 Fallback

API 호출이 실패하면 자동으로 로컬 파일을 시도합니다:

```javascript
// API 실패 → 자동으로 로컬 파일 로드
const data = await db.getData('references');
```

---

## ⚠️ 주의사항

### 로컬 파일 모드 제한사항

- ✅ 데이터 **조회** 가능
- ❌ 데이터 **추가/수정/삭제** 불가능
- ❌ 문의 폼, 리뷰 폼 제출 불가

로컬 파일 모드는 **읽기 전용**입니다. 데이터 수정은 API 모드를 사용하세요.

### CORS 문제

로컬 파일을 로드하려면 웹 서버가 필요합니다:

```bash
# Python
python -m http.server 8000

# Node.js
npx http-server

# VS Code
Live Server 확장 프로그램 사용
```

`file://` 프로토콜로는 작동하지 않습니다!

---

## 🎯 실전 예제

### 예제 1: 승인된 리뷰만 표시

```javascript
const reviews = await db.getData('reviews', {
    filter: (r) => r.is_approved === true,
    sort: '-created_date',
    limit: 10
});
```

### 예제 2: 특정 카테고리 레퍼런스

```javascript
const lectures = await db.getData('references', {
    filter: (r) => r.category === '강의',
    sort: 'order'
});
```

### 예제 3: 문의 상태 업데이트

```javascript
await db.updateData('inquiries', 'inquiry-id', {
    status: 'completed'
});
```

---

## 📚 추가 자료

- **RESTful API 문서**: README.md의 "API 엔드포인트" 섹션 참조
- **테이블 스키마**: README.md의 "데이터베이스 구조" 섹션 참조
- **JavaScript API**: `js/database.js` 파일 주석 참조

---

**문의사항이 있으시면 Yuhki20@gmail.com으로 연락주세요!**
