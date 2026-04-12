let currentSlide = 0;
const totalSlides = 45;
const STORAGE_KEY_COMPLETED = 'jsTutorial_completed';
const STORAGE_KEY_VISITED = 'jsTutorial_visited';
const STORAGE_KEY_GUIDE_SEEN = 'jsTutorial_guideSeen';

let shortcutHintTimer = null;
let touchStartX = 0;
let touchEndX = 0;

function switchLanguage(lang) {
    if (lang === 'ts') {
        window.location.href = 'ts.html';
    } else if (lang === 'vue') {
        window.location.href = 'vue3.html';
    }
}

function init() {
    loadProgress();
    updateProgressRing();
    injectNavArrows();
    showSlide(0);
    initShortcutHint();
    initTouchSwipe();
    checkFirstVisit();
}

function injectNavArrows() {
    document.querySelectorAll('.code-section').forEach(section => {
        if (!section.querySelector('.nav-arrows')) {
            const arrowsDiv = document.createElement('div');
            arrowsDiv.className = 'nav-arrows';
            arrowsDiv.innerHTML = `
                <button class="nav-arrow left" onclick="prevSlide()">&lt;</button>
                <button class="nav-arrow right" onclick="nextSlide()">&gt;</button>
            `;
            const header = section.querySelector('.section-header');
            const textarea = section.querySelector('textarea');
            if (header && textarea) {
                section.insertBefore(arrowsDiv, textarea);
            }
        }
    });
}

function loadProgress() {
    const completed = JSON.parse(localStorage.getItem(STORAGE_KEY_COMPLETED) || '[]');
    const visited = JSON.parse(localStorage.getItem(STORAGE_KEY_VISITED) || '[]');

    completed.forEach(index => {
        const link = document.querySelector(`[data-index="${index}"]`);
        if (link) {
            link.classList.add('completed');
        }
    });

    visited.forEach(index => {
        const link = document.querySelector(`[data-index="${index}"]`);
        if (link && !link.classList.contains('completed')) {
            link.classList.add('visited');
        }
    });
}

function saveProgress() {
    const completed = [];
    const visited = [];

    document.querySelectorAll('.stage a.completed').forEach(link => {
        completed.push(parseInt(link.dataset.index));
    });

    document.querySelectorAll('.stage a.visited').forEach(link => {
        if (!link.classList.contains('completed')) {
            visited.push(parseInt(link.dataset.index));
        }
    });

    localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(completed));
    localStorage.setItem(STORAGE_KEY_VISITED, JSON.stringify(visited));
}

function updateProgressRing() {
    const completedCount = document.querySelectorAll('.stage a.completed').length;
    const progress = (completedCount / totalSlides) * 100;
    const circumference = 2 * Math.PI * 15.5;
    const offset = circumference - (progress / 100) * circumference;

    const fill = document.querySelector('.progress-fill');
    const text = document.querySelector('.progress-text');

    if (fill) {
        fill.style.strokeDashoffset = offset;
    }
    if (text) {
        text.textContent = Math.round(progress) + '%';
    }
}

