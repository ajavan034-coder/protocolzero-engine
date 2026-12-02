# Persian subtitles for the HEADPHONE short (bright yellow, bold, thick black outline, lower third, no final period/comma)
# + the end card (same as parasite/moon). Words = the corrected transcript (transcript_corrected.txt); times = whisper word
# starts (segs.json), each corrected line mapped onto its whisper segment.
import json, re
V = 2913 / 30; END = V + 2.6
segs = json.load(open('segs.json'))
# corrected text per whisper segment (same order, same count); where my word count differs from whisper's, times are spread
FIX = [
 "اگه یه نفر چهار سال تموم، هر روز صبح بهت بگه دوستت دارم و تو هیچی نگی، فکر می‌کنید تا کی صبر می‌کنه؟",
 "من هر روز صبح با هدفون می‌رم مدرسه",
 "هدفونم از کلاس هفتم خرابه",
 "همون سالی که سگم مرد",
 "سگم که مرد انگاری یه چیزی تو منم مرد",
 "از اون روز هدفونمو می‌ذارم روی گوشم و وانمود می‌کنم هیچی نمی‌شنوم",
 "اسمش شکوهه",
 "خوشگل‌ترین و باهوش‌ترین دختر مدرسه‌ست",
 "هر روز صبح کنارم راه می‌ره",
 "تو چهار سال توی مدرسه فقط یه کلمه رو با صدای بلند گفته",
 "ببخشید",
 "ولی کنار من حرفاش تموم نمی‌شه",
 "از گربه‌ش می‌گه، از خوابای بدش می‌گه",
 "و هر روز یه جمله رو تکرار می‌کنه",
 "دوشنبه آروم زیر لب گفت دوستت دارم",
 "من تکون نخوردم",
 "سه‌شنبه دو بار گفت",
 "دستم عرق کرد",
 "الکی هدفونمو جابه‌جا کردم",
 "چهارشنبه کل شب درباره‌ی نهنگا خونده بود",
 "ازم پرسید نهنگ مورد علاقه‌ت چیه",
 "همون روز وسط مانور آتش‌نشانی دستشو گرفتم",
 "هیچی نگفتم",
 "پنجشنبه تو اتوبوس خوابش برد",
 "تو خواب درباره‌ی نهنگا حرف می‌زد",
 "جمعه صبح، جلوی آینه وایستادم و به خودم گفتم",
 "امروز جوابشو می‌دم",
 "هدفونو از گوشم برداشتم و گفتم",
 "منم دوستت دارم",
 "شکوه وایستاد",
 "صورتش سرخ شد",
 "دستشو گذاشت روی صورتش",
 "بعد دوید وسط خیابون و داد زد",
 "دوستت دارم",
 "صدای ترمز اومد",
 "و بعدش",
 "سکوت",
 "روی سنگ قبرش",
 "یه نهنگ کشیده بودن",
 "حالا هر روز صبح با هدفون می‌رم مدرسه",
 "و هنوز صداشو می‌شنوم که می‌گه",
 "دوستت دارم",
 "تکون نمی‌خورم",
 "که صداش قطع نشه",
 "ولی یه سؤالی هست که هر روز از خودم می‌پرسم",
 "اگه یه صبح صداشو نشنوم چی؟",
]
assert len(FIX) == len(segs), (len(FIX), len(segs))
END_BAD = {"فکر", "می‌کنید", "مورد", "سگم", "دوستت", "تا", "زیر", "فقط", "درباره‌ی", "نهنگ", "مانور", "کنارم", "یه", "تو", "صدای", "می‌ذارم", "یه", "که", "از", "به", "و", "تو", "این", "اون", "هر", "همه", "با", "رو", "روی", "نه"}
START_BAD = {"رو", "شد", "بود", "بودن", "دارم", "کرد", "کردم", "گفته", "می‌کنه", "می‌گه", "مرد"}
subs = []
for g, txt in zip(segs, FIX):
    ww = [w for w in g['words']]
    ws = txt.split()
    if len(ws) == len(ww): ts = [w['s'] for w in ww]
    else: ts = [ww[0]['s'] + (ww[-1]['e'] - ww[0]['s']) * k / len(ws) for k in range(len(ws))]
    if ts: ts[0] = max(ts[0], g['words'][0]['s'])
    # split at commas, then long phrases (> 30 chars) in two at a good word boundary
    ph, cur, ct = [], [], []
    for w, t in zip(ws, ts):
        cur.append(w); ct.append(t)
        if re.search(r'[،,؟?]$', w): ph.append((cur, ct)); cur, ct = [], []
    if cur: ph.append((cur, ct))
    def split(p, pt):
        if len(' '.join(p)) <= 30 or len(p) < 3: subs.append([pt[0], None, ' '.join(p)]); return
        best, bi = 1e9, None
        for i in range(1, len(p)):
            if p[i - 1].rstrip('،,؟?') in END_BAD or p[i].rstrip('،,؟?') in START_BAD: continue
            d = abs(len(' '.join(p[:i])) - len(' '.join(p[i:])))
            if d < best: best, bi = d, i
        if bi is None: subs.append([pt[0], None, ' '.join(p)]); return
        split(p[:bi], pt[:bi]); split(p[bi:], pt[bi:])
    for p, pt in ph: split(p, pt)
WE = [(w['s'], w['e']) for g in segs for w in g['words']]
STRIP = "،.,:…«»؟?!"
for i, s in enumerate(subs):
    nxt = subs[i + 1][0] if i + 1 < len(subs) else V
    ends = [e for (a, e) in WE if s[0] - 0.15 <= a < nxt - 0.1]
    b = min(nxt - 0.06, (max(ends) + 0.35) if ends else nxt - 0.06, s[0] + 4.6, V - 0.05)
    s[1] = max(b, min(s[0] + 0.7, nxt - 0.06))
    s[2] = s[2].strip().rstrip(STRIP).strip()
def tt(x):
    h = int(x // 3600); m = int(x % 3600 // 60); sec = x % 60
    return f"{h}:{m:02d}:{sec:05.2f}"
R = "\u200f"
ass = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Vazirmatn,72,&H0000FFFF,&H0000FFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,6,2,2,80,80,440,1
Style: End,Vazirmatn,88,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,5,3,5,80,80,0,1
Style: EndY,Vazirmatn,100,&H0000D7FF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,5,3,5,80,80,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
for a, b, x in subs: ass += f"Dialogue: 0,{tt(a)},{tt(b)},Default,,0,0,0,,{R}{x}{R}\n"
ass += f"Dialogue: 0,{tt(V + 0.05)},{tt(END)},End,,0,0,0,,{{\\fad(400,0)}}{R}برای دیدن پارت بعدی{R}\\N{R}و ویدیوهای بیشتر{R}\n"
ass += f"Dialogue: 0,{tt(V + 0.7)},{tt(END)},EndY,,0,0,0,,{{\\fad(400,0)\\pos(540,1180)}}{R}ما رو فالو کنید{R}\n"
open('subs.ass', "w", encoding="utf-8").write(ass)
open('transcript_corrected.txt', "w", encoding="utf-8").write("\n".join(f"[{g['start']:06.2f}] {x}" for g, x in zip(segs, FIX)) + "\n")
open('subs.txt', "w", encoding="utf-8").write("\n".join(f"[{a:06.2f}-{b:06.2f}] {x}" for a, b, x in subs) + "\n")
for (a, b, x), (c, d, y) in zip(subs, subs[1:]): assert b <= c + 1e-6 and a < b, (a, b, x)
print("ok", len(subs), END, max(len(x) for _, _, x in subs))
