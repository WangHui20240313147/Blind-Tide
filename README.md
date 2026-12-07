# 潮汐盲区 · Blind Tide

> 移动应用开发基础 · 期末大作业 ｜ 主题一：交互式剧情探索与多分支决策系统 ｜ 独立完成

一款运行在 HarmonyOS 上的**互动叙事解谜应用**。玩家扮演省水文勘测院的实习核查员陆遥，在潮水漫上观测井前探索北堤潮汐观测站，
通过选择改变理智、信任、线索三项属性，决定可选项、文案变化与最终结局，并在 5 个结局中寻找真相。

- 42 个剧情节点，5 个结局，4 个成就，3 个属性，3 件关键道具
- 条件门控：选项需道具或属性达标才可选，未达标给出原因
- 状态驱动文案：同一场景在不同属性下呈现不同叙述
- 自动存档 + 3 个手动存档位，杀进程后精确恢复
- 51 条单元测试（正常 / 边界 / 异常），可脱离设备直接运行

---

## 一、功能说明

| 功能 | 说明 |
| --- | --- |
| 剧情推进 | 打字机逐字显示正文，轻触可跳过；点击「继续」进入下一节点 |
| 分支选择 | 选项点击后立即结算属性、道具与日志，并改变后续可选项与结局 |
| 条件门控 | 例：「用闸房钥匙开门」需要持有 `sluice_key`，未持有时置灰并显示「需要道具：闸房钥匙」 |
| 属性系统 | 理智 / 信任 / 线索，取值 0–100，越界自动裁剪，进度条实时刷新 |
| 道具系统 | 闸房钥匙、水位记载簿、胶片，重复获得不会产生副本 |
| 结局判定 | 按优先级依次匹配：守堤(100) → 白潮(90) → 决口之夜(80) → 独行(70) → 兜底(0) |
| 存档 | 每次推进自动存档；另有 3 个手动槽位，可覆盖、可删除（二次确认） |
| 结局图鉴 | 未解锁显示「？？？」，已解锁显示评级与简介；删档不会清空图鉴 |
| 成就 | 第一次呼吸 / 拾遗者 / 看见钟点 / 退潮的读者 |
| 数据管理 | 关于页可一键清空全部存档与档案 |

### 五个结局

| 结局 | 评级 | 触发条件 |
| --- | --- | --- |
| 守堤人 | S | 集齐三件信物 + 看过胶片 + 线索 ≥ 8 |
| 白潮 | D | 理智 ≤ 25 |
| 决口之夜 | A | 看过胶片 + 线索 ≥ 6 |
| 独行者 | C | 全程独行（kept_distance）+ 信任 ≤ 25 |
| 潮退之后 | B | 兜底结局（以上均不满足） |

---

## 二、运行截图

以下 7 张均为 HarmonyOS 模拟器（DevEco Studio 5.0.5 + API 17）实拍。

**首页**：标题「潮汐盲区 / BLIND TIDE」、三项数据概览与四个入口。

![首页](docs/images/screen-01-home.png)

**剧情页**：顶部属性条（理智/信任/线索）、打字机正文与「继续」按钮。

![剧情页](docs/images/screen-02-story.png)

**选项页**：三个分支选项，其中 B「让程雨来冲」因前置条件未满足而置灰并给出原因。

![选项页](docs/images/screen-03-choice.png)

**结局页**：达成 A 级结局「决口之夜」，显示评级、结局正文、收录提示与成就解锁。

![结局页](docs/images/screen-04-ending.png)

**结局图鉴**：已解锁 2 个结局、2 次通关、64% 最高探索度，未解锁项显示「？？？」。

![结局图鉴](docs/images/screen-05-gallery.png)

**数据恢复 · 杀进程前**：停在第二章「井下刻度」，理智 60 / 信任 60 / 线索 3，已持闸房钥匙。

![杀进程前](docs/images/resume-before.png)

**数据恢复 · 重新打开后**：杀进程后重新启动，首屏按钮变为「继续旅程 / 读到上次停下的那一句」，点击即回到同一节点。

![重新打开后](docs/images/resume-after.png)

**录屏**：`docs/录屏/潮汐盲区-运行演示.mp4`（2 分 10 秒，模拟器竖屏实录，覆盖：首页续玩存档 → 第一章推进 → 含锁定项的三选一 → 获取闸房钥匙与胶片 → 达成「白潮」结局 → 结局图鉴 → 清空存档重新开局 → 达成「独行者」结局 → 返回首页「继续旅程」）。

---

## 三、开发环境

| 项 | 版本 |
| --- | --- |
| 操作系统 | Windows 11 / macOS 14 |
| IDE | DevEco Studio 5.0.5 Release |
| SDK | HarmonyOS SDK API 17（`compatibleSdkVersion: 5.0.5(17)`） |
| 语言 | ArkTS（Stage 模型） |
| UI | ArkUI 声明式开发（@State / @Prop / @Builder / 自定义组件） |
| 持久化 | `@ohos.data.preferences` |
| 测试 | Node.js 22（`--experimental-transform-types` 直接运行 .ts 用例） |

> 若本机 SDK 版本不同，打开工程后在 `build-profile.json5` 中把 `compatibleSdkVersion` 改为已安装版本，Sync 后即可运行。

---

## 四、运行方式

