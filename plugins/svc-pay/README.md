# 多渠道收付中心 (`svc-pay`)

剥离传统支付中台沉重的代理商返佣、特约子商户进件与复杂分账包袱，专注于 **收款（Collect）、原路退款（Refund）、打款转账（Transfer/Payout）、主动查单汇总（Query/Sync）** 四大高频核心原语。

## 支持渠道矩阵

| 渠道 (`ifCode`) | 收款方式 | 原路退款 | 打款转账 | 异步回调安全 |
| :--- | :--- | :--- | :--- | :--- |
| **`stripe`** | Checkout Sessions 多币种收银页 | 支持全额/多次部分退 | Stripe Connect Transfers / Payouts | `Stripe-Signature` HMAC-SHA256 + 300s 防重放 |
| **`paypal`** | Orders v2 + 授权后自动 Capture | Captures Refund | Payouts v1 邮箱/PayPal ID 打款 | 上游 Orders v2 二次核验 |
| **`wxpay`** | 微信支付直连 v3 (`native` / `h5` / `jsapi`) | 国内原路退款 v3 | 商家转账到零钱 v3 | `AEAD_AES_256_GCM` 解密 + 平台公钥验签 |
| **`alipay`** | 当面付扫码 / 电脑网站 / 手机网站直连 | `alipay.trade.refund` | `alipay.fund.trans.uni.transfer` | 支付宝公钥 RSA2 验签 |
| **`epay`** | 彩虹易支付通用协议透传 | — | — | MD5 参数字典序签名核验 |
| **`sandbox`** | 内置托管模拟收银页 (`/api/pay/checkout/:orderNo`) | 即时模拟成功 | 即时模拟成功 | 零外部配置开发联调 |

## 核心 API 速览

- `POST /api/pay/orders`（OpenAPI：`POST /api/pay/v1/orders`）— 幂等创建收款单并返回收银链接或二维码内容
- `POST /api/pay/orders/:orderNo/sync` — 主动拉取上游渠道真实状态修复掉单
- `POST /api/pay/refunds`（OpenAPI：`POST /api/pay/v1/refunds`）— 行锁防超退两阶段原路退款
- `POST /api/pay/transfers`（OpenAPI：`POST /api/pay/v1/transfers`）— 幂等发起单笔打款转账
- `GET /api/pay/summary` — 按币种统计净收款、已退金额与转账总额

## 底座联动能力

- **钱包自动入账**：下单时在 `metadata` 传入 `{"billing_topup_subject":"tenant-1"}`，回调成功自动调用 `svc-billing` 增加对应账户余额。
- **合规审计**：渠道密钥变更、退款与打款操作自动异步上报 `svc-audit`。
