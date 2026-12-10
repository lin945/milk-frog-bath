# 奶蛙爱洗澡 · Milk Frog Bath

**[▶ 在线试玩](https://ns.bilibili.asia/)** ｜ [English](#english)

在阳光浴室里，拿起小水枪，帮黄黄的奶蛙把身上的泥点冲干净。这是一款第一人称 3D 网页小游戏，打开就能玩，不用安装或登录。电脑支持键鼠，手机和平板支持触控。

## 游玩预览

| 电脑 · 第一人称喷水 | 手机 · 触控游玩 |
| :---: | :---: |
| <a href="public/previews/desktop.jpg"><img src="public/previews/desktop.jpg" alt="电脑版第一人称视角：水枪正冲洗黄色奶蛙，顶部显示清洁进度" width="560"></a> | <a href="public/previews/mobile.jpg"><img src="public/previews/mobile.jpg" alt="手机竖屏实机画面：左下是移动摇杆，右下是喷水键" width="220"></a> |

## 怎么玩

瞄准身上的棕色泥点，按住喷水。洗完所有泥点就通关，没有倒计时。

| 设备 | 移动 | 瞄准 | 喷水 |
| --- | --- | --- | --- |
| 电脑 | WASD / 方向键 | 鼠标移动；浏览器不锁定鼠标时可按住左键拖动 | 左键 / 空格 |
| 手机 / 平板 | 左侧摇杆 | 在场景里滑动 | 按住右侧「喷水」 |
| 标准布局手柄 | 左摇杆 | 右摇杆 | 右扳机 / 右肩键 |

- 找不到最后一处泥点？电脑按 **F**，手机点 **找泥点**。
- 电脑按 **Esc** 暂停；手柄用 **A** 开始或继续，**B** / **Start** 暂停。
- 需要支持 **WebGL 2** 的浏览器。设备发热或画面卡顿时，可在右上角把画质切到「流畅」。声音默认关闭。

## 本地运行

环境：**Node.js 22.18+**。页面由 Vite 构建，Three.js 渲染。场景、模型、水花和清洁进度都在浏览器端运行，不需要后端、数据库或 API 密钥。

```bash
git clone https://github.com/lin945/milk-frog-bath.git
cd milk-frog-bath
npm ci
npm run dev
```

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行自动化测试 |
| `npm run build` | 生成静态文件到 `dist/` |
| `npm run preview` | 在本地预览生产构建 |
| `npm run offline` | 生成可本地打开的单文件版 `milk-frog-bath.html` |
| `npm run deploy:check` | 生成 Cloudflare 部署产物，但不发布 |

如果自己部署，可以用任意静态托管服务发布 `dist/`。

<details>
<summary>用 Cloudflare Workers 部署</summary>

1. 修改 `cloudflare.config.ts` 中的 Worker 名称和自定义域名，或移除域名配置并启用 `workersDev`。
2. 手动部署：运行 `npx cf login`，再运行 `npm run deploy`。
3. 如需 Git 推送自动部署，在 Cloudflare Workers Builds 连接自己的仓库。仓库根目录使用 `/`，构建命令用 `npm test && npm run build`，部署命令用 `npx cf deploy ./dist`。

</details>

## 反馈与贡献

欢迎开 [Issue](https://github.com/lin945/milk-frog-bath/issues) 报告问题，也欢迎提交 PR。报问题时附上设备、浏览器版本、横竖屏和复现步骤，尤其是触控或 WebGL 问题。提交改动前请跑 `npm test` 和 `npm run build`。

角色外形参考[奶蛙设计资料](https://milkyfrog.com/design)和[奶蛙博物馆](https://works.cohub.live/w/157e937b-95da-4c17-add4-f916e37c3574/milk-frog-museum/1980bbadcb26/content/index.html)的三视图。游戏里的 3D 模型为本项目重新制作，没有打包参考图片或第三方模型。这是非官方同人作品。仓库暂未添加项目许可证；第三方依赖遵循各自许可证。

## English

**[▶ Play online](https://ns.bilibili.asia/)**. Milk Frog Bath is a first-person 3D browser game. Use a toy water blaster to wash the mud off a little yellow frog. No installation or account required. The game UI is in Simplified Chinese.

- **Desktop:** WASD or arrows to move, mouse to aim, left click or **Space** to spray. Press **F** for help finding dirt or **Esc** to pause.
- **Touch:** use the left joystick to move, drag the scene to aim, and hold the spray button on the right.
- **Run locally:** Node.js 22.18+, then `npm ci` and `npm run dev`. Run `npm test` and `npm run build` before contributing.
