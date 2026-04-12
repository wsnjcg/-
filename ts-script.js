let currentSlide = 0;
const totalSlides = 25;
const STORAGE_KEY_COMPLETED = "tsTutorial_completed";
const STORAGE_KEY_VISITED = "tsTutorial_visited";
const STORAGE_KEY_GUIDE_SEEN = "tsTutorial_guideSeen";

let shortcutHintTimer = null;
let touchStartX = 0;
let touchEndX = 0;

function init() {
  loadProgress();
  updateProgressRing();
  injectNavArrows();
  showSlide(0);
  initShortcutHint();
  initTouchSwipe();
  checkFirstVisit();
}

function switchLanguage(lang) {
  if (lang === "js") {
    window.location.href = "index.html";
  } else if (lang === "vue") {
    window.location.href = "vue3.html";
  }
}

function injectNavArrows() {
  document.querySelectorAll(".code-section").forEach((section) => {
    if (!section.querySelector(".nav-arrows")) {
      const arrowsDiv = document.createElement("div");
      arrowsDiv.className = "nav-arrows";
      arrowsDiv.innerHTML = `
                <button class="nav-arrow left" onclick="prevSlide()">&lt;</button>
                <button class="nav-arrow right" onclick="nextSlide()">&gt;</button>
            `;
      const header = section.querySelector(".section-header");
      const textarea = section.querySelector("textarea");
      if (header && textarea) {
        section.insertBefore(arrowsDiv, textarea);
      }
    }
  });
}

function loadProgress() {
  const completed = JSON.parse(
    localStorage.getItem(STORAGE_KEY_COMPLETED) || "[]",
  );
  const visited = JSON.parse(localStorage.getItem(STORAGE_KEY_VISITED) || "[]");

  completed.forEach((index) => {
    const link = document.querySelector(`[data-index="${index}"]`);
    if (link) {
      link.classList.add("completed");
    }
  });

  visited.forEach((index) => {
    const link = document.querySelector(`[data-index="${index}"]`);
    if (link && !link.classList.contains("completed")) {
      link.classList.add("visited");
    }
  });
}

function saveProgress() {
  const completed = [];
  const visited = [];

  document.querySelectorAll(".stage a.completed").forEach((link) => {
    completed.push(parseInt(link.dataset.index));
  });

  document.querySelectorAll(".stage a.visited").forEach((link) => {
    if (!link.classList.contains("completed")) {
      visited.push(parseInt(link.dataset.index));
    }
  });

  localStorage.setItem(STORAGE_KEY_COMPLETED, JSON.stringify(completed));
  localStorage.setItem(STORAGE_KEY_VISITED, JSON.stringify(visited));
}

function updateProgressRing() {
  const completedCount = document.querySelectorAll(".stage a.completed").length;
  const progress = (completedCount / totalSlides) * 100;
  const circumference = 2 * Math.PI * 15.5;
  const offset = circumference - (progress / 100) * circumference;

  const fill = document.querySelector(".progress-fill");
  const text = document.querySelector(".progress-text");

  if (fill) {
    fill.style.strokeDashoffset = offset;
  }
  if (text) {
    text.textContent = Math.round(progress) + "%";
  }
}

function runCode(key) {
  const textarea = document.querySelector(`[data-key="${key}"]`);
  const output = document.getElementById(`output-${key}`);
  const runBtn = output?.querySelector(".run-btn");

  if (!textarea || !output) return;

  // --- 重点：检查 Babel 是否存在 ---
  if (typeof Babel === "undefined") {
    output.innerHTML = `<div class="output-line error">错误：转译库未加载！请刷新页面。</div>`;
    return;
  }

  if (runBtn) {
    runBtn.classList.add("loading");
    runBtn.disabled = true;
  }

  const tsCode = textarea.value;
  let jsCode = "";

  // 修改 runCode 中的转译部分：
  try {
    // 关键点：添加 filename: 'file.ts'，这样 Babel 就知道要用 typescript 预设了
    const result = Babel.transform(tsCode, {
      filename: "file.ts",
      presets: ["typescript"],
    });
    jsCode = result.code;
  } catch (e) {
    output.innerHTML = `<div class="output-line error">转译错误: ${escapeHtml(e.message)}</div>`;
    if (runBtn) {
      runBtn.classList.remove("loading");
      runBtn.disabled = false;
    }
    return;
  }

  // --- 后面的运行逻辑保持不变 ---
  const originalLog = console.log;
  const logs = [];
  console.log = (...args) =>
    logs.push({
      type: "log",
      content: args
        .map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a)))
        .join(" "),
    });

  try {
    new Function(jsCode)();
  } catch (error) {
    logs.push({ type: "error", content: error.message });
  }

  console.log = originalLog;

  setTimeout(() => {
    output.innerHTML = logs
      .map(
        (l) =>
          `<div class="output-line ${l.type}">${escapeHtml(l.content)}</div>`,
      )
      .join("");
    if (runBtn) {
      runBtn.classList.remove("loading");
      runBtn.disabled = false;
    }
  }, 150);
}

