document.addEventListener('DOMContentLoaded', function () {
  // 初始化主题
  initTheme();

  // 初始化移动导航
  initMobileNav();

  // 初始化目录折叠
  initTOC();

  // 初始化搜索功能
  initSearch();

  initLanguage();

  handleImageErrors();

  // 确保目录显示/隐藏功能被初始化
  initTOCShowHide();

  // 初始化代码复制功能
  initCodeCopy();

  // 处理图片加载错误
  handleImageErrors();

  // 添加这一行，确保图片点击功能被初始化
  enhancePostInteraction();

  initJQueryDependentFeatures();
});

// 初始化主题
function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }

  const themeToggle = document.getElementById('theme-toggle');
  const mobileThemeToggle = document.getElementById('mobile-theme-toggle');

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  if (mobileThemeToggle) {
    mobileThemeToggle.addEventListener('click', toggleTheme);
  }
}

function initLanguage() {
  // 从localStorage获取保存的语言，默认为中文
  const savedLang = localStorage.getItem('blog_language') || 'zh-CN';
  
  // 设置HTML标签的lang属性
  document.documentElement.setAttribute('lang', savedLang);
  
  // 更新语言按钮的激活状态
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === savedLang);
  });
}

// 目录滚动高亮：使用 IntersectionObserver 精准跟踪当前章节
// 参考 ebpf.io 的 scroll-spy 方案，实现当前章节高亮、父级自动展开、阅读进度条
function initTOC() {
  const toc = document.querySelector('.post-toc');
  if (!toc) return;

  const tocWrapper = document.getElementById('post-toc-wrapper');
  const tocLinks = Array.from(toc.querySelectorAll('.toc-content a'));
  const tocLis = Array.from(toc.querySelectorAll('.toc-content li'));
  const progress = document.getElementById('toc-progress');

  // 支持中文标题的哈希解码（Hexo 默认 slug 规则）
  const decodeHash = hash => {
    try {
      return decodeURIComponent(hash).toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\-a-z0-9\u4e00-\u9fa5]/g, '');
    } catch {
      return hash;
    }
  };

  // 从目录链接反查正文标题元素
  const headings = Array.from(toc.querySelectorAll('.toc-link'))
    .map(link => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return null;
      const el = document.getElementById(decodeURIComponent(href.substring(1)));
      return el ? { el, link, hash: decodeHash(href.substring(1)) } : null;
    })
    .filter(Boolean);

  if (headings.length === 0) return;

  // 高亮当前章节（叶子 li 标记 active），并展开其父级链路（父级仅 toc-open）
  function activate(entry) {
    // 重置所有状态
    tocLis.forEach(li => {
      li.classList.remove('active');
      li.classList.remove('toc-open');
    });

    if (!entry) return;

    // 父级链路：仅展开
    let li = entry.link.parentElement;
    while (li && li.tagName === 'LI') {
      li.classList.add('toc-open');
      li = li.parentElement && li.parentElement.closest('li');
    }

    // 当前章节：强高亮
    entry.link.parentElement.classList.add('active');
  }

  // 用 IntersectionObserver 感知当前视口内的章节，选最靠上的一个作为激活项
  let currentId = '';

  // 统一的高亮更新入口：给定一个目标 hash（或元素），更新目录高亮
  function setActive(hash) {
    if (!hash || hash === currentId) return;
    currentId = hash;
    const entry = headings.find(h => h.hash === hash);
    if (entry) activate(entry);
  }

  // 读取正文标题相对文档顶部的偏移（用于滚动定位）
  function headingTop(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  // 基于滚动位置，找到“最后一个位于视口上方的标题”（最稳健的跟随逻辑）
  function getScrollActive() {
    const scrollY = window.scrollY + 90;
    let current = null;
    headings.forEach(h => {
      if (headingTop(h.el) <= scrollY) current = h;
    });
    return current ? current.hash : null;
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      // 收集当前与根部交叉的标题，选最靠上的作为激活项
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      const active = visible.length > 0
        ? decodeHash(visible[0].target.id)
        : getScrollActive();

      if (active) setActive(active);
    }, {
      root: null,
      rootMargin: '-90px 0px -60% 0px',
      threshold: 0
    });

    headings.forEach(h => observer.observe(h.el));

    // 兜底：scroll 时也做一次滚动跟随，确保高亮灵敏更新
    window.addEventListener('scroll', () => {
      const active = getScrollActive();
      if (active) setActive(active);
    }, { passive: true });
  } else {
    // 降级方案：scroll 事件
    const updateActive = () => {
      const active = getScrollActive();
      if (active) setActive(active);
    };
    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  // 初次渲染时执行一次，激活顶部章节
  const initial = getScrollActive();
  if (initial) setActive(initial);

  // 阅读进度条（随目录顶部到视口的偏移变化）
  function updateProgress() {
    if (!progress || !tocWrapper) return;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return;
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    progress.style.width = (ratio * 100) + '%';
  }

  updateProgress();
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);

  // 平滑滚动 + 点击后启用 active（交由浏览器 hash 定位）
  tocLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.getElementById(decodeURIComponent(href.substring(1)));
      if (!target) return;

      // 立即高亮，并允许 URL hash 更新
      setActive(decodeHash(href.substring(1)));

      window.scrollTo({
        top: target.getBoundingClientRect().top + window.pageYOffset - 90,
        behavior: 'smooth'
      });
    });
  });

  // 返回顶部：滚动后显示
  const returnTop = tocWrapper && tocWrapper.querySelector('.toc-return-top');
  if (returnTop) {
    const toggleReturnTop = () => {
      returnTop.classList.toggle('visible', window.scrollY > 800);
    };
    toggleReturnTop();
    window.addEventListener('scroll', toggleReturnTop, { passive: true });

    returnTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function initTOCShowHide() {
  const tocWrapper = document.querySelector('.post-toc-wrapper');
  const toc = document.querySelector('.post-toc');
  const btn = document.querySelector('.toc-toggle-btn');
  if (!tocWrapper || !toc || !btn) return;

  // 读取本地存储的显示状态
  let show = localStorage.getItem('tocShow') !== 'false';
  toc.classList.toggle('hide', !show);

  btn.addEventListener('click', function () {
    show = !show;
    toc.classList.toggle('hide', !show);
    localStorage.setItem('tocShow', show);
  });
}

// 返回顶部按钮
function initBackToTop() {
  $('#back-to-top').on('click', function () {
    $('html, body').animate({ scrollTop: 0 }, 500);
  });
}

// jQuery 依赖功能初始化
function initJQueryDependentFeatures() {
  $(document).ready(function () {
    try {
      initBackToTop();
    } catch (e) {
      console.error('Error initializing jQuery features:', e);
    }
  });
}

// 增强文章页面交互效果
function enhancePostInteraction() {
  // 仅在文章页面执行
  if (!document.querySelector('.post-container')) return;

  document.querySelectorAll('.post-body h2, .post-body h3, .post-body h4').forEach(heading => {
    // 确保标题有ID以便于目录跳转
    if (!heading.id) {
      heading.id = heading.textContent.trim().toLowerCase().replace(/\s+/g, '-');
    }
  });

  // 优化图片点击放大效果
  const imgOverlayClass = 'img-overlay';

  // 确保不会重复添加事件监听器
  document.querySelectorAll('.post-body img').forEach(img => {
    // 检查是否已经添加了点击事件
    if (img.getAttribute('data-zoom-enabled')) return;

    img.setAttribute('data-zoom-enabled', 'true');
    img.style.cursor = 'zoom-in';

    img.addEventListener('click', () => {
      // 检查是否已存在遮罩层
      if (document.querySelector(`.${imgOverlayClass}`)) return;

      // 创建遮罩和放大图片容器
      const overlay = document.createElement('div');
      overlay.className = imgOverlayClass;
      overlay.style.position = 'fixed';
      overlay.style.top = '0';
      overlay.style.left = '0';
      overlay.style.width = '100%';
      overlay.style.height = '100%';
      overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
      overlay.style.zIndex = '9999';
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.cursor = 'zoom-out';

      const imgClone = document.createElement('img');
      imgClone.src = img.src;
      imgClone.style.minWidth = 'min(50%, 95vw)';
      imgClone.style.minHeight = 'min(50%, 95vh)';
      imgClone.style.objectFit = 'contain';
      imgClone.style.boxShadow = '0 5px 30px rgba(0, 0, 0, 0.3)';
      imgClone.style.transform = 'scale(0.9)';
      imgClone.style.opacity = '0';
      imgClone.style.transition = 'all 0.3s ease';

      overlay.appendChild(imgClone);
      document.body.appendChild(overlay);

      // 触发动画
      setTimeout(() => {
        imgClone.style.transform = 'scale(1)';
        imgClone.style.opacity = '1';
      }, 50);

      // 点击关闭
      overlay.addEventListener('click', () => {
        imgClone.style.transform = 'scale(0.9)';
        imgClone.style.opacity = '0';
        setTimeout(() => overlay.remove(), 300);
      });

      // ESC键关闭
      const escHandler = (e) => {
        if (e.key === 'Escape') {
          imgClone.style.transform = 'scale(0.9)';
          imgClone.style.opacity = '0';
          setTimeout(() => {
            overlay.remove();
            document.removeEventListener('keydown', escHandler);
          }, 300);
        }
      };

      document.addEventListener('keydown', escHandler);
    });
  });

  // 简化代码块行号显示，减少DOM操作
  document.querySelectorAll('pre code').forEach(block => {
    if (block.parentNode.querySelector('.line-numbers-rows')) return;

    const lines = block.innerHTML.split('\n').length;
    if (lines <= 1) return; // 单行代码不添加行号

    const lineNumbers = document.createElement('div');
    lineNumbers.className = 'line-numbers-rows';
    lineNumbers.style.position = 'absolute';
    lineNumbers.style.top = '0';
    lineNumbers.style.left = '0';
    lineNumbers.style.width = '3em';
    lineNumbers.style.textAlign = 'right';
    lineNumbers.style.paddingRight = '0.5em';
    lineNumbers.style.paddingTop = '1em';
    lineNumbers.style.color = 'var(--color-text-light)';
    lineNumbers.style.opacity = '0.5';
    lineNumbers.style.userSelect = 'none';

    // 使用文档片段减少重排
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < lines; i++) {
      const line = document.createElement('span');
      line.textContent = i + 1;
      fragment.appendChild(line);
    }

    lineNumbers.appendChild(fragment);
    block.parentNode.style.position = 'relative';
    block.parentNode.insertBefore(lineNumbers, block);
  });

  // 添加触摸友好的图片查看
  document.querySelectorAll('.post-body img').forEach(img => {
    // ... 现有代码 ...
    
    // 添加双指缩放支持
    let initialDistance = 0;
    let currentScale = 1;
    
    img.addEventListener('touchstart', function(e) {
      if (e.touches.length === 2) {
        initialDistance = Math.hypot(
          e.touches[0].pageX - e.touches[1].pageX,
          e.touches[0].pageY - e.touches[1].pageY
        );
      }
    });
    
    img.addEventListener('touchmove', function(e) {
      if (e.touches.length === 2) {
        e.preventDefault(); // 防止页面滚动
        
        const currentDistance = Math.hypot(
          e.touches[0].pageX - e.touches[1].pageX,
          e.touches[0].pageY - e.touches[1].pageY
        );
        
        const newScale = (currentDistance / initialDistance) * currentScale;
        
        if (newScale >= 0.5 && newScale <= 3) {
          img.style.transform = `scale(${newScale})`;
        }
      }
    });
    
    img.addEventListener('touchend', function() {
      if (img.style.transform) {
        currentScale = parseFloat(img.style.transform.replace('scale(', '').replace(')', ''));
        
        // 如果缩放比例接近1，重置为原始大小
        if (currentScale < 1.1 && currentScale > 0.9) {
          img.style.transform = '';
          currentScale = 1;
        }
      }
    });
  });
  
  // 优化代码块在移动端的显示
  document.querySelectorAll('pre').forEach(pre => {
    pre.style.overflowX = 'auto';
    pre.style.WebkitOverflowScrolling = 'touch'; // 增强iOS滚动体验
    
    // 添加左右滑动提示
    if (!pre.querySelector('.scroll-hint') && pre.scrollWidth > pre.clientWidth) {
      const hint = document.createElement('div');
      hint.className = 'scroll-hint';
      hint.innerHTML = '<i class="fas fa-arrows-alt-h"></i>';
      hint.style.position = 'absolute';
      hint.style.right = '10px';
      hint.style.top = '10px';
      hint.style.background = 'rgba(0,0,0,0.3)';
      hint.style.color = 'white';
      hint.style.padding = '4px 8px';
      hint.style.borderRadius = '4px';
      hint.style.fontSize = '12px';
      hint.style.opacity = '0.7';
      hint.style.transition = 'opacity 0.3s';
      
      pre.style.position = 'relative';
      pre.appendChild(hint);
      
      // 滚动时隐藏提示
      pre.addEventListener('scroll', function() {
        hint.style.opacity = '0';
        setTimeout(() => {
          hint.remove();
        }, 300);
      });
    }
  });
}

