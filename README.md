# RP Formatter

A small page for roleplaying in Discord DMs without a bot. Type a line the
way you would on an RP server, pick a command, and copy ready-made Discord
text to paste as your own message.

It reads a line with the same rules as
[TotChat Log Viewer](https://github.com/Bachrecka/TotChat-Log-Viewer):

| You type | Pastes as |
|---|---|
| `"Stay back."` | speech |
| `*draws her blade*` | emote, in italics |
| `((brb))`, or a line starting with `(` | out of character, small grey (`-#`) |
| `Kira:` at the start | switches to that character |

| Command | Plain text is | Speech looks like |
|---|---|---|
| RP | the character's setting | normal |
| Emote | an emote | normal (`"quoted"`) |
| Say | speech | normal |
| Yell | speech | bold italic, tagged Shout |
| Whisper | speech | a spoiler friends tap to read, tagged Whisper |

Options: show the character's name, add a `>` quote bar, pick a range tag,
and clear the line after copying.

Characters are saved in your browser (localStorage), so each device keeps
its own list.

Vibe coded with Claude as a tool to make my own life easier.

## Use it

Open `index.html` in a browser, or turn on GitHub Pages for this repo
(Settings → Pages → Deploy from a branch → `main`, `/ (root)`) and use it at
`https://bachrecka.github.io/RP-Formatter/` from any device.

Everything is in the one file: no build step, no server, nothing sent anywhere.

## Vencord plugin (Vesktop and other Vencord-based clients)

`vencord/rpFormatter/` does the same thing inside Discord. It adds `/rp`,
`/emote`, `/say`, `/yell` and `/whisper`, which send the formatted line as
**your own message**: no bot, no "used /rp" line, nothing to host. It can
also format ordinary messages that start with one of your characters'
names, like `Kira: "Hi" *waves*`.

Friends see normal Discord formatting, so they don't need the plugin to
read your posts. Discord's own `/me` already sends italics, so the plugin
doesn't add one.

Client mods are against Discord's Terms of Service. Use at your own risk.

### Install (Vesktop)

Vencord only loads user plugins from a source build:

```bash
git clone https://github.com/Vendicated/Vencord.git
cd Vencord
pnpm install --frozen-lockfile
cp -r /path/to/RP-Formatter/vencord/rpFormatter src/userplugins/
pnpm build
```

In Vesktop's settings, set the Vencord location to that clone's `dist`
folder and restart. Then turn on **RPFormatter** under Plugins and fill in
its settings:

- **Characters**: comma separated; add `:Quote` for one whose plain text is
  an emote, e.g. `Kira, Bran:Quote`
- **Default character**, **Show name**, **Quote bar**, **Auto format**

After pulling a newer version, copy the folder again and run `pnpm build`.

### Install (GoofCord)

GoofCord loads Vencord as a browser bundle from its assets folder, so build
that bundle with the plugin in it and swap it in:

```bash
cd Vencord          # the clone from above, with rpFormatter in src/userplugins
pnpm buildWebStandalone --skip-extension
find ~ -type d -path "*GoofCord/assets" 2>/dev/null   # find GoofCord's assets folder
```

1. In GoofCord's settings, under **External Assets**, remove the
   **Vencord** and **VencordStyles** entries. Keep PreVencord and
   PostVencord.
2. Copy `dist/browser.js` and `dist/browser.css` into that assets folder as
   `RPVencord.js` and `RPVencord.css`. GoofCord loads every `.js` and `.css`
   there and only deletes files it downloaded itself.
3. Restart GoofCord, then turn on **RPFormatter** under Plugins.

Don't leave a second Vencord or Equicord in the assets folder: GoofCord warns
about duplicates. Rebuild and copy again to update Vencord itself.

## Licence

GPL-3.0-or-later. See `LICENSE`.