function checkStageCompletion() {
  const stages = [
    { start: 0, end: 8, name: "阶段一" },
    { start: 9, end: 16, name: "阶段二" },
    { start: 17, end: 24, name: "阶段三" },
  ];

  stages.forEach((stage) => {
    const stageItems = document.querySelectorAll(
      `.stage a[data-index="${currentSlide}"]`,
    );
    if (stageItems.length === 0) return;

    const currentStage = stageItems[0].dataset.stage;
    const stageStart = (parseInt(currentStage) - 1) * 9;
    const stageEnd = stageStart + 8;

    let completedCount = 0;
    for (let i = stageStart; i <= stageEnd; i++) {
      const link = document.querySelector(`.stage a[data-index="${i}"]`);
      if (link && link.classList.contains("completed")) {
        completedCount++;
      }
    }

    if (
      completedCount === 9 &&
      currentSlide >= stageStart &&
      currentSlide <= stageEnd
    ) {
      if (parseInt(currentStage) === 3) {
        showAllComplete();
      } else {
        showCongratsModal(parseInt(currentStage));
      }
    }
  });
}

function showCongratsModal(stage) {
  const modal = document.getElementById("congratsModal");
  const title = document.getElementById("congratsTitle");
  const message = document.getElementById("congratsMessage");

  title.textContent = `🎉 ${["一", "二", "三"][stage - 1]}阶段完成！`;
  message.textContent = "继续加油，你已经掌握了TS类型基础！";

  modal.classList.add("active");
}

function closeCongratsModal() {
  document.getElementById("congratsModal").classList.remove("active");
  nextSlide();
}

