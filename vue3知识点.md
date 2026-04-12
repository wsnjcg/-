# 🟢 第一阶段：Vue 3 入门（响应式魔法与模板渲染）

**1. 单文件组件 (SFC & \<script setup>)**

- 💡 **概念：** 把一个页面的逻辑(JS/TS)、结构(HTML)、样式(CSS)写在一个 .vue 文件里。
- 🔍 **细节：** 加了 setup 后，里面定义的变量和函数，模板可以直接用，不用 return。
- 💻 **代码：**

  **codeHtml**
  ```
  <script setup> let msg = "Hello"; </script>
  <template> <div>{{ msg }}</div> </template>
  ```
- 🏋️ **练习：** 创建一个 App.vue，在 \<script setup> 里写个变量，在 \<template> 里显示出来。

**2. 基础响应式状态 (ref)**

- 💡 **概念：** 声明一个“会引起页面更新”的变量。
- 🔍 **细节：** 在 JS/TS 中读取和修改必须加 .value，在模板 \<template> 里用不需要加。
- 💻 **代码：**

  **codeTypeScript**
  ```
  import { ref } from 'vue';
  let count = ref(0);
  count.value++; // JS里必须写 .value
  ```
- 🏋️ **练习：** 用 ref 定义一个 age 变量，初始值为 18，并在下一行把它改成 19。

**3. 对象响应式状态 (reactive)**

- 💡 **概念：** 专门用来包装对象/数组的响应式盒子。
- 🔍 **细节：** 只能装对象，不能装基础类型（数字/字符串）。用的时候**不需要** .value。
- 💻 **代码：** let user = reactive({ name: "Tom", age: 10 }); user.age++;
- 🏋️ **练习：** 用 reactive 定义一个 car 对象，包含 brand 和 price。

**4. 模板插值 ({{ }})**

- 💡 **概念：** 把 JS 变量里的文本抠出来，贴到 HTML 页面上。
- 🔍 **细节：** 双大括号里可以写简单的 JS 表达式，比如加减乘除、三元判断。
- 💻 **代码：** \<p>我明年 {{ user.age + 1 }} 岁\</p>
- 🏋️ **练习：** 在模板里写一个 {{ }}，判断如果 count > 10 显示 "达标"，否则显示 "未达标"。

**5. 属性绑定 (v-bind 或 :)**

- 💡 **概念：** 让 HTML 标签的属性（如 src、class、id）也能读取 JS 变量。
- 🔍 **细节：** 通常简写为一个英文冒号 :。
- 💻 **代码：** \<img :src="imgUrl" />
- 🏋️ **练习：** 定义一个变量 myColor = 'red'，然后把它绑定给一个 \<div> 的 class 属性。

**6. 事件监听 (v-on 或 @)**

- 💡 **概念：** 监听网页上的点击、输入等事件，触发函数。
- 🔍 **细节：** 通常简写为 @。
- 💻 **代码：** \<button @click="count++">点我\</button>
- 🏋️ **练习：** 写一个按钮，绑定点击事件，点击时调用 sayHi 函数打印 "Hi"。

**7. 表单双向绑定 (v-model)**

- 💡 **概念：** 数据变了输入框跟着变，输入框打字了数据也跟着变（双向同步）。
- 🔍 **细节：** 极其常用于 \<input>、\<select>。
- 💻 **代码：** \<input v-model="userName" />
- 🏋️ **练习：** 写一个输入框绑定 keyword，并在输入框下方用 {{ keyword }} 实时显示你敲的字。

**8. 条件渲染 (v-if / v-else)**

- 💡 **概念：** 根据布尔值决定要不要在页面上画这个标签。
- 🔍 **细节：** 条件为 false 时，该 HTML 标签会被连根拔起（销毁）。
- 💻 **代码：** \<div v-if="isLogin">欢迎回来\</div> \<div v-else>请登录\</div>
- 🏋️ **练习：** 定义一个 show = ref(true)，加一个按钮点击时切换它的真假，并用 v-if 控制一段文本的显示。

**9. 列表渲染 (v-for)**

