<div align="center">

# PlatFarm Plugin Marketplace (`market-index`)

**GitOps-Driven Official Plugin Registry & Zero-Backend Static Marketplace Portal for [PlatFarm](https://github.com/platfarmai/platfarm)**

[![Portal & CI](https://github.com/platfarmai/market-index/actions/workflows/pages.yml/badge.svg)](https://github.com/platfarmai/market-index/actions/workflows/pages.yml)
[![Marketplace Portal](https://img.shields.io/badge/Portal-platfarmai.github.io%2Fmarket--index-0284C7)](https://platfarmai.github.io/market-index/)

**🌐 在线插件市场门户：[https://platfarmai.github.io/market-index/](https://platfarmai.github.io/market-index/)**

</div>

---

## 1. 架构设计：为什么采用「GitHub 唯一事实源 + 纯静态商城站」？

本仓库同时承担**人类浏览选型门户**与**`pctl` 机器可读索引源**双重职责，无需维护任何中心化动态后端或数据库：

1. **供应链可审计**：所有插件版本、权限声明（`calls` / `egress` / `roles` / `open_api`）与 OCI 镜像 `sha256` 摘要均通过 Git PR 审查入库，CI 自动执行契约与权限合法性门禁。
2. **双源 CDN 国内高可用**：每次合并至 `main`，GitHub Actions 自动构建 Vue 3 静态门户并原样托管 `/catalog.yaml` 与 `/plugins/<id>/index.yaml`；`pctl` 默认优先读取静态 CDN 主源，异常时自动降级回退至 `raw.githubusercontent.com`。
3. **随处可托管（Cloudflare Pages / 企业内网 Nginx 零配置兼容）**：前端构建采用相对路径（`base: "./"`），任何静态托管服务执行 `npm install && npm run build` 发布 `dist/` 目录即可同时成为可视化商城与私有插件源。

---

## 2. 目录结构

```text
catalog.yaml                 # 全局插件目录（供 pctl market search 与门户首页读取）
plugins/
  svc-pay/                   # 多渠道收付中心（Stripe / PayPal / 微信 / 支付宝 / 易支付 / 沙箱）
    index.yaml               # 版本列表、镜像引用、sha256 摘要与完整 manifest
    README.md                # 门户详情页渲染的功能说明文档
  svc-cms/                   # 成员制内容管理系统
  svc-gitpulse/              # 研发效能与提交分析插件
  svc-vision/                # ONVIF/RTSP 智能视频监控中心
  svc-ads/                   # 多站点增长归因与遥测投放插件
  svc-plugin-echo/           # 最小沙箱第三方插件参考模板
scripts/
  build-market.mjs           # YAML 清单合规校验器 + GHCR sha256 自动同步器 + 静态产物打包脚本
web/                         # 纯静态插件商城前端（Vite + Vue 3，零外部字体/CDN 阻塞）
```

---

## 3. 用户如何使用？

```bash
# 搜索官方市场全部插件
pctl market search

# 查看插件权限审计单与版本详情
pctl market info svc-pay

# 一键热安装（自动创建独立库 pf_*、挂载隔离网络、通过契约测试后网关零停机生效）
pctl market install svc-pay

# 企业内网多源联邦配置（在 PlatFarm .env 中配置私有源优先 + 官方市场兜底）
# PF_MARKET_REGISTRIES=https://market.internal.corp,https://platfarmai.github.io/market-index
```

---

## 4. 开发者如何上架新插件？（3 步 PR 流程）

1. 在你的插件仓库构建自包含 OCI 镜像（`Dockerfile` 内含 `COPY plugin.yaml /.platfarm/plugin.yaml`）并推送至公开镜像仓库（如 `ghcr.io`）。
2. 在本仓库新增 `plugins/<svc-id>/index.yaml` 与 `plugins/<svc-id>/README.md`，并在 `catalog.yaml` 追加条目。
3. 本地运行 `npm run validate && npm run build` 自检通过后提交 Pull Request，合并后自动上线静态商城。
