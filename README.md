# 待办事项应用

基于 `React + TypeScript + Vite` 的 Todo 应用，支持任务添加、编辑、删除撤销、过滤、清除已完成、本地持久化、主题切换和基础单元测试。

## 启动与构建

```bash
npm install
npm run dev
```

```bash
npm run test
npm run lint
npm run build
```

## 功能说明

- 添加任务（支持 Enter 快捷添加）
- 双击任务文本进行编辑（Enter 保存，Escape 取消）
- 删除任务后 5 秒内可撤销
- 任务筛选：全部 / 进行中 / 已完成
- 清除所有已完成任务
- localStorage 持久化 + 多标签页同步
- 亮色 / 暗色 / 水豚噜噜主题

## 目录结构

```text
src/
├── components/      # UI 组件
├── constants/       # 常量
├── hooks/           # 业务逻辑与 reducer
├── services/        # localStorage 封装
├── test/            # 测试初始化
└── types/           # 类型定义
```