- 💡 **概念：** 把数组里的数据遍历出来，生成一排一样的 HTML 标签。
- 🔍 **细节：** 必须带上 :key（通常绑定数据的唯一 id），防止 Vue 更新时搞混标签。
- 💻 **代码：** \<li v-for="item in list" :key="item.id">{{ item.name }}\</li>
- 🏋️ **练习：** 定义一个包含 3 个水果名字的数组，用 v-for 把它们渲染成 \<li> 列表。

***

# 🟣 第二阶段：Vue 3 进阶（逻辑监听与组件化）

**10. 计算属性 (computed)**

- 💡 **概念：** 根据已有数据算出一个新数据。只要依赖的旧数据变了，它自动跟着变。
- 🔍 **细节：** 它有缓存。如果依赖没变，你用它一万次它也不会重新算。
- 💻 **代码：**

  **codeTypeScript**
  ```
  let price = ref(10);
  let doublePrice = computed(() => price.value * 2);
  ```
- 🏋️ **练习：** 定义 firstName 和 lastName，用 computed 拼接出完整的 fullName。

**11. 侦听器 (watch)**

- 💡 **概念：** 死死盯住某个数据，一旦它发生变化，就立刻执行一段逻辑。
- 🔍 **细节：** 常用来在数据变化时发网络请求或存入本地缓存。
- 💻 **代码：** watch(count, (newValue, oldValue) => { console.log('变了'); });
- 🏋️ **练习：** 侦听前面写的 keyword 输入框数据，只要字变了就 console.log。

**12. 页面加载完毕钩子 (onMounted)**

- 💡 **概念：** Vue 把页面画完并且贴到浏览器上的那一刻，触发这个函数。
- 🔍 **细节：** 组件生命周期中最常用的一个，常在这里发送首次数据的 API 请求。
- 💻 **代码：** onMounted(() => { console.log('组件挂载完毕了！'); });
- 🏋️ **练习：** 导入 onMounted，并在里面写一个 setTimeout，2秒后修改 msg.value 的值。

**13. 获取 DOM 元素 (Template Refs)**

- 💡 **概念：** 替代原生 JS 的 document.getElementById。
- 🔍 **细节：** JS 里定义一个同名的空 ref，HTML 标签上加上 ref="名字"，等 onMounted 后就能拿到。
- 💻 **代码：**

  **codeHtml**
  ```
  <script setup> let myInput = ref(null); </script>
  <template> <input ref="myInput" /> </template>
  ```
- 🏋️ **练习：** 拿到 \<input> 的元素，并在 onMounted 中调用它的 .focus() 方法让它自动聚焦。

**14. 引入子组件**

- 💡 **概念：** 像搭积木一样，把别的 .vue 文件当作自定义 HTML 标签引进来用。
- 🔍 **细节：** 直接 import，不用注册，模板里直接写。
- 💻 **代码：**

  **codeHtml**
  ```
  <script setup> import MyHeader from './MyHeader.vue'; </script>
  <template> <MyHeader /> </template>
  ```
- 🏋️ **练习：** 新建一个 Button.vue 文件，然后在主文件里引入并使用它。

**15. 父传子属性 (defineProps)**

- 💡 **概念：** 外面的大组件给里面的小组件递数据。
- 🔍 **细节：** 宏函数，直接调用即可。（这里完美结合刚刚学的 TS！）
- 💻 **代码：**

  **codeTypeScript**
  ```
  // 子组件中
  const props = defineProps<{ title: string; count?: number }>();
  ```
- 🏋️ **练习：** 让你的 Button.vue 接收一个 text (字符串)，在按钮里显示这个 text。

**16. 子传父事件 (defineEmits)**

- 💡 **概念：** 小组件里面发生了动作（比如被点击），大喊一声通知外面的大组件。
- 🔍 **细节：** 定义好“喊叫”的事件名，需要时触发它，大组件用 @ 监听。
- 💻 **代码：**

  **codeTypeScript**
  ```
  // 子组件中
  const emit = defineEmits<{ (e: 'change', id: number): void }>();
  emit('change', 100); // 触发事件并带上数据
  ```
- 🏋️ **练习：** 在 Button.vue 被点击时，触发一个叫 btnClick 的事件，父组件监听并打印。

