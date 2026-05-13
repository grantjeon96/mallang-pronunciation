import { wordDataV2 } from './data_v2.js';

const state = {
    activeLevel: 1, // 기본 레벨 1
    activeCategory: "", // 초기화 시 설정
    searchQuery: "",
    currentIndex: 0,
    selectedWord: null,
    filteredData: [],
    isPlaying: false
};

let dom = {};

function init() {
    try {
        dom = {
            levelBtns: document.querySelectorAll('.level-btn'),
            categoryNav: document.getElementById('category-nav'),
            carouselList: document.getElementById('carousel-list'),
            searchInput: document.getElementById('search-input'),
            prevBtn: document.getElementById('prev-btn'),
            nextBtn: document.getElementById('next-btn'),
            overlay: document.getElementById('status-overlay'),
            cards: {
                ko: document.getElementById('card-ko'),
                zh: document.getElementById('card-zh'),
                vi: document.getElementById('card-vi')
            },
            texts: {
                ko: document.getElementById('text-ko'),
                zh: document.getElementById('text-zh'),
                vi: document.getElementById('text-vi')
            },
            prons: {
                ko: document.getElementById('pron-ko'),
                zh: document.getElementById('pron-zh'),
                vi: document.getElementById('pron-vi'),
                zh_ko: document.getElementById('pron-zh-ko'),
                vi_ko: document.getElementById('pron-vi-ko')
            }
        };

        // Level Toggle Event
        dom.levelBtns.forEach(btn => {
            btn.onclick = () => {
                state.activeLevel = parseInt(btn.dataset.level);
                dom.levelBtns.forEach(b => b.classList.toggle('active', b === btn));
                
                // 해당 레벨의 첫 번째 카테고리로 초기화
                const levelWords = wordDataV2.filter(w => w.level === state.activeLevel);
                state.activeCategory = levelWords[0].cat;
                
                state.currentIndex = 0;
                updateFilteredData();
                if (state.filteredData.length > 0) state.selectedWord = state.filteredData[0];
                
                initCategories();
                updateUIForWord(state.selectedWord);
                renderCarousel();
                // [수정] 레벨 변경 시에는 자동 재생하지 않음
                // if (state.selectedWord) speakSequence(state.selectedWord);
            };
        });

        // Initial setup for Level 1
        const level1Words = wordDataV2.filter(w => w.level === 1);
        state.activeCategory = level1Words[0].cat;

        initCategories();
        updateFilteredData();
        
        if (state.filteredData.length > 0) {
            state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
        }
        
        renderCarousel();

        // Event Listeners
        dom.prevBtn.onclick = () => moveCarousel(-1);
        dom.nextBtn.onclick = () => moveCarousel(1);
        
        dom.searchInput.oninput = (e) => {
            state.searchQuery = e.target.value;
            updateFilteredData();
            state.currentIndex = 0;
            if (state.filteredData.length > 0) state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
            renderCarousel();
        };

        // TTS per Card
        Object.keys(dom.cards).forEach(lang => {
            dom.cards[lang].onclick = () => {
                if (state.selectedWord) speakSingle(state.selectedWord, lang);
            };
        });

        // Entrance Animation
        setTimeout(() => {
            if(dom.overlay) {
                dom.overlay.style.opacity = '0';
                setTimeout(() => {
                    dom.overlay.style.display = 'none';
                    if (state.selectedWord) speakSequence(state.selectedWord);
                }, 500);
            }
        }, 1200);

    } catch (err) {
        console.error("Initialization failed:", err);
    }
}

function updateFilteredData() {
    state.filteredData = wordDataV2.filter(w => {
        const matchesLevel = w.level === state.activeLevel;
        const matchesCat = w.cat === state.activeCategory;
        const matchesSearch = 
            w.ko.includes(state.searchQuery) || 
            w.hanja.includes(state.searchQuery) ||
            w.zh_ko.includes(state.searchQuery) ||
            w.vi_ko.includes(state.searchQuery);
        
        // 검색 중일 때는 레벨만 맞으면 표시, 검색 아닐 때는 레벨과 카테고리 둘 다 맞아야 함
        return state.searchQuery ? (matchesLevel && matchesSearch) : (matchesLevel && matchesCat);
    });
}

function initCategories() {
    const levelWords = wordDataV2.filter(w => w.level === state.activeLevel);
    const categories = [...new Set(levelWords.map(w => w.cat))];
    dom.categoryNav.innerHTML = '';
    categories.forEach(cat => {
        const chip = document.createElement('div');
        chip.className = `cat-chip ${cat === state.activeCategory ? 'active' : ''}`;
        chip.textContent = cat;
        chip.onclick = () => {
            state.activeCategory = cat;
            state.searchQuery = "";
            state.currentIndex = 0;
            dom.searchInput.value = "";
            updateFilteredData();
            if (state.filteredData.length > 0) state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
            renderCarousel();
            initCategories();
            
            // 카테고리 변경 시 자동 재생
            if (state.selectedWord) speakSequence(state.selectedWord);
        };
        dom.categoryNav.appendChild(chip);
    });
}

