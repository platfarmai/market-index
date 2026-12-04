<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import marketData from "./generated/market-data.json";
import { renderMarkdown } from "./markdown.js";

const searchQuery = ref("");
const activeCategory = ref("全部");
const activeTier = ref("all");
const selectedPlugin = ref(null);
const activeTab = ref("install");
const searchInputRef = ref(null);
const toastMsg = ref("");
let toastTimer = null;

const plugins = marketData.plugins || [];

const categories = computed(() => {
  const counts = { 全部: plugins.length };
  for (const p of plugins) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  return Object.entries(counts).map(([name, count]) => ({ name, count }));
});

const filteredPlugins = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return plugins.filter((p) => {
    if (activeCategory.value !== "全部" && p.category !== activeCategory.value) {
      return false;
    }
    if (activeTier.value !== "all" && p.permissionTier !== activeTier.value) {
      return false;
    }
    if (!q) return true;
    const hay = [
      p.id,
      p.title,
      p.desc,
      p.category,
      p.mountPath,
      ...(p.tags || []),
      ...(p.highlights || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
});

function tierLabel(tier) {
  if (tier === "green") return "🟢 零特权沙箱";
  if (tier === "yellow") return "🟡 仅需用户身份";
  return "🟠 跨服务 / 受控出网";
}

function tierClass(tier) {
  if (tier === "green") return "tier-badge tier-green";
  if (tier === "yellow") return "tier-badge tier-yellow";
  return "tier-badge tier-orange";
}

function showToast(msg) {
  toastMsg.value = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMsg.value = "";
  }, 2200);
}

async function copyText(text, label = "命令") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`✅ 已复制${label}：${text}`);
  } catch {
    showToast(`请手动复制：${text}`);
  }
}

function openPlugin(plugin, tab = "install") {
  selectedPlugin.value = plugin;
  activeTab.value = tab;
  window.history.replaceState(null, "", `#plugin=${encodeURIComponent(plugin.id)}`);
}