**17. 组件插槽 (slot)**

- 💡 **概念：** 子组件挖个坑，父组件用的时候可以往坑里填任意 HTML 内容。
- 🔍 **细节：** \<slot> 就是占位符。
- 💻 **代码：**

  **codeHtml**
  ```
  <!-- 子组件 --> <button><slot>默认文字</slot></button>
  <!-- 父组件 --> <MyButton><span>我要加粗的文字</span></MyButton>
  ```
- 🏋️ **练习：** 写一个 Card 组件，用 slot 接收外部传入的文章内容。

***

# 🔴 第三阶段：Vue 3 难点（复用、解构响应式丧失与生态基础）

**18. 提取组合式函数 (Composables/Hooks)**

- 💡 **概念：** 把跟某个功能相关的 ref、watch、onMounted 统统打包到一个独立的 JS/TS 文件里。
- 🔍 **细节：** 通常以 use 开头。这是 Vue 3 最强大的代码复用手段。
- 💻 **代码：**

  **codeTypeScript**
  ```
  export function useMouse() {
      const x = ref(0);
      // ... 监听鼠标移动逻辑
      return { x };
  }
  ```
- 🏋️ **练习：** 写一个 useCounter，里面有 count 和 add 方法，在两个不同的组件里导入使用它。

**19. 解构丢失响应式陷阱**

- 💡 **概念：** 如果你把 reactive 里的属性单独拿出来当普通变量，它就丧失了“魔力”（不再引起页面更新）。
- 🔍 **细节：** 只能通过 user.age 访问，不能 let { age } = user。
- 💻 **代码：** let { age } = user; // 错！age 变成死数据了
- 🏋️ **练习：** 尝试解构一个 reactive 对象并在模板里渲染，然后修改原对象的属性，观察页面是否刷新。

**20. 拯救解构 (toRefs)**

- 💡 **概念：** 把 reactive 对象的每一个抽屉都变成独立的 ref 盒子，这样解构就不会断开魔法连接了。
- 🔍 **细节：** 专门用来解决上一条的问题。
- 💻 **代码：**

  **codeTypeScript**
  ```
  import { toRefs } from 'vue';
  let { age } = toRefs(user); // 对了！现在 age.value 是响应式的
  ```
- 🏋️ **练习：** 用 toRefs 修复你上一题写的代码，让解构出来的数据也能响应式更新页面。

**21. 祖孙跨级通信 (provide / inject)**

- 💡 **概念：** 爷爷组件直接把数据“空投”给孙子组件，跳过中间的儿子组件。
- 🔍 **细节：** 上层用 provide 提供数据，下层用 inject 接收数据。
- 💻 **代码：**

  **codeTypeScript**
  ```
  // 爷爷级：
  provide('money', 100);
  // 孙子级：
  const money = inject('money');
  ```
- 🏋️ **练习：** 在 App.vue provide 一个主题色变量，在嵌套了三层的最深子组件里拿到它。

**22. Vue Router 路由基础 (跳转与拿参数)**

- 💡 **概念：** 掌管页面跳转的“导航员”。
- 🔍 **细节：** useRouter 负责执行动作（比如跳走），useRoute 负责获取当前信息（比如看网址参数）。
- 💻 **代码：**

  **codeTypeScript**
  ```
  import { useRouter, useRoute } from 'vue-router';
  const router = useRouter(); 
  router.push('/home'); // 跳转页面
  ```
- 🏋️ **练习：** （脑内演练）记住 Router 是动作，Route 是信息。

**23. Pinia 状态管理基础**

- 💡 **概念：** 全局的数据大仓库。所有组件都可以随时存取里面的数据，不用一层层传。
- 🔍 **细节：** Pinia 就是把组件里的 ref 和 function 写到了全局文件里，长得和 script setup 一模一样。
- 💻 **代码：**

  **codeTypeScript**
  ```
  export const useUserStore = defineStore('user', () => {
      const name = ref('Tom');
      const changeName = () => { name.value = 'Jerry' };
      return { name, changeName };
  });
  ```
- 🏋️ **练习：** 在你的组件里 import 并调用 useUserStore()，在模板上展示全局仓库里的名字。

