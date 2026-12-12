# afk-adminmenu

Admin menu for **ArcaneMP** (Hogwarts Legacy multiplayer). Press F6 to open it, F7 to fly.
It runs on its own: no other resource is required.

![Player actions](docs/players.png)

## Features

**No-clip**
- Fly through walls in the direction you look, with adjustable speed
- Your character turns semi-transparent using the game's own Disillusionment effect
- Hidden from every other player and invulnerable while flying, until you have landed (hiding can be turned off)
- Puts you on the ground when you turn it off, and waits for the ground to load first

**Players**
- Go to, bring, send back, spectate
- Heal, revive, private message, fix appearance
- Freeze, warn, mute, jail, kill, kick, timed or permanent ban
- God mode, invisibility, slap, ragdoll
- Size (the camera adapts), 60+ animal forms, body effect, house, max health, damage, broom speed
- Warning history and private staff notes
- Player markers with name, distance and health, visible through walls

**Teleport**
- Saved places, map waypoint, coordinates, return to previous position

**World**
- Weather, time, time speed, season
- Castle decorations, Great Hall food and banners, common rooms, player collision
- House points

**Spells**
- Give or take any spell, grouped by type with the game's icons, or all at once

**Creatures and items**
- Spawn beasts and enemies with amount and size, then remove them all at once
- All 1846 items the game can put in an inventory, with images, categories and search
- Give items and spells to yourself or anyone online: type their player ID, pick them from the list, or start from their player page

**Server**
- Announcements (info or warning, signed or not), heal, bring or kick everyone
- Maintenance mode: only staff can join
- `/report` system: claim, reply, go to the player, close
- Ban list, and bans for players who already left

**Staff**
- Roles with separate permissions: helper, moderator, admin, owner. You can edit them or add your own
- Staff cannot act on someone of equal or higher rank
- Every permission is checked on the server, with rate limiting
- Searchable action log and optional Discord webhook

**Interface**
- English, Türkçe, Deutsch, Français, Español, Русский, ไทย. Each player picks their own
- Global search for players, pages and actions
- Torn-edge panels, diamond-framed powers and a clickable day curve for the time
- Accent colour, menu size and background opacity

| | |
|---|---|
| ![Overview](docs/home.png) | ![Self](docs/self.png) |
| ![World](docs/world.png) | ![Items](docs/items.png) |
| ![Spells](docs/spells.png) | ![Creatures](docs/creatures.png) |

## Install

1. Download `afk-adminmenu-1.1.1.zip` from [Releases](../../releases) and extract it into `resources/`. The folder must be named `afk-adminmenu`.
2. Start the server and join it, then make yourself owner from the **server console**:

       aam owner <player id or accountId>

   `aam unowner <id>` removes it. Other staff are given roles in the menu (Staff page).

## Keys and commands

| | |
|---|---|
| F6 or `/adminmenu` | Open the menu |
| F7 | No-clip on/off |
| W A S D, Space, Ctrl | Fly, up, down |
| Shift, Alt, mouse wheel | Faster, slower, change speed |
| `/` or Ctrl+K in the menu | Search players, pages, actions |
| `/report <text>` | Any player: call staff |

## Settings

`data/afk-adminmenu.json` is created on first start. Edit it and restart the resource.

- `language`: default language (`en`, `tr`, `de`, `fr`, `es`, `ru`, `th`)
- `keys`, `commands`: change them if another resource uses the same ones
- `roles`: name, level and permissions. Staff can only act on players with a lower level. `*` means everything
- `noclip`: speed (cm/s), transparency effect, hide from others, land on ground
- `webhook`: optional Discord webhook. Staff actions and player names are sent there. Empty means off
- `icons`: address the item, spell and creature images are loaded from. No images are included in this resource. Empty means simple symbols are shown
- `hmpAdminBridge`: gives roles to existing hmp-admin staff (`admin.ban` becomes owner by default). Set it to `{}` to turn it off

Bans, roles, warnings and notes are in `data/afk-adminmenu-state.json`, the action log in `data/afk-adminmenu-log.jsonl`. Do not share these files.

## Optional resources

Used when present: hmp-core (character names), hmp-admin (roles), hmp-world, hmp-inventory, hmp-houses, hmp-spells (spells are saved per character; without it they are saved per account).

## For developers

```js
const { admin } = Imports.get("afk-adminmenu");
admin.isMuted(player);            // boolean
await admin.role(player);
await admin.can(player, "kick");
admin.isNoclip(player);
```

Mute turns off voice by itself. For text chat, your chat resource must check `admin.isMuted(player)`.

New language: copy `ui/lang/en.js`, translate it, then add it to `package.json` and `ui/index.html`. `node scripts/check.js` tells you about missing texts and files.

The Cinzel font is under the SIL Open Font License (`ui/OFL-Cinzel.txt`).

---

# Türkçe

ArcaneMP için tek başına çalışan yönetim menüsü. Başka script gerektirmez.

1. `afk-adminmenu` klasörünü `resources/` içine koy (klasör adını değiştirme), sunucuyu başlat.
2. Oyuna gir, sonra **sunucu konsoluna** yaz: `aam owner <oyuncu numarası veya accountId>`
3. Menü F6, noclip F7. Diğer yetkililere menüdeki Ekip sayfasından rütbe verilir.

Dil, tuşlar, rütbeler ve noclip ayarları `data/afk-adminmenu.json` dosyasındadır. Değişiklikten sonra scripti yeniden başlat.
Oyuncular `/report <mesaj>` ile yetkili çağırır. Susturma sesi kendisi kapatır; yazılı sohbet için sohbet scriptinin `admin.isMuted(player)` kontrolü yapması gerekir.
`hmpAdminBridge`, hmp-admin yetkililerine otomatik rütbe verir; istemiyorsan `{}` yap.
`data/` içindeki kayıt dosyalarını paylaşma.