function showAllComplete() {
  const modal = document.getElementById("congratsModal");
  const title = document.getElementById("congratsTitle");
  const message = document.getElementById("congratsMessage");

  title.textContent = "🎉 恭喜完成全部TS课程！";
  message.textContent = "你已掌握TypeScript类型系统，继续加油！";

  modal.classList.add("active");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function getCurrentKey() {
  const activeSlide = document.querySelector(".slide.active");
  if (!activeSlide) return null;
  const textarea = activeSlide.querySelector(".code-input");
  return textarea ? textarea.dataset.key : null;
}

function toggleSection(header) {
  const section = header.parentElement;
  section.classList.toggle("collapsed");
}

function toggleCodeSection(header) {
  const section = header.parentElement;
  section.classList.toggle("collapsed");
}

const exerciseAnswers = {
  "ts-basic-type":
    '// 答案\nlet userName: string = "小明";\nconsole.log(userName);',
  "ts-type-inference":
    '// 答案\nlet score = 100;\nconsole.log("score的值:", score);\n// TS自动推断score为number类型',
  "ts-array-type":
    '// 答案\nlet names: string[] = ["张三", "李四"];\nconsole.log(names);',
  "ts-any-type":
    '// 答案\nlet data: any = 123;\nconsole.log("第一次:", data);\ndata = ["数组", 456];\nconsole.log("第二次:", data);',
  "ts-param-type":
    '// 答案\nfunction greet(name: string) {\n    console.log("你好，" + name);\n}\ngreet("小明");',
  "ts-return-type":
    "// 答案\nfunction add(a: number, b: number): number {\n    return a + b;\n}\nconsole.log(add(1, 2));",
  "ts-void-type":
    '// 答案\nfunction logHi(): void {\n    console.log("Hi");\n}\nlogHi();',
  "ts-object-type":
    '// 答案\nlet car: { color: string, wheels: number } = {\n    color: "红色",\n    wheels: 4\n};\nconsole.log(car);',
  "ts-optional-prop":
    '// 答案\nlet car: { color: string, wheels: number, brand?: string } = {\n    color: "蓝色",\n    wheels: 4\n};\nconsole.log(car.brand || "未知");',
  "ts-type-alias":
    "// 答案\ntype Point = { x: number, y: number };\nlet p: Point = { x: 10, y: 20 };\nconsole.log(p);",
  "ts-union-type":
    '// 答案\nlet password: string | number = 12345;\npassword = "abcde";\nconsole.log(password);',
  "ts-literal-type":
    '// 答案\nlet gender: "male" | "female" = "male";\nconsole.log(gender);',
  "ts-interface":
    '// 答案\ninterface Student {\n    name: string;\n    score?: number;\n}\nlet s: Student = { name: "小明" };\nconsole.log(s);',
  "ts-interface-extends":
    '// 答案\ninterface Student { name: string; }\ninterface Admin extends Student { power: number; }\nlet admin: Admin = { name: "管理员", power: 999 };\nconsole.log(admin);',
  "ts-tuple":
    '// 答案\nlet person: [string, number] = ["小明", 18];\nconsole.log(person[0], person[1]);',
  "ts-type-assertion":
    '// 答案\nlet a: any = "hello";\nlet len = (a as string).length;\nconsole.log(len);',
  "ts-non-null":
    '// 答案\nlet element = { id: "btn", click: function() { console.log("点击"); } };\nlet btn = element;\nbtn.click();',
  "ts-generic-basic":
    '// 答案\nfunction echo<T>(arg: T): T { return arg; }\nlet result = echo<string>("测试");\nconsole.log(result);',
  "ts-generic-interface":
    '// 答案\ninterface Response<T> { code: number; data: T; }\nlet res: Response<{ name: string, age: number }> = {\n    code: 200,\n    data: { name: "小明", age: 18 }\n};\nconsole.log(res);',
  "ts-keyof":
    '// 答案\ntype Article = { title: string, content: string };\ntype Keys = keyof Article;\nlet key: Keys = "title";\nconsole.log(key);',
  "ts-generic-constraint":
    '// 答案\nfunction logLength<T extends { length: number }>(arg: T): void {\n    console.log(arg.length);\n}\nlogLength("hello");\nlogLength([1, 2]);',
  "ts-enum":
    "// 答案\nenum OrderStatus { Unpaid = 1, Paid = 2, Shipped = 3 }\nlet status = OrderStatus.Paid;\nconsole.log(status);",
  "ts-typeof":
    '// 答案\nlet str = "hello";\ntype StrType = typeof str;\nlet newStr: StrType = "world";\nconsole.log(newStr);',
  "ts-partial":
    "// 答案\ninterface User { name: string; age: number; }\ntype OptionalUser = Partial<User>;\nlet update: OptionalUser = { age: 20 };\nconsole.log(update);",
  "ts-omit":
    '// 答案\ninterface Product { name: string; price: number; stock: number; }\ntype ProductDisplay = Omit<Product, "stock">;\nlet p: ProductDisplay = { name: "手机", price: 2999 };\nconsole.log(p);',
};

function showAnswer(key) {
  const textarea = document.querySelector(`.code-input[data-key="${key}"]`);
  if (textarea && exerciseAnswers[key]) {
    textarea.value = exerciseAnswers[key];
    textarea.focus();
  }
}

function showSlide(index, direction = "next") {
  const slides = document.querySelectorAll(".slide");
  const links = document.querySelectorAll(".stage a");

  if (index < 0) index = 0;
  if (index >= totalSlides) index = totalSlides - 1;

  const oldSlide = slides[currentSlide];
  const newSlide = slides[index];

  if (oldSlide && oldSlide !== newSlide) {
    oldSlide.classList.remove("active");
    oldSlide.classList.add(direction === "next" ? "exit-left" : "exit-right");
  }

  newSlide.classList.add("active");
  newSlide.classList.remove("exit-left", "exit-right");

  currentSlide = index;

  links.forEach((link) => {
    const linkIndex = parseInt(link.dataset.index);
    link.classList.toggle("active", linkIndex === currentSlide);

    if (linkIndex < currentSlide && !link.classList.contains("completed")) {
      link.classList.add("visited");
    }
  });

  saveProgress();

  const progressNum = document.querySelector(".progress-number");
  if (progressNum) {
    progressNum.classList.add("bounce");
    setTimeout(() => progressNum.classList.remove("bounce"), 400);
  }

  document.querySelector(".current-index").textContent = currentSlide + 1;

  setTimeout(() => {
    const codeInput = newSlide.querySelector(".code-input");
    if (codeInput) {
      codeInput.focus();
    }
  }, 100);
}

function nextSlide() {
  if (currentSlide < totalSlides - 1) {
    showSlide(currentSlide + 1, "next");
  }
}

function prevSlide() {
  if (currentSlide > 0) {
    showSlide(currentSlide - 1, "prev");
  }
}

function toggleMenu() {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.toggle("open");

  if (sidebar.classList.contains("open")) {
    localStorage.setItem("tsTutorial_sidebarOpen", "true");
  } else {
    localStorage.setItem("tsTutorial_sidebarOpen", "false");
  }
}

function closeMenu() {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.remove("open");
}

document.querySelectorAll(".stage a").forEach((link) => {
  link.addEventListener("click", function (e) {
    e.preventDefault();
    const index = parseInt(this.dataset.index);
    const direction = index > currentSlide ? "next" : "prev";
    showSlide(index, direction);
    closeMenu();
  });

  link.addEventListener("mouseenter", function () {
    const desc = this.textContent.split("。")[0];
    if (desc && desc.length > 20) {
      this.title = desc;
    }
  });
});

document.addEventListener("keydown", function (e) {
  const guideModal = document.getElementById("guideModal");
  const congratsModal = document.getElementById("congratsModal");
  const isModalOpen =
    guideModal.classList.contains("active") ||
    congratsModal.classList.contains("active");
  const isCodeInput =
    e.target.classList && e.target.classList.contains("code-input");

  if (e.key === "Escape") {
    if (guideModal.classList.contains("active")) {
      closeGuideModal();
    } else if (congratsModal.classList.contains("active")) {
      closeCongratsModal();
    } else {
      const sidebar = document.getElementById("sidebar");
      if (sidebar.classList.contains("open")) {
        closeMenu();
      }
    }
    return;
  }

  if (isModalOpen) return;

  if (isCodeInput) {
    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      const key = getCurrentKey();
      if (key) {
        runCode(key);
      }
    }
    return;
  }

  if (e.key === "ArrowRight") {
    e.preventDefault();
    nextSlide();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    prevSlide();
  } else if (e.key === "Enter" && e.ctrlKey) {
    e.preventDefault();
    const key = getCurrentKey();
    if (key) {
      runCode(key);
    }
  }
});

