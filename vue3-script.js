let currentSlide = 0;
const totalSlides = 23;
const STORAGE_KEY_COMPLETED = 'vue3Tutorial_completed';
const STORAGE_KEY_VISITED = 'vue3Tutorial_visited';
const STORAGE_KEY_GUIDE_SEEN = 'vue3Tutorial_guideSeen';

let shortcutHintTimer = null;
let touchStartX = 0;
let touchEndX = 0;
let _currentVueApp = null; // 记录当前运行的 Vue 实例，方便销毁

function switchLanguage(lang) {
    if (lang === 'js') {
        window.location.href = 'index.html';
    } else if (lang === 'ts') {
        window.location.href = 'ts.html';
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
    const visited =[];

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
    const stages =[
        { start: 0, end: 8, name: '阶段一' },
        { start: 9, end: 16, name: '阶段二' },
        { start: 17, end: 22, name: '阶段三' }
    ];

    stages.forEach(stage => {
        const stageItems = document.querySelectorAll(`.stage a[data-index="${currentSlide}"]`);
        if (stageItems.length === 0) return;

        const currentStage = stageItems[0].dataset.stage;
        const stageStart = (parseInt(currentStage) - 1) * 9;
        const stageEnd = stage.name === '阶段三' ? stageStart + 5 : stageStart + 8;

        let completedCount = 0;
        for (let i = stageStart; i <= stageEnd; i++) {
            const link = document.querySelector(`.stage a[data-index="${i}"]`);
            if (link && link.classList.contains('completed')) {
                completedCount++;
            }
        }

        const expectedCount = stage.name === '阶段三' ? 6 : 9;

        if (completedCount === expectedCount && currentSlide >= stageStart && currentSlide <= stageEnd) {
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
    message.textContent = '继续加油，你已经掌握了Vue3核心概念！';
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

    title.textContent = '🎉 恭喜完成全部Vue3课程！';
    message.textContent = '你已掌握Vue3核心用法，继续加油！';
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
    'vue3-sfc': '// App.vue\n<script setup>\nlet msg = "Hello Vue3";\n</script>\n<template>\n  <div>{{ msg }}</div>\n</template>',
    'vue3-ref': 'import { ref } from "vue";\nlet age = ref(18);\nage.value = 19;\nconsole.log("age变成了:", age.value);',
    'vue3-reactive': 'import { reactive } from "vue";\nlet car = reactive({\n  brand: "宝马",\n  price: 300000\n});\ncar.price++;\nconsole.log(car.brand, car.price);',
    'vue3-interpolation': '<script setup>\nlet count = 15;\n</script>\n<template>\n  <p>{{ count > 10 ? "达标" : "未达标" }}</p>\n</template>',
    'vue3-v-bind': '<script setup>\nlet myColor = "red";\n</script>\n<template>\n  <div :class="myColor">我是红色方块</div>\n</template>',
    'vue3-v-on': '<script setup>\nfunction sayHi() {\n  console.log("Hi");\n}\n</script>\n<template>\n  <button @click="sayHi">点我</button>\n</template>',
    'vue3-v-model': '<script setup>\nimport { ref } from "vue";\nlet keyword = ref("");\n</script>\n<template>\n  <input v-model="keyword" placeholder="打字试试" />\n  <p>你输入了: {{ keyword }}</p>\n</template>',
    'vue3-v-if': '<script setup>\nimport { ref } from "vue";\nlet show = ref(true);\nfunction toggle() { show.value = !show.value; }\n</script>\n<template>\n  <button @click="toggle">切换显示</button>\n  <p v-if="show">这行文字会被控制</p>\n</template>',
    'vue3-v-for': '<script setup>\nimport { ref } from "vue";\nlet fruits = ref(["苹果", "香蕉", "橙子"]);\n</script>\n<template>\n  <ul>\n    <li v-for="(fruit, index) in fruits" :key="index">{{ fruit }}</li>\n  </ul>\n</template>',
    'vue3-computed': '<script setup>\nimport { ref, computed } from "vue";\nlet firstName = ref("张");\nlet lastName = ref("三");\nlet fullName = computed(() => firstName.value + lastName.value);\n</script>\n<template>\n  <div>全名是: {{ fullName }}</div>\n</template>',
    'vue3-watch': '<script setup>\nimport { ref, watch } from "vue";\nlet keyword = ref("");\nwatch(keyword, (newVal) => {\n  console.log("检测到搜索词变化:", newVal);\n});\n</script>\n<template>\n  <input v-model="keyword" />\n</template>',
    'vue3-onMounted': '<script setup>\nimport { ref, onMounted } from "vue";\nlet msg = ref("初始值");\nonMounted(() => {\n  setTimeout(() => {\n    msg.value = "2秒后修改了！";\n  }, 2000);\n});\n</script>\n<template>\n  <div>{{ msg }}</div>\n</template>',
    'vue3-template-refs': '<script setup>\nimport { ref, onMounted } from "vue";\nlet myInput = ref(null);\nonMounted(() => {\n  myInput.value.focus();\n});\n</script>\n<template>\n  <input ref="myInput" placeholder="我会自动聚焦" />\n</template>',
    'vue3-import-component': '// 这是一道概念题\nconsole.log("只需 import MyButton from \'./MyButton.vue\'");\nconsole.log("然后在模板里直接写 <MyButton /> 即可！");',
    'vue3-defineProps': '// 子组件代码\nconst props = defineProps({\n  text: String\n});\nconsole.log("收到的text:", props.text);',
    'vue3-defineEmits': '// 子组件代码\nconst emit = defineEmits(["btnClick"]);\nfunction handleClick() {\n  emit("btnClick", 123);\n}',
    'vue3-slot': '// 模拟插槽用法\n<script setup></script>\n<template>\n  <div class="card">\n    <slot>这里是挖好的坑</slot>\n  </div>\n</template>',
    'vue3-composables': '// 这是一道概念题\nfunction useCounter() {\n  const count = ref(0);\n  const add = () => count.value++;\n  return { count, add };\n}\nconsole.log("提取公共逻辑到独立的JS中");',
    'vue3-destructuring': 'import { reactive } from "vue";\nlet user = reactive({ name: "Tom", age: 18 });\n// 错误示例：let { age } = user;\n// 修改 user.age 不会触发视图更新，因为解构丢失了代理！\nconsole.log("不要解构reactive对象！");',
    'vue3-toRefs': '<script setup>\nimport { reactive, toRefs } from "vue";\nlet user = reactive({ name: "Tom", age: 18 });\nlet { age } = toRefs(user);\n\nfunction addAge() {\n  age.value++;\n}\n</script>\n<template>\n  <button @click="addAge">长大一岁 ({{ age }})</button>\n</template>',
    'vue3-provide-inject': '// 这是一道概念题\nconsole.log("爷爷组件：provide(\'theme\', \'dark\')");\nconsole.log("孙子组件：const theme = inject(\'theme\')");',
    'vue3-router': '// 这是一道概念题\nconsole.log("import { useRouter, useRoute } from \'vue-router\'");\nconsole.log("const router = useRouter(); router.push(\'/home\');");',
    'vue3-pinia': '// 这是一道概念题\nconsole.log("全局状态库，替代了老式的 Vuex");\nconsole.log("const userStore = useUserStore();");'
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
    localStorage.setItem('vue3Tutorial_sidebarOpen', sidebar.classList.contains('open'));
}

function closeMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.remove('open');
}

// 事件绑定
document.querySelectorAll('.stage a').forEach(link => {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        const index = parseInt(this.dataset.index);
        const direction = index > currentSlide ? 'next' : 'prev';
        showSlide(index, direction);
        closeMenu();
    });
});

document.addEventListener('keydown', function (e) {
    const isCodeInput = e.target.classList && e.target.classList.contains('code-input');
    if (isCodeInput) {
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            const key = getCurrentKey();
            if (key) runPreview(key); // 快捷键绑定到统一函数
        }
        return;
    }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextSlide(); } 
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); }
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
    shortcutHintTimer = setTimeout(() => { hint.classList.add('hidden'); }, 60000);
}

