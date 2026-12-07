// Varsayilan ayarlar. Ilk acilista data/afk-adminmenu.json olarak yazilir; degisiklik orada yapilir.
// Default settings. Written to data/afk-adminmenu.json on first start; edit that file, not this one.
module.exports = {
  version: 2,
  language: "en",
  keys: { menu: "f6", noclip: "f7" },
  commands: { menu: "adminmenu", report: "report" },
  owners: [],
  hmpAdminBridge: { "admin.ban": "owner", "admin.groups": "admin", "admin.kick": "moderator" },
  roles: {
    helper: { level: 1, perms: ["view", "goto", "spectate", "message", "reports", "noclip", "esp"] },
    moderator: { level: 2, perms: ["view", "goto", "bring", "spectate", "message", "reports", "noclip", "esp", "freeze", "heal", "warn", "kick", "mute", "jail", "notes", "invisible", "teleport", "announce", "bans"] },
    admin: { level: 3, perms: ["view", "goto", "bring", "spectate", "message", "reports", "noclip", "esp", "freeze", "heal", "warn", "kick", "mute", "jail", "notes", "invisible", "teleport", "announce", "bans", "ban", "god", "kill", "fun", "world", "spawn", "items", "spells", "stats", "logs", "locations"] },
    owner: { level: 4, perms: ["*"] }
  },
  noclip: { speed: 2500, boost: 4, slow: 0.2, min: 200, max: 20000, effect: "Disillusionment", hideFromOthers: true, landOnGround: true },
  jail: { x: null, y: null, z: null, radius: 400 },
  webhook: "",
  icons: "https://cdn.tools.deniz.cyou/icons/items/",
  reportCooldownSec: 60,
  maxSpawn: 60,
  locations: [],
  weathers: ["Clear", "LightClouds_01", "Overcast_01", "Overcast_Windy_01", "Misty_01", "LightRain_01", "Rainy", "Stormy_01", "StormyLarge_01", "SnowLight_01", "Snow_01", "ForbiddenForest_01"],
  npcs: ["Goblin_Grunt", "Goblin_Assassin", "Goblin_Mage", "Goblin_Sniper", "Goblin_Chieftain", "Poacher_Grunt", "Poacher_Soldier", "Poacher_Mage", "Poacher_Sniper", "Poacher_Tank", "Poacher_Captain", "Inferius", "Spider_Venomous", "Troll_Forest"],
  skinEffects: ["Disillusionment", "StoneSkin", "FelixFelicis", "Outline", "DeepFreeze", "Petrificus", "Thunderbrew", "ProtegoBlue", "ProtegoRed", "Glow", "Snow", "Bloat"],
  forms: ["GreyCat", "Owl", "Rat", "Toad", "Hare", "Chicken", "Deer", "Sheep", "Niffler", "Kneazle", "Mooncalf", "Puffskein", "Unicorn", "Thestral", "Hippogriff", "Phoenix"]
};