document.querySelectorAll(".code-input").forEach((textarea) => {
  textarea.addEventListener("keydown", function (e) {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = this.selectionStart;
      const end = this.selectionEnd;
      const value = this.value;

      this.value = value.substring(0, start) + "    " + value.substring(end);
      this.selectionStart = this.selectionEnd = start + 4;
    }
  });
});

function initShortcutHint() {
  const hint = document.getElementById("shortcutHint");
  if (!hint) return;
  hint.classList.remove("hidden");

  if (shortcutHintTimer) {
    clearTimeout(shortcutHintTimer);
  }

  shortcutHintTimer = setTimeout(() => {
    hint.classList.add("hidden");
  }, 60000);
}

function initTouchSwipe() {
  const container = document.getElementById("slidesContainer");

  container.addEventListener(
    "touchstart",
    function (e) {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true },
  );

  container.addEventListener(
    "touchend",
    function (e) {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    },
    { passive: true },
  );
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
  const toast = document.getElementById("welcomeToast");
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 4000);
}

let currentGuideStep = 1;
const totalGuideSteps = 4;

function openGuideModal() {
  currentGuideStep = 1;
  updateGuideStep();
  document.getElementById("guideModal").classList.add("active");
}

function closeGuideModal() {
  document.getElementById("guideModal").classList.remove("active");
  localStorage.setItem(STORAGE_KEY_GUIDE_SEEN, "true");
}

function updateGuideStep() {
  document.querySelectorAll(".guide-step").forEach((step) => {
    step.classList.toggle(
      "active",
      parseInt(step.dataset.step) === currentGuideStep,
    );
  });

  document.getElementById("guideStepNum").textContent = currentGuideStep;
  document.querySelector(".guide-footer .step-indicator").textContent =
    `${currentGuideStep}/${totalGuideSteps}`;

  const prevBtn = document.getElementById("guidePrevBtn");
  const nextBtn = document.getElementById("guideNextBtn");

  prevBtn.style.display = currentGuideStep > 1 ? "inline-block" : "none";

  if (currentGuideStep === totalGuideSteps) {
    nextBtn.textContent = "知道了";
    nextBtn.classList.add("btn-primary");
    nextBtn.classList.remove("btn-next");
  } else {
    nextBtn.textContent = "下一步";
    nextBtn.classList.remove("btn-primary");
    nextBtn.classList.add("btn-next");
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

document.getElementById("guideModal").addEventListener("click", function (e) {
  if (e.target === this) {
    closeGuideModal();
  }
});

document
  .getElementById("congratsModal")
  .addEventListener("click", function (e) {
    if (e.target === this) {
      closeCongratsModal();
    }
  });

const sidebarReopen = localStorage.getItem("tsTutorial_sidebarOpen");
if (sidebarReopen === "true") {
  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    sidebar.classList.add("open");
  }
}

init();
