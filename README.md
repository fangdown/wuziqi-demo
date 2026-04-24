# flow-demo · 五子棋

基于 **Vite + TypeScript** 的网页五子棋（15 路），支持双人对弈与人机对弈。界面遵循仓库根目录 **[DESIGN.md](./DESIGN.md)** 中的 Linear 风格设计系统（配色、字体、间距、组件与深浅色）。

## 功能

| 能力 | 说明 |
|------|------|
| 规则 | 黑先，轮流落子；横、竖、斜四向连成 **≥5** 子胜；满盘未分胜负为和棋。 |
| 双人对弈 | 同一设备上两人轮流点击交叉点落子。 |
| 人机对弈 | 可选我执黑 / 我执白；电脑在约 160ms 后落子（启发式选点 + 必防必赢）。 |
| 终局提示 | 分出胜负或和棋时，底部 **Toast**（`role="alert"`）提示，数秒后自动消失；开新局会清除。 |
| 棋盘 | **木纹 / 竹黄** 盘面与网格；最后一手 **绿色** 高亮环。 |
| 布局 | 视口内 **完整显示棋盘**（容器查询 `cqw/cqh` 计算格宽）；上方标题、模式与状态区保持合理留白。 |

## 快速开始

```bash
npm install
npm run dev
```

浏览器打开终端中输出的本地地址即可。

```bash
npm run build   # 类型检查 + 生产构建，输出 dist/
npm run preview # 本地预览构建结果
```

## GitHub Pages 部署

1. 在 GitHub 上创建仓库（例如 `wuziqi-demo`），推送本仓库 `main` 或 `master` 分支。  
2. 打开仓库 **Settings → Pages**，**Build and deployment** 的 **Source** 选择 **GitHub Actions**。  
3. 推送或手动运行工作流 **Deploy to GitHub Pages**；构建成功后站点地址为：  
   `https://<用户名>.github.io/<仓库名>/`（与 `vite.config.ts` 中的 `base` 一致）。

## 项目结构

```
flow-demo/
├── DESIGN.md          # 设计系统规范（实现须对齐）
├── index.html         # 入口 HTML，Inter 可变字体
├── package.json
├── src/
│   ├── main.ts        # 渲染、事件、Toast、人机调度
│   ├── game.ts        # 棋盘状态、落子、胜负与和棋判定
│   ├── ai.ts          # 电脑选点（候选剪枝 + 攻防评分）
│   └── style.css      # 全局样式与设计令牌
└── public/
```

## 设计与无障碍

- **字体**：Inter Variable（`font-feature-settings: "cv01", "ss03"`），字重以 400 / 510 / 590 为主。  
- **颜色**：深色优先画布与面板；品牌靛蓝 `#5e6ad2` 用于主按钮与 Toast 强调条；浅色跟随系统 `prefers-color-scheme: light`。  
- **棋盘**：游戏区域使用暖色木纹令牌，与 DESIGN 中「深色界面 + 局部暖色内容」并存。  
- **无障碍**：棋盘 `role="grid"` / `gridcell`，状态 `aria-live`，终局 Toast `aria-live="assertive"`。

## 后续可扩展（未实现）

- 禁手、悔棋、计时。  
- 更强 AI（搜索深度 / 威胁空间）。  
- 在线对战（WebSocket + 服务端）。

修改 UI 时请先对照 **DESIGN.md**，再改 `src/style.css` 与结构类名，避免与设计令牌脱节。
