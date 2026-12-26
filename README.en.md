<div align="center">

<img src="Images/PCM_ICON.png" alt="PCM icon" width="160">

# Plugin Collection Manager (PCM)

[![PCM](https://img.shields.io/badge/PCM-v2.3.0-9F7AEA?style=for-the-badge)](https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js)
[![License](https://img.shields.io/badge/License-MIT-C084FC?style=for-the-badge)](LICENSE)

Install, enable, and manage Bondage Club plugins in one place. PCM is recommended; bookmark, console, and individual installs also work.

[Install PCM](https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js) · [Browse the plugin site](https://awdrrawd.github.io/liko-Plugin-Repository/)

[繁體中文](README.md) | **English**

</div>

## Install PCM

### Recommended: userscript manager

With Tampermonkey, Violentmonkey, or Userscripts installed, open the link below. PCM will then update automatically:

### [👉 Install PCM here](https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js)

In game, enter `/pcm help` for instructions or `/pcm list` to see plugin status.

### Other ways to load PCM

#### Bookmark

Create a bookmark and paste this as its URL:

```javascript
javascript:(function(){var s=document.createElement('script');s.src='https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js?'+Date.now();s.type='text/javascript';s.crossOrigin='anonymous';document.head.appendChild(s)})();
```

#### Browser console

Open Developer Tools and paste this into the Console:

```javascript
import(`https://awdrrawd.github.io/liko-Plugin-Repository/PCM_Loader.user.js?v=${(Date.now() / 10000).toFixed(0)}`);
```

#### Install plugins individually

Without PCM, use the Install links in the tables below, or pick scripts from [Plugins](./Plugins).

## Plugin collection

43 plugins: 32 by Liko, 8 from the community, and 3 hotfixes, covering chat, appearance, interaction, media, UI, and development.

### Liko plugins

| Plugin | Description | Version | Links |
|---|---|---:|---|
| ✨ **Liko's Club Expansion(test)**<br>`Liko-LCE` | Based on WCE, merge several small plugin features, and provide a beautified login interface with account memory functionality. | Rolling | [Install](https://awdrrawd.github.io/BC-LCE/assets/main.js) · [Project site](https://github.com/awdrrawd/BC-LCE) |
| 🐈‍⬛ **Liko's Appearance editing extension(testing)**<br>`Liko-AEE` | A more powerful editor, and support for more clothing editing.(testing) | Rolling | [Install](https://awdrrawd.github.io/BC-AEE/assets/main.js) · [Project site](https://github.com/awdrrawd/BC-AEE/tree/main) |
| 💗 **Liko's Responsive Reactions**<br>`Liko-Responsive` | Automatically responds to interactions, climax, flavour, and room events with messages, activities, expressions, and special animations. | Rolling | [Install](https://awdrrawd.github.io/BC-Responsive/dist/main.js) · [Project site](https://github.com/awdrrawd/BC-Responsive) |
| 🌸 **Abundantia Florum ─Chromatica─**<br>`Liko-AFC` | An abundance of lovers, like a love story blooming in countless flowers, featuring an extensible Lover’s Lock system. | Rolling | [Install](https://awdrrawd.github.io/BC-AFC/assets/main.js) · [Project site](https://github.com/awdrrawd/BC-AFC) |
| 👥 **Friends and ChatRoom Manager**<br>`Liko-FCM` | Improved friend and room management features.<br><sub>Provides features for saving and searching personal profiles, and managing room lists.</sub> | Rolling | [Install](https://awdrrawd.github.io/BC-FCM/assets/main.js) · [Project site](https://github.com/awdrrawd/BC-FCM) |
| 🌀 **Hypnotic Slave Club**<br>`Liko-HSC` | Provides a variety of hypnosis effects to enhance the immersion of the experience. | Rolling | [Install](https://awdrrawd.github.io/BC-HSC/assets/main.js) · [Project site](https://github.com/awdrrawd/BC-HSC) |
| 📖 **Liko's Chat History Exporter**<br>`Liko-CHE` | Convert chat history to HTML and provides message recovery for up to 7 days.(The caching feature requires manual activation.)<br><sub>Includes complete chat logs, timestamps and character info, compatible with sites like Neocities for sharing</sub> | v2.7.7 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CHE.main.user.js) |
| 🖼️ **Liko's Image Uploader**<br>`Liko-Image_Uploader` | Drag and drop image upload and share to chatroom<br><sub>If the image fails to upload, you can use /IMG or /IMG HELP to view the instructions.</sub> | v1.6.5 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Image%20Uploader.main.user.js) |
| 🌐 **Liko's Messages Auto Translator**<br>`Liko-MAT` | Auto translate BC chat messages using Google API | v1.8.4 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20MAT.main.user.js) |
| 🧰 **Liko's Tool Kit**<br>`Liko-Tool` | A collection of small utility functions, but somewhat unstable<br><sub>For detailed usage instructions, please enter /LT or /LT help.</sub> | v2.3.13 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Tool.main.user.js) |
| 🎬 **Liko's Automatically create video.**<br>`Liko-ACV` | Liko's Automatically create video. | v1.5.6 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20ACV.main.user.js) |
| 😀 **Kaomoji**<br>`Liko-Kaomoji` | Quick-access text emoji panel with custom and frequently-used categories. | v1.2.3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Kaomoji.main.user.js) |
| 🗺️ **Liko's Bondage Map Minimap**<br>`Liko-BMM` | BC map room minimap | v2.0.5 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20BMM.main.user.js) |
| 🔧 **ChatRoom Assistant**<br>`Liko-CRA` | Change pose for others, input history, timezone display above head in BIO, @actions with auto-name inclusion, command /room converted to button. | v1.0.4 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CRA.main.user.js) |
| 🪄 **Liko's Friend Prank**<br>`Liko-Prank` | The underwear thief causing panic in the BC community!<br><sub>Warning: This is a prank plugin, use with caution! Command /Steal, /dissolve, /Teleport</sub> | v1.6.12 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Prank.main.user.js) |
| 👗 **Liko's Custom Dressing Background**<br>`Liko-CDB` | Replace the wardrobe background with a grid-based focus assist and pose change function. | v1.5.7 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CDB.main.user.js) |
| 🎵 **Liko's Music Controller(testing)**<br>`Liko-CMC` | Supports lyrics (must have song title) and song list. | v1.4.4 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CMC.main.user.js) |
| 📱 **Mobile Portrait Layout(test)**<br>`Liko-MPL` | Supports vertical layout for ChatSearch and ChatRoom. | v0.5.7 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20MPL.main.user.js) |
| 📧 **Liko's Notification of Invites**<br>`Liko-NOI` | Customize the notification message when sending a friend, whitelist, or blacklist request. | v1.1.2 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20NOI.main.user.js) |
| 🆔 **WCE Profile Share.**<br>`Liko-WPS` | WCE Profile Share, need to enable WCE profile saving. | v1.1.5 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20WPS.main.user.js) |
| ⚧️ **Region switch**<br>`Liko-Region_switch` | Region switch | v1.3.3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Region%20switch.main.user.js) |
| 🎮 **Liko's Toy remote control**<br>`Liko-TRC` | Chat room Toy remote control | v1.1.3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20TRC.main.user.js) |
| 📋 **RChat Filter Tool**<br>`Liko-CFT` | Chat room message filtering | v1.1.6 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CFT.main.user.js) |
| 🫟 **Draw Game(test)**<br>`Liko-BDG` | Can doodle freely in the chat room. | v0.3.1 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko-BDG.main.user.js) |
| 🪪 **Liko's Custom Profile Background**<br>`Liko-CPB` | Customize profile page background and share it with others. | v1.2.8 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CPB.main.user.js) |
| 💬 **Liko's Chat Text to Button**<br>`Liko-Chat_TtoB` | Convert chat messages to buttons, now with portal feature!<br><sub>Commands starting with /, !! for speech, and #RoomName# will become clickable buttons. The #RoomName# button provides a teleport function.</sub> | v1.1.3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Chat%20TtoB.main.user.js) |
| 📔 **BC-translation-patch**<br>`Liko-BTP` | Chinese translation supplement, to fill in the missing translations. | v0.1.0 | [Install](https://awdrrawd.github.io/BC-translation-patch/bc-translation-patch.js) · [Project site](https://github.com/awdrrawd/BC-translation-patch) |
| 🖌️ **Draw Detection Tool**<br>`Liko-DDT` | Detect properties of canvas & DOM objects, support tinting/coloring and displacement, and support object drawing functionality. | v0.3.3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20DDT.main.user.js) |
| 🧹 **Liko's Release Maid**<br>`Liko-Release_Maid` | Auto-release maid, but a bit naive and may trigger unexpectedly!<br><sub>Please consider your own needs to avoid diminishing the enjoyment of the game.</sub> | v1.2-3 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Release%20Maid.main.user.js) |
| 📱 **Chatroom UI Swap**<br>`Liko-CUS` | Chatroom UI Swap: chat log on the left, characters on the right. | v0.1.1 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko-CUS.main.user.js) |
| 🧪 **Code Sandbox**<br>`Liko-LCS` | Execute test code in the global scope, precisely track and restore side effects caused by the sandbox itself; supports multiple sandboxes, collapsible panels, and toggleable pure console mode. | v1.0 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20LCS.main.user.js) |
| 🔊 **Text to Speech**<br>`Liko-TTS` | Chatroom message to voice conversion | v0.6.4 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20TTS.main.user.js) |

### Community plugins

| Plugin | Description | Version | Links |
|---|---|---:|---|
| ⚡ **BC quick-interaction**<br>`HT-QI` | quick-interaction plugins offer features such as direct selection of body parts, batch execution, action collection, combo choreography, ECHO action export, and custom actions. | Rolling | [Install](https://bondage-studio.github.io/QuickInteraction/assets/main.js) · [Project site](https://github.com/bondage-studio/QuickInteraction) |
| 🥐 **ECHO's Expansion on cloth options**<br>`ECHO-Cloth` | ECHO's Expansion on cloth options | Rolling | [Install](https://sugarchain-studio.github.io/echo-clothing-ext/bc-cloth.user.js) · [Project site](https://github.com/SugarChain-Studio/echo-clothing-ext) |
| 🥐 **ECHO's Expansion on activity options**<br>`ECHO-Activity` | ECHO's Expansion on activity options | Rolling | [Install](https://sugarchain-studio.github.io/echo-activity-ext/bc-activity.user.js) · [Project site](https://github.com/SugarChain-Studio/echo-activity-ext) |
| 🍪 **XS's Expansion on activity options**<br>`XS-Activity` | XS's Expansion on activity options | Rolling | [Install](https://awdrrawd.github.io/XiaoSuActivity/main/XSActivity.js) · [Project site](https://github.com/iceriny/XiaoSuActivity) |
| 👘 **Vivian's Portable Wardrobe for BC.**<br>`Vivian-PWB` | A BC script that adds a portable wardrobe system with a preview mirror and advanced outfit management. | Rolling | [Install](https://vivianmoonlight.github.io/Vivians-Portable-Wardrobe/ViviansPortableWardrobeLoader.user.js) · [Project site](https://github.com/VivianMoonlight/Vivians-Portable-Wardrobe) |
| 🐇 **ULTRAbc**<br>`ULTRAbc` | A large collection of cheats, quality of life improvements, and a moaner script. | Rolling | [Install](https://tetris245.github.io/ultrabc.github.io/ULTRAbc.js) · [Project site](https://github.com/tetris245/ULTRAbc) |
| 🎲 **Galia's Gambling Club**<br>`GGC` | Addon that adds canvas games, dice and coin animations, trades, playful text effects, and a radial menu built for chat-room interactions. | Rolling | [Install](https://galia-bc.github.io/galia.github.io/club-gaming/club-gaming.js) · [Project site](https://galia-bc.github.io/galia.github.io) |
| 🧩 **Shuang's sticker sharing**<br>`Shuang-Assets` | Add sticker item: allows setting a sticker URL, attaching it to a character, and sharing it so that it is visible to others. | Rolling | [Install](https://shuang-custom-assets.pages.dev/assets/main.js) · [Project site](https://gitgud.io/yeshuang26/shuangcustomassets) |

### Hotfixes

| Plugin | Description | Version | Links |
|---|---|---:|---|
| 💉 **Hotfix for Hidden elements**<br>`Fix-HHA` | Hide arousal meters, MPA, and similar elements in the locker room, character info, and interaction menus. | v0.4.1 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Hotfix/HHA.user.js) |
| 💉 **Leash Fix(test)**<br>`Fix-HLF` | Fix some Leash failures | v0.18 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Hotfix/HLF.user.js) |
| 💉 **Crafting Asset Recovery**<br>`Fix-HCR` | Preserves crafted items while extension assets are unavailable and restores them after the assets load. | v0.1.6 | [Install](https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Hotfix/HCR.user.js) |

## Developer references

These documents are written in Chinese.

- [BC plugin development guide](docs/BC插件開發指南.md)
- [Custom scrollbars and drag scrolling](docs/自訂捲軸與拖曳捲動指南.md)
- [Catalog maintenance](scripts/README.md): source files, build, and tests
- [Build and CI](docs/README-CI.md)
- [Manual i18n sync](docs/manual-i18n-sync.md)
- Public APIs: [MAT translation API](docs/README-MAT-API.md), [media plugin API](docs/README-media-API.md)
- [Maintenance audits](docs/maintenance-audits.md): compatibility and error visibility, with open items

## Local testing

Requires Node.js 24 (same as CI). Run these from the repository root:

```bash
npm ci                # Install dependencies from package-lock.json
npm run build         # Build PCM, catalog, READMEs, and site (rewrites generated files)
npm test              # All Node tests (PCM tests included)
npm run check:build   # Verify that clean rebuilds are identical
```

Browser tests (download Chromium the first time):

```bash
npx playwright install chromium
npm run test:browser
```

When only PCM changed, these are faster:

```bash
npm run build:pcm     # Build PCM and loaders only
npm run test:pcm      # Run PCM tests only
```

To test in game:

1. Run `npm run build:pcm`.
2. Run `node dev/serve-local.mjs` (or `run_dev.bat` on Windows). The default port is 5175.
3. Install `PCM_Loader.local.user.js`, disable the production loader, and reload the game.

Other checks: `npm run validate` (source data) and `npm run check:urls` (external plugin URLs; needs network).

## License

[MIT License](LICENSE)
