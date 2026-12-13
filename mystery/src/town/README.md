# 青苔镇像素小镇

在仓库根目录运行 `npm run build`。启动本地服务后访问 [小镇](http://127.0.0.1:4331/town.html)，也可以双击 `output/Mossvale-Town.html`。两个入口按浏览器来源分别保存进度，存储键为 `mossvale.pixel-town.v1`。

点屋顶或用方向键穿过门洞。屋顶会随脚步隐去，地板、家具和街道共用一张地图。点街道就从门口走出来。旧版存档的室内位置会换算到新房子里。点街坊头顶的气泡就能聊天、送礼和交东西。拖动画面，滚轮或双指缩放。按 M 查地点、N 找人、G 进游乐场。先找邮差小满，点“问心愿”，答应帮忙后交给她一个苹果。帮满六位街坊，傍晚到广场看河灯。

## 画面

[engine.js](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/engine.js) 与 [MIT 许可](vendor/LICENSE) 来自 Amir Mushich 的 Pixel Plays。上游 Git blob 为 `0d485d59d6dfc5b49ca264b6a52b50c35992b124`。构建时给内存中的源码追加模块导出。许可随脚本和单文件版分发。

[十条视觉规则](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/README.md#visual-rules) 用在小镇及四款本地游戏中。360 × 280 的白底画布按设备像素整数倍放大，固定 30° 正交视角。街区静态几何通过 `raster.js` 生成带深度、材质和拾取编号的底图。`view.js` 按镜头取样，使用引擎的投影、深度、色阶、Bayer 抖动、人物、投影阴影与描边。草木以每秒 8 帧的整像素步长摆动，系统选择减少动态效果后静止。

## 街道、房屋和海岸

`floor-plan.js` 把家具、居民站位和门洞换算到街道坐标。`life.js` 沿用同一张寻路网格。`raster.js` 在绘制外墙时保留被遮挡的像素，`view.js` 按房屋的位置和比例揭开屋顶、露出室内，原来的街坊仍在门外走动。

点「沙滩」到南岸，在潮间带拾贝、堆沙堡。左上角可切换晴天、多云、阵雨、落雪、雷雨和海雾。`weather.js` 以河道中心线和海岸线计算流水、碎浪与退潮后的湿沙。水、风和天气与草木一样按每秒 8 帧更新。选择减少动态效果时，环境动画静止。音量开关控制小镇的按键、浪声、雨声和雷声。

## 游乐场

点小旗或在游乐场选一处，角色到场后会打开 [Pixel Plays 游戏清单](https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/site/games.json) 对应的作者页面。林荫地掷球、老桥跳水、屋顶收衣、红土网球、半管滑板、沙滩板球、街巷板球和雪地双打均由 [Pixel Plays](https://pixelplays.games/) 联网提供，操作、局数、计分、音乐和天气由各自的原版游戏控制。点「回小镇」回到出发点。原作分数由作者页面管理。

另有四项小镇游戏。垂钓等咬钩，果园移动篮子，划艇瞄准浮标，听音照亮灯顺序敲钟。成绩、奖励和居民心愿在小镇内结算。居民使用本地日程和预写对白。

核心逻辑检查运行 `node --test mystery/qa/pixel-town.test.mjs`。
