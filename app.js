// --- PDF.js LIBRARY CHECK & CONFIG ---
let pdfjsAvailable = false;
try {
    if (typeof pdfjsLib !== 'undefined') {
        pdfjsAvailable = true;
        // Default direct worker assignment (fallback)
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        
        // Attempt to load via Blob URL to bypass local file:// protocol cross-origin (CORS) worker restrictions in Chrome/Edge
        fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js')
            .then(res => res.blob())
            .then(blob => {
                const blobUrl = URL.createObjectURL(blob);
                pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl;
                console.log('PDF.js worker successfully loaded via Blob URL for local protocol compatibility.');
            })
            .catch(err => {
                console.warn('PDF.js worker Blob URL load failed, using direct CDN URL:', err);
            });
    } else {
        console.warn('PDF.js library is not loaded. PDF upload will be disabled, but manual text entry will work.');
    }
} catch (e) {
    console.error('Error initializing PDF.js library:', e);
}

// --- STATE MANAGEMENT ---
let state = {
    papers: [],
    activePaperId: null,
    theme: 'dark-theme',
    apiConfig: {
        key: '',
        model: 'gemini-2.5-flash'
    }
};

// --- DOM ELEMENTS ---
const elements = {
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeSunIcon: document.getElementById('theme-sun-icon'),
    themeMoonIcon: document.getElementById('theme-moon-icon'),
    
    settingsOpenBtn: document.getElementById('settings-open-btn'),
    settingsModal: document.getElementById('settings-modal'),
    settingsCloseBtnX: document.getElementById('settings-close-btn-x'),
    settingsApiKey: document.getElementById('settings-api-key'),
    toggleVisibleKeyBtn: document.getElementById('toggle-visible-key-btn'),
    settingsModel: document.getElementById('settings-model'),
    settingsSaveBtn: document.getElementById('settings-save-btn'),
    settingsClearBtn: document.getElementById('settings-clear-btn'),
    
    pdfDropzone: document.getElementById('pdf-dropzone'),
    pdfFileInput: document.getElementById('pdf-file-input'),
    toggleManualInputBtn: document.getElementById('toggle-manual-input-btn'),
    manualInputForm: document.getElementById('manual-input-form'),
    manualTitle: document.getElementById('manual-title'),
    manualContent: document.getElementById('manual-content'),
    cancelManualBtn: document.getElementById('cancel-manual-btn'),
    
    paperCount: document.getElementById('paper-count'),
    clearAllBtn: document.getElementById('clear-all-btn'),
    paperList: document.getElementById('paper-list'),
    paperListEmpty: document.getElementById('paper-list-empty'),
    
    dashboardEmptyState: document.getElementById('dashboard-empty-state'),
    dashboardContent: document.getElementById('dashboard-content'),
    
    activePaperTitle: document.getElementById('active-paper-title'),
    metaType: document.getElementById('meta-type'),
    metaLength: document.getElementById('meta-length'),
    metaApiMode: document.getElementById('meta-api-mode'),
    
    exportTxtBtn: document.getElementById('export-txt-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    printBtn: document.getElementById('print-btn'),
    
    subjectKeywords: document.getElementById('subject-keywords'),
    methodKeywords: document.getElementById('method-keywords'),
    generalKeywords: document.getElementById('general-keywords'),
    
    tabVisualBtn: document.getElementById('tab-visual-btn'),
    tabTextBtn: document.getElementById('tab-text-btn'),
    tabVisual: document.getElementById('tab-visual'),
    tabText: document.getElementById('tab-text'),
    
    networkCanvas: document.getElementById('network-canvas'),
    parsedTextView: document.getElementById('parsed-text-view'),
    highlightCount: document.getElementById('highlight-count'),
    
    processingOverlay: document.getElementById('processing-overlay'),
    processingTitle: document.getElementById('processing-title'),
    processingSubtitle: document.getElementById('processing-subtitle'),
    processingProgress: document.getElementById('processing-progress')
};

// --- INITIALIZATION ---
function init() {
    loadSettings();
    loadTheme();
    bindEvents();
    renderPaperList();
}

// Load configurations from localStorage
function loadSettings() {
    const savedKey = localStorage.getItem('paperkey_api_key');
    const savedModel = localStorage.getItem('paperkey_api_model');
    if (savedKey) {
        state.apiConfig.key = savedKey;
        elements.settingsApiKey.value = savedKey;
    }
    if (savedModel) {
        state.apiConfig.model = savedModel;
        elements.settingsModel.value = savedModel;
    }
}

// Load layout theme
function loadTheme() {
    const savedTheme = localStorage.getItem('paperkey_theme') || 'dark-theme';
    state.theme = savedTheme;
    document.body.className = savedTheme;
    updateThemeIcons();
}

function updateThemeIcons() {
    if (state.theme === 'dark-theme') {
        elements.themeSunIcon.classList.remove('hidden');
        elements.themeMoonIcon.classList.add('hidden');
    } else {
        elements.themeSunIcon.classList.add('hidden');
        elements.themeMoonIcon.classList.remove('hidden');
    }
}

// --- EVENT BINDING ---
function bindEvents() {
    // Theme Toggle
    elements.themeToggleBtn.addEventListener('click', () => {
        state.theme = state.theme === 'dark-theme' ? 'light-theme' : 'dark-theme';
        document.body.className = state.theme;
        localStorage.setItem('paperkey_theme', state.theme);
        updateThemeIcons();
    });

    // Settings Modal
    elements.settingsOpenBtn.addEventListener('click', () => elements.settingsModal.classList.remove('hidden'));
    elements.settingsCloseBtnX.addEventListener('click', () => elements.settingsModal.classList.add('hidden'));
    elements.settingsModal.addEventListener('click', (e) => {
        if (e.target === elements.settingsModal) elements.settingsModal.classList.add('hidden');
    });
    
    elements.toggleVisibleKeyBtn.addEventListener('click', () => {
        const type = elements.settingsApiKey.getAttribute('type') === 'password' ? 'text' : 'password';
        elements.settingsApiKey.setAttribute('type', type);
        elements.toggleVisibleKeyBtn.textContent = type === 'password' ? '보기' : '숨기기';
    });

    elements.settingsSaveBtn.addEventListener('click', () => {
        const key = elements.settingsApiKey.value.trim();
        const model = elements.settingsModel.value;
        
        state.apiConfig.key = key;
        state.apiConfig.model = model;
        
        localStorage.setItem('paperkey_api_key', key);
        localStorage.setItem('paperkey_api_model', model);
        
        elements.settingsModal.classList.add('hidden');
        alert('API 설정이 성공적으로 저장되었습니다.');
        
        // Refresh active dashboard metadata if needed
        if (state.activePaperId) {
            const paper = state.papers.find(p => p.id === state.activePaperId);
            if (paper) {
                elements.metaApiMode.textContent = key ? 'Gemini AI 모드' : '로컬 엔진';
            }
        }
    });

    elements.settingsClearBtn.addEventListener('click', () => {
        state.apiConfig.key = '';
        elements.settingsApiKey.value = '';
        localStorage.removeItem('paperkey_api_key');
        alert('API 키가 삭제되었습니다. 이제 로컬 분석 엔진으로 동작합니다.');
        elements.settingsModal.classList.add('hidden');
        if (state.activePaperId) {
            elements.metaApiMode.textContent = '로컬 엔진';
        }
    });

    // Toggle Manual Input Form
    elements.toggleManualInputBtn.addEventListener('click', () => {
        elements.manualInputForm.classList.remove('hidden');
        elements.toggleManualInputBtn.classList.add('hidden');
    });

    elements.cancelManualBtn.addEventListener('click', () => {
        elements.manualInputForm.classList.add('hidden');
        elements.toggleManualInputBtn.classList.remove('hidden');
        elements.manualInputForm.reset();
    });

    // Manual Input Form Submit
    elements.manualInputForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = elements.manualTitle.value.trim();
        const content = elements.manualContent.value.trim();
        
        if (!title || !content) return;
        
        elements.manualInputForm.classList.add('hidden');
        elements.toggleManualInputBtn.classList.remove('hidden');
        elements.manualInputForm.reset();
        
        await processManualPaper(title, content);
    });

    // Clear All Papers
    elements.clearAllBtn.addEventListener('click', () => {
        if (confirm('모든 논문을 목록에서 삭제하시겠습니까?')) {
            state.papers = [];
            state.activePaperId = null;
            renderPaperList();
            renderDashboard();
        }
    });

    // Tab Navigation
    elements.tabVisualBtn.addEventListener('click', () => {
        elements.tabVisualBtn.classList.add('active');
        elements.tabTextBtn.classList.remove('active');
        elements.tabVisual.classList.add('active');
        elements.tabText.classList.remove('active');
    });

    elements.tabTextBtn.addEventListener('click', () => {
        elements.tabTextBtn.classList.add('active');
        elements.tabVisualBtn.classList.remove('active');
        elements.tabText.classList.add('active');
        elements.tabVisual.classList.remove('active');
    });

    // Dropzone Events
    elements.pdfDropzone.addEventListener('click', () => elements.pdfFileInput.click());
    
    elements.pdfFileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handlePdfFiles(e.target.files);
        }
    });

    // Prevent default drag/drop behaviors globally on window to stop browser from opening dropped files
    window.addEventListener('dragover', (e) => {
        e.preventDefault();
    }, false);

    window.addEventListener('drop', (e) => {
        e.preventDefault();
    }, false);

    elements.pdfDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.pdfDropzone.classList.add('dragover');
    });

    elements.pdfDropzone.addEventListener('dragleave', () => {
        elements.pdfDropzone.classList.remove('dragover');
    });

    elements.pdfDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.pdfDropzone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handlePdfFiles(e.dataTransfer.files);
        }
    });

    // Export & Print Events
    elements.exportTxtBtn.addEventListener('click', () => exportCurrentPaperAsTXT());
    elements.exportCsvBtn.addEventListener('click', () => exportPapersAsCSV());
    elements.printBtn.addEventListener('click', () => window.print());
}