function initTouchSwipe() {
    const container = document.getElementById('slidesContainer');
    container.addEventListener('touchstart', (e) => touchStartX = e.changedTouches[0].screenX, { passive: true });
    container.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        if (Math.abs(touchStartX - touchEndX) > 50) {
            touchStartX > touchEndX ? nextSlide() : prevSlide();
        }
    }, { passive: true });
}

function checkFirstVisit() {
    if (!localStorage.getItem(STORAGE_KEY_GUIDE_SEEN)) {
        setTimeout(() => openGuideModal(), 500);
    }
    if (!localStorage.getItem(STORAGE_KEY_VISITED)) {
        setTimeout(() => {
            const toast = document.getElementById('welcomeToast');
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 4000);
        }, 1000);
    }
}

// 模态框逻辑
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

function nextGuideStep() { currentGuideStep < totalGuideSteps ? (currentGuideStep++, updateGuideStep()) : closeGuideModal(); }
function prevGuideStep() { currentGuideStep > 1 && (currentGuideStep--, updateGuideStep()); }

function switchOutputTab(tabName, btn) {
    const slide = btn.closest('.slide');
    if (!slide) return;
    slide.querySelectorAll('.output-tab').forEach(t => t.classList.remove('active'));
    slide.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    const targetTab = slide.querySelector(`.${tabName}-tab`);
    if (targetTab) targetTab.classList.add('active');
}

// --------------------------------------------------------
// 核心运行引擎：全能自适应版本
// 支持：<script setup> + <template> 格式
// 支持：{ template: '...', setup() {...} } 格式
// 支持：纯 JS 格式
// --------------------------------------------------------

