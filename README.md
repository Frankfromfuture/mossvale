# 青苔镇 Mossvale

这里公开三部分技术代码。示例用两个虚构人物和一小段直路，运行时无需账号、游戏存档或网络连接。

| 目录 | 内容 |
| --- | --- |
| [engine](engine) | Pixel Plays 像素渲染器、正交投影和设备像素对齐。像素网格按屏幕分辨率与缩放倍率计算。 |
| [hybrid](hybrid) | C 写的光照、遮挡、植被和水面计算，GLSL 着色器片段，以及可分帧执行的 A* 寻路。 |
| [interaction](interaction) | 两个人见面的意愿、交谈后的心情和关系变化，以及说话时的朝向与动作。 |

用 Node.js 20 或更高版本运行 `node examples/check.mjs`，可以检查投影、像素对齐和人物互动。想试试心情对交流的影响，可以调整示例里的 `book.mood`，比较 `meetingEffects` 返回的双方心情增量。

安装 Zig 后，运行 `sh hybrid/compile.sh` 生成两个 WebAssembly 模块。再运行上面的示例，就会多检查一条寻路路线。网格为 515 × 515，外圈留空，代价为 0 的格子禁止通行。分帧搜索返回 −1 时，用相同起终点和通行条件继续搜索。结果按终点到起点的方向排列，省略起点。

在浏览器中使用基础渲染器时，先放置 `<canvas id="c"></canvas>`，再用普通脚本加载 `engine/engine.js`。混合渲染的着色器片段需要由宿主程序组合，并绑定相应的纹理和缓冲区。

## English

This repository contains selected rendering, pathfinding and character interaction code from Mossvale. The examples use synthetic participants and a short test path.

Run `node examples/check.mjs` with Node.js 20 or later to check projection, pixel alignment, social scoring and gesture timing. With Zig installed, run `sh hybrid/compile.sh` and repeat the example to include the WebAssembly A* test. Keep the outer ring of the 515 × 515 cost grid blocked. A search result of −1 means the caller should resume the same query with a fresh step budget.

The classic Pixel Plays renderer expects a canvas with ID `c`. The GLSL files are fragments for a host renderer that supplies textures and buffers.

## 第三方许可 · Third-party notices

[Pixel Plays](engine/Pixel-Plays-LICENSE) · [PixelCore](engine/PixelCore-LICENSE)
