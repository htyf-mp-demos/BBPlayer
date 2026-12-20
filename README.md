# BBPlayer 红糖云服小程序 / HTYF Mini Program

BBPlayer 的红糖云服 React Native 小程序，正在继续迁移搜索、分 P 播放、歌词、歌单、下载、账户和备份，并对照原版验收。  
The HTYF React Native mini program is being migrated and checked against BBPlayer, including search, playback by part, lyrics, playlists, downloads, accounts, and backups.

## 预览、分享与使用 / Preview, Share and Use

本次已发布 **v0.4.30**，包含跨页播放条、原生歌曲菜单和播放队列迁移。 / **v0.4.30 is published**, including the global playback bar, native track menu, and playback queue migration.

<img src="docs/evidence/v0.4.30/iphone-formal-queue.png" width="260" alt="正式 v0.4.30 手机播放队列 / Released v0.4.30 phone playback queue" />

[发布与验证记录 / Release and verification](docs/releases/v0.4.30.md) · [本轮检查 / Checks](docs/evidence/v0.4.30/README.md)

[构建分享链接 / Build share link](https://mp.dagouzhi.com/share?data=%7B%22type%22%3A%22app%22%2C%22entry%22%3A%22.%2Fsrc%2Findex.tsx%22%2C%22version%22%3A%220.4.30%22%2C%22name%22%3A%22bbplayer%22%2C%22appid%22%3A%22htyfappd637cc92b1f86700c7cd572c0606ecde%22%2C%22rotate%22%3A%22portrait%22%2C%22appUrlConfig%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_bbplayer%2Flatest%2Fapp.json%22%2C%22zipUrl%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_bbplayer%2Flatest%2Fdist.dgz%22%2C%22projectname%22%3A%22BBPlayer%22%2C%22icon%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_bbplayer%2Flatest%2Ficon.png%22%2C%22engines%22%3A%222.0.0%22%7D)

![v0.4.30 分享二维码 / Share QR](docs/assets/htyf-share-qr.png)

分享入口需要红糖云服 App；公开配置、安装包、二维码和索引已核验。正式手机模拟器已核对版本并打开队列。平板界面可见，但工具需重启宿主且既有调试服务已停止，本轮未完成其版本菜单核对。真机扫码添加本版仍待验证。整体功能和 UI 1:1 尚未完成，迁移目标仍暂停；后续 demo 更新仍仅按用户明确指定执行。

The share entry requires the HTYF app. Public configuration, package, QR and catalog are verified. The formal phone simulator reports this version and opens the queue. The tablet view is visible, but its version menu remains unverified because inspection requires restarting the host and the previous development server has stopped. Scanning this release on a physical device remains unverified. Full feature and UI parity is incomplete; the migration goal remains paused. Future demo updates require another explicit request.

在本目录安装依赖后，可在电脑与手机连接同一网络时运行下方调试命令。CLI 调试地址仅在服务运行期间可用。  
After installing the target dependencies from this directory, connect the computer and phone to the same network and run the debug command below. The CLI debug address is temporary and available while the service is running.

小程序作为 `@bbplayer/htyf` 工作区项目运行，歌词解析直接使用 `@bbplayer/splash` 的源码；原版移动端源码位于 `../../../github/BBPlayer/apps/mobile`。

```sh
pnpm install
pnpm --filter @bbplayer/htyf exec htyf debug --non-interactive --platform ios
```

按以下步骤添加已发布的小程序。 / Add the published mini program as follows.

1. 访问红糖云服官网，使用下载入口安装并打开 App。 / Open the HTYF website, use its download entry, and launch the app. [红糖云服官网 / HTYF website](https://mp.dagouzhi.com)
2. 打开 App 的「扫一扫」入口，按提示允许相机访问，扫描发布二维码并等待小程序加载。 / Open the in-app scanner for adding mini programs, grant camera access if prompted, scan the release QR code, and wait for the mini program to load.
3. 在 BBPlayer 首页搜索视频，进入结果页选择一个分 P，使用播放、暂停、进度条或菜单中的「添加到本地歌单」。 / Search for a video on the BBPlayer home screen, open a result, select a part, then play, pause, seek, or use 添加到本地歌单 in the menu.
4. 发布后可发送分享链接或二维码图片，接收者可使用同样的流程添加。 / After deployment, share the link or QR image so recipients can add it using the same flow.

分享文档与二维码可在构建后从根目录刷新（不发布）： / Refresh the share guide and QR from this directory after a build (without publishing):

```sh
pnpm --filter @bbplayer/htyf exec node scripts/update-share-guide.mjs
```

## 构建与发布 / Build and release

```sh
pnpm --filter @bbplayer/htyf run type-check
pnpm --filter @bbplayer/htyf test
pnpm --filter @bbplayer/htyf exec htyf build --non-interactive --version 0.4.30 --platform ios
```

本轮仅构建 iOS 宿主加载的小程序包，输出为 `apps/HTYF/dist/`；`dist/android/` 与 `dist/ios/` 中可能保留历史副本，不代表最新版本。没有构建原生 App。

CLI 输出 `apps/HTYF/dist/app.json` 和 `apps/HTYF/dist/dist.dgz`。将两者分别上传至配置中的 `appUrlConfig` 和 `zipUrl`。填写公开地址后重新运行构建命令，将 CLI 生成的 `apps/HTYF/dist/qrcode.png` 解码，确认其分享地址内的 `appid`、`appUrlConfig`、`zipUrl` 与发布配置一致，再复制至 `docs/assets/htyf-share-qr.png` 并嵌入本文。发布新版本时重复此步骤。

This iteration builds only the mini-program bundle for the iOS host in `apps/HTYF/dist/`. Copies under `dist/android/` and `dist/ios/` may be older builds. No native app was built.

The CLI outputs `apps/HTYF/dist/app.json` and `apps/HTYF/dist/dist.dgz`. Upload them to the configured `appUrlConfig` and `zipUrl` respectively. After setting the public URLs, rebuild and decode `apps/HTYF/dist/qrcode.png`. Verify the encoded app ID and both URLs, then copy the QR image to `docs/assets/htyf-share-qr.png` and embed it here. Repeat for each release.

[迁移清单 / Migration inventory](.htyf-migration/source-inventory.md) · [功能差距与验收 / Gaps and acceptance](docs/htyf-migration-gaps.md)

播放器按钮的 SVG 帧从原版五枚 Lottie JSON 生成，包含源文件哈希。修改原版资源后，从根目录重新生成并运行目标测试： / Player control SVG frames are generated from five original Lottie JSON files and retain their source hashes. After changing those assets, regenerate and test from this directory:

```sh
pnpm --filter @bbplayer/htyf generate-player-controls
pnpm --filter @bbplayer/htyf test
```