function runCode(key) {
    const textarea = document.querySelector(`[data-key="${key}"]`);
    const output = document.getElementById(`output-${key}`);
    const runBtn = output?.querySelector('.run-btn');

    if (!textarea || !output) {
        console.error('Editor or output not found for key:', key);
        return;
    }

    if (runBtn && runBtn.classList.contains('loading')) {
        return;
    }

    if (runBtn) {
        runBtn.classList.add('loading');
        runBtn.disabled = true;
    }

    const code = textarea.value;
    const originalLog = console.log;
    const originalError = console.error;
    const logs = [];

    console.log = function (...args) {
        logs.push({
            type: 'log',
            content: args.map(arg =>
                typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ')
        });
    };

    console.error = function (...args) {
        logs.push({
            type: 'error',
            content: args.map(arg =>
                typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ')
        });
    };

    try {
        const func = new Function(code);
        func();
    } catch (error) {
        const lineMatch = error.stack?.match(/<anonymous>:(\d+)/);
        const lineNum = lineMatch ? parseInt(lineMatch[1]) - 2 : null;

        if (lineNum !== null) {
            logs.push({ type: 'error', content: `第 ${lineNum} 行错误: ${error.message}` });
        } else {
            logs.push({ type: 'error', content: error.message });
        }
    }

    console.log = originalLog;
    console.error = originalError;

    setTimeout(() => {
        if (logs.length > 0) {
            output.innerHTML = logs.map(log => {
                if (log.type === 'error') {
                    return `<div class="output-line error">${escapeHtml(log.content)}</div>`;
                }
                return `<div class="output-line log">${escapeHtml(log.content)}</div>`;
            }).join('');
        } else {
            output.innerHTML = '<span style="color: var(--text-light)">(无输出)</span>';
        }

        output.classList.add('flash-success');
        setTimeout(() => {
            output.classList.remove('flash-success');
        }, 300);

        if (runBtn) {
            runBtn.classList.remove('loading');
            runBtn.disabled = false;
        }

        markCurrentAsCompleted();
    }, 150);
}

function markCurrentAsCompleted() {
    const activeLink = document.querySelector(`.stage a[data-index="${currentSlide}"]`);
    if (activeLink && !activeLink.classList.contains('completed')) {
        activeLink.classList.add('completed');
        activeLink.classList.remove('visited');
        saveProgress();
        updateProgressRing();
        checkStageCompletion();
    }
}

function checkStageCompletion() {
    const stages = [
        { start: 0, end: 4, name: '阶段一' },
        { start: 5, end: 9, name: '阶段二' },
        { start: 10, end: 14, name: '阶段三' }
    ];

    stages.forEach(stage => {
        const stageItems = document.querySelectorAll(`.stage a[data-index="${currentSlide}"]`);
        if (stageItems.length === 0) return;

        const currentStage = stageItems[0].dataset.stage;
        const stageStart = (parseInt(currentStage) - 1) * 5;
        const stageEnd = stageStart + 4;

        let completedCount = 0;
        for (let i = stageStart; i <= stageEnd; i++) {
            const link = document.querySelector(`.stage a[data-index="${i}"]`);
            if (link && link.classList.contains('completed')) {
                completedCount++;
            }
        }

        if (completedCount === 5 && currentSlide >= stageStart && currentSlide <= stageEnd) {
            if (parseInt(currentStage) === 3) {
                showAllComplete();
            } else {
                showCongratsModal(parseInt(currentStage));
            }
        }
    });
}

function showCongratsModal(stage) {
    const modal = document.getElementById('congratsModal');
    const title = document.getElementById('congratsTitle');
    const message = document.getElementById('congratsMessage');

    title.textContent = `🎉 ${['一', '二', '三'][stage - 1]}阶段完成！`;
    message.textContent = '继续加油，你已经掌握了JS基础！';

    modal.classList.add('active');
}

function closeCongratsModal() {
    document.getElementById('congratsModal').classList.remove('active');
    nextSlide();
}

function showAllComplete() {
    const modal = document.getElementById('congratsModal');
    const title = document.getElementById('congratsTitle');
    const message = document.getElementById('congratsMessage');

    title.textContent = '🎉 恭喜完成全部课程！';
    message.textContent = '你已掌握JavaScript基础，继续加油！';

    modal.classList.add('active');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getCurrentKey() {
    const activeSlide = document.querySelector('.slide.active');
    if (!activeSlide) return null;
    const textarea = activeSlide.querySelector('.code-input');
    return textarea ? textarea.dataset.key : null;
}

function toggleSection(header) {
    const section = header.parentElement;
    section.classList.toggle('collapsed');
}

function toggleCodeSection(header) {
    const section = header.parentElement;
    section.classList.toggle('collapsed');
}

const exerciseAnswers = {
    'comparison': '// 答案：1 === "1" 结果是 false\n// 因为类型不同：数字1 vs 字符串"1"\nconsole.log(1 === "1"); // false',
    'ifelse': '// 答案参考\nlet money = 5;\nif (money > 10) {\n    console.log("买水");\n} else {\n    console.log("忍着");\n}',
    'forloop': '// 答案参考\nfor (let i = 1; i <= 5; i++) {\n    console.log("第" + i + "次: 你好！");\n}',
    'function-basic': '// 答案参考\nfunction sayHi() {\n    console.log("Hi");\n}\nsayHi();',
    'array-object': '// 答案参考\nlet fruits = ["苹果", "香蕉", "橘子"];\nconsole.log(fruits[1]);',
    'arrow-function': '// 答案参考\nconst double = (x) => x * 2;\nconsole.log(double(5));',
    'destructuring': '// 答案参考\nconst point = { x: 10, y: 20 };\nconst { y } = point;\nconsole.log(y);',
    'spread-rest': '// 答案参考\nconst arr1 = [1];\nconst arr2 = [2];\nconst combined = [...arr1, ...arr2];\nconsole.log(combined);',
    'map-filter': '// 答案参考\nconst nums = [1, 2, 3];\nconst increased = nums.map(n => n + 1);\nconsole.log(increased);',
    'dom-event': '// 答案参考\nconst btn = { addEventListener: (e, fn) => {\n    fn();\n} };\nbtn.addEventListener("click", () => console.log("你好！"));',
    'closure': '// 答案参考\nfunction counter() {\n    let count = 0;\n    return function() {\n        count++;\n        return count;\n    };\n}\nconst add = counter();\nconsole.log(add());\nconsole.log(add());\nconsole.log(add());',
    'this-binding': '// 答案参考\nconst person = {\n    name: "小明",\n    sayHi: function() {\n        console.log("你好，我是" + this.name);\n    }\n};\nperson.sayHi();',
    'prototype': '// 答案参考\nclass Person {\n    constructor(name) {\n        this.name = name;\n    }\n    sayHi() {\n        console.log("你好，我是" + this.name);\n    }\n}\nconst p = new Person("小明");\np.sayHi();',
    'promise': '// 答案参考\nconst p = new Promise((resolve) => {\n    setTimeout(() => resolve("完成"), 1000);\n});\np.then(result => console.log(result));',
    'async-await': '// 答案参考\nasync function greet() {\n    return "你好";\n}\ngreet().then(result => console.log(result));'
};

function showAnswer(key) {
    const textarea = document.querySelector(`.code-input[data-key="${key}"]`);
    if (textarea && exerciseAnswers[key]) {
        textarea.value = exerciseAnswers[key];
        textarea.focus();
    }
}

function showSlide(index, direction = 'next') {
    const slides = document.querySelectorAll('.slide');
    const links = document.querySelectorAll('.stage a');

    if (index < 0) index = 0;
    if (index >= totalSlides) index = totalSlides - 1;

    const oldSlide = slides[currentSlide];
    const newSlide = slides[index];

    if (oldSlide && oldSlide !== newSlide) {
        oldSlide.classList.remove('active');
        oldSlide.classList.add(direction === 'next' ? 'exit-left' : 'exit-right');
    }

    newSlide.classList.add('active');
    newSlide.classList.remove('exit-left', 'exit-right');

    currentSlide = index;

    links.forEach(link => {
        const linkIndex = parseInt(link.dataset.index);
        link.classList.toggle('active', linkIndex === currentSlide);

        if (linkIndex < currentSlide && !link.classList.contains('completed')) {
            link.classList.add('visited');
        }
    });

    saveProgress();

    const progressNum = document.querySelector('.progress-number');
    if (progressNum) {
        progressNum.classList.add('bounce');
        setTimeout(() => progressNum.classList.remove('bounce'), 400);
    }

    document.querySelector('.current-index').textContent = currentSlide + 1;

    setTimeout(() => {
        const codeInput = newSlide.querySelector('.code-input');
        if (codeInput) {
            codeInput.focus();
        }
    }, 100);
}

function nextSlide() {
    if (currentSlide < totalSlides - 1) {
        showSlide(currentSlide + 1, 'next');
    }
}

function prevSlide() {
    if (currentSlide > 0) {
        showSlide(currentSlide - 1, 'prev');
    }
}

function toggleMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('open');

    if (sidebar.classList.contains('open')) {
        localStorage.setItem('jsTutorial_sidebarOpen', 'true');
    } else {
        localStorage.setItem('jsTutorial_sidebarOpen', 'false');
    }
}

function closeMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.remove('open');
}

document.querySelectorAll('.stage a').forEach(link => {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        const index = parseInt(this.dataset.index);
        const direction = index > currentSlide ? 'next' : 'prev';
        showSlide(index, direction);
        closeMenu();
    });

    link.addEventListener('mouseenter', function () {
        const desc = this.textContent.split('。')[0];
        if (desc && desc.length > 20) {
            this.title = desc;
        }
    });
});

