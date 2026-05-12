import { wordData } from './data.js';

const state = {
    activeCategory: "", // Set dynamically from wordData[0]
    searchQuery: "",
    currentIndex: 0,
    selectedWord: null,
    filteredData: []
};

let dom = {};

function init() {
    try {
        dom = {
            categoryNav: document.getElementById('category-nav'),
            carouselList: document.getElementById('carousel-list'),
            searchInput: document.getElementById('search-input'),
            prevBtn: document.getElementById('prev-btn'),
            nextBtn: document.getElementById('next-btn'),
            overlay: document.getElementById('status-overlay'),
            cards: { ko: document.getElementById('card-ko'), zh: document.getElementById('card-zh'), vi: document.getElementById('card-vi') },
            texts: { ko: document.getElementById('text-ko'), zh: document.getElementById('text-zh'), vi: document.getElementById('text-vi') },
            prons: { ko: document.getElementById('pron-ko'), zh: document.getElementById('pron-zh'), vi: document.getElementById('pron-vi') }
        };

        if (wordData && wordData.length > 0) {
            state.activeCategory = wordData[0].cat;
        } else {
            throw new Error("No Data");
        }

        initCategories();
        updateData();
        
        if (state.filteredData.length > 0) {
            state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
        }
        
        renderCarousel();

        dom.prevBtn.onclick = () => moveCarousel(-1);
        dom.nextBtn.onclick = () => moveCarousel(1);
        dom.searchInput.oninput = (e) => {
            state.searchQuery = e.target.value;
            updateData();
            state.currentIndex = 0;
            if (state.filteredData.length > 0) state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
            renderCarousel();
        };

        Object.keys(dom.cards).forEach(lang => {
            dom.cards[lang].onclick = () => {
                if (state.selectedWord) speakSingle(state.selectedWord, lang);
            };
        });

        setTimeout(() => {
            if(dom.overlay) {
                dom.overlay.style.opacity = '0';
                setTimeout(() => dom.overlay.style.display = 'none', 500);
            }
        }, 800);

    } catch (err) {
        console.error(err);
        const p = document.querySelector('#status-overlay p');
        if (p) p.innerHTML = "<strong>오류 발생:</strong> 데이터를 읽을 수 없습니다.<br>파일을 다운로드 후 브라우저 앱으로 열어주세요.";
    }
}

function updateData() {
    state.filteredData = wordData.filter(w => {
        const matchesCat = w.cat === state.activeCategory;
        const matchesSearch = w.ko.includes(state.searchQuery) || w.hanja.includes(state.searchQuery);
        return state.searchQuery ? matchesSearch : matchesCat;
    });
}

function renderCarousel() {
    dom.carouselList.innerHTML = '';
    const total = state.filteredData.length;
    const current = state.currentIndex;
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
                state.currentIndex = i;
                state.selectedWord = word;
                updateUIForWord(word);
                renderCarousel();
                speakSequence(word);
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
    dom.texts.ko.textContent = word.ko;
    dom.prons.ko.textContent = word.ko_pr;
    dom.texts.zh.textContent = word.zh;
    dom.prons.zh.textContent = word.zh_pr;
    dom.texts.vi.textContent = word.vi;
    dom.prons.vi.textContent = word.vi_pr;
}

function initCategories() {
    const categories = [...new Set(wordData.map(w => w.cat))];
    dom.categoryNav.innerHTML = '';
    categories.forEach(cat => {
        const chip = document.createElement('div');
        chip.className = \`cat-chip \${cat === state.activeCategory ? 'active' : ''}\`;
        chip.textContent = cat;
        chip.onclick = () => {
            state.activeCategory = cat;
            state.searchQuery = "";
            state.currentIndex = 0;
            dom.searchInput.value = "";
            updateData();
            if (state.filteredData.length > 0) state.selectedWord = state.filteredData[0];
            updateUIForWord(state.selectedWord);
            renderCarousel();
            initCategories();
        };
        dom.categoryNav.appendChild(chip);
    });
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
    window.speechSynthesis.cancel();
    const sequence = [
        { lang: 'ko', text: word.ko, voice: 'ko-KR' },
        { lang: 'zh', text: word.zh, voice: 'zh-CN' },
        { lang: 'vi', text: word.vi, voice: 'vi-VN' }
    ];
    for (const step of sequence) {
        Object.values(dom.cards).forEach(c => c.classList.remove('active'));
        dom.cards[step.lang].classList.add('active');
        await speakWithPromise(step.text, step.voice);
        await new Promise(r => setTimeout(r, 400));
    }
    Object.values(dom.cards).forEach(c => c.classList.add('active'));
}

function speakSingle(word, lang) {
    window.speechSynthesis.cancel();
    const config = { ko: { t: word.ko, v: 'ko-KR' }, zh: { t: word.zh, v: 'zh-CN' }, vi: { t: word.vi, v: 'vi-VN' } };
    const step = config[lang];
    Object.values(dom.cards).forEach(c => c.classList.remove('active'));
    dom.cards[lang].classList.add('active');
    speakWithPromise(step.t, step.v);
}

function speakWithPromise(text, voiceLang) {
    return new Promise((resolve) => {
        let speakText = text;
        
        // 중국어: 기존에 '. . .' 추가하던 로직 제거하여 '띠엔띠엔' 방지
        // 한국어 '학' 종성 보정: '과학' -> '과, 학' 으로 약간의 쉼을 주거나 느리게 읽도록 함
        let rate = 0.9;
        
        if (voiceLang === 'ko-KR') {
            if (text.endsWith('학')) {
                // '과학' -> '과, 학'
                speakText = text.slice(0, -1) + ', 학';
                rate = 0.75; // 속도를 더 늦춰서 명확하게 발음되도록 유도
            }
        } else if (voiceLang === 'zh-CN') {
             // 중국어 발음 속도 조절
             rate = 0.85; 
        }

        const uttr = new SpeechSynthesisUtterance(speakText);
        uttr.lang = voiceLang;
        uttr.rate = rate;
        uttr.onend = () => setTimeout(resolve, 500);
        uttr.onerror = () => setTimeout(resolve, 500);
        window.speechSynthesis.speak(uttr);
    });
}

window.onload = init;
