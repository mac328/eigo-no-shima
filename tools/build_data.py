#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
words_src.txt / sent_src.txt / conv_src.txt を読んで
data/*.json と data/audio_manifest.json を書き出します。

使い方:  python tools/build_data.py
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
os.makedirs(DATA, exist_ok=True)


def read_lines(name):
    path = os.path.join(HERE, name)
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.rstrip("\n").strip()
            if line:
                yield line


# ---------- 単語 ----------
words = []
cats = []
cat_key = None
n = 0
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
    n += 1
    words.append({
        "id": "w%04d" % n,
        "en": en,
        "ja": ja,
        "emoji": emoji,
        "cat": cat_key,
    })

# ---------- 例文 ----------
sentences = []
grammars = []
g_key = None
n = 0
for line in read_lines("sent_src.txt"):
    if line.startswith("#s|"):
        _, key, label = line.split("|")
        g_key = key
        grammars.append({"key": key, "label": label})
        continue
    en, ja = line.split("|", 1)
    n += 1
    sentences.append({
        "id": "s%04d" % n,
        "en": en,
        "ja": ja,
        "gram": g_key,
    })

# ---------- 会話（リスニング応答選択） ----------
conversations = []
n = 0
for line in read_lines("conv_src.txt"):
    parts = line.split("|")
    if len(parts) != 5:
        raise ValueError("会話の行がおかしいです: " + line)
    q_en, q_ja, ok, ng1, ng2 = parts
    n += 1
    conversations.append({
        "id": "c%04d" % n,
        "q": q_en,
        "qJa": q_ja,
        "choices": [ok, ng1, ng2],   # 0番が正解。出題時にシャッフルします
    })

# ---------- 音声マニフェスト ----------
audio = []
for w in words:
    audio.append({"id": w["id"], "text": w["en"]})
for s in sentences:
    audio.append({"id": s["id"], "text": s["en"]})
for c in conversations:
    audio.append({"id": c["id"] + "q", "text": c["q"]})
    for i, ch in enumerate(c["choices"]):
        audio.append({"id": "%s%d" % (c["id"], i), "text": ch})

# 同じ英文が重複していたら 1 つにまとめる（音声ファイルの節約）
seen = {}
dedup = []
for a in audio:
    key = a["text"].lower()
    if key in seen:
        continue
    seen[key] = a["id"]
    dedup.append(a)

# 重複していた分は「どの mp3 を鳴らすか」の対応表にする
alias = {}
for a in audio:
    key = a["text"].lower()
    if seen[key] != a["id"]:
        alias[a["id"]] = seen[key]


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
dump("audio_manifest.json", dedup)
dump("audio_alias.json", alias)
print("\n  音声ファイルの数: %d 個（重複を除いた数）" % len(dedup))
print("  つぎは  python tools/make_audio.py  を実行してください。\n")
