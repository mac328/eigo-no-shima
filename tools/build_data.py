#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
words_src.txt / sent_src.txt / conv_src.txt を読んで data/*.json を書き出します。

使い方:  python tools/build_data.py

【ID の決めかた】
通し番号は使いません。単語や英文の中身から計算します。
  ・レコードID (id)  … 単語なら「英語＋カテゴリ」から計算。学習記録のキーになります。
  ・音声ID   (aid)  … 「英語」だけから計算。mp3 のファイル名になります。
こうしておくと、あとから単語を途中に足しても
ほかの単語の ID がズレません（＝音声も学習記録もこわれません）。
"""
import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
os.makedirs(DATA, exist_ok=True)


def h(prefix, *parts):
    key = "\u0001".join(p.strip().lower() for p in parts)
    return prefix + hashlib.sha1(key.encode("utf-8")).hexdigest()[:10]


def read_lines(name):
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        for raw in f:
            line = raw.rstrip("\n").strip()
            if line:
                yield line


# ---------- 単語 ----------
words, cats, cat_key = [], [], None
for line in read_lines("words_src.txt"):
    if line.startswith("#"):
        key, label = line[1:].split("|")
        cat_key = key
        cats.append({"key": key, "label": label})
        continue
    parts = line.split("|")
    if len(parts) < 3:
        raise ValueError("単語の行がおかしいです: " + line)
    en, ja, emoji = parts[0], parts[1], parts[2]
    words.append({
        "id": h("w", en, cat_key),
        "aid": h("a", en),
        "en": en, "ja": ja, "emoji": emoji, "cat": cat_key,
    })

# ---------- 例文 ----------
sentences, grammars, g_key = [], [], None
for line in read_lines("sent_src.txt"):
    if line.startswith("#s|"):
        _, key, label = line.split("|")
        g_key = key
        grammars.append({"key": key, "label": label})
        continue
    en, ja = line.split("|", 1)
    sentences.append({"id": h("s", en), "aid": h("a", en), "en": en, "ja": ja, "gram": g_key})

# ---------- 会話 ----------
conversations = []
for line in read_lines("conv_src.txt"):
    parts = line.split("|")
    if len(parts) != 5:
        raise ValueError("会話の行がおかしいです: " + line)
    q_en, q_ja, ok, ng1, ng2 = parts
    conversations.append({
        "id": h("c", q_en),
        "aid": h("a", q_en),
        "q": q_en, "qJa": q_ja,
        "choices": [ok, ng1, ng2],          # 0番が正解。出題時にシャッフルします
        "caid": [h("a", ok), h("a", ng1), h("a", ng2)],
    })


# ---------- あなうめ（空所補充） ----------
clozes, cgroups, cg_key = [], [], None
for line in read_lines("cloze_src.txt"):
    if line.startswith("#") and not line.startswith("#g|"):
        continue
    if line.startswith("#g|"):
        _, key, label = line.split("|")
        cg_key = key
        cgroups.append({"key": key, "label": label})
        continue
    parts = line.split("|")
    if len(parts) != 6:
        raise ValueError("あなうめの行がおかしいです: " + line)
    en, ja, ok, n1, n2, n3 = [x.strip() for x in parts]
    if "{}" not in en:
        raise ValueError("空所 {} がありません: " + line)
    full = en.replace("{}", ok)
    clozes.append({
        "id": h("z", en),
        "aid": h("a", full.replace('"', '')),
        "q": en, "ja": ja, "full": full,
        "choices": [ok, n1, n2, n3],       # 0番が正解。出題時にシャッフルします
        "grp": cg_key,
    })

# ---------- ならびかえ（語順整序） ----------
orders, ogroups, og_key = [], [], None
for line in read_lines("order_src.txt"):
    if line.startswith("#") and not line.startswith("#g|"):
        continue
    if line.startswith("#g|"):
        _, key, label = line.split("|")
        og_key = key
        ogroups.append({"key": key, "label": label})
        continue
    parts = line.split("|")
    if len(parts) < 2:
        raise ValueError("ならびかえの行がおかしいです: " + line)
    en, ja = parts[0].strip(), parts[1].strip()
    body = en.rstrip("?.!")
    tail = en[len(body):]
    tokens = body.split()
    if len(tokens) < 3:
        raise ValueError("単語が少なすぎます: " + line)
    if len(tokens) > 8:
        raise ValueError("単語が多すぎます（8語まで）: " + line)
    orders.append({
        "id": h("o", en),
        "aid": h("a", en),
        "en": en, "ja": ja,
        "tokens": tokens, "tail": tail,
        "grp": og_key,
    })

# ---------- ID の重複チェック ----------
def check_unique(items, label):
    seen = {}
    for it in items:
        if it["id"] in seen:
            raise ValueError("%s の ID が重複しています: %s / %s"
                             % (label, seen[it["id"]], it.get("en") or it.get("q")))
        seen[it["id"]] = it.get("en") or it.get("q")


check_unique(words, "単語")
check_unique(sentences, "例文")
check_unique(conversations, "会話")
check_unique(clozes, "あなうめ")
check_unique(orders, "ならびかえ")

# ---------- 音声マニフェスト（同じ英文は 1ファイルに まとめる） ----------
audio, seen = [], set()


def add_audio(aid, text):
    if aid not in seen:
        seen.add(aid)
        audio.append({"id": aid, "text": text})


for w in words:
    add_audio(w["aid"], w["en"])
for s in sentences:
    add_audio(s["aid"], s["en"])
for c in conversations:
    add_audio(c["aid"], c["q"])
    for i, ch in enumerate(c["choices"]):
        add_audio(c["caid"][i], ch)
for z in clozes:
    add_audio(z["aid"], z["full"].replace('"', ''))
for o in orders:
    add_audio(o["aid"], o["en"])


def dump(name, obj):
    path = os.path.join(DATA, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print("  %-22s %6d 件  %7.1f KB" % (name, len(obj), os.path.getsize(path) / 1024))


print("\nデータを作りました:")
dump("words.json", words)
dump("categories.json", cats)
dump("sentences.json", sentences)
dump("grammars.json", grammars)
dump("conversations.json", conversations)
dump("clozes.json", clozes)
dump("cloze_groups.json", cgroups)
dump("orders.json", orders)
dump("order_groups.json", ogroups)
dump("audio_manifest.json", audio)

old = os.path.join(DATA, "audio_alias.json")
if os.path.exists(old):
    os.remove(old)
    print("  audio_alias.json は不要になったので削除しました")

print("\n  必要な音声ファイル: %d 個" % len(audio))
print("  つぎは  python tools/make_audio.py  を実行してください。\n")
