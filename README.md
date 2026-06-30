# 📄 PaperKey AI - 학술 논문 키워드 추출기

웹 브라우저 상에서 동작하는 **학술 논문 키워드 추출 및 분류 대시보드**입니다. PDF 논문 파일 업로드 또는 직접 초록을 입력하여 중요 키워드 10개를 추출하고, 단어 간의 공동 출현 빈도 기반 네트워크 그래프를 시각화합니다.

이 저장소는 서버가 필요 없는 **100% 클라이언트 사이드 정적 웹 애플리케이션**으로 설계되어 있어, **GitHub Pages**를 통해 매우 간단하게 배포하고 무료로 호스팅할 수 있습니다.

---

## 🚀 GitHub Pages 배포 가이드

이 프로젝트를 개인 GitHub 계정에 올리고 웹페이지로 배포하는 단계별 가이드입니다.

### 1단계: Git 저장소 초기화 및 커밋
로컬 프로젝트 폴더(`c:\Users\ooz3r\OneDrive\문서\eduAI`)에서 터미널(Command Prompt 또는 PowerShell)을 열고 다음 명령어를 순서대로 실행합니다.

```bash
# 1. git 저장소 초기화
git init

# 2. 모든 작업 파일 추가 (.gitignore가 불필요한 설정 파일 필터링)
git add .

# 3. 첫 번째 커밋 생성
git commit -m "Initialize PaperKey AI web app"
```

### 2단계: GitHub 원격 저장소 연결 및 푸시
1. [GitHub](https://github.com/)에 로그인하여 **New repository**를 생성합니다.
   - *주의*: Repository name을 지정하고 다른 설정(README 생성 등)은 체크하지 않은 채 **Create repository**를 누릅니다.
2. 생성 후 나오는 화면에서 원격 주소를 복사한 뒤 터미널에 아래 명령어를 입력합니다.

```bash
# 1. 새 로컬 브랜치 이름을 main으로 설정
git branch -M main

# 2. GitHub 원격 저장소 연결 (복사한 본인의 레포지토리 주소를 입력)
git remote add origin https://github.com/사용자이름/레포지토리이름.git

# 3. GitHub 원격 저장소로 코드 전송
git push -u origin main
```

### 3단계: GitHub Pages 호스팅 설정
코드가 푸시된 후, GitHub 사이트에서 배포 설정을 켭니다.

1. 본인의 GitHub 레포지토리 페이지 상단 메뉴 중 **Settings** (톱니바퀴 아이콘)를 클릭합니다.
2. 좌측 사이드바의 **Code and automation** 영역에서 **Pages**를 선택합니다.
3. **Build and deployment** 항목의 **Source**가 `Deploy from a branch`로 설정되어 있는지 확인합니다.
4. **Branch** 설정에서 `None`으로 되어 있는 드롭다운을 클릭하여 `main`으로 변경하고, 경로를 `/ (root)`로 둔 채 **Save** 버튼을 누릅니다.
5. 약 1~2분 정도 기다린 후 새로고침을 하면 설정 창 상단에 배포 완료 링크가 나타납니다.
   - 🔗 *예시 주소*: `https://사용자이름.github.io/레포지토리이름/`

---

## 🔒 Gemini API 키 보안 안내

본 서비스는 완전한 **서버리스(Serverless)** 웹 앱입니다.
* 사용자가 설정한 구글 Gemini API 키는 GitHub 서버나 외부 데이터베이스에 전송되지 않으며, 사용자 본인 브라우저의 **`localStorage` (개인 웹 브라우저 캐시 영역)**에 로컬 보관됩니다.
* 따라서 프로젝트 소스코드가 퍼블릭 GitHub 레포지토리에 전체 공개되거나 GitHub Pages로 호스팅되더라도, **사용자 개인의 API 키는 외부에 절대 노출되지 않으므로 안심하고 퍼블릭으로 배포**하셔도 됩니다.
