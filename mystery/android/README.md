# 青苔镇安卓版

[下载 0.15.1 签名 APK](https://www.iambrizo.com/mossvale/Mossvale.apk)

安装包内含小镇地图、图标、游戏程序和音乐。Android 8.0 及以上的设备可安装，运行时使用系统 WebView。应用把进度存在本机，与浏览器存档分开。在线对话和电视新闻沿用小镇网站的接口。应用只申请联网权限。

## 打包

项目使用 Android SDK Build Tools 36.0.0、平台 android-37.0、JDK 和 Python 3.9 或更新版本。从项目根目录执行以下命令。若本次已构建网页，直接执行最后一行。

```sh
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm run build
python3 mystery/android/build.py
```

脚本从 mystery/dist 读取资源，生成 output/Mossvale-版本号.apk。包名为 com.iambrizo.mossvale，版本号取自 mystery/package.json，版本代码按主版本乘 1000000、次版本乘 1000 再加补丁号计算。安装包中隐藏下载入口。

签名目录默认为 ~/.config/mossvale-android，可用 MOSSVALE_SIGNING_DIR 指定。后续覆盖安装要沿用原来的 release.p12 和 release.pass，别名为 mossvale。请在仓库外加密备份这两份文件，仓库内只放证书的 SHA-256 摘要。脚本在打包前核对证书，签名后检查 APK 和对齐情况。

小镇网站固定使用 /mossvale/Mossvale.apk。发布时将已签名的安装包复制到静态站 www/Mossvale.apk。只更新网页时，保留现有安装包。下载由小镇站点直接响应，文件名为 Mossvale.apk。