// --- FILE HANDLING & PROCESSING ---
async function handlePdfFiles(fileList) {
    if (!pdfjsAvailable) {
        alert('PDF 분석 라이브러리가 정상적으로 로드되지 않았습니다.\n인터넷 연결 상태를 확인하시거나, "텍스트 직접 입력하기" 버튼을 눌러 본문을 붙여넣어 주세요.');
        return;
    }
    const files = Array.from(fileList).filter(f => f.type === 'application/pdf');
    if (files.length === 0) {
        alert('올바른 PDF 파일들을 선택해주세요.');
        return;
    }

    showOverlay('논문 읽는 중...', 'PDF 파일을 로드하고 있습니다.', 0);
    
    let processedCount = 0;
    const totalFiles = files.length;

    for (const file of files) {
        const paperId = 'paper_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        const tempPaper = {
            id: paperId,
            title: file.name.replace(/\.[^/.]+$/, ""), // remove extension
            type: 'PDF',
            text: '',
            wordCount: 0,
            keywords: { subjects: [], methods: [], general: [] },
            status: 'reading'
        };
        
        state.papers.push(tempPaper);
        renderPaperList();
        
        try {
            updateOverlay('텍스트 추출 중...', `${file.name}의 글자들을 읽어오고 있습니다.`, Math.round((processedCount / totalFiles) * 100));
            const text = await extractTextFromPdf(file);
            
            const index = state.papers.findIndex(p => p.id === paperId);
            if (index !== -1) {
                state.papers[index].text = text;
                state.papers[index].wordCount = text.length;
                state.papers[index].status = 'analyzing';
                renderPaperList();
                
                updateOverlay('키워드 추출 중...', `${file.name} 논문의 중요 주제를 분석 중입니다.`, Math.round(((processedCount + 0.5) / totalFiles) * 100));
                
                const keywords = await extractKeywords(text, tempPaper.title);
                state.papers[index].keywords = keywords;
                state.papers[index].status = 'done';
                
                // Set active paper if none active
                if (!state.activePaperId) {
                    state.activePaperId = paperId;
                }
                
                renderPaperList();
            }
        } catch (error) {
            console.error(error);
            const index = state.papers.findIndex(p => p.id === paperId);
            if (index !== -1) {
                state.papers[index].status = 'error';
                renderPaperList();
            }
        }
        processedCount++;
    }
    
    hideOverlay();
    renderDashboard();
}

