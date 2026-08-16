# Canary

基于 [Hexo](https://hexo.io/) 的现代化苹果风格博客主题。

简洁、优雅、留白充足，借鉴苹果官网的设计语言，提供舒适的阅读体验。

## 特性

- 🍎 **苹果风格设计**：浅灰背景、白色圆角卡片、毛玻璃导航栏、SF 字体栈
- 🌙 **明暗主题**：跟随系统 / 手动切换，两套配色均采用 Apple 风格
- 📚 **文章目录（TOC）**：`IntersectionObserver` 精准滚动高亮，当前章节高亮 + 父级自动展开，带阅读进度条
- ⬅️ **正文宽窄切换**：页面右下角一键在"宽 / 窄"（3/4 屏宽 / 63%）之间切换，localStorage 记忆偏好
- 💻 **VSCode 风格代码块**：macOS 交通灯圆点标题栏 + 语言标签，配色跟随 VSCode Light+ / Dark+
- 📐 **数学公式**：KaTeX 支持
- 🔍 **站内搜索**：基于 `search.xml`
- 🌐 **多语言**：中 / 英文切换
- 📖 **歌词页**：专为歌词类文章优化排版

## 安装

1. 在 Hexo 站点根目录的 `_config.yml` 中设置主题：

```yaml
theme: canary
```

2. （可选）安装搜索插件：

```bash
npm install hexo-generator-search --save
```

## 启用

```bash
hexo clean && hexo server
```

## 配置

主题的所有配置都在 `themes/canary/_config.yml` 中。

### 个人资料（首页封面）

```yaml
profile:
  enable: true
  avatar: /img/avatar.png
  name: Dezeem
  greeting: 👋 Hello, I'm      # 欢迎语
  tagline: 旷野上的追风少年 · 记录技术成长与生活点滴  # 副标题
  bio: 一个热爱编程、摄影与写作的开发者，相信持续学习的力量……  # 个人简介
  social:
    github: https://github.com/dezeem
```

### 暗黑模式

```yaml
theme:
  dark_mode: auto   # auto（跟随系统）/ light / dark
```

### 代码高亮

```yaml
theme:
  highlight:
    enable: true
    line_number: true
    auto_detect: false
    tab_replace: ''
```

### 数学公式

```yaml
theme:
  math:
    enable: true
    engine: katex   # katex / mathjax
```

### 文章目录（TOC）

```yaml
theme:
  toc:
    enable: true
    number: false
    max_depth: 4
    min_depth: 1
```

在文章 front-matter 中设置 `toc: false` 可单独关闭某篇文章的目录。

### 正文宽度

默认宽度档位：

```yaml
post:
  content_width: wide   # wide（3/4 屏宽）/ narrow（63%）
```

读者也可以点击文章页右下角的按钮在"宽 / 窄"之间实时切换，选择会被记住。

### 站内搜索

```yaml
theme:
  search:
    enable: true
    path: search.xml
    field: post
    content: true
```

### 文章版权

```yaml
post:
  copyright:
    enable: true
    license: CC BY-NC-SA 4.0
    license_url: https://creativecommons.org/licenses/by-nc-sa/4.0/
```

### 歌词页

当文章的分类为 `歌词` 时，自动使用歌词专用排版（全宽、居中、不显示 TOC）。

## 目录结构

```
themes/canary/
├── _config.yml        # 主题配置
├── languages/         # 多语言文件
├── layout/            # EJS 模板
│   └── _partial/      # 局部模板（header、footer、toc 等）
├── source/
│   ├── css/           # Stylus 样式
│   └── js/            # 交互逻辑
└── README.md
```

## 许可证

[MIT](LICENSE)
