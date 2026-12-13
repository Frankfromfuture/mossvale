# 青苔镇 Mossvale · AI 剧本杀

当前版本 **0.20.4** · [完整版本记录](../CHANGELOG.md)

[像素小镇](http://127.0.0.1:4331/town.html) 有两种显示大小。默认「原尺寸」沿用 360 × 280 画布，「缩略图」和 Pixel Plays 首页的游戏封面一样大。点下方文字、滚动滚轮或用双指切换，街景和人物留在原处。按空格回到人物身边。沿西街走进榉树公园，过红木桥去喂鸭、野餐或放风筝，傍晚还可以找萤火虫。20 栋房子和 12 项活动仍在同一张地图上。运行 `npm run build` 后，双击 `output/Mossvale-Town.html` 就能离线玩。

0.15.0把《第7号嫌疑人》的问询接进了剧情：先听人物说法，追问来源和细节，再拿着物证回来核对。辩解、改口与交代会随实际问答收入手记；比对桌改为左右摆放物件或口供，摆好后回到人物面前继续问。保留0.14.0的客厅与案情室陈设、双人活动。

人物会按话题召回旧对话，保留自己的回答与承诺，案件记录与闲谈分开提供；记忆以原话与实际听众为依据。

第一部《雾灯未眠》包含六位可扮演的主角、场景搜证、AI 对话、语音和分角色存档；新增五场可跳过、重看的手绘幕间，按已知进度提供操作入口。50个搜证点各配手绘实物图标，用于线索详情、物件介绍和出示菜单。

本地新增《第7号嫌疑人》，提供六章调查、六条双视角路线、十一位人物和独立剧本存档。首次结案开放全部路线，剧情推进由证据节点控制。详情见 [接入说明](docs/suspect7/README.md)。两部现共用全部界面与场景操作，第二部补齐人物、物件手绘图及可朗读的章节漫画。六位主角各有八页第一人称前情与经历连环画，依次讲述身份、旧事和赴宴缘由；章节过渡与换角也以完整叙事承接，选角只显示初始人物姓名。线上剧本杀版本为 0.15.0。

[在线测试](https://www.iambrizo.com/mossvale/) · [项目介绍与启动方式](../README.md)

在本目录执行 `npm ci`、`npm run build`、`npm start`，或使用项目根目录的对应命令。本地服务默认监听 `127.0.0.1:4331`，存档位于 `.data/`。

`src/` 为前端，`server/` 为后端，`shared/` 为共用规则，`public/` 为正式素材。详细功能说明见 `docs/`，部署与回退记录见 `deploy/README.md`。

## English

Current version **0.20.4** · [Full changelog](../CHANGELOG.md)

[Mossvale Town](http://127.0.0.1:4331/town.html) has two display sizes. The default uses the original 360 × 280 grid. The live thumbnail matches a game cover on the Pixel Plays homepage. Use the controls, mouse wheel or a pinch to change sizes without moving the camera. Press Space to follow your character. Walk west to Beech Park to feed the ducks, fly a kite or watch fireflies by the pond. All 20 buildings and 12 activities share one continuous map. Run `npm run build` and open `output/Mossvale-Town.html` to play offline.

Version 0.15.0 lets conversations advance The Seventh Suspect: hear an account, ask where it came from, investigate, then return with evidence. Actual replies become the testimony record, and contradictions need a follow-up before a confession. The comparison desk now holds two objects or testimony slips side by side and takes the player back into conversation. Lounge furnishings and paired NPC activities from 0.14.0 are included.

Characters retrieve relevant earlier exchanges and retain their own answers and promises. Case records and casual chatter have separate context budgets, grounded in original quotes and actual listeners.

The first story, 《雾灯未眠》, includes six playable protagonists, scene investigation, AI dialogue, voice, and separate saves for each character. Five illustrated interludes unlock with progress, can be skipped or replayed, and link to useful action screens. All 50 investigation spots share matching hand-drawn object icons in clue details, object descriptions, and evidence menus. The game is currently in Chinese; the [project introduction](../README.md#english) is available in Chinese and English and also appears in the in-game About window.

[Play the preview](https://www.iambrizo.com/mossvale/) · [Introduction and setup](../README.md#english)

Run `npm ci`, `npm run build`, and `npm start` from this directory, or use the corresponding commands at the repository root. The local service listens on `127.0.0.1:4331` and keeps saves in `.data/`.

`src/` contains the frontend, `server/` the backend, `shared/` the shared rules, and `public/` the production assets. Gameplay and implementation notes are in `docs/`; deployment and rollback records are in `deploy/README.md`.

**The Seventh Suspect** is available in 0.13.2: six chapters, six routes with a perspective change, eleven characters, and separate script saves. Any completed first route unlocks the remaining routes. Both stories share the interface and scene controls. The second story includes illustrated portraits and objects, narrated chapter comics and individual character voice directions. Each initial character has an eight-page first-person illustrated prologue introducing their past and reason for attending; later chapters and the investigator handoff use connected narrative prose. Role selection shows only the initial name. The hosted demo is on 0.15.0. See the [implementation notes](docs/suspect7/README.md).