async function processManualPaper(title, content) {
    showOverlay('분석 시작...', '입력하신 논문 데이터를 등록하고 있습니다.', 10);
    
    const paperId = 'paper_' + Date.now();
    const newPaper = {
        id: paperId,
        title: title,
        type: 'TEXT',
        text: content,
        wordCount: content.length,
        keywords: { subjects: [], methods: [], general: [] },
        status: 'analyzing'
    };
    
    state.papers.push(newPaper);
    renderPaperList();
    
    try {
        updateOverlay('키워드 분석 중...', '로컬 형태소 및 AI 필터를 실행하고 있습니다.', 50);
        const keywords = await extractKeywords(content, title);
        
        const index = state.papers.findIndex(p => p.id === paperId);
        if (index !== -1) {
            state.papers[index].keywords = keywords;
            state.papers[index].status = 'done';
            state.activePaperId = paperId;
        }
    } catch (error) {
        console.error(error);
        const index = state.papers.findIndex(p => p.id === paperId);
        if (index !== -1) {
            state.papers[index].status = 'error';
        }
    }
    
    hideOverlay();
    renderPaperList();
    renderDashboard();
}

// Read raw text from PDF file client-side
async function extractTextFromPdf(file) {
    return new Promise((resolve, reject) => {
        const fileReader = new FileReader();
        fileReader.onload = async function() {
            try {
                const typedarray = new Uint8Array(this.result);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                let fullText = '';
                
                // Extract text page by page (cap at 15 pages for client performance)
                const pagesToRead = Math.min(pdf.numPages, 15);
                for (let i = 1; i <= pagesToRead; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += pageText + '\n\n';
                }
                
                if (fullText.trim().length === 0) {
                    reject(new Error('PDF에서 문자를 추출하지 못했습니다. 이미지 형식의 PDF일 수 있습니다.'));
                } else {
                    resolve(fullText);
                }
            } catch (err) {
                reject(err);
            }
        };
        fileReader.onerror = () => reject(fileReader.error);
        fileReader.readAsArrayBuffer(file);
    });
}

// --- OVERLAY CONTROLLER ---
function showOverlay(title, subtitle, progressPercent) {
    elements.processingTitle.textContent = title;
    elements.processingSubtitle.textContent = subtitle;
    elements.processingProgress.style.width = progressPercent + '%';
    elements.processingOverlay.classList.remove('hidden');
}

function updateOverlay(title, subtitle, progressPercent) {
    elements.processingTitle.textContent = title;
    elements.processingSubtitle.textContent = subtitle;
    elements.processingProgress.style.width = progressPercent + '%';
}

function hideOverlay() {
    elements.processingOverlay.classList.add('hidden');
}

// --- KEYWORD EXTRACTION ENGINES ---
async function extractKeywords(text, title) {
    // If Gemini Key is present, run API extraction. Else, run Heuristics fallback.
    if (state.apiConfig.key) {
        try {
            return await extractKeywordsWithGemini(text, title);
        } catch (apiError) {
            console.warn('Gemini API call failed, falling back to local engine.', apiError);
            return extractKeywordsWithHeuristics(text, title);
        }
    } else {
        // Sleep small delay to simulate processing so UI feels premium
        await new Promise(r => setTimeout(r, 800));
        return extractKeywordsWithHeuristics(text, title);
    }
}

