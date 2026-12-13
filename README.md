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

## Licence

GPL-3.0-or-later. See `LICENSE`.