document.addEventListener('keydown', function (e) {
    const guideModal = document.getElementById('guideModal');
    const congratsModal = document.getElementById('congratsModal');
    const isModalOpen = guideModal.classList.contains('active') || congratsModal.classList.contains('active');
    const isCodeInput = e.target.classList && e.target.classList.contains('code-input');

    if (e.key === 'Escape') {
        if (guideModal.classList.contains('active')) {
            closeGuideModal();
        } else if (congratsModal.classList.contains('active')) {
            closeCongratsModal();
        } else {
            const sidebar = document.getElementById('sidebar');
            if (sidebar.classList.contains('open')) {
                closeMenu();
            }
        }
        return;
    }

    if (isModalOpen) return;

    if (isCodeInput) {
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            const key = getCurrentKey();
            if (key) {
                runCode(key);
            }
        }
        return;
    }

    if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSlide();
    } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSlide();
    } else if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        const key = getCurrentKey();
        if (key) {
            runCode(key);
        }
    }
});

document.querySelectorAll('.code-input').forEach(textarea => {
    textarea.addEventListener('keydown', function (e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = this.selectionStart;
            const end = this.selectionEnd;
            const value = this.value;

            this.value = value.substring(0, start) + '    ' + value.substring(end);
            this.selectionStart = this.selectionEnd = start + 4;
        }
    });
});

