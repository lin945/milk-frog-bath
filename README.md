# 奶蛙爱洗澡 · Milk Frog Bath

一个第一人称 3D 浏览器小游戏。用小水枪给黄色奶蛙冲掉身上的泥点。奶蛙是原创程序化网格，不是平面贴图角色；黄色梨形身材、奶油肚皮、绿眼圈、深色小手脚、眨眼和湿润材质均随 3D 场景渲染。角色外形参考[奶蛙设计页](https://milkyfrog.com/design)及[奶蛙博物馆三视图](https://works.cohub.live/w/157e937b-95da-4c17-add4-f916e37c3574/milk-frog-museum/1980bbadcb26/content/index.html)，模型为本站制作，非官方作品，不包含参考图素材。

## 操作

| 设备 | 移动 | 瞄准 | 喷水 |
| --- | --- | --- | --- |
| 电脑 | WASD 或方向键 | 鼠标；若浏览器拒绝锁定鼠标，按住左键拖动 | 左键或空格 |
| 手机/平板 | 左侧虚拟摇杆 | 在场景区域滑动 | 按住右侧喷水按钮 |
| 标准布局手柄 | 左摇杆 | 右摇杆 | 右扳机或右肩键 |

- 电脑版按 **F**、触屏点 **找泥点**，可瞄准泥点；若当前看不到剩余泥点，会移到浴盆另一侧。按 **Esc** 暂停；手柄按 A 开始或继续，B 或 Start 暂停。
- 有流畅、标准、精细三档。需要 WebGL 2；手机卡顿时切「流畅」。游戏不需要登录，画质偏好仅保存在当前设备。
- 音效默认关闭，打开后会有水声和通关提示。

## 本地开发

需要 Node.js 22.18 或更高。

```sh
npm ci
npm run dev
npm test
npm run build
```

使用 `npm run offline` 可生成单文件离线版 `milk-frog-bath.html`。

## Cloudflare

静态文件由 Cloudflare Workers Static Assets 托管，不需要后端或数据库。Worker 名称和生产域名定义在 `cloudflare.config.ts`。

```sh
npm run deploy:check
npx cf login
npm run deploy
```

启用 Cloudflare 原生推送构建时，给 Cloudflare Workers & Pages GitHub App 授予本仓库访问权限，连接 Worker `milk-frog-bath` 与该仓库的 `main` 分支。根目录为仓库根，使用 Node.js 22.18 或更新版本；Build command 填 `npm test && npm run build`，Deploy command 填 `npx cf deploy ./dist`。将 `ns.bilibili.asia` 配为生产 Custom Domain，推送一个提交并检查 GitHub 构建状态和 Cloudflare 部署记录。

不要把 API token、账号密钥或个人设置提交到仓库。源码不包含外部模型、贴图或音频文件；Three.js、Vite、cf 等依赖遵循各自许可证。