function runPreview(key) {
    const textarea = document.querySelector(`[data-key="${key}"]`);
    const previewContainer = document.querySelector(`#preview-${key} .preview-section`);
    const consoleOutput = document.querySelector(`#output-${key}`);

    if (!textarea) return;
    const code = textarea.value.trim();
    if (!code) return;

    if (previewContainer) previewContainer.innerHTML = '<div id="vue-app-root"></div>';
    if (consoleOutput) consoleOutput.innerHTML = '';

    const logs =[];
    const origLog = console.log;
    const origError = console.error;
    const origWarn = console.warn;

    console.log = (...args) => { logs.push({ type: 'log', content: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }); origLog.apply(console, args); };
    console.error = (...args) => { logs.push({ type: 'error', content: args.map(a => String(a)).join(' ') }); origError.apply(console, args); };
    console.warn = (...args) => { logs.push({ type: 'warn', content: args.map(a => String(a)).join(' ') }); origWarn.apply(console, args); };

    try {
        if (_currentVueApp) {
            _currentVueApp.unmount();
            _currentVueApp = null;
        }

        // 核心修复：剔除注释后再判断，解决首行写注释导致解析失败的 Bug
        const cleanCode = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
        const hasTemplate = /<template>([\s\S]*?)<\/template>/i.test(code);
        const isObjectLiteral = cleanCode.startsWith('{') && cleanCode.endsWith('}');

        if (hasTemplate) {
            // =========================
            // 模式A: SFC 格式 (.vue)
            // =========================
            const templateMatch = code.match(/<template>([\s\S]*?)<\/template>/i);
            const scriptMatch = code.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
            const styleMatch = code.match(/<style[^>]*>([\s\S]*?)<\/style>/i);

            const template = templateMatch ? templateMatch[1].trim() : '';
            let script = scriptMatch ? scriptMatch[1].trim() : '';
            const style = styleMatch ? styleMatch[1].trim() : '';

            script = script.replace(/import\s+.*?['"].*?['"];?/g, '');

            if (style) {
                const styleEl = document.createElement('style');
                styleEl.textContent = style;
                previewContainer.appendChild(styleEl);
            }

            const exportedVars = extractExportedVars(script);

            const setupBody = `
                const { ref, reactive, computed, watch, onMounted, toRefs, provide, inject } = Vue;
                ${script}
                return { ${exportedVars} };
            `;
            const setupFn = new Function('Vue', setupBody);

            const component = {
                template: template || '<div></div>',
                setup() { return setupFn(Vue); }
            };

            _currentVueApp = Vue.createApp(component);
            _currentVueApp.mount('#vue-app-root');

            switchOutputTab('preview', textarea.closest('.slide').querySelector('.output-tab[onclick*="preview"]'));

        } else if (isObjectLiteral) {
            // =========================
            // 模式B: 对象格式
            // =========================
            const component = eval('(' + code + ')');
            
            _currentVueApp = Vue.createApp(component);
            _currentVueApp.mount('#vue-app-root');

            switchOutputTab('preview', textarea.closest('.slide').querySelector('.output-tab[onclick*="preview"]'));

        } else {
            // =========================
            // 模式C: 纯 JS 格式
            // =========================
            let plainCode = code.replace(/import\s+.*?['"].*?['"];?/g, '');
            const fn = new Function('Vue', `
                const { ref, reactive, computed, watch, onMounted, toRefs, provide, inject } = Vue;
                ${plainCode}
            `);
            fn(Vue);

            switchOutputTab('console', textarea.closest('.slide').querySelector('.output-tab[onclick*="console"]'));
        }

        markCurrentAsCompleted();

    } catch (error) {
        console.error(error.message);
        if (previewContainer) {
            previewContainer.innerHTML = `<div class="preview-error">运行错误: ${escapeHtml(error.message)}</div>`;
        }
    } finally {
        console.log = origLog;
        console.error = origError;
        console.warn = origWarn;

        if (consoleOutput) {
            if (logs.length > 0) {
                consoleOutput.innerHTML = logs.map(l => `<div class="output-line ${l.type}">${escapeHtml(l.content)}</div>`).join('');
            } else {
                consoleOutput.innerHTML = '<span style="color: var(--text-light)">(无输出)</span>';
            }
        }
    }
}

// 统一对外暴露接口
window.runCode = runPreview;
// 统一对外暴露接口
window.runCode = runPreview;

// 辅助提取变量
function extractExportedVars(script) {
    if (!script) return '';
    const vars =[];
    const varMatches = script.match(/(?:const|let|var)\s+([a-zA-Z0-9_$]+)/g);
    if (varMatches) {
        varMatches.forEach(m => {
            const name = m.replace(/const|let|var/, '').trim();
            if (name && !vars.includes(name)) vars.push(name);
        });
    }
    const funcMatches = script.match(/function\s+([a-zA-Z0-9_$]+)/g);
    if (funcMatches) {
        funcMatches.forEach(m => {
            const name = m.replace(/function/, '').trim();
            if (name && !vars.includes(name)) vars.push(name);
        });
    }
    return vars.join(', ');
}

// 恢复侧边栏状态
if (localStorage.getItem('vue3Tutorial_sidebarOpen') === 'true') {
    document.getElementById('sidebar')?.classList.add('open');
}

init();