function renderCarousel() {
    dom.carouselList.innerHTML = '';
    const total = state.filteredData.length;
    const current = state.currentIndex;

    // Show 5 items around the current index
    for (let i = current - 2; i <= current + 2; i++) {
        if (i >= 0 && i < total) {
            const word = state.filteredData[i];
            const dist = Math.abs(i - current);
            let className = 'carousel-item';
            if (dist === 0) className += ' active';
            else if (dist === 1) className += ' faded';
            else if (dist === 2) className += ' far-faded';

            const item = document.createElement('div');
            item.className = className;
            item.innerHTML = `<div class="h">${word.hanja}</div><div class="k">${word.ko}</div>`;
            item.onclick = () => {
                if (state.currentIndex === i) {
                    speakSequence(word);
                } else {
                    state.currentIndex = i;
                    state.selectedWord = word;
                    updateUIForWord(word);
                    renderCarousel();
                    speakSequence(word);
                }
            };
            dom.carouselList.appendChild(item);
        } else {
            const spacer = document.createElement('div');
            spacer.className = 'carousel-item far-faded';
            spacer.style.visibility = 'hidden';
            dom.carouselList.appendChild(spacer);
        }
    }
    dom.prevBtn.disabled = current === 0;
    dom.nextBtn.disabled = current === total - 1;
}

function updateUIForWord(word) {
    if (!word) return;
    
    // Add animation class
    Object.values(dom.cards).forEach(c => {
        c.classList.remove('animate-in');
        void c.offsetWidth; // Trigger reflow
        c.classList.add('animate-in');
    });

    // 레벨에 따른 한국어 표기 방식
    const koDisplay = word.level === 1 ? `${word.mean} ${word.ko}` : word.ko;

    dom.texts.ko.textContent = word.hanja;
    dom.prons.ko.textContent = koDisplay;
    
    // 중국어: 한자 표기, 아래에 병음 및 한글 발음
    dom.texts.zh.textContent = word.hanja;
    dom.prons.zh.textContent = word.zh;
    dom.prons.zh_ko.textContent = `[${word.zh_ko}]`;
    
    // 베트남어: 알파벳(quoc ngu) 표기, 아래에 한글 발음
    dom.texts.vi.textContent = word.vi; // 한자 대신 quoc ngu 표시
    dom.prons.vi.textContent = ""; // 상단에 이미 표시되므로 비움
    dom.prons.vi_ko.textContent = `[${word.vi_ko}]`;
}

function moveCarousel(dir) {
    const nextIdx = state.currentIndex + dir;
    if (nextIdx >= 0 && nextIdx < state.filteredData.length) {
        state.currentIndex = nextIdx;
        state.selectedWord = state.filteredData[nextIdx];
        updateUIForWord(state.selectedWord);
        renderCarousel();
        speakSequence(state.selectedWord);
    }
}

async function speakSequence(word) {
    if (state.isPlaying) window.speechSynthesis.cancel();
    state.isPlaying = true;

    const koSpeech = word.level === 1 ? `${word.mean} ${word.ko}` : word.ko;
    
    // [수정] 보통화 발음 정확도를 위해 병음 대신 '한자'를 분절해서 전달
    const zhSpeech = word.hanja.split('').join(' ');

    const sequence = [
        { lang: 'ko', text: koSpeech, voice: 'ko-KR' },
        { lang: 'zh', text: zhSpeech, voice: 'zh-CN' },
        { lang: 'vi', text: word.vi, voice: 'vi-VN' }
    ];

    for (const step of sequence) {
        Object.values(dom.cards).forEach(c => c.classList.remove('active'));
        dom.cards[step.lang].classList.add('active');
        await speakWithPromise(step.text, step.voice);
        await new Promise(r => setTimeout(r, 100));
    }
    
    Object.values(dom.cards).forEach(c => c.classList.remove('active'));
    state.isPlaying = false;
}

function speakSingle(word, lang) {
    window.speechSynthesis.cancel();
    // 레벨에 따른 한국어 발음 텍스트 결정
    const koSpeech = word.level === 1 ? `${word.mean} ${word.ko}` : word.ko;

    const config = { 
        ko: { t: koSpeech, v: 'ko-KR' }, 
        zh: { t: word.zh, v: 'zh-CN' }, 
        vi: { t: word.vi, v: 'vi-VN' } 
    };
    const step = config[lang];
    Object.values(dom.cards).forEach(c => c.classList.remove('active'));
    dom.cards[lang].classList.add('active');
    speakWithPromise(step.t, step.v).then(() => {
        dom.cards[lang].classList.remove('active');
    });
}

function speakWithPromise(text, voiceLang) {
    return new Promise((resolve) => {
        const uttr = new SpeechSynthesisUtterance(text);
        uttr.lang = voiceLang;
        uttr.rate = 1.0;

        // 표준 보통화 및 해당 언어의 가장 적합한 목소리 찾기
        const voices = window.speechSynthesis.getVoices();
        let selectedVoice = null;

        if (voiceLang === 'zh-CN') {
            // 중국어 보통화(Mandarin)를 위한 엔진 우선순위 검색
            selectedVoice = voices.find(v => v.lang.includes('zh-CN') && (v.name.includes('Mainland') || v.name.includes('Mandarin') || v.name.includes('Standard'))) ||
                            voices.find(v => v.lang.includes('zh-CN'));
        } else {
            selectedVoice = voices.find(v => v.lang.includes(voiceLang));
        }

        if (selectedVoice) {
            uttr.voice = selectedVoice;
        }

        uttr.onend = () => resolve();
        uttr.onerror = () => resolve();
        window.speechSynthesis.speak(uttr);
    });
}

window.onload = init;