// Heuristic Local Extraction
function extractKeywordsWithHeuristics(text, title) {
    // Combine title and text, weight title higher by duplicating it
    const workingText = (title + ' ' + title + ' ' + text).substring(0, 10000);
    
    // Normalize and extract words
    // Replace punctuation, split by spaces/newlines
    const tokens = workingText.toLowerCase()
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'\[\]]/g, ' ')
        .split(/\s+/);
        
    // Korean Stop Words / Particles
    // Agglutinative helper patterns to trim particles
    const cleanKoreanWord = (word) => {
        // Trim standard Korean particles at the end of nouns
        return word.replace(/([은는이가을를의에로과와으로에서하며한다했다여서임인한적])$/, '');
    };

    // Vocabulary lists to classify
    const subjectPatterns = [
        '학생', '아동', '청소년', '초등', '중등', '고등', '대학생', '교사', '학부모', '참여자',
        '환자', '성인', '노인', '여성', '남성', '근로자', '소비자', '피험자', '대상', 'participants',
        '유아', '교직원', '상담사', '직장인', '노동자', '보육교사', '환자군', '대조군'
    ];
    
    const methodPatterns = [
        '설문', '실험', '인터뷰', '면담', '통계', '회귀분석', '상관분석', '요인분석', '경로분석',
        '구조방정식', 'anova', 't-검정', '질적연구', '양적연구', '사례연구', '메타분석', '델파이',
        'fgi', 'survey', 'interview', 'regression', 'anova', 't-test', 'correlation', '실험설계',
        '합의형성', '심층면담', '내용분석', '근거이론'
    ];

    const generalStopWords = new Set([
        '연구', '분석', '결과', '목적', '논문', '개발', '영향', '효과', '관계', '대한', '통해',
        '따라', '따른', '위해', '유의한', '차이', '분석한', '나타났다', '검증', '가설', '수행',
        'of', 'the', 'and', 'to', 'in', 'is', 'for', 'that', 'on', 'with', 'as', 'by', 'an',
        'this', 'was', 'were', 'study', 'research', 'paper', 'analysis', 'results', 'data',
        '제시', '논의', '비교', '중요성', '필요성', '기반', '도출', '수집', '실시', '조사'
    ]);

    const frequencyMap = {};
    
    tokens.forEach(tok => {
        let word = tok.trim();
        if (word.length < 2) return;
        
        // Clean Korean particles
        word = cleanKoreanWord(word);
        if (word.length < 2) return;
        if (generalStopWords.has(word)) return;
        
        frequencyMap[word] = (frequencyMap[word] || 0) + 1;
    });

    // Arrays to hold matches
    const subjectCandidates = [];
    const methodCandidates = [];
    const generalCandidates = [];

    // Sort word frequencies
    const sortedWords = Object.keys(frequencyMap).sort((a, b) => frequencyMap[b] - frequencyMap[a]);

    sortedWords.forEach(word => {
        // Classify
        const isSubject = subjectPatterns.some(pattern => word.includes(pattern));
        const isMethod = methodPatterns.some(pattern => word.includes(pattern));

        if (isSubject) {
            subjectCandidates.push({ word, count: frequencyMap[word] });
        } else if (isMethod) {
            methodCandidates.push({ word, count: frequencyMap[word] });
        } else {
            generalCandidates.push({ word, count: frequencyMap[word] });
        }
    });

    // Make sure we extract exactly 10 in total:
    // target sizes: subjects (2-4), methods (2-4), general (rest to equal 10)
    let subjects = subjectCandidates.slice(0, 3).map(c => c.word);
    let methods = methodCandidates.slice(0, 3).map(c => c.word);
    
    // In case lists are empty, find fallback terms matching indicator syllables or top general words
    if (subjects.length === 0) {
        // Look for any word containing '자' (person), '인' (person), '군' (group), etc.
        const fallback = generalCandidates.filter(c => c.word.endsWith('자') || c.word.endsWith('인') || c.word.includes('대상'));
        if (fallback.length > 0) {
            subjects = fallback.slice(0, 2).map(c => c.word);
            // Remove from general list
            subjects.forEach(w => {
                const i = generalCandidates.findIndex(gc => gc.word === w);
                if (i !== -1) generalCandidates.splice(i, 1);
            });
        } else {
            subjects = ['참여자']; // Minimum default fallback
        }
    }

    if (methods.length === 0) {
        const fallback = generalCandidates.filter(c => c.word.endsWith('법') || c.word.endsWith('석') || c.word.includes('연구') || c.word.includes('검정'));
        if (fallback.length > 0) {
            methods = fallback.slice(0, 2).map(c => c.word);
            // Remove from general list
            methods.forEach(w => {
                const i = generalCandidates.findIndex(gc => gc.word === w);
                if (i !== -1) generalCandidates.splice(i, 1);
            });
        } else {
            methods = ['분석방법']; // Minimum default fallback
        }
    }

    // Allocate remaining to general keywords to sum up to exactly 10 keywords
    const currentTotal = subjects.length + methods.length;
    const generalNeeded = 10 - currentTotal;
    
    // Filter out items already used in subjects/methods just in case
    const filteredGeneralCandidates = generalCandidates.filter(c => 
        !subjects.includes(c.word) && !methods.includes(c.word)
    );

    const general = filteredGeneralCandidates.slice(0, generalNeeded).map(c => c.word);

    // Final balance check: if still less than 10, fill with default placeholders
    while (subjects.length + methods.length + general.length < 10) {
        general.push('핵심주제');
    }

    return { subjects, methods, general };
}

