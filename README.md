# 阀门 QA 职场英语 AI 学习平台

个人自用外语学习/练习网站，DeepSeek 驱动，支持 PC / 手机 / 平板浏览器。

## 功能
- 💬 **AI 情景对话陪练**：审核员 / 客户投诉 / 供应商 / 国际会议 / 自由聊天，流式回复 + 每轮纠错反馈
- ✍️ **AI 写作批改**：邮件 / 8D / NCR 粘贴即改，润色 + 讲解 + 术语标注
- 🃏 **智能词汇卡**：内置 40+ 阀门 QA 术语，翻面卡 + 发音 + 间隔重复（SRS）
- 🎧 **听力口语**：多语速听写对照 + Web Speech 跟读 AI 评分

## 快速开始
```bash
npm install
# 复制 .env.example 为 .env，填入你的 DeepSeek Key
npm start
# 打开 http://localhost:3000
```

## 接入真实 DeepSeek
1. 复制 `.env.example` → `.env`
2. 填入 `DEEPSEEK_API_KEY=sk-你的key`（申请：https://platform.deepseek.com）
3. 重启服务。页面右上角角标变绿即接入成功。

> 未配置 Key 时自动进入「演示模式」，界面和流程照常可用。

## 手机/平板访问
确保手机与电脑在同一 Wi-Fi，浏览器访问 `http://<电脑局域网IP>:3000`（如 http://192.168.x.x:3000）。
防火墙需放行 3000 端口。

## 技术栈
Express + OpenAI SDK（DeepSeek 兼容）后端 · 原生 JS + Tailwind 前端 · localStorage 学习记录
