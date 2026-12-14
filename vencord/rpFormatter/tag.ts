/*
 * RP Formatter
 * Copyright (C) 2026 Andrew Stahlecker
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// A hidden style tag at the end of a post, so other RPFormatter users can
// show the character's colour and portrait. It is made of zero-width
// characters, which Discord shows as nothing, so people without the plugin
// see the plain post.

const START = "⁣⁣";
const DIGITS = ["​", "‌", "‍", "⁠"]; // base 4

export interface StyleTag { color?: string; avatar?: string; emote?: string; }

const HEX = /^[0-9a-f]{6}$/i;
// Characters safe to drop into a CSS url("...").
const SAFE_URL = /^https:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&*+,;=%]+$/;

export function cleanColor(v?: string) {
    const c = (v ?? "").trim().replace(/^#/, "");
    return HEX.test(c) ? c.toLowerCase() : undefined;
}

export function cleanAvatar(v?: string) {
    const a = (v ?? "").trim();
    return a.length <= 300 && SAFE_URL.test(a) ? a : undefined;
}

export function encodeTag(tag: StyleTag): string {
    const color = cleanColor(tag.color), avatar = cleanAvatar(tag.avatar), emote = cleanColor(tag.emote);
    if (!color && !avatar && !emote) return "";
    const text = [color && `c=${color}`, emote && `e=${emote}`, avatar && `a=${avatar}`].filter(Boolean).join("\n");
    let out = START;
    for (const b of new TextEncoder().encode(text)) {
        for (let shift = 6; shift >= 0; shift -= 2) out += DIGITS[(b >> shift) & 3];
    }
    return out;
}

export function decodeTag(content: string): StyleTag | null {
    const at = content.lastIndexOf(START);
    if (at < 0) return null;
    const bytes: number[] = [];
    let cur = 0, n = 0;
    for (const ch of content.slice(at + START.length)) {
        const d = DIGITS.indexOf(ch);
        if (d < 0) break;
        cur = (cur << 2) | d;
        if (++n === 4) { bytes.push(cur); cur = 0; n = 0; }
    }
    if (!bytes.length) return null;
    const tag: StyleTag = {};
    for (const line of new TextDecoder().decode(new Uint8Array(bytes)).split("\n")) {
        if (line.startsWith("c=")) tag.color = cleanColor(line.slice(2));
        else if (line.startsWith("e=")) tag.emote = cleanColor(line.slice(2));
        else if (line.startsWith("a=")) tag.avatar = cleanAvatar(line.slice(2));
    }
    return tag.color || tag.avatar || tag.emote ? tag : null;
}