function closePlugin() {
  selectedPlugin.value = null;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

function syncFromHash() {
  const m = /plugin=([a-z0-9-]+)/i.exec(window.location.hash || "");
  if (m) {
    const found = plugins.find((p) => p.id === m[1]);
    if (found) {
      selectedPlugin.value = found;
    }
  }
}

function onKeydown(e) {
  if (e.key === "/" && document.activeElement !== searchInputRef.value && !selectedPlugin.value) {
    e.preventDefault();
    searchInputRef.value?.focus();
  } else if (e.key === "Escape" && selectedPlugin.value) {
    closePlugin();
  }
}

function scrollToGuide() {
  document.getElementById("publish-and-mirror")?.scrollIntoView({ behavior: "smooth" });
}

onMounted(() => {
  syncFromHash();
  window.addEventListener("hashchange", syncFromHash);
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  window.removeEventListener("hashchange", syncFromHash);
  window.removeEventListener("keydown", onKeydown);
});

const selectedReadmeHtml = computed(() =>
  selectedPlugin.value ? renderMarkdown(selectedPlugin.value.readme) : ""
);
</script>

<template>
  <div>
    <!-- Topbar -->
    <header class="topbar">
      <div class="container topbar-inner">
        <a href="./" class="brand">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#0ea5e9" fill-opacity="0.18" />
            <path
              d="M9 9.5h8.5a5 5 0 0 1 0 10H13v4.5H9V9.5zm4 3.5v3h4.5a1.5 1.5 0 0 0 0-3H13z"
              fill="#38bdf8"
            />
            <circle cx="22.5" cy="21.5" r="2.6" fill="#34d399" />
          </svg>
          <span>PlatFarm</span>
          <span class="brand-badge">Plugin Marketplace</span>
        </a>

        <nav class="nav-links">
          <button class="nav-btn" @click="scrollToGuide">国内加速与私有源</button>
          <a
            class="nav-btn"
            href="./catalog.yaml"
            target="_blank"
            rel="noopener"
            title="pctl 机器可读 YAML 索引"
          >
            catalog.yaml
          </a>
          <a
            class="nav-btn"
            href="https://github.com/platfarmai/platfarm"
            target="_blank"
            rel="noopener"
          >
            PlatFarm 底座
          </a>
          <a
            class="nav-btn nav-btn-primary"
            href="https://github.com/platfarmai/market-index"
            target="_blank"
            rel="noopener"
          >
            + 提交插件 PR
          </a>
        </nav>
      </div>
    </header>

    <!-- Hero -->
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="hero-eyebrow">
            <span>⚡ GitOps 驱动 · 零停机热插拔 · 供应链可验证</span>
          </div>
          <h1>按需拼装业务插件，让通用底座始终纯净如初</h1>
          <p>
            无论是多渠道全球收付中心（Stripe / PayPal / 微信 / 支付宝）、成员制 CMS、研发效能分析还是
            ONVIF 视频监控，均支持一键热挂载至独立数据库与隔离网络沙箱。
          </p>
          <div class="hero-stats">
            <span class="hero-stat">
              <strong>{{ plugins.length }}</strong> 款官方验证插件
            </span>
            <span class="hero-stat"><strong>0 秒</strong> 网关停机热生效</span>
            <span class="hero-stat"><strong>3 级</strong> 透明权限风险标识</span>
            <span class="hero-stat"><strong>CDN + Git</strong> 双源自动容灾</span>
          </div>
        </div>

        <div class="hero-terminal">
          <div class="term-head">
            <div class="term-dots">
              <span></span><span></span><span></span>
            </div>
            <span class="mono">Quick Install CLI</span>
          </div>

          <div class="term-line mono">
            <span><span class="term-prompt">$</span>pctl market search</span>
            <button class="copy-mini" @click="copyText('pctl market search')">复制</button>
          </div>
          <div class="term-line mono">
            <span><span class="term-prompt">$</span>pctl market install svc-pay</span>
            <button class="copy-mini" @click="copyText('pctl market install svc-pay')">
              复制
            </button>
          </div>
          <div class="term-line mono">
            <span><span class="term-prompt">$</span>pctl install ghcr.io/platfarmai/svc-pay:0.1.0</span>
            <button
              class="copy-mini"
              @click="copyText('pctl install ghcr.io/platfarmai/svc-pay:0.1.0')"
            >
              复制
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Search & Filters -->
    <main class="container">
      <div class="toolbar-wrap">
        <div class="search-row">
          <div class="search-box">
            <svg
              class="search-icon"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref="searchInputRef"
              v-model="searchQuery"
              type="search"
              placeholder="搜索插件名称、ID、渠道或能力（如 stripe、paypal、cms、onvif、日报）..."
            />
            <span class="search-kbd mono">/</span>
          </div>

          <div class="tier-filters">
            <button
              class="chip"
              :class="{ active: activeTier === 'all' }"
              @click="activeTier = 'all'"
            >
              全部权限等级
            </button>
            <button
              class="chip"
              :class="{ active: activeTier === 'yellow' }"
              @click="activeTier = activeTier === 'yellow' ? 'all' : 'yellow'"
            >
              🟡 仅需身份
            </button>
            <button
              class="chip"
              :class="{ active: activeTier === 'orange' }"
              @click="activeTier = activeTier === 'orange' ? 'all' : 'orange'"
            >
              🟠 跨服务 / 受控出网
            </button>
          </div>
        </div>

        <div class="cat-tabs">
          <button
            v-for="cat in categories"
            :key="cat.name"
            class="chip"
            :class="{ active: activeCategory === cat.name }"
            @click="activeCategory = cat.name"
          >
            <span>{{ cat.name }}</span>
            <span class="chip-count">{{ cat.count }}</span>
          </button>
        </div>
      </div>

      <!-- Cards Grid -->
      <div v-if="filteredPlugins.length > 0" class="grid">
        <article
          v-for="p in filteredPlugins"
          :key="p.id"
          class="card"
          @click="openPlugin(p, 'install')"
        >
          <div>
            <div class="card-head">
              <div class="card-title-group">
                <div class="icon-box" aria-hidden="true">
                  <!-- Category / Plugin SVG Icon -->
                  <svg
                    v-if="p.icon === 'credit-card'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                  <svg
                    v-else-if="p.icon === 'shield'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  <svg
                    v-else-if="p.icon === 'file-text'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  <svg
                    v-else-if="p.icon === 'git-branch'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <line x1="6" y1="3" x2="6" y2="15" />
                    <circle cx="18" cy="6" r="3" />
                    <circle cx="6" cy="18" r="3" />
                    <path d="M18 9a9 9 0 0 1-9 9" />
                  </svg>
                  <svg
                    v-else-if="p.icon === 'video'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <polygon points="23 7 16 12 23 17 23 7" />
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                  </svg>
                  <svg
                    v-else-if="p.icon === 'bar-chart'"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <line x1="12" y1="20" x2="12" y2="10" />
                    <line x1="18" y1="20" x2="18" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="16" />
                  </svg>
                  <svg
                    v-else
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <polyline points="4 17 10 11 4 5" />
                    <line x1="12" y1="19" x2="20" y2="19" />
                  </svg>
                </div>

                <div>
                  <h2 class="card-title">{{ p.title }}</h2>
                  <div class="card-sub">
                    <span class="id-pill mono">{{ p.id }}</span>
                    <span class="ver-pill mono">v{{ p.latestVersion }}</span>
                    <span class="id-pill mono">{{ p.mountPath }}</span>
                  </div>
                </div>
              </div>

              <span :class="tierClass(p.permissionTier)">
                {{ tierLabel(p.permissionTier) }}
              </span>
            </div>

            <p class="card-desc">{{ p.desc }}</p>

            <div class="meta-pills">
              <span v-if="p.hasAdminUI" class="meta-pill meta-pill-feature">
                ✨ 内嵌管理台 ({{ p.adminUITitle || "Console" }})
              </span>
              <span v-if="p.openAPICount > 0" class="meta-pill meta-pill-feature">
                🔌 {{ p.openAPICount }} 个 OpenAPI
              </span>
              <span v-for="tag in (p.tags || []).slice(0, 4)" :key="tag" class="meta-pill mono">
                #{{ tag }}
              </span>
            </div>
          </div>

          <div class="card-foot" @click.stop>
            <code
              class="cmd-inline"
              title="点击复制安装命令"
              @click="copyText(`pctl market install ${p.id}`)"
            >
              $ pctl market install {{ p.id }}
            </code>
            <button class="detail-link" @click="openPlugin(p, 'install')">
              安装与权限详情 →
            </button>
          </div>
        </article>
      </div>

      <div v-else class="empty-state">
        <p style="font-size: 15px; margin: 0 0 8px">未找到匹配当前筛选条件的插件</p>
        <button
          class="chip"
          @click="
            searchQuery = '';
            activeCategory = '全部';
            activeTier = 'all';
          "
        >
          重置筛选条件
        </button>
      </div>
    </main>

    <!-- Developer Publish & Mirror Guide -->
    <section id="publish-and-mirror" class="guide-section">
      <div class="container guide-grid">
        <div class="guide-box">
          <h3>🌏 国内裸机加速 & 企业私有插件源联邦</h3>
          <p>
            本静态商城构建时同步托管了原始
            <code>catalog.yaml</code> 与 <code>plugins/*/index.yaml</code>。新版
            <code>pctl</code> 默认优先走本静态站 CDN，异常时自动回退至 GitHub
            Raw，国内云主机无需开启代理即可秒刷后台「插件市场」。
          </p>
          <p style="margin-bottom: 6px">如需挂载企业内网私有市场或自建 CDN 镜像，只需在底座 <code>.env</code> 配置：</p>
          <pre class="code-box mono"># 多源联邦聚合（企业内网私有源优先 + 官方公共市场兜底）
PF_MARKET_REGISTRIES=https://market.internal.corp,https://platfarmai.github.io/market-index</pre>
        </div>

        <div class="guide-box">
          <h3>🚀 3 步发布你的插件到官方市场</h3>
          <p>
            PlatFarm 插件市场基于纯 GitOps 供应链治理，无需注册任何第三方中心化账号，PR
            合并即全球上架：
          </p>
          <pre class="code-box mono"># 1. 生成标准骨架并在 Dockerfile 内嵌 /.platfarm/plugin.yaml
pctl new svc-my-plugin --lang go

# 2. 推送多架构镜像并获取不可篡改 sha256 摘要
docker buildx imagetools inspect ghcr.io/your-org/svc-my-plugin:0.1.0

# 3. 向 platfarmai/market-index 提交 plugins/svc-my-plugin/index.yaml PR</pre>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="container footer-inner">
        <span>
          <strong>PlatFarm Marketplace</strong> · GitOps 零后端静态插件中心 · 构建于
          {{ marketData.generatedAt.slice(0, 10) }}
        </span>
        <div style="display: flex; gap: 16px">
          <a href="./market-data.json" target="_blank" rel="noopener">JSON Feed</a>
          <a href="./catalog.yaml" target="_blank" rel="noopener">YAML Index</a>
          <a href="https://github.com/platfarmai/demos" target="_blank" rel="noopener">
            Demos 孵化器
          </a>
          <a href="https://github.com/platfarmai/market-index" target="_blank" rel="noopener">
            GitHub 源码
          </a>
        </div>
      </div>
    </footer>

    <!-- Plugin Detail Slide-over Drawer -->
    <div v-if="selectedPlugin" class="backdrop" @click.self="closePlugin">
      <aside class="drawer" role="dialog" aria-modal="true">
        <div class="drawer-head">
          <div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
              <h2 style="margin: 0; font-size: 21px">{{ selectedPlugin.title }}</h2>
              <span :class="tierClass(selectedPlugin.permissionTier)">
                {{ tierLabel(selectedPlugin.permissionTier) }}
              </span>
            </div>
            <div class="card-sub" style="margin-top: 6px">
              <span class="id-pill mono">{{ selectedPlugin.id }}</span>
              <span class="ver-pill mono">v{{ selectedPlugin.latestVersion }}</span>
              <span class="id-pill mono">挂载路径 {{ selectedPlugin.mountPath }}</span>
              <span class="id-pill">{{ selectedPlugin.license }}</span>
              <a
                v-if="selectedPlugin.repo"
                :href="selectedPlugin.repo"
                target="_blank"
                rel="noopener"
                style="font-size: 12.5px; color: var(--brand); text-decoration: none"
              >
                源码仓库 ↗
              </a>
            </div>
          </div>
          <button class="close-btn" title="关闭 (Esc)" @click="closePlugin">×</button>
        </div>

        <div class="drawer-tabs">
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'install' }"
            @click="activeTab = 'install'"
          >
            ⚡ 一键安装 (3 种方式)
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'docs' }"
            @click="activeTab = 'docs'"
          >
            📖 功能亮点与文档
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'security' }"
            @click="activeTab = 'security'"
          >
            🛡️ 权限与安全审计单
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'manifest' }"
            @click="activeTab = 'manifest'"
          >
            📄 版本与 plugin.yaml
          </button>
        </div>

        <div class="drawer-body">
          <!-- Tab 1: Install -->
          <div v-if="activeTab === 'install'">
            <div class="install-step">
              <div class="install-step-head">
                <h4>方式一：PlatFarm 后台可视化一键安装（推荐已部署实例）</h4>
              </div>
              <p style="margin: 0; font-size: 13.5px; color: var(--text-secondary)">
                登录你的 PlatFarm 管理后台
                <code>Console → 插件市场</code>，搜索
                <code>{{ selectedPlugin.id }}</code> 点击<strong>「安装」</strong>，系统将自动创建独立数据库
                <code v-if="selectedPlugin.manifest.data?.database">
                  {{ selectedPlugin.manifest.data.database }}
                </code>
                、运行容器内三件套契约测试，并在网关零停机热开放
                <code>{{ selectedPlugin.mountPath }}</code> 路由。
              </p>
            </div>

            <div class="install-step">
              <div class="install-step-head">
                <h4>方式二：pctl 市场命令一键热挂载（自动校验镜像摘要）</h4>
                <button
                  class="copy-btn"
                  @click="copyText(`pctl market install ${selectedPlugin.id}`)"
                >
                  复制命令
                </button>
              </div>
              <pre class="code-box mono">./tools/pctl/pctl market install {{ selectedPlugin.id }}</pre>
            </div>

            <div class="install-step">
              <div class="install-step-head">
                <h4>方式三：OCI 自包含镜像直装 / 源码本地构建（内网离线与二次开发）</h4>
                <button
                  class="copy-btn"
                  @click="
                    copyText(
                      `pctl install ${selectedPlugin.image}:${selectedPlugin.latestVersion}`
                    )
                  "
                >
                  复制镜像直装
                </button>
              </div>
              <pre class="code-box mono"># A. 单镜像自包含直装（镜像已内嵌 /.platfarm/plugin.yaml）
./tools/pctl/pctl install {{ selectedPlugin.image }}:{{ selectedPlugin.latestVersion }}

# B. 克隆源码本地编译安装（适合二次开发定制）
{{ selectedPlugin.gitInstall || `pctl market info ${selectedPlugin.id}` }}</pre>
            </div>

            <div v-if="selectedPlugin.highlights?.length" style="margin-top: 20px">
              <h3 class="md-h3">核心特性一览</h3>
              <ul class="md-ul">
                <li v-for="(hl, idx) in selectedPlugin.highlights" :key="idx">{{ hl }}</li>
              </ul>
            </div>
          </div>

          <!-- Tab 2: Docs -->
          <div v-else-if="activeTab === 'docs'">
            <div v-if="selectedReadmeHtml" v-html="selectedReadmeHtml"></div>
            <p v-else class="md-p">{{ selectedPlugin.desc }}</p>

            <div v-if="selectedPlugin.manifest.runtime?.env?.length" style="margin-top: 20px">
              <h3 class="md-h3">支持注入的环境变量（<code>.env.plugins/{{ selectedPlugin.id }}.env</code>）</h3>
              <div class="meta-pills">
                <span
                  v-for="ev in selectedPlugin.manifest.runtime.env"
                  :key="ev"
                  class="meta-pill mono"
                >
                  {{ ev }}
                </span>
              </div>
            </div>
          </div>

          <!-- Tab 3: Security & Permissions -->
          <div v-else-if="activeTab === 'security'">
            <div class="perm-grid">
              <div class="perm-card">
                <div class="perm-card-label">数据库隔离层</div>
                <div class="perm-card-val mono">
                  {{
                    selectedPlugin.manifest.data?.database
                      ? `${selectedPlugin.manifest.data.database} (独立库+独立角色)`
                      : "无状态（不申请数据库）"
                  }}
                </div>
              </div>
              <div class="perm-card">
                <div class="perm-card-label">容器网络沙箱</div>
                <div class="perm-card-val mono">
                  net-plugin-{{ selectedPlugin.id.replace(/^svc-plugin-/, "") }}
                </div>
              </div>
              <div class="perm-card">
                <div class="perm-card-label">网关认证与限流</div>
                <div class="perm-card-val">
                  {{ selectedPlugin.manifest.auth?.required ? "强制 JWT 验签" : "公开路由" }} ·
                  {{ selectedPlugin.manifest.limits?.rate_per_minute || 120 }} req/min
                </div>
              </div>
              <div class="perm-card">
                <div class="perm-card-label">启动契约门禁</div>
                <div class="perm-card-val mono">
                  {{ selectedPlugin.manifest.test?.command || "标准 /healthz 探活" }}
                </div>
              </div>
            </div>

            <h3 class="md-h3">跨服务调用权限（<code>permissions.calls</code>）</h3>
            <div
              v-if="selectedPlugin.manifest.permissions?.calls?.length"
              class="meta-pills"
              style="margin-bottom: 18px"
            >
              <span
                v-for="c in selectedPlugin.manifest.permissions.calls"
                :key="c"
                class="meta-pill meta-pill-feature mono"
              >
                {{ c }}
              </span>
            </div>
            <p v-else class="md-p">✅ 零内部服务调用（不触碰其它微服务数据）。</p>

            <h3 class="md-h3">公网出站域名白名单（<code>permissions.egress</code>）</h3>
            <div
              v-if="selectedPlugin.manifest.permissions?.egress?.length"
              class="meta-pills"
              style="margin-bottom: 18px"
            >
              <span
                v-for="eg in selectedPlugin.manifest.permissions.egress"
                :key="eg"
                class="meta-pill mono"
              >
                🌐 {{ eg }}
              </span>
            </div>
            <p v-else class="md-p">
              ✅ 完全内网沙箱运行（Squid 出站网关拦截一切未声明外部域名请求）。
            </p>

            <div v-if="selectedPlugin.manifest.roles?.vocabulary?.length">
              <h3 class="md-h3">业务内建角色词汇表（<code>roles.vocabulary</code>）</h3>
              <div class="md-table-wrap">
                <table class="md-table">
                  <thead>
                    <tr>
                      <th>角色名</th>
                      <th>权限语义说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="r in selectedPlugin.manifest.roles.vocabulary" :key="r.name">
                      <td class="mono">{{ r.name }}</td>
                      <td>{{ r.desc }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div v-if="selectedPlugin.manifest.open_api?.length">
              <h3 class="md-h3">开放平台路由映射（<code>open_api</code>）</h3>
              <div class="md-table-wrap">
                <table class="md-table">
                  <thead>
                    <tr>
                      <th>路由</th>
                      <th>所需 Scope</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="oa in selectedPlugin.manifest.open_api" :key="oa.route">
                      <td class="mono">{{ oa.route }}</td>
                      <td class="mono">{{ oa.scope }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Tab 4: Versions & Raw Manifest -->
          <div v-else-if="activeTab === 'manifest'">
            <h3 class="md-h3">已发布版本记录</h3>
            <div class="md-table-wrap">
              <table class="md-table">
                <thead>
                  <tr>
                    <th>版本</th>
                    <th>发布日期</th>
                    <th>OCI 镜像与摘要</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="v in selectedPlugin.versions" :key="v.version">
                    <td class="mono">v{{ v.version }}</td>
                    <td>{{ v.published }}</td>
                    <td class="mono" style="font-size: 12px">
                      {{
                        v.digest === "auto"
                          ? `${v.image}:${v.version} (安装时自动锁定 sha256)`
                          : `${v.image}@${v.digest.slice(0, 23)}...`
                      }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div
              style="
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-top: 18px;
              "
            >
              <h3 class="md-h3" style="margin: 0">原始清单（<code>plugin.yaml</code>）</h3>
              <button
                class="copy-btn"
                @click="copyText(selectedPlugin.manifestYAML, 'plugin.yaml')"
              >
                复制 YAML
              </button>
            </div>
            <pre class="code-box mono">{{ selectedPlugin.manifestYAML }}</pre>
          </div>
        </div>
      </aside>
    </div>

    <div v-if="toastMsg" class="toast">{{ toastMsg }}</div>
  </div>
</template>
