# 青苔镇像素小镇

在仓库根目录运行 `npm run build`。启动本地服务后访问 [小镇](http://127.0.0.1:4331/town.html)，也可以双击 `output/Mossvale-Town.html`。两个入口按浏览器来源分别保存进度，存储键为 `mossvale.pixel-town.v1`。

点屋顶进屋，点地板行走。点柜台、家具或出口走到跟前互动。室内进度单独保存，离开时回到原门口。点街坊头顶的气泡就能聊天、送礼和交东西。拖动画面，滚轮或双指缩放。按 M 查地点、N 找人、G 进游乐场。先找邮差小满，点“问心愿”，答应帮忙后交给她一个苹果。帮满六位街坊，傍晚到广场看河灯。

## 画面

[engine.js](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/engine.js) 与 [MIT 许可](vendor/LICENSE) 来自 Amir Mushich 的 Pixel Plays。上游 Git blob 为 `0d485d59d6dfc5b49ca264b6a52b50c35992b124`。构建时给内存中的源码追加模块导出。许可随脚本和单文件版分发。

[十条视觉规则](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/README.md#visual-rules) 用在小镇及四款本地游戏中。360 × 280 的白底画布按设备像素整数倍放大，固定 30° 正交视角。街区静态几何通过 `raster.js` 生成带深度、材质和拾取编号的底图。`view.js` 按镜头取样，使用引擎的投影、深度、色阶、Bayer 抖动、人物、投影阴影与描边。草木以每秒 8 帧的整像素步长摆动，系统选择减少动态效果后静止。

## 游乐场

8 个场地分布在林荫公园、石桥、旅店晒台、红土球场、南堤半管、沙滩、磨坊后街和雪场。点小旗或地面前往，“就地开玩”直接用当前场地练习。镇内练习由 `field-play.js` 实现，成绩和铜币记在小镇的本地进度里。

“作者原版”按 [Pixel Plays 游戏清单](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/site/games.json) 从作者网站联网加载。原作页面保留各自的操作、署名、音乐和计分。只有小镇 HTML 响应允许嵌入 `https://pixelplays.games`。

另有四项小镇游戏。垂钓等咬钩，果园移动篮子，划艇瞄准浮标，听音照亮灯顺序敲钟。成绩、奖励和居民心愿在小镇内结算。居民使用本地日程和预写对白。

核心逻辑检查运行 `node --test mystery/qa/pixel-town.test.mjs`。
