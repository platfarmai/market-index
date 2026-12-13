# 双向接口加密与防重放隧道 (`svc-crypto`)

解决 Web H5、移动 App、小程序与高敏金融/AI 接口在公网传输时被抓包工具（Charles / Fiddler / 浏览器 Network）逆向窥探参数、篡改报文或重放攻击的安全插件。

## 核心能力

1. **零侵入全密文网关隧道（`POST /api/crypto/tunnel`）**
   - 无需改动现有 Go / Python / Rust / PHP 业务服务任何一行代码。
   - 客户端拉取 `GET /api/crypto/public/handshake` 的 P-256 公钥后，在本地生成临时密钥对派生一次性请求密钥与响应密钥，将真实请求路由（如 `/api/pay/orders`）、请求头与报文整体密封发送。
   - 隧道解密后走网关内部转发，原样保留 Kong JWT 鉴权、RBAC 角色校验与限流保护。
2. **双模协商（ECDH 前向安全 + PSK 预共享密钥）**
   - 浏览器/H5 端直接使用系统原生 `window.crypto.subtle`（0 KB 外部依赖）；
   - App / 服务端批处理支持配置通道专属 `PSK` 单次往返直连。
3. **平滑密钥轮换 + 防重放**
   - 一键轮换主密钥时，旧密钥自动进入 `retiring` 宽限期，在途客户端零感知切换；
   - 强制校验时间戳偏移与全局唯一 `Nonce`，重放请求直接返回 `409 Conflict`。
