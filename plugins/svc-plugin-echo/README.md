# 最小沙箱插件样板 (`svc-plugin-echo`)

用于验证 PlatFarm 第三方插件热插拔全链路（镜像预检 → 隔离网络挂载 → 容器内契约测试 → Kong 内存原子热重载）以及作为开发者编写自定义插件的最小参考。

## 如何基于模板创建你自己的插件？

```bash
# 在 PlatFarm 目录下生成 Go / Rust / Python / PHP 插件骨架
./tools/pctl/pctl new svc-my-app --lang go

# 在 Dockerfile 中加入自包含清单声明，即可脱离源码仓单镜像自由分发：
# COPY plugin.yaml /.platfarm/plugin.yaml
```
