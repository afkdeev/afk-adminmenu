const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));
const list = (dir) => fs.readdirSync(path.join(root, dir)).map((name) => `${dir}/${name}`);
const placeholders = (text) => (String(text).match(/\{\w+\}/g) || []).sort().join();

const problems = [];
const manifest = JSON.parse(read("package.json"));
const { files, serverScripts, clientScripts } = manifest.mafiahub;

for (const file of [...files, ...serverScripts, ...clientScripts]) {
  if (!exists(file)) problems.push(`package.json lists ${file}, which does not exist`);
}
for (const file of [...list("ui/lang"), ...list("ui/img")]) {
  if (!files.includes(file)) problems.push(`${file} is not in package.json, so clients never receive it`);
}

const gameScripts = [...list("server"), ...list("client")].filter((file) => file.endsWith(".js"));
for (const file of [...gameScripts, "ui/app.js", ...list("ui/lang")]) {
  try {
    new vm.Script(read(file), { filename: file });
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
  }
}
for (const file of gameScripts) {
  if (/[^\t\n\r\x20-\x7e]/.test(read(file))) problems.push(`${file} has non-ASCII characters, which the game's script engine rejects`);
}

const context = vm.createContext({});
context.window = context;
for (const file of list("ui/lang")) vm.runInContext(read(file), context, { filename: file });
const { en, ...translations } = context.LANG;
const page = read("ui/index.html");
for (const code of Object.keys(context.LANG)) {
  if (!page.includes(`lang/${code}.js`)) problems.push(`ui/index.html does not load lang/${code}.js`);
}
for (const [code, texts] of Object.entries(translations)) {
  for (const key of Object.keys(en)) {
    if (!(key in texts)) problems.push(`${code}: ${key} is missing`);
    else if (placeholders(en[key]) !== placeholders(texts[key])) problems.push(`${code}: ${key} has different placeholders than English`);
  }
  for (const key of Object.keys(texts)) {
    if (!(key in en)) problems.push(`${code}: ${key} does not exist in English`);
  }
}

if (!read("CHANGELOG.md").includes(`## ${manifest.version} `)) problems.push(`CHANGELOG.md has no entry for ${manifest.version}`);
if (!read("README.md").includes(`afk-adminmenu-${manifest.version}.zip`)) problems.push(`README.md does not name the ${manifest.version} download`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${gameScripts.length} game scripts, ${Object.keys(context.LANG).length} languages with ${Object.keys(en).length} texts: ok`);