function initShortcutHint() {
    const hint = document.getElementById('shortcutHint');
    if (!hint) return;
    hint.classList.remove('hidden');

    if (shortcutHintTimer) {
        clearTimeout(shortcutHintTimer);
    }

    shortcutHintTimer = setTimeout(() => {
        hint.classList.add('hidden');
    }, 60000);
}

function initTouchSwipe() {
    const container = document.getElementById('slidesContainer');

    container.addEventListener('touchstart', function (e) {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    container.addEventListener('touchend', function (e) {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });
}

function handleSwipe() {
    const threshold = 50;
    const diff = touchStartX - touchEndX;

    if (Math.abs(diff) > threshold) {
        if (diff > 0) {
            nextSlide();
        } else {
            prevSlide();
        }
    }
}

function checkFirstVisit() {
    const guideSeen = localStorage.getItem(STORAGE_KEY_GUIDE_SEEN);

    if (!guideSeen) {
        setTimeout(() => {
            openGuideModal();
        }, 500);
    }

    const hasVisited = localStorage.getItem(STORAGE_KEY_VISITED);
    if (!hasVisited) {
        setTimeout(() => {
            showWelcomeToast();
        }, 1000);
    }
}

function showWelcomeToast() {
    const toast = document.getElementById('welcomeToast');
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

let currentGuideStep = 1;
const totalGuideSteps = 4;

function openGuideModal() {
    currentGuideStep = 1;
    updateGuideStep();
    document.getElementById('guideModal').classList.add('active');
}

function closeGuideModal() {
    document.getElementById('guideModal').classList.remove('active');
    localStorage.setItem(STORAGE_KEY_GUIDE_SEEN, 'true');
}

function updateGuideStep() {
    document.querySelectorAll('.guide-step').forEach(step => {
        step.classList.toggle('active', parseInt(step.dataset.step) === currentGuideStep);
    });

    document.getElementById('guideStepNum').textContent = currentGuideStep;
    document.querySelector('.guide-footer .step-indicator').textContent = `${currentGuideStep}/${totalGuideSteps}`;

    const prevBtn = document.getElementById('guidePrevBtn');
    const nextBtn = document.getElementById('guideNextBtn');

    prevBtn.style.display = currentGuideStep > 1 ? 'inline-block' : 'none';

    if (currentGuideStep === totalGuideSteps) {
        nextBtn.textContent = '知道了';
        nextBtn.classList.add('btn-primary');
        nextBtn.classList.remove('btn-next');
    } else {
        nextBtn.textContent = '下一步';
        nextBtn.classList.remove('btn-primary');
        nextBtn.classList.add('btn-next');
    }
}

function nextGuideStep() {
    if (currentGuideStep < totalGuideSteps) {
        currentGuideStep++;
        updateGuideStep();
    } else {
        closeGuideModal();
    }
}

function prevGuideStep() {
    if (currentGuideStep > 1) {
        currentGuideStep--;
        updateGuideStep();
    }
}

document.getElementById('guideModal').addEventListener('click', function (e) {
    if (e.target === this) {
        closeGuideModal();
    }
});

document.getElementById('congratsModal').addEventListener('click', function (e) {
    if (e.target === this) {
        closeCongratsModal();
    }
});

const sidebarReopen = localStorage.getItem('jsTutorial_sidebarOpen');
if (sidebarReopen === 'true') {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.add('open');
    }
}

init();
