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
`/emote`, `/me`, `/say`, `/yell` and `/whisper`, which send the formatted line as
**your own message**: no bot, no "used /rp" line, nothing to host. It can
also format ordinary messages that start with one of your characters'
names, like `Kira: "Hi" *waves*`.

Friends see normal Discord formatting, so they don't need the plugin to
read your posts. Friends who also have the plugin see your posts in your
character's colour, with coloured emotes, a side bar and portrait. That comes from an
invisible tag at the end of the post (zero-width characters), which
everyone else sees as nothing. `/me` is the same as `/emote`. It replaces Discord's built-in `/me` (which
only italicises the line) while the plugin is on, and gives it back when
you turn the plugin off.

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

- **Characters**: separated by `;`, each a name followed by optional
  `| Quote` (plain text is an emote), `| #colour` (name and side bar),
  `| emote #colour` and `| portrait link`:
  `Kira | #8a2be2 | emote #8ab0db | https://i.imgur.com/abc.png; Bran | Quote | #c27c0e`
- **Emote colour**: colour for emotes, TotChat's blue `#8ab0db` by default.
  Sent with your posts unless the character has its own
- **Default character**, **Show name**, **Quote bar**, **Auto format**
- **Send style**: add the invisible colour and portrait tag to your posts
- **Show styles**: show tagged posts from other plugin users in colour

Portraits load from the link in the tag, so use an image host that allows
hotlinking (Imgur and Discord's own CDN links work in most cases).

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