// Call Gemini API
async function extractKeywordsWithGemini(text, title) {
    const apiKey = state.apiConfig.key;
    const model = state.apiConfig.model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    // Compress prompt text length to 6000 chars for API performance/limit safety
    const textSample = text.substring(0, 6000);

    const prompt = `
주어진 학술 논문 정보(제목 및 텍스트 내용)를 바탕으로, 해당 논문의 핵심 키워드 10개를 정확하게 추출하여 분류해 주십시오.

[논문 제목]
${title}

[논문 본문/초록 내용]
${textSample}

[추출 요구 사항]
1. 중요 키워드는 정확히 총 10개여야 합니다.
2. 10개의 키워드는 다음 3가지 유형으로 분류되어야 합니다:
   - 연구대상(subjects): 논문에서 실제 수집한 자료의 대상, 피실험자, 분석 표본, 참여 기관 등 (2개 ~ 4개 사이로 추출)
   - 연구방법(methods): 논문에 사용된 연구 설계, 측정 방식, 설문지, 사용된 통계 분석 기법, 모형, 알고리즘 등 (2개 ~ 4개 사이로 추출)
   - 기타 중요 키워드(general): 논문의 종속변수, 핵심 변인, 핵심 이론, 개념, 최종 분석 결과물 등 (나머지 개수, 전체 합계가 10개가 되도록 배분)

반드시 지정된 JSON 스키마를 만족하는 JSON 문자열 형태로만 답변해 주십시오. 마크다운 기호(\`\`\`json)나 서론, 추가 설명 없이 온전히 JSON 텍스트만 출력해야 합니다.
`;

    const requestBody = {
        contents: [{
            parts: [{ text: prompt }]
        }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    subjects: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "연구대상 관련 키워드 (2개~4개)"
                    },
                    methods: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "연구방법 관련 키워드 (2개~4개)"
                    },
                    general: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "기타 일반 중요 키워드 (전체 개수 합이 10개가 되도록 맞춤)"
                    }
                },
                required: ["subjects", "methods", "general"]
            }
        }
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API Error: Status ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    // Parse response
    let resultText = data.candidates[0].content.parts[0].text;
    
    // Strip markdown formatting if any was returned despite config
    resultText = resultText.replace(/^\s*```json/i, '').replace(/```\s*$/, '').trim();
    
    const parsedData = JSON.parse(resultText);
    
    // Validate output sizes and balance them to ensure exactly 10 keywords in total
    let subjects = Array.isArray(parsedData.subjects) ? parsedData.subjects : [];
    let methods = Array.isArray(parsedData.methods) ? parsedData.methods : [];
    let general = Array.isArray(parsedData.general) ? parsedData.general : [];

    // Ensure they have elements and total is exactly 10
    if (subjects.length === 0) subjects = ['연구대상 미식별'];
    if (methods.length === 0) methods = ['연구방법 미식별'];
    
    let total = subjects.length + methods.length + general.length;
    
    if (total > 10) {
        // Trim general list first
        while (subjects.length + methods.length + general.length > 10 && general.length > 1) {
            general.pop();
        }
        // Then trim subjects/methods if still over 10
        while (subjects.length + methods.length + general.length > 10 && subjects.length > 2) {
            subjects.pop();
        }
        while (subjects.length + methods.length + general.length > 10 && methods.length > 2) {
            methods.pop();
        }
    } else if (total < 10) {
        // Pad general list
        while (subjects.length + methods.length + general.length < 10) {
            general.push('중요개념');
        }
    }

    return { subjects, methods, general };
}

// --- UI RENDERING CONTROLLERS ---

// Render paper sidebar list
function renderPaperList() {
    elements.paperCount.textContent = state.papers.length;
    
    if (state.papers.length === 0) {
        elements.paperListEmpty.classList.remove('hidden');
        elements.paperList.classList.add('hidden');
        elements.clearAllBtn.classList.add('hidden');
    } else {
        elements.paperListEmpty.classList.add('hidden');
        elements.paperList.classList.remove('hidden');
        elements.clearAllBtn.classList.remove('hidden');
    }

    elements.paperList.innerHTML = '';
    
    state.papers.forEach(paper => {
        const item = document.createElement('li');
        item.className = `paper-item ${paper.id === state.activePaperId ? 'active' : ''}`;
        
        let statusHtml = '';
        if (paper.status === 'reading') statusHtml = '<span class="status-badge reading">읽는 중</span>';
        else if (paper.status === 'analyzing') statusHtml = '<span class="status-badge analyzing">분석 중</span>';
        else if (paper.status === 'done') statusHtml = '<span class="status-badge done">완료</span>';
        else if (paper.status === 'error') statusHtml = '<span class="status-badge error">실패</span>';
        
        item.innerHTML = `
            <div class="paper-item-header">
                <span class="paper-item-title" title="${paper.title}">${paper.title}</span>
                <button class="delete-paper-btn" data-id="${paper.id}" title="목록에서 삭제">&times;</button>
            </div>
            <div class="paper-item-meta">
                <span>${paper.type} • ${(paper.wordCount/1000).toFixed(1)}k 자</span>
                ${statusHtml}
            </div>
        `;
        
        // Selection Event (skip if clicking delete)
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-paper-btn')) return;
            state.activePaperId = paper.id;
            renderPaperList();
            renderDashboard();
        });
        
        // Delete Event
        item.querySelector('.delete-paper-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            removePaper(paper.id);
        });

        elements.paperList.appendChild(item);
    });
}

function removePaper(id) {
    const wasActive = state.activePaperId === id;
    state.papers = state.papers.filter(p => p.id !== id);
    
    if (wasActive) {
        state.activePaperId = state.papers.length > 0 ? state.papers[0].id : null;
    }
    
    renderPaperList();
    renderDashboard();
}