// 在 initCodeCopy 函数中添加以下内容
function initCodeCopy() {
  document.querySelectorAll('.highlight').forEach(block => {
    // 从 class 中提取语言名（如 "highlight c++" -> "c++"），填充到 data-language
    const lang = Array.from(block.classList)
      .find(c => c !== 'highlight' && c !== 'hljs')
      || '';
    if (lang) block.setAttribute('data-language', lang);

    // 创建复制按钮
    const btn = document.createElement('button');
    btn.className = 'copy-code-btn';
    btn.textContent = 'Copy';
    block.appendChild(btn);

    // 复制功能
    btn.addEventListener('click', () => {
      const code = block.querySelector('.code pre').innerText;
      navigator.clipboard.writeText(code).then(() => {
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy', 2000);
      }).catch(err => {
        console.error('Failed to copy:', err);
        btn.textContent = 'Error';
        setTimeout(() => btn.textContent = 'Copy', 2000);
      });
    });
  });
}


// 在initMobileNav函数中添加遮罩层处理
function initMobileNav() {
  console.log('Initializing mobile nav...');
  const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
  const mobileNav = document.querySelector('.mobile-nav');
  const mobileNavClose = document.querySelector('.mobile-nav-close');

  console.log('Elements found:', {
    mobileNavToggle: !!mobileNavToggle,
    mobileNav: !!mobileNav,
    mobileNavClose: !!mobileNavClose
  });

  // 创建遮罩层
  let overlay = document.querySelector('.mobile-nav-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'mobile-nav-overlay';
    document.body.appendChild(overlay);
    console.log('Created mobile nav overlay');
  }

  if (mobileNavToggle) {
    mobileNavToggle.addEventListener('click', function () {
      console.log('Mobile nav toggle clicked');
      mobileNav.classList.add('active');
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden'; // 防止背景滚动
    });
    console.log('Added click listener to mobile nav toggle');
  }

  if (mobileNavClose) {
    mobileNavClose.addEventListener('click', function () {
      console.log('Mobile nav close clicked');
      mobileNav.classList.remove('active');
      overlay.classList.remove('active');
      document.body.style.overflow = ''; // 恢复滚动
    });
    console.log('Added click listener to mobile nav close');
  }

  // 点击遮罩层关闭导航
  overlay.addEventListener('click', function () {
    console.log('Mobile nav overlay clicked');
    mobileNav.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = ''; // 恢复滚动
  });
  console.log('Added click listener to mobile nav overlay');

  // 添加触摸滑动关闭导航
  let touchStartX = 0;
  let touchEndX = 0;

  if (mobileNav) {
    mobileNav.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].screenX;
    }, false);

    mobileNav.addEventListener('touchend', function (e) {
      touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX < -50) { // 向右滑动
        console.log('Mobile nav swipe right detected');
        mobileNav.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = ''; // 恢复滚动
      }
    }, false);
    console.log('Added touch listeners to mobile nav');
  }
  
  console.log('Mobile nav initialization complete');
}

