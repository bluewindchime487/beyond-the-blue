# 盛夏洄游 ｜ Tides of Summer

[走进夏天](https://bluewindchime487.github.io/beyond-the-blue/summer/)　·　[保存单文件离线版](https://github.com/bluewindchime487/beyond-the-blue/raw/refs/heads/main/summer/index.html)　·　[另一趟海上列车](https://bluewindchime487.github.io/beyond-the-blue/)

从花信坡往下走，铁道拐向海中央。入夜前，抬头看看鲸。

《盛夏洄游》是一座可以自由步行、跳跃、飞行和潜入水下的海岛。原声与天气一起变化，风铃可以弹奏，列车会停站，穿过长夏隧道时可以在琥珀前停一停。岛上没有规定的路线。回声册中的 21 枚印章和设置保存在本机浏览器。

## 出发

网页需要 WebGL 2。可直接打开下载的 `index.html`。进度条前段会随着资源下载推进，随后生成岛屿、准备光影。点击画面或按键后，浏览器才会播放声音。

| 电脑 | 操作 |
| --- | --- |
| 单击场景，移动鼠标 | 环顾。按 Esc 释放指针，打开菜单也会释放 |
| W A S D，Shift，空格 | 移动，加速，跳跃 |
| 左键或 E，右键或 R，Q | 使用当前场景的第一、第二、第三个动作 |
| V，空格，C 或 Ctrl | 自由飞行或就地落下，上升，下降 |
| M，J | 旅行地图，回声册 |
| T，G | 选择天气和时间，邀请鲸翻身 |
| Y | 保持鼠标锁定，直接看花鲸入夜 |
| O，H，P | 漫游设置，收起界面，保存明信片 |

随鲸飞行时可以始终面向同一个方向，按 E 可主动望向鲸。浏览器不允许锁定鼠标时可用移至边缘转向、方向键或在设置中开启拖动模式。

## 手机

手机打开网页版时直接使用内嵌的轻量纹理，保留列车、花鲸和建筑模型。开场只预热附近视角和花鲸演出，第一次上船或潜水时会再准备水下场景。电脑在线访问会自动请求同目录的高清纹理包，离线打开网页文件时使用内嵌纹理。

默认左手推摇杆移动，右手滑动画面来环顾，右下方按键跳跃。在空中和水下切换为上升与下降。左手推远摇杆能加速，双指捏合可变焦。右上角纸飞机可以切换自由飞行。设置里可互换左右按键、调整大小及灵敏度。

## 时光

自然流速下，一次昼夜往返约八分钟。可以停留、慢放、快进，或手动切换时段。要看完整的花鲸散入风中、星光落海和鲸身重聚，在花信坡面海按 Y，或打开时间菜单选「从花开到星落」。自由转头不会打断演出。

建议先用自动画质。需要进一步降低负荷时选「畅玩」。精细和极致会增加阴影分辨率、倒影频率、抗锯齿和近景模型细节。请根据设备余量选择，并尽量只打开一个运行中的场景。

按 O 可以看到渲染设备、分辨率和最近的帧率。设置里出现「软件渲染」时，自动和畅玩会使用更简化的远景和水面，保留自由环顾及花鲸演出。软件渲染的帧率仍会明显低于独显。

## 从源代码构建

在本目录执行以下命令。网页运行时无需服务器、网络、Blender 或 Node.js。模型、字形和音色已随工程保存。

```sh
npm ci
npm run build
```

上面的命令会生成内嵌高清纹理的单文件 `index.html`。发布网页版时，最后再执行 `npm run build:site`，将新生成的 `index.html` 和 `detail.bin` 放在同一目录。单独保存该网页的 HTML 即可离线体验轻量版。

默认测试使用本机 Edge。也可安装 Playwright 的 Chromium Headless Shell 并设置环境变量 `BROW=shell`。图形性能测试应使用正在工作的硬件加速。测试图片与报告写入 `qa/`。

```sh
npm test
npm run test:touch
npm run test:journey
npm run test:camera
npm run test:wind
npm run test:motion
npm run test:mesh
npm run test:phone
```

`test:mesh` 逐字节核对网格编解码。`test:phone` 先构建网页版，再用 Edge 模拟手机冷启动并测试跳跃和打开地图。默认下载限速 10 Mbps，延迟 80 ms，可通过环境变量 `CPU=3` 模拟更慢的主线程，结果仅供相同环境下对比。

`test:motion` 会经过开场、连续转身、花瓣消散、上船和潜水，分别统计帧时间、长帧和着色器数量。要按浏览器默认的图形后端测试，可在运行前设置环境变量 `NATIVE=1`。

## 制作

使用 Three.js 和 WebGL 实时绘制。鲸的形体取样自 Blender 模型，花瓣和星点按同一套脊柱运动。海面包含风浪、折射色和倒影。配乐与环境音由 Web Audio 在本机混合。

- 渲染库 [Three.js](https://github.com/mrdoob/three.js) 的 MIT 许可随单文件提供。
- 字体采用 Noto Serif SC 子集，参见 [SIL Open Font License](src/OFL.txt)。
- 部分自然物和表面使用 [Poly Haven 的 CC0 资源](https://polyhaven.com/license)，[完整素材署名](src/cove/credits.txt)。
- 离线网格简化使用 [meshoptimizer](https://github.com/zeux/meshoptimizer)。网页载入已经烘焙的索引数据。

生如夏花般绚烂。你我都是。