// Render active paper dashboard details
function renderDashboard() {
    if (!state.activePaperId) {
        elements.dashboardEmptyState.classList.remove('hidden');
        elements.dashboardContent.classList.add('hidden');
        return;
    }

    const paper = state.papers.find(p => p.id === state.activePaperId);
    if (!paper) return;

    if (paper.status !== 'done') {
        elements.dashboardEmptyState.classList.remove('hidden');
        elements.dashboardContent.classList.add('hidden');
        return;
    }

    elements.dashboardEmptyState.classList.add('hidden');
    elements.dashboardContent.classList.remove('hidden');

    // Header info
    elements.activePaperTitle.textContent = paper.title;
    elements.metaType.textContent = paper.type;
    elements.metaLength.textContent = paper.wordCount.toLocaleString() + ' 자';
    elements.metaApiMode.textContent = state.apiConfig.key ? 'Gemini AI 모드' : '로컬 엔진';

    // Render keyword lists
    renderKeywordList(elements.subjectKeywords, paper.keywords.subjects);
    renderKeywordList(elements.methodKeywords, paper.keywords.methods);
    renderKeywordList(elements.generalKeywords, paper.keywords.general);

    // Render keyword network visualizer
    renderNetworkGraph(paper.text, paper.keywords);

    // Render highlighted text preview
    renderTextPreview(paper.text, paper.keywords);
}

function renderKeywordList(container, keywordsList) {
    container.innerHTML = '';
    keywordsList.forEach(keyword => {
        const li = document.createElement('li');
        li.className = 'keyword-badge-item';
        li.textContent = keyword;
        container.appendChild(li);
    });
}

// --- KEYWORD NETWORK GRAPH VISUALIZER (PHYSICS ENGINE) ---
let networkAnimationFrameId = null;

function renderNetworkGraph(text, keywords) {
    const canvas = elements.networkCanvas;
    if (!canvas) return;

    // Stop any running simulation
    if (networkAnimationFrameId) {
        cancelAnimationFrame(networkAnimationFrameId);
        networkAnimationFrameId = null;
    }

    // Split text into short segments (sentences and lines) to check co-occurrence
    const segments = text.split(/[.\n]+/).map(s => s.trim()).filter(s => s.length > 8);
    
    // 1. Calculate Node Frequencies & Links Co-occurrences
    const networkData = computeConnections(keywords, segments);
    
    // 2. Start physics animation loop on Canvas
    startNetworkSimulation(canvas, networkData, (clickedWord) => {
        // When clicking a node, switch to Text Match tab and scroll
        elements.tabTextBtn.click();
        scrollToHighlightedWord(clickedWord);
    });
}

function computeConnections(keywords, segments) {
    const allWords = [...keywords.subjects, ...keywords.methods, ...keywords.general];
    const n = allWords.length;
    const links = [];
    const occurrences = {};

    // Escape regex helpers
    const escapeReg = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Calculate document-wide frequency weights for node sizes
    allWords.forEach(w => {
        const regex = new RegExp(escapeReg(w), 'i');
        occurrences[w] = segments.filter(seg => regex.test(seg)).length;
    });

    const maxOccur = Math.max(...Object.values(occurrences)) || 1;

    // Build nodes list
    const nodesData = allWords.map(w => {
        let category = 'cat-general';
        if (keywords.subjects.includes(w)) category = 'cat-subject';
        else if (keywords.methods.includes(w)) category = 'cat-method';

        const rawWeight = occurrences[w] / maxOccur;
        const weight = 0.25 + rawWeight * 0.75; // weight between 0.25 and 1.0

        return { word: w, weight, category };
    });

    // Calculate link strengths (co-occurrences in the same segments)
    const containsKeyword = (segment, word) => {
        const regex = new RegExp(escapeReg(word), 'i');
        return regex.test(segment);
    };

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const w1 = allWords[i];
            const w2 = allWords[j];
            let coCount = 0;
            segments.forEach(seg => {
                if (containsKeyword(seg, w1) && containsKeyword(seg, w2)) {
                    coCount++;
                }
            });

            if (coCount > 0) {
                links.push({ source: w1, target: w2, count: coCount });
            }
        }
    }

    // Normalize link strengths
    if (links.length > 0) {
        const maxCount = Math.max(...links.map(l => l.count));
        links.forEach(l => {
            l.strength = maxCount > 0 ? (l.count / maxCount) : 0.15;
        });
    }

    return { nodes: nodesData, links };
}

