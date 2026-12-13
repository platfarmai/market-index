# 成员制内容管理 (`svc-cms`)

PlatFarm 官方毕业独立应用包（`platfarmai/platfarm-cms`），用于官网资讯、帮助中心、公告中心与多作者内容协作管理。

## 角色与权限矩阵

| 角色 | 创建草稿 | 编辑他人内容 | 审核发布 / 归档 | 邀请与管理成员 |
| :--- | :---: | :---: | :---: | :---: |
| **`author`** | ✅ | — | — | — |
| **`editor`** | ✅ | ✅ | ✅ | — |
| **`admin`** | ✅ | ✅ | ✅ | ✅ |

## 主要接口

- `GET /api/cms/public/contents` — 免认证获取全部已发布文章列表（供官网前端/SSR 直接拉取）
- `GET /api/cms/public/contents/:id` — 免认证获取单篇已发布正文
- `POST /api/cms/contents` — 新建草稿
- `POST /api/cms/contents/:id/:action` — 执行状态流转（`submit` / `publish` / `archive`）
- `GET /api/cms/console` — 嵌入式可视化编审后台
