# Beyond the Blue ｜ 向着更远的地方

**新作 [盛夏洄游 ｜ Tides of Summer](https://bluewindchime487.github.io/beyond-the-blue/summer/)**
这一次，可以走下列车。去花信坡看鲸，穿过长夏隧道，入夜后到海边看花火。支持电脑与手机。
[操作与源码](summer/)　·　[保存新作离线版](https://github.com/bluewindchime487/beyond-the-blue/raw/refs/heads/main/summer/index.html)

[开始海上旅行](https://bluewindchime487.github.io/beyond-the-blue/)　·　[观看 46 秒预览](https://bluewindchime487.github.io/beyond-the-blue/media/preview.mp4)　·　[下载离线版 HTML](https://github.com/bluewindchime487/beyond-the-blue/raw/refs/heads/main/index.html)

[![晴屿桥的列车、蓝岬号的窗边与海上夕阳](media/evergreen.jpg)](https://bluewindchime487.github.io/beyond-the-blue/)

> 我不需要抵达某个地方，我希望旅途本身就足够美好。

盛夏的列车从晴屿桥驶向群岛。经过蓝岬站时，窗边的汽水瓶接住日光，站台海报上的灯塔一闪而过。绕过花坡，远处的岬角上便能望见那座灯塔。

*A summer train, a chain of islands and an endless ride across the sea. Explore the coast in real time with Three.js and WebGL 2.*

## 选一个靠窗的位置

第一次来，推荐按 **3** 进入电影模式，按 **M** 开启原创配乐。35 段镜头沿着约 2.92 公里的铁道展开，常速一圈约 4 分 13 秒。右上角的「旅途设置」里可以打开昼夜流转。一轮光照比一圈旅程稍长，下一次路过同一座桥时，海上的光已经变了。

| 操作 | 画面与声音 |
| --- | --- |
| `1` · `2` · `3` · `4` | 跟随列车、车厢视角、电影运镜、自由探索 |
| 拖动 · 滚轮 · 双指捏合 | 环顾或缩放。双击复位，在电影模式下切到下一镜 |
| `WASD` · `Q` / `E` · `Shift` | 自由飞行、下降或上升、加速。触屏可用摇杆 |
| `空格` · `H` · `F` | 暂停或继续、显隐界面、全屏 |
| `M` | 切换配乐、海风和静音。初始静音 |
| `P` | 保存无界面的 PNG，或制作印有地名的明信片 |
| 左下角地名 · 底部轨迹 | 跳到沿线六处风景，或拖到任意里程 |
| 右下角光照滑杆 | 在晴昼、夕照与蓝夜之间自由取景 |

建议使用支持 WebGL 2 的浏览器并开启硬件加速。首次打开时，浏览器会构造地形和列车并编译着色器。默认画质会按设备负载调整。桌面显卡可尝试「超清」。离线观看只需下载并打开 `index.html`，无需本地服务器。

## 画面与音乐

- **海面**由波浪位移、实时反射、浅海焦散、桥墩水纹与船尾波共同构成。水花和尾波使用适合实时播放的近似模型。
- **列车**沿弧长采样的轨道逐节转向。车灯、转向架、座椅、吊环、车票与窗边汽水瓶均在场景中建模。车窗反射使用天空探针与海岸高度场近似。
- **积云**由程序生成的三维密度场预计算光学数据，浏览器再根据风和太阳方位调整云层与光照。近景树木使用枝叶几何，远处简化为叶簇。
- **声音**由 Web Audio 演奏 80 小节原创乐谱。混音随车速、视角和距离变化，靠近车站时能听到进站铃。

## 本地开发

需要 Node.js 和 npm。根目录中的 `index.html` 也是 GitHub Pages 的静态入口。

```sh
npm ci
npm run build
```

构建会重新生成独立的 `index.html`。修改后打开它即可预览。提交更新时，请一同提交生成的网页。Three.js 许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。

| 文件 | 内容 |
| --- | --- |
| `src/world.js` · `src/track.js` · `src/journey.js` | 场景、轨道、镜头编排 |
| `src/sea.js` · `src/wake.js` · `src/tide.js` | 海水、波纹和船只 |
| `src/train*.js` · `src/depot.js` · `src/stationArt.js` | 车体、车厢与车站 |
| `src/sky.js` · `src/skyBake.py` · `src/skyData.js` | 天空、云体计算与预计算结果 |
| `src/land.js` · `src/grove.js` · `src/flora.js` | 海岛、树木与野花 |
| `src/sound*.js` | 乐谱、合成器与环境混音 |

常规构建直接使用仓库中的云体数据。重新计算云体需要 Python 3、ModernGL、NumPy、支持 WebP 的 Pillow 和 OpenGL 4.3。运行 `python src/skyBake.py --proof` 可先查看检查图。

## 运行检查

下面的 Playwright 测试在 Windows 上使用硬件加速浏览器，检查视角切换、轨迹拖动、声音、原图和明信片导出。触控脚本使用浏览器模拟手机手势。

```sh
npx playwright install chromium
npm test
node qa/direct.cjs index.html
node qa/touch.cjs index.html
npm run lap
```

要从 12 组机位渲染 46 秒预览，请先安装 FFmpeg 和 FFprobe，再运行以下命令。输出为 1080p 60 帧的本地视频。仓库里的播放预览另行压缩为 720p。

```sh
node qa/preview.cjs index.html render
node qa/mux.cjs preview.mp4
node qa/confirm-clip.cjs preview.mp4
```