function startNetworkSimulation(canvas, networkData, onNodeClick) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Initialize node physics states (arrange in circle initially)
    const nodes = networkData.nodes.map((nodeInfo, idx) => {
        const angle = (idx / networkData.nodes.length) * Math.PI * 2;
        const centerOffset = 130;
        return {
            id: nodeInfo.word,
            label: nodeInfo.word,
            category: nodeInfo.category,
            x: width / 2 + Math.cos(angle) * centerOffset,
            y: height / 2 + Math.sin(angle) * centerOffset,
            vx: 0,
            vy: 0,
            radius: 18 + (nodeInfo.weight * 16), // size scaling
            weight: nodeInfo.weight
        };
    });

    // Map link IDs to actual node references
    const links = networkData.links.map(l => {
        return {
            source: nodes.find(n => n.id === l.source),
            target: nodes.find(n => n.id === l.target),
            strength: l.strength,
            count: l.count
        };
    }).filter(l => l.source && l.target);

    let draggedNode = null;
    let dragOffset = { x: 0, y: 0 };
    let mousePos = { x: 0, y: 0 };
    let clickCandidate = null;

    // Coordinate conversions (takes CSS zoom resizing into account)
    function getCanvasCoordinates(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    // Interactive Mouse Bindings
    canvas.onmousedown = (e) => {
        const pos = getCanvasCoordinates(e);
        mousePos = pos;
        
        // Find if user clicked inside any node
        for (let n of nodes) {
            const dist = Math.hypot(n.x - pos.x, n.y - pos.y);
            if (dist < n.radius + 8) {
                draggedNode = n;
                clickCandidate = n;
                dragOffset = { x: pos.x - n.x, y: pos.y - n.y };
                break;
            }
        }
    };

    canvas.onmousemove = (e) => {
        const pos = getCanvasCoordinates(e);
        mousePos = pos;
        
        if (draggedNode) {
            draggedNode.x = pos.x - dragOffset.x;
            draggedNode.y = pos.y - dragOffset.y;
            draggedNode.vx = 0;
            draggedNode.vy = 0;
            clickCandidate = null; // moving breaks tap/click criteria
        }
    };

    canvas.onmouseup = (e) => {
        if (clickCandidate) {
            onNodeClick(clickCandidate.id);
        }
        draggedNode = null;
        clickCandidate = null;
    };

    canvas.onmouseleave = () => {
        draggedNode = null;
        clickCandidate = null;
    };

    // Physics Settings
    const kRepel = 2800;    // Node repulsion constant
    const kAttract = 0.05;  // Edge spring attraction
    const gravity = 0.04;   // Center gravity attraction
    const damping = 0.85;   // Viscous friction

    function updatePhysics() {
        // 1. Repel nodes from each other
        for (let i = 0; i < nodes.length; i++) {
            const n1 = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const n2 = nodes[j];
                const dx = n2.x - n1.x;
                const dy = n2.y - n1.y;
                const dist = Math.hypot(dx, dy) || 1;
                
                // Inverse distance squared repulsion force
                const force = kRepel / (dist * dist);
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;

                if (n1 !== draggedNode) {
                    n1.vx -= fx;
                    n1.vy -= fy;
                }
                if (n2 !== draggedNode) {
                    n2.vx += fx;
                    n2.vy += fy;
                }
            }
        }

        // 2. Attract nodes along connections (Hooke's Spring force)
        for (let link of links) {
            const n1 = link.source;
            const n2 = link.target;
            const dx = n2.x - n1.x;
            const dy = n2.y - n1.y;
            const dist = Math.hypot(dx, dy) || 1;

            // Ideal link resting distance
            const restLength = n1.radius + n2.radius + 80;
            const force = (dist - restLength) * kAttract * link.strength;
            
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;

            if (n1 !== draggedNode) {
                n1.vx += fx;
                n1.vy += fy;
            }
            if (n2 !== draggedNode) {
                n2.vx -= fx;
                n2.vy -= fy;
            }
        }

        // 3. Apply velocities, friction, and boundary collisions
        const cx = width / 2;
        const cy = height / 2;

        for (let n of nodes) {
            if (n === draggedNode) continue;

            // Center gravity pull
            n.vx += (cx - n.x) * gravity;
            n.vy += (cy - n.y) * gravity;

            // Update positions
            n.x += n.vx;
            n.y += n.vy;
            
            // Friction damping
            n.vx *= damping;
            n.vy *= damping;

            // Keep nodes inside canvas boundaries with margins
            n.x = Math.max(n.radius + 15, Math.min(width - n.radius - 15, n.x));
            n.y = Math.max(n.radius + 15, Math.min(height - n.radius - 15, n.y));
        }
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        const isDark = document.body.classList.contains('dark-theme');
        const colorLine = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)';
        const colorLineActive = isDark ? 'rgba(129, 140, 248, 0.4)' : 'rgba(99, 102, 241, 0.3)';

        // 1. Draw Links
        for (let link of links) {
            ctx.beginPath();
            ctx.moveTo(link.source.x, link.source.y);
            ctx.lineTo(link.target.x, link.target.y);
            
            // Thickness is based on count, opacity on strength
            ctx.lineWidth = 1.5 + link.strength * 4.5;
            
            if (link.strength > 0.5) {
                ctx.strokeStyle = colorLineActive;
            } else {
                ctx.strokeStyle = colorLine;
            }
            ctx.stroke();

            // Draw link co-occurrence strength tag in the middle
            if (link.count > 1 && link.strength > 0.3) {
                const mx = (link.source.x + link.target.x) / 2;
                const my = (link.source.y + link.target.y) / 2;
                
                ctx.save();
                ctx.beginPath();
                ctx.arc(mx, my, 8, 0, Math.PI * 2);
                ctx.fillStyle = isDark ? 'hsl(223, 20%, 12%)' : '#e2e8f0';
                ctx.fill();
                
                ctx.fillStyle = isDark ? 'hsl(215, 15%, 75%)' : 'hsl(220, 15%, 25%)';
                ctx.font = '9px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(link.count, mx, my);
                ctx.restore();
            }
        }

        // 2. Draw Nodes
        for (let n of nodes) {
            let baseColor, glowColor;
            
            // Assign color styles matching categories
            if (n.category === 'cat-subject') {
                baseColor = isDark ? 'hsl(207, 100%, 65%)' : 'hsl(207, 90%, 54%)';
                glowColor = isDark ? 'hsla(207, 100%, 65%, 0.12)' : 'hsla(207, 90%, 54%, 0.08)';
            } else if (n.category === 'cat-method') {
                baseColor = isDark ? 'hsl(152, 85%, 60%)' : 'hsl(152, 70%, 40%)';
                glowColor = isDark ? 'hsla(152, 85%, 60%, 0.12)' : 'hsla(152, 70%, 40%, 0.08)';
            } else {
                baseColor = isDark ? 'hsl(271, 91%, 74%)' : 'hsl(271, 75%, 58%)';
                glowColor = isDark ? 'hsla(271, 91%, 74%, 0.12)' : 'hsla(271, 75%, 58%, 0.08)';
            }

            // Glow Ring
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius + 6, 0, Math.PI * 2);
            ctx.fillStyle = glowColor;
            ctx.fill();

            // Inner Circle
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
            ctx.fillStyle = isDark ? 'hsl(223, 20%, 16%)' : '#ffffff';
            ctx.strokeStyle = baseColor;
            ctx.lineWidth = draggedNode === n ? 3 : 1.8;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
            ctx.shadowBlur = 6;
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 0; // reset

            // Word text label
            ctx.fillStyle = isDark ? 'hsl(210, 20%, 95%)' : 'hsl(220, 15%, 15%)';
            ctx.font = `bold ${10 + (n.weight * 3.5)}px 'Noto Sans KR', sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(n.label, n.x, n.y);
        }
    }

    function tick() {
        updatePhysics();
        draw();
        networkAnimationFrameId = requestAnimationFrame(tick);
    }

    tick();
}

function renderTextPreview(text, keywords) {
    let highlightedText = text;
    let matchCount = 0;
    
    // Helper to safely escape special characters for RegExp
    const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const markWord = (word, category) => {
        if (!word || word.length < 2) return;
        const escaped = escapeRegExp(word);
        
        // Use regex search with boundary matching or generic contains (since Korean words don't have spaces inside)
        // Match Korean prefixes or full match
        const regex = new RegExp(`(${escaped}[가-힣]*)`, 'gi');
        
        highlightedText = highlightedText.replace(regex, (match) => {
            matchCount++;
            // Check if already highlighted in previous loop
            if (match.startsWith('<span class=')) return match; 
            return `<span class="highlight-mark ${category}">${match}</span>`;
        });
    };

    // Replace terms in order: subjects, methods, then general terms
    keywords.subjects.forEach(w => markWord(w, 'cat-subject'));
    keywords.methods.forEach(w => markWord(w, 'cat-method'));
    keywords.general.forEach(w => markWord(w, 'cat-general'));

    elements.parsedTextView.innerHTML = highlightedText;
    elements.highlightCount.textContent = `${matchCount}개 매칭됨`;
}

function scrollToHighlightedWord(word) {
    const marks = elements.parsedTextView.querySelectorAll('.highlight-mark');
    for (const mark of marks) {
        if (mark.textContent.toLowerCase().includes(word.toLowerCase())) {
            mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Add momentary flash animation
            mark.style.outline = '3px solid var(--accent)';
            setTimeout(() => { mark.style.outline = 'none'; }, 1500);
            break;
        }
    }
}

// --- EXPORT UTILITIES ---

function exportCurrentPaperAsTXT() {
    const paper = state.papers.find(p => p.id === state.activePaperId);
    if (!paper) return;

    let content = `==================================================\n`;
    content += `논문 중요 키워드 추출 리포트 (PaperKey AI)\n`;
    content += `==================================================\n\n`;
    content += `논문 제목 : ${paper.title}\n`;
    content += `파일 형식 : ${paper.type}\n`;
    content += `글자 길이 : ${paper.wordCount} 자\n`;
    content += `추출 모드 : ${state.apiConfig.key ? 'Gemini AI 모드' : '로컬 형태소 분석기'}\n\n`;
    content += `--------------------------------------------------\n`;
    content += `1. 연구대상 관련 키워드 (Research Subjects)\n`;
    content += `--------------------------------------------------\n`;
    content += paper.keywords.subjects.join(', ') + '\n\n';
    content += `--------------------------------------------------\n`;
    content += `2. 연구방법 관련 키워드 (Research Methods)\n`;
    content += `--------------------------------------------------\n`;
    content += paper.keywords.methods.join(', ') + '\n\n';
    content += `--------------------------------------------------\n`;
    content += `3. 기타 중요 키워드 (General Key Terms)\n`;
    content += `--------------------------------------------------\n`;
    content += paper.keywords.general.join(', ') + '\n\n';
    content += `==================================================\n`;
    content += `생성 일시 : ${new Date().toLocaleString('ko-KR')}\n`;
    content += `==================================================\n`;

    downloadFile(content, `${paper.title}_keywords.txt`, 'text/plain');
}

function exportPapersAsCSV() {
    if (state.papers.length === 0) return;
    
    // Headers
    let csvContent = '\uFEFF'; // Add BOM for Excel UTF-8 display compatibility
    csvContent += '논문 제목,문서 형식,글자수,분석 상태,연구대상 키워드,연구방법 키워드,기타 중요 키워드\n';

    state.papers.forEach(paper => {
        if (paper.status !== 'done') return;
        
        const title = `"${paper.title.replace(/"/g, '""')}"`;
        const subjects = `"${paper.keywords.subjects.join('; ')}"`;
        const methods = `"${paper.keywords.methods.join('; ')}"`;
        const general = `"${paper.keywords.general.join('; ')}"`;
        
        csvContent += `${title},${paper.type},${paper.wordCount},${paper.status},${subjects},${methods},${general}\n`;
    });

    downloadFile(csvContent, `paperkey_all_keywords_${Date.now()}.csv`, 'text/csv;charset=utf-8;');
}

function downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- BOOTSTRAP ---
document.addEventListener('DOMContentLoaded', init);
