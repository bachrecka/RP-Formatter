/*
 * RP Formatter
 * Copyright (C) 2026 Andrew Stahlecker
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, BUILT_IN, findOption, sendBotMessage, VencordCommand } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { Command } from "@vencord/discord-types";
import { FluxDispatcher, MessageActions, PendingReplyStore } from "@webpack/common";

import { format, Mode, Style } from "./format";
import { cleanAvatar, cleanColor, decodeTag, encodeTag } from "./tag";

const settings = definePluginSettings({
    characters: {
        type: OptionType.STRING,
        description: "Your characters, separated by ; with optional | Quote, | #colour, | emote #colour and | portrait link, e.g. Kira | #8a2be2 | emote #8ab0db | https://i.imgur.com/abc.png; Bran | Quote | #c27c0e",
        default: ""
    },
    defaultCharacter: {
        type: OptionType.STRING,
        description: "Character used when you don't pick one or start with Name:",
        default: ""
    },
    showName: {
        type: OptionType.BOOLEAN,
        description: "Start each post with the character's name in bold",
        default: true
    },
    quoteBar: {
        type: OptionType.BOOLEAN,
        description: "Put a > quote bar down the side of each post",
        default: false
    },
    emoteColor: {
        type: OptionType.STRING,
        description: "Colour for emotes in RP posts, like TotChat's blue (#8ab0db). Sent with your posts unless a character sets its own; also used for posts that don't say",
        default: "#8ab0db"
    },
    sendStyle: {
        type: OptionType.BOOLEAN,
        description: "Add an invisible tag with your character's colours and portrait, for friends who also use RPFormatter",
        default: true
    },
    showStyles: {
        type: OptionType.BOOLEAN,
        description: "Show RP posts from RPFormatter users with coloured emotes and their character's colour, side bar and portrait",
        default: true
    },
    autoFormat: {
        type: OptionType.BOOLEAN,
        description: "Format ordinary messages that start with one of your characters' names, like Kira: \"Hi\" *waves*",
        default: true
    }
});

interface Character { name: string; mode: Mode; color?: string; emote?: string; avatar?: string; }

// "Kira | #8a2be2 | https://…; Bran | Quote" — fields after the name in any order.
function characters(): Character[] {
    return settings.store.characters.split(";").map(s => s.trim()).filter(Boolean).map(entry => {
        const [name, ...fields] = entry.split("|").map(x => x.trim());
        const ch: Character = { name, mode: "Asterisk" };
        for (const f of fields) {
            const em = /^emote\s+(\S+)$/i.exec(f);
            if (/^quote$/i.test(f)) ch.mode = "Quote";
            else if (em && cleanColor(em[1])) ch.emote = cleanColor(em[1]);
            else if (cleanColor(f)) ch.color = cleanColor(f);
            else if (cleanAvatar(f)) ch.avatar = cleanAvatar(f);
        }
        return ch;
    }).filter(c => c.name);
}

const find = (name?: string) =>
    name ? characters().find(c => c.name.toLowerCase() === name.trim().toLowerCase()) : undefined;

// "Kira: rest" when Kira is one of your characters.
function namePrefix(text: string): [Character, string] | null {
    const m = /^\s*([^:\n"*()]{1,40}):\s*([\s\S]*)$/.exec(text);
    const ch = m && find(m[1]);
    return ch ? [ch, m![2]] : null;
}

const RANGES = ["Whisper", "Say", "Shout", "Far", "Very far"];

function render(text: string, forced: Mode | null, style: Style, range: string | undefined, picked?: string) {
    let ch = find(picked);
    if (!ch) {
        const pre = namePrefix(text);
        if (pre) [ch, text] = pre;
    }
    ch ??= find(settings.store.defaultCharacter) ?? characters()[0];
    const out = format(text, {
        mode: forced ?? ch?.mode ?? "Asterisk",
        style,
        name: settings.store.showName ? ch?.name : undefined,
        range,
        quote: settings.store.quoteBar
    });
    if (!out || !settings.store.sendStyle) return out;
    return out + encodeTag({ color: ch?.color, avatar: ch?.avatar, emote: ch?.emote ?? settings.store.emoteColor });
}

// Receiving side: one stylesheet, a few rules per tagged message, keyed by
// Discord's message-content-<id> element.
let discordMe: VencordCommand | null = null;
const rules = new Map<string, string>();
let sheet: HTMLStyleElement | null = null;

function styleFor(id: string, content: string) {
    const tag = decodeTag(content);
    const key = `#message-content-${id}`;
    let css = "";
    if (tag) {
        if (tag.color) {
            css += `${key}{border-left:4px solid #${tag.color};padding-left:8px}`;
            css += `${key}>strong:first-child,${key}>blockquote>strong:first-child{color:#${tag.color}}`;
        }
        const emote = tag.emote ?? cleanColor(settings.store.emoteColor);
        // Emotes are <em>; skip the bold italic of /yell, which is <em><strong> or <strong><em>.
        if (emote) css += `${key} em:not(:has(strong)):not(strong em){color:#${emote}}`;
        if (tag.avatar) {
            css += `${key}::before{content:"";float:right;width:40px;height:40px;margin:0 0 4px 8px;border-radius:6px;background:url("${tag.avatar}") center/cover no-repeat}`;
        }
    }
    if ((rules.get(id) ?? "") === css) return;
    if (css) rules.set(id, css); else rules.delete(id);
    if (sheet) sheet.textContent = [...rules.values()].join("\n");
}

function makeCommand(name: string, description: string, forced: Mode | null, style: Style, defaultRange?: string): Command {
    return {
        name,
        description,
        inputType: ApplicationCommandInputType.BUILT_IN,
        options: [
            { name: "text", description: '"Speech" *emote* ((ooc))', type: ApplicationCommandOptionType.STRING, required: true },
            { name: "character", description: "Character name (default: your default character)", type: ApplicationCommandOptionType.STRING, required: false },
            {
                name: "range", description: "Tag shown under the post", type: ApplicationCommandOptionType.STRING, required: false,
                choices: RANGES.map(r => ({ name: r, label: r, displayName: r, value: r }))
            }
        ],
        execute(args, { channel }) {
            const content = render(
                findOption(args, "text", ""),
                forced, style,
                findOption<string>(args, "range") ?? defaultRange,
                findOption<string>(args, "character")
            );
            if (!content) return sendBotMessage(channel.id, { content: "Nothing to send." });

            // Commands don't send on their own: send the text as your message, keeping any reply.
            sendMessage(
                channel.id,
                { content },
                false,
                MessageActions.getSendMessageOptionsForReply(PendingReplyStore.getPendingReply(channel.id))
            ).then(() => FluxDispatcher.dispatch({ type: "DELETE_PENDING_REPLY", channelId: channel.id }));
        }
    };
}

export default definePlugin({
    name: "RPFormatter",
    description: "Roleplay commands (/rp, /emote, /me, /say, /yell, /whisper) that send RP-server style lines as formatted messages from you, and show other RPFormatter users' posts in their character's colours",
    tags: ["Chat", "Commands"],
    authors: [{ name: "Bachrecka", id: 0n }],
    settings,

    commands: [
        makeCommand("rp", "Post in character; plain text follows the character's setting", null, null),
        makeCommand("emote", "Plain text is an emote; \"quoted\" text is speech", "Quote", null),
        makeCommand("me", "Same as /emote: plain text is an emote; \"quoted\" text is speech", "Quote", null),
        makeCommand("say", "Plain text is speech; *starred* text is an emote", "Asterisk", null),
        makeCommand("yell", "Speech in bold italics, tagged Shout", "Asterisk", "loud", "Shout"),
        makeCommand("whisper", "Speech hidden in a spoiler, tagged Whisper", "Asterisk", "quiet", "Whisper")
    ],

    start() {
        // Take Discord's own /me out so ours can register (Vencord won't add a
        // second command with the same name). It's put back when we stop.
        const i = BUILT_IN?.findIndex(c => !c.isVencordCommand && (c.untranslatedName || c.displayName || c.name) === "me") ?? -1;
        if (i >= 0) discordMe = BUILT_IN.splice(i, 1)[0];

        sheet = document.createElement("style");
        sheet.id = "rpformatter-styles";
        document.head.appendChild(sheet);
    },

    stop() {
        // Vencord unregisters our commands right after stop(); restore Discord's /me after that.
        const me = discordMe;
        discordMe = null;
        if (me) setTimeout(() => { if (!BUILT_IN.some(c => c.name === "me")) BUILT_IN.push(me); }, 0);

        sheet?.remove();
        sheet = null;
        rules.clear();
    },

    renderMessageAccessory(props) {
        const msg = props.message;
        if (settings.store.showStyles && msg?.id && typeof msg.content === "string" && !props.isMessageSnapshot) {
            if (msg.content.includes("\u2063\u2063") || rules.has(msg.id)) styleFor(msg.id, msg.content);
        }
        return null;
    },

    onBeforeMessageSend(_, msg) {
        if (!settings.store.autoFormat) return;
        const pre = namePrefix(msg.content);
        if (!pre) return;
        const out = render(msg.content, null, null, undefined);
        if (out) msg.content = out;
    }
});