function initSearch() {
  const searchBtn = document.querySelector('.search-btn');
  const searchContainer = document.querySelector('.search-container');
  const searchClose = document.querySelector('.search-close');
  const searchInput = document.querySelector('.search-input');
  const searchResults = document.createElement('div');
  searchResults.className = 'search-results';

  if (!searchBtn || !searchContainer || !searchClose || !searchInput) return;

  // 添加搜索结果容器
  searchContainer.querySelector('.container').appendChild(searchResults);

  // 搜索功能
  function performSearch(query) {
    if (!query.trim()) {
      searchResults.innerHTML = '';
      return;
    }

    // 使用Hexo的搜索API
    if (window.searchJson) {
      const results = window.searchJson.filter(item => {
        return item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.content.toLowerCase().includes(query.toLowerCase());
      });

      displayResults(results, query);
    } else {
      // 如果没有预加载的搜索数据，使用fetch获取
      fetch('/search.xml')
        .then(response => response.text())
        .then(str => (new window.DOMParser()).parseFromString(str, "text/xml"))
        .then(data => {
          const items = data.querySelectorAll('entry');
          const results = Array.from(items).map(item => ({
            title: item.querySelector('title').textContent,
            url: item.querySelector('url').textContent,
            content: item.querySelector('content').textContent
          }));
          displayResults(results.filter(item =>
            item.title.toLowerCase().includes(query.toLowerCase()) ||
            item.content.toLowerCase().includes(query.toLowerCase())
          ), query);
        });
    }
  }

  // 高亮搜索词函数
  function highlightText(text, query) {
    if (!query.trim()) return text;
    
    const queryTerms = query.trim().toLowerCase().split(/\s+/);
    let highlightedText = text;
    
    queryTerms.forEach(term => {
      if (term.length < 2) return; // 忽略过短的词
      
      const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi');
      highlightedText = highlightedText.replace(regex, '<span class="highlight-text">$1</span>');
    });
    
    return highlightedText;
  }
  
  // 转义正则表达式特殊字符
  function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // 显示搜索结果
  function displayResults(results, query) {
    if (results.length === 0) {
      searchResults.innerHTML = '<div class="no-results">没有找到匹配的结果</div>';
      return;
    }

    searchResults.innerHTML = results.map(result => {
      // 提取匹配上下文
      let excerpt = result.content;
      const queryLower = query.toLowerCase();
      const contentLower = result.content.toLowerCase();
      const index = contentLower.indexOf(queryLower);
      
      if (index > -1) {
        // 从匹配位置前后各取一些文本
        const start = Math.max(0, index - 60);
        const end = Math.min(result.content.length, index + query.length + 60);
        excerpt = result.content.substring(start, end);
        
        // 如果不是从头开始，添加省略号
        if (start > 0) excerpt = '...' + excerpt;
        if (end < result.content.length) excerpt += '...';
      } else {
        // 如果没有直接匹配，取前150个字符
        excerpt = result.content.substring(0, 150) + '...';
      }
      
      // 高亮标题和摘要中的搜索词
      const highlightedTitle = highlightText(result.title, query);
      const highlightedExcerpt = highlightText(excerpt, query);
      
      return `
        <div class="search-result-item">
          <a href="${result.url}" class="search-result-title">${highlightedTitle}</a>
          <div class="search-result-excerpt">${highlightedExcerpt}</div>
        </div>
      `;
    }).join('');
  }

  // 输入防抖
  let searchTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      performSearch(e.target.value);
    }, 300);
  });

  // 原有交互逻辑保持不变
  searchBtn.addEventListener('click', () => {
    searchContainer.classList.add('active');
    searchInput.focus();
  });

  searchClose.addEventListener('click', () => {
    searchContainer.classList.remove('active');
    searchInput.value = '';
    searchResults.innerHTML = '';
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchContainer.classList.remove('active');
      searchInput.value = '';
      searchResults.innerHTML = '';
    }
  });
}

function handleImageErrors() {
  document.querySelectorAll('img').forEach(img => {
    // Add error handler for broken images
    img.addEventListener('error', function () {
      // Replace broken image with placeholder or hide it
      this.style.display = 'none';

      // Alternatively, you could set a placeholder image:
      // this.src = '/path/to/placeholder-image.png';
      // this.alt = 'Image failed to load';

      // Or show an error message
      const errorSpan = document.createElement('span');
      errorSpan.className = 'image-error';
      errorSpan.textContent = 'Image failed to load';
      this.parentNode.insertBefore(errorSpan, this.nextSibling);
    });
  });
}