1. 用 DevEco Studio 打开本仓库根目录（`MistHarborEchoes`），等待 Sync 完成；
2. 配置签名：`File → Project Structure → Signing Configs → Automatically generate signature`；
3. 选择手机 / 平板模拟器或真机（HarmonyOS NEXT，API 17 及以上）；
4. 点击 Run，应用启动后进入首页。

### 运行单元测试（不依赖设备）

```bash
python3 tests/run_tests.py
```

脚本会把 `entry/src/main/ets` 与 `tests` 镜像到 `tests/.build`，补全 import 扩展名后用 Node 运行，
输出 51 条用例明细与统计，全部通过时退出码为 0。完整输出示例见 `docs/测试运行日志.txt`。

---

## 五、目录结构

```
MistHarborEchoes/
├── AppScope/                              # 应用级配置与图标
├── entry/src/main/
│   ├── ets/
│   │   ├── entryability/EntryAbility.ets   # 入口 Ability、沉浸式窗口
│   │   ├── model/                          # 领域模型
│   │   │   ├── StoryTypes.ts               # 节点/选项/条件/效果/结局
│   │   │   ├── GameState.ts                # 运行时状态与属性裁剪
│   │   │   ├── PlayerProfile.ts            # 跨存档档案
│   │   │   └── Achievement.ts              # 成就定义与判定
│   │   ├── data/story/                     # 剧情数据
│   │   │   ├── ChapterOne.ts               # 第一章 17 节点
│   │   │   ├── ChapterTwo.ts               # 第二章 13 节点
│   │   │   ├── ChapterThree.ts             # 第三章 + 终章 + 5 结局 12 节点
│   │   │   └── StoryData.ts                # 装配、结局规则、初始属性
│   │   ├── engine/StoryEngine.ts           # 剧情引擎（纯 TS，可单测）
│   │   ├── service/
│   │   │   ├── KeyValueStore.ts            # 存储抽象
│   │   │   ├── PreferencesStore.ets        # preferences 适配实现
│   │   │   ├── SaveRepository.ts           # 存档序列化/槽位/版本校验
│   │   │   └── GameService.ets             # 应用级单例服务
│   │   ├── components/                     # ScreenBg / StatBar / ChoiceCard
│   │   ├── pages/                          # Index / Story / Archive / Gallery / About
│   │   └── theme/Palette.ts                # 配色与尺寸
│   ├── resources/                          # 字符串、颜色、图标、页面清单
│   └── module.json5
├── docs/
│   ├── 软件需求说明书.md
│   ├── 测试运行日志.txt
│   └── images/系统架构图.png、模块业务流程图.png
├── tests/                                  # 51 条单元测试 + Mock
└── README.md
```

---

## 六、技术要点

1. **规则与内容分离**：剧情以 `StoryNode[]` 描述，判定全部在 `StoryEngine`，新增章节不改界面代码。
2. **整图校验**：引擎构造时检查重复 id、悬空跳转、空选项、未定义结局，把数据错误暴露在启动阶段。
3. **条件与效果模型**：`Condition` / `Effect` 用静态工厂构造，支持属性、标记、道具、足迹、剧情标记五类。
4. **状态驱动 UI**：页面只读 `NodeView`，用 `@State` 驱动属性条、选项、结局页；业务状态改变即刷新。
5. **存储抽象与 Mock**：`KeyValueStore` 抽象类让存档逻辑脱离设备可测，`MemoryStore` / `FailingStore` 覆盖正常与故障路径。
6. **持久化可靠性**：`put` 后立即 `flush`，载荷带版本号，损坏存档只影响单槽并降级提示。

---

## 七、Git 提交记录

仓库按功能分批提交：前 9 条为工程主体（工程初始化、领域模型、剧情数据、引擎、存档服务、页面组件、单元测试与文档、配置补齐、清理模板测试）；其后为差异化改写（重写三章剧情与领域模型、更换主题配色与应用名图标）与文档补齐（实拍截图、运行录屏），另有若干条 README 文案修订。

| 提交 | 说明 |
| --- | --- |
| `cd57168` | chore: 初始化 DevEco 工程、应用配置与构建脚手架 |
| `b3087b2` | feat(model): 定义剧情节点、条件、效果与运行时状态 |
| `66c1819` | feat(data): 编写三章剧情、五个结局与判定规则 |
| `c712903` | feat(engine): 实现整图校验、条件求值、效果应用与结局裁决 |
| `fa6d0db` | feat(service): 实现存档序列化、槽位管理与 preferences 持久化 |
| `79398e0` | feat(ui): 完成五个页面与自定义组件、打字机与存档交互 |
| `1346e7a` | test+docs: 补充 51 条单元测试、需求说明书与 README |
| `000a59d` | chore: 补充工程剩余配置 |
| `b8d2362` | chore: 移除 DevEco 模板自带测试目录 |
| `0edd789` | refactor(story): 重写三章剧情与领域模型为《潮汐盲区》设定并同步测试 |
| `7eef724` | feat(theme): 更换主题配色、应用名与包名，重绘应用图标 |
| `d73c7c1` | docs: 补充实拍运行截图，重写需求说明书与 README |
| `4134421` | docs: 补充运行演示录屏并更新 README |
| `43eab47` | docs: 更新 README 说明 |
| `4de1e22` | docs: README 提交记录补齐真实哈希 |
| `bab5aec` | docs: README 提交总数更正为 15 条 |

单条提交可用 `git show <短哈希>` 核对实际代码变更。

---

## 八、作者

王慧 · 宿迁学院 信息工程学院 物联网工程（华为班）24 物联 1 班