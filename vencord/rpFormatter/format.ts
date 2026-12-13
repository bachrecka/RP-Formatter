/*
 * RP Formatter
 * Copyright (C) 2026 Andrew Stahlecker
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Turns an RP-server style line into Discord markdown. Same rules as
// index.html and TotChat Log Viewer's parser.js:
//   "quotes"  speech        *stars*  emote (italic)
//   (ooc)     a "(" that opens the line, or "((" anywhere, through every ")"
//   bare text follows the mode: Asterisk => speech, Quote => emote

export type Mode = "Asterisk" | "Quote";
export type Style = "loud" | "quiet" | null;

type Seg = [kind: "speech" | "emote" | "ooc", text: string];

function rpSegments(text: string, mode: Mode): Seg[] {
    const bare = mode === "Quote" ? "emote" : "speech";
    const out: Seg[] = [];
    let buf = "";
    for (let i = 0; i < text.length;) {
        const c = text[i];
        if (c === '"' || c === "*") {
            let j = text.indexOf(c, i + 1);
            if (j < 0) j = text.length;
            if (buf.trim()) out.push([bare, buf]);
            buf = "";
            out.push([c === '"' ? "speech" : "emote", text.slice(i, j + 1)]);
            i = j + 1;
        } else {
            buf += c;
            i++;
        }
    }
    if (buf.trim()) out.push([bare, buf]);
    return out;
}

function oocStart(t: string) {
    const lead = t.length - t.trimStart().length;
    return t[lead] === "(" ? lead : t.indexOf("((");
}

function segments(text: string, mode: Mode): Seg[] {
    const out: Seg[] = [];
    let rest = text;
    while (rest) {
        const s = oocStart(rest);
        if (s < 0) { out.push(...rpSegments(rest, mode)); break; }
        if (s > 0) out.push(...rpSegments(rest.slice(0, s), mode));
        const close = rest.indexOf(")", s);
        let end: number;
        if (close < 0) end = rest.length;
        else { end = close; while (rest[end] === ")") end++; }
        out.push(["ooc", rest.slice(s, end)]);
        rest = rest.slice(end);
        if (!rest.trim()) break;
    }
    return out;
}

const md = (s: string) => s.replace(/([\\*_~`|])/g, "\\$1");

export interface FormatOptions {
    mode: Mode;
    style?: Style;
    name?: string;
    range?: string;
    quote?: boolean;
}

export function format(text: string, o: FormatOptions): string {
    type Part = { t: string; s: string; name?: string; };
    const lines: Part[][] = [[]];
    const cur = () => lines[lines.length - 1];
    let inChar = false;

    for (const [k, raw] of segments(text.replace(/\r\n?/g, "\n"), o.mode)) {
        if (k === "ooc") {
            const inner = raw.trim().replace(/^\(+/, "").replace(/\)+$/, "").trim();
            if (cur().length) lines.push([]);
            cur().push({ t: "ooc", s: inner });
            lines.push([]);
            continue;
        }
        const s = k === "emote" ? raw.trim().replace(/^\*/, "").replace(/\*$/, "").trim() : raw.trim();
        if (!s) continue;
        const l = cur();
        if (l.length && !/\s$/.test(l[l.length - 1].s)) l.push({ t: "sp", s: " " });
        l.push({ t: k === "emote" ? "emote" : o.style || "say", s });
        inChar = true;
    }

    let body = lines.filter(l => l.length);
    if (!body.length) return "";
    if (o.name) {
        if (!inChar) body = [[{ t: "ooc", s: body.map(l => l[0].s).join(" "), name: o.name }]];
        else body.find(l => l[0].t !== "ooc")!.unshift({ t: "name", s: o.name });
    }
    if (o.range && inChar) body.push([{ t: "range", s: o.range }]);

    const out = body.map(l => {
        if (l[0].t === "ooc" || l[0].t === "range") {
            const p = l[0];
            return "-# " + (p.name ? `**${md(p.name)}:** ` : "") + (p.t === "ooc" ? `((${md(p.s)}))` : md(p.s));
        }
        return l.map(p => ({
            name: `**${md(p.s)}:** `, sp: " ", say: md(p.s), emote: `*${md(p.s)}*`,
            loud: `***${md(p.s)}***`, quiet: `||${md(p.s)}||`
        } as Record<string, string>)[p.t]).join("").replace(/^([#>-])/, "\\$1");
    });
    return (o.quote ? out.map(l => "> " + l) : out).join("\n");
}
