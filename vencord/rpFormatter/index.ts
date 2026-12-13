/*
 * RP Formatter
 * Copyright (C) 2026 Andrew Stahlecker
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ApplicationCommandInputType, ApplicationCommandOptionType, findOption, sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { sendMessage } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { Command } from "@vencord/discord-types";
import { FluxDispatcher, MessageActions, PendingReplyStore } from "@webpack/common";

import { format, Mode, Style } from "./format";

const settings = definePluginSettings({
    characters: {
        type: OptionType.STRING,
        description: "Your characters, comma separated. Add :Quote for one whose plain text is an emote, e.g. Kira, Bran:Quote",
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
    autoFormat: {
        type: OptionType.BOOLEAN,
        description: "Format ordinary messages that start with one of your characters' names, like Kira: \"Hi\" *waves*",
        default: true
    }
});

interface Character { name: string; mode: Mode; }

function characters(): Character[] {
    return settings.store.characters.split(",").map(s => s.trim()).filter(Boolean).map(s => {
        const [name, mode] = s.split(":").map(x => x.trim());
        return { name, mode: /^quote$/i.test(mode ?? "") ? "Quote" : "Asterisk" } as Character;
    });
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
    return format(text, {
        mode: forced ?? ch?.mode ?? "Asterisk",
        style,
        name: settings.store.showName ? ch?.name : undefined,
        range,
        quote: settings.store.quoteBar
    });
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
    description: "Roleplay commands (/rp, /emote, /say, /yell, /whisper) that send RP-server style lines as formatted messages from you",
    tags: ["Chat", "Commands"],
    authors: [{ name: "Bachrecka", id: 0n }],
    settings,

    commands: [
        makeCommand("rp", "Post in character; plain text follows the character's setting", null, null),
        makeCommand("emote", "Plain text is an emote; \"quoted\" text is speech", "Quote", null),
        makeCommand("say", "Plain text is speech; *starred* text is an emote", "Asterisk", null),
        makeCommand("yell", "Speech in bold italics, tagged Shout", "Asterisk", "loud", "Shout"),
        makeCommand("whisper", "Speech hidden in a spoiler, tagged Whisper", "Asterisk", "quiet", "Whisper")
    ],

    onBeforeMessageSend(_, msg) {
        if (!settings.store.autoFormat) return;
        const pre = namePrefix(msg.content);
        if (!pre) return;
        const out = render(msg.content, null, null, undefined);
        if (out) msg.content = out;
    }
});
