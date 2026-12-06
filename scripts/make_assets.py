#!/usr/bin/env python3
"""카드 2장, 썸네일, OG 이미지, 세로 영상을 만든다. 글자가 영역을 넘치면 실패한다.

사용: make_assets.py <jobs.json> <출력 폴더>
영상은 PIL로 그린 프레임을 ffmpeg에 넘겨 인코딩한다(1080x1920, 30fps, 무음, H.264, yuv420p, 19초).
"""
import hashlib
import json
import os
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

BG = (0xFB, 0xF8, 0xF2)
ACC = (0x1E, 0x6B, 0x52)
INK = (0x1F, 0x2A, 0x24)
TINT = (224, 231, 223)  # 강조색을 배경에 12% 섞은 색
LINE = (0xD6, 0xE0, 0xDA)
WHITE = (255, 255, 255)
MUTED = (0x4F, 0x5D, 0x55)

W, H = 1080, 1350  # 카드
VW, VH = 1080, 1920  # 영상
Y0 = (VH - H) // 2
MX = 72
CW = W - 2 * MX
BOTTOM = H - 64
FPS = 30
SEG1, SEG2 = 10, 9
MAX_GENERATED_VIDEO = 3 * 1024 * 1024


class FitError(Exception):
    pass


# ---------- 글꼴 ----------
def _candidates(bold):
    w = "Bold" if bold else "Regular"
    paths = [
        os.environ.get("FONT_BOLD" if bold else "FONT_REGULAR"),
        f"/usr/share/fonts/opentype/noto/NotoSansCJK-{w}.ttc",
        f"/usr/share/fonts/truetype/noto/NotoSansCJK-{w}.ttc",
        f"/Library/Fonts/NotoSansCJK-{w}.ttc",
        r"C:\Windows\Fonts\NotoSansKR-VF.ttf",
        os.path.expanduser(r"~\AppData\Local\Microsoft\Windows\Fonts\NotoSansKR-VF.ttf"),
    ]
    return [p for p in paths if p and os.path.exists(p)]


@lru_cache(None)
def font(size, bold=False):
    for path in _candidates(bold):
        if path.lower().endswith(".ttc"):
            for i in range(8):  # 한 파일에 JP/KR/SC/TC/HK가 들어 있어 KR을 찾는다
                try:
                    f = ImageFont.truetype(path, size, index=i)
                except OSError:
                    break
                if "KR" in f.getname()[0]:
                    return f
        else:
            f = ImageFont.truetype(path, size)
            try:
                f.set_variation_by_axes([700 if bold else 400])
            except Exception:
                pass
            return f
    raise SystemExit("Noto Sans CJK KR 글꼴을 찾지 못했습니다 (FONT_REGULAR, FONT_BOLD 환경변수로 경로 지정 가능)")


# ---------- 글자 배치 ----------
_probe = ImageDraw.Draw(Image.new("RGB", (10, 10)))
SCALE = 1.0


def wrap(text, f, max_w):
    lines = []
    for para in text.split("\n"):
        cur = ""
        for word in para.split(" "):
            trial = word if not cur else cur + " " + word
            if _probe.textlength(trial, f) <= max_w:
                cur = trial
                continue
            if cur:
                lines.append(cur)
                cur = ""
            for ch in word:  # 한 단어가 한 줄보다 길면 글자 단위로 나눈다
                if _probe.textlength(cur + ch, f) <= max_w:
                    cur += ch
                else:
                    lines.append(cur)
                    cur = ch
        lines.append(cur)
    return lines


def fit(text, max_w, max_h, size, min_size, bold=False, lh=1.4, ctx=""):
    """영역에 들어가는 가장 큰 글자 크기를 찾는다. 최소 크기에서도 넘치면 실패."""
    top = max(min_size, int(size * SCALE))
    for s in range(top, min_size - 1, -2):
        f = font(s, bold)
        lines = wrap(text, f, max_w * 0.95)  # 5% 여유: 로컬과 CI의 글꼴 차이를 흡수
        if len(lines) * s * lh <= max_h:
            return f, lines, s
    raise FitError(f'{ctx}: 글자가 영역을 넘칩니다 ("{text[:24]}…")')


def lines_img(lines, f, s, color, lh, w):
    im = Image.new("RGBA", (w, round(len(lines) * s * lh) + 6), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, line in enumerate(lines):
        d.text((0, round(i * s * lh + (lh - 1) * s / 2)), line, font=f, fill=color + (255,))
    return im


def rounded(w, h, fill, radius, outline=None):
    k = 2  # 2배로 그린 뒤 줄여서 모서리를 매끄럽게
    im = Image.new("RGBA", (w * k, h * k), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle(
        (0, 0, w * k - 1, h * k - 1), radius * k, fill=fill + (255,),
        outline=(outline + (255,)) if outline else None, width=2 * k,
    )
    return im.resize((w, h), Image.LANCZOS)


# ---------- 카드 요소 ----------
def pill(text):
    f = font(26, True)
    w, h = int(_probe.textlength(text, f)) + 44, 48
    im = rounded(w, h, ACC, 24)
    ImageDraw.Draw(im).text((22, h / 2), text, font=f, fill=WHITE + (255,), anchor="lm")
    return im


def block(label, text, size, min_size, max_h, ctx):
    f, lines, s = fit(text, CW, max_h, size, min_size, False, 1.45, ctx)
    body = lines_img(lines, f, s, INK, 1.45, CW)
    im = Image.new("RGBA", (CW, 40 + body.height), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, 0), label, font=font(26, True), fill=ACC + (255,))
    im.alpha_composite(body, (0, 40))
    return im


def section(text):
    return lines_img([text], font(32, True), 32, ACC, 1.3, CW)


def panel(text, size, min_size, max_h, ctx):
    padx, pady, inner = 34, 20, CW - 34 - 24
    f, lines, s = fit(text, inner, max_h - 2 * pady, size, min_size, False, 1.42, ctx)
    tb = lines_img(lines, f, s, INK, 1.42, inner)
    im = rounded(CW, tb.height + 2 * pady, TINT, 18)
    ImageDraw.Draw(im).rounded_rectangle((0, 0, 10, im.height - 1), 5, fill=ACC + (255,))
    im.alpha_composite(tb, (padx, pady))
    return im


def row_img(a, b, h, header, ctx):
    c1 = int(CW * 0.5)
    c2, padx = CW - c1, 22
    size = 26 if header else 30
    fa, la, sa = fit(a, c1 - 2 * padx, h - 16, size, 22, header, 1.3, ctx)
    fb, lb, sb = fit(b, c2 - 2 * padx, h - 16, size, 22, True, 1.3, ctx)
    im = rounded(CW, h, ACC if header else WHITE, 16, None if header else LINE)
    ca, cb = (WHITE, WHITE) if header else (INK, ACC)
    ta, tb = lines_img(la, fa, sa, ca, 1.3, c1 - 2 * padx), lines_img(lb, fb, sb, cb, 1.3, c2 - 2 * padx)
    im.alpha_composite(ta, (padx, (h - ta.height) // 2))
    im.alpha_composite(tb, (c1 + padx, (h - tb.height) // 2))
    if not header:
        ImageDraw.Draw(im).line((c1, 14, c1, h - 14), fill=LINE + (255,), width=2)
    return im


class Col:
    def __init__(self):
        self.y, self.items = 64, []

    def add(self, img, gap=0):
        self.y += gap
        self.items.append((MX, self.y, img))
        self.y += img.height


def card1(p):
    ctx = lambda n: f"{p['no']:03d}번 카드1 {n}"
    c = Col()
    c.add(pill(f"No.{p['no']:03d} · {p['category']}"))
    f, lines, s = fit(p["title"], CW, 200, 72, 48, True, 1.25, ctx("제목"))
    c.add(lines_img(lines, f, s, INK, 1.25, CW), 26)
    c.add(block("정의", p["definition"], 38, 28, 190, ctx("정의")), 28)
    c.add(block("활용처", p["usage"], 36, 26, 140, ctx("활용처")), 22)
    n, hdr, gap = len(p["examples"]), 56, 8
    top = c.y + 26
    rh = min(104, (BOTTOM - top - hdr - gap * n) // n)
    if rh < 62:
        raise FitError(ctx("예시 표") + ": 위쪽 내용이 길어 표가 들어갈 자리가 부족합니다")
    c.add(row_img(*p["exampleHeaders"], hdr, True, ctx("표 머리글")), 26)
    for i, e in enumerate(p["examples"]):
        c.add(row_img(e["condition"], e["result"], rh, False, ctx(f"예시 {i + 1}행")), gap)
    return c


def card2(p):
    ctx = lambda n: f"{p['no']:03d}번 카드2 {n}"
    c = Col()
    c.add(pill(f"No.{p['no']:03d} · 두 가지 시점"))
    f, lines, s = fit(p["title"], CW, 140, 56, 40, True, 1.25, ctx("제목"))
    c.add(lines_img(lines, f, s, INK, 1.25, CW), 26)
    c.add(section("기획자 시점"), 32)
    for i, t in enumerate(p["plannerRoles"]):
        c.add(panel(t, 32, 24, 150, ctx(f"기획자 {i + 1}")), 12)
    c.add(section("개발자 시점"), 28)
    for i, t in enumerate(p["developerRoles"]):
        c.add(panel(t, 32, 24, 150, ctx(f"개발자 {i + 1}")), 12)
    c.add(section("함께 확인할 점"), 28)
    for i, t in enumerate(p["checkPoints"]):
        f, lines, s = fit("• " + t, CW, 90, 28, 22, False, 1.35, ctx(f"확인할 점 {i + 1}"))
        c.add(lines_img(lines, f, s, INK, 1.35, CW), 8)
    tags = "  ".join("#" + t for t in p["hashtags"])
    f, lines, s = fit(tags, CW, 80, 28, 22, False, 1.35, ctx("해시태그"))
    c.add(lines_img(lines, f, s, ACC, 1.35, CW), 20)
    return c


def build(fn, p):
    """한 장에 안 들어가면 글자를 조금씩 줄여 다시 배치한다."""
    global SCALE
    last = None
    for sc in (1.0, 0.93, 0.86, 0.8):
        SCALE = sc
        try:
            c = fn(p)
            if c.y <= BOTTOM:
                return c.items
            last = FitError(f"{p['no']:03d}번 {fn.__name__}: 내용이 길어 한 장에 들어가지 않습니다 ({c.y - BOTTOM}px 초과)")
        except FitError as e:
            last = e
    raise last


def render_card(items):
    im = Image.new("RGBA", (W, H), BG + (255,))
    for x, y, e in items:
        im.alpha_composite(e, (x, y))
    return im.convert("RGB")


# ---------- 영상 ----------
def ease(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def with_alpha(im, p):
    if p >= 1:
        return im
    out = im.copy()
    out.putalpha(im.getchannel("A").point([int(v * p) for v in range(256)]))
    return out


def segment_frames(items, seconds, start=0.5, fade=0.6, rise=26, out_fade=0.5):
    """요소가 차례로 떠오르고(투명→불투명, 아래→위), 끝에서 서서히 사라지는 프레임을 낸다."""
    n, k = round(seconds * FPS), len(items)
    last_start = seconds - out_fade - fade - 0.8
    step = min(0.8, (last_start - start) / max(k - 1, 1))
    starts = [start + i * step for i in range(k)]
    blank = Image.new("RGBA", (VW, VH), BG + (255,))
    stable, done, prev, prev_done = blank.copy(), 0, None, -1
    for f in range(n):
        t = f / FPS
        while done < k and t >= starts[done] + fade:
            x, y, im = items[done]
            stable.alpha_composite(im, (x, y + Y0))
            done += 1
        active = [i for i in range(done, k) if starts[i] <= t]
        leaving = t > seconds - out_fade
        static = not active and not leaving
        if static and prev is not None and prev_done == done:  # 바뀐 게 없으면 직전 프레임 재사용
            yield prev
            continue
        frame = stable.copy()
        for i in active:
            x, y, im = items[i]
            q = ease((t - starts[i]) / fade)
            frame.alpha_composite(with_alpha(im, q), (x, y + Y0 + round((1 - q) * rise)))
        if leaving:
            frame = Image.blend(frame, blank, (t - (seconds - out_fade)) / out_fade)
        data = frame.convert("RGB").tobytes()
        if static:
            prev, prev_done = data, done
        yield data


def probe_video(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe가 영상을 읽지 못했습니다: {r.stderr.strip()}")
    info = json.loads(r.stdout)
    vs = [s for s in info["streams"] if s["codec_type"] == "video"]
    errs = []
    if len(vs) != 1:
        errs.append("영상 스트림이 1개가 아닙니다")
    else:
        v = vs[0]
        if v["codec_name"] != "h264":
            errs.append(f"코덱 {v['codec_name']}")
        if v["pix_fmt"] != "yuv420p":
            errs.append(f"픽셀 형식 {v['pix_fmt']}")
        if (v["width"], v["height"]) != (VW, VH):
            errs.append(f"해상도 {v['width']}x{v['height']}")
        if v["r_frame_rate"] != f"{FPS}/1":
            errs.append(f"프레임레이트 {v['r_frame_rate']}")
    if any(s["codec_type"] == "audio" for s in info["streams"]):
        errs.append("오디오 트랙이 있습니다")
    if abs(float(info["format"]["duration"]) - (SEG1 + SEG2)) > 0.1:
        errs.append(f"길이 {info['format']['duration']}초")
    if os.path.getsize(path) > MAX_GENERATED_VIDEO:
        errs.append(f"용량 {os.path.getsize(path) / 1048576:.1f}MB (목표 3MB 이하)")
    if errs:
        raise RuntimeError(f"생성된 영상 검사 실패: {', '.join(errs)}")


def make_video(items1, items2, out):
    tmp = out.with_suffix(".tmp.mp4")
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}",
        "-framerate", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage",
        "-crf", "27", "-profile:v", "high", "-level", "4.1", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-movflags", "+faststart", str(tmp),
    ]
    try:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    except FileNotFoundError:
        raise RuntimeError("ffmpeg를 찾을 수 없습니다")
    try:
        for gen in (segment_frames(items1, SEG1), segment_frames(items2, SEG2)):
            for data in gen:
                proc.stdin.write(data)
    except BrokenPipeError:
        pass
    finally:
        try:
            proc.stdin.close()
        except BrokenPipeError:
            pass
    if proc.wait() != 0:
        raise RuntimeError("ffmpeg 인코딩에 실패했습니다")
    probe_video(tmp)
    os.replace(tmp, out)


# ---------- 썸네일·OG ----------
def make_og(card, p, out):
    ow, oh = 1200, 630
    im = Image.new("RGB", (ow, oh), BG)
    d = ImageDraw.Draw(im)
    ch = oh - 70
    cw = int(ch * W / H)
    cx = ow - cw - 56
    d.rectangle((cx - 2, 33, cx + cw + 1, 33 + ch + 3), outline=LINE, width=2)
    im.paste(card.resize((cw, ch), Image.LANCZOS), (cx, 35))
    d.rectangle((0, 0, 18, oh), fill=ACC)
    d.text((70, 70), "QA 실무노트", font=font(34, True), fill=ACC)
    ctx = f"{p['no']:03d}번 OG 이미지"
    f, lines, s = fit(p["title"], cx - 70 - 40, 260, 84, 48, True, 1.25, ctx + " 제목")
    y = 150
    for line in lines:
        d.text((70, y), line, font=f, fill=INK)
        y += s * 1.25
    f, lines, s = fit(f"{p['series']['name']} · No.{p['no']:03d}", cx - 70 - 40, 70, 30, 22, False, 1.3, ctx + " 시리즈")
    d.text((70, oh - 110), lines[0], font=f, fill=MUTED)
    im.save(out, quality=88, optimize=True)


def generate(job, d):
    p = job["post"]
    items1, items2 = build(card1, p), build(card2, p)
    c1, c2 = render_card(items1), render_card(items2)
    for name, im in (("card1.png", c1), ("card2.png", c2)):
        im.quantize(colors=128, dither=Image.Dither.NONE).save(d / name, optimize=True)
    c1.resize((540, 675), Image.LANCZOS).save(d / "thumb.jpg", quality=84, optimize=True, progressive=True)
    make_og(c1, p, d / "og.jpg")
    if job["withVideo"]:
        make_video(items1, items2, d / "video.mp4")


def job_hash(job):
    h = hashlib.sha256()
    h.update(json.dumps(job, sort_keys=True, ensure_ascii=False).encode())
    h.update(Path(__file__).read_bytes())
    h.update(repr([[os.path.basename(c) for c in _candidates(b)[:1]] for b in (False, True)]).encode())
    return h.hexdigest()


def main():
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    out = Path(sys.argv[2])
    errors = []
    for job in jobs:
        p = job["post"]
        d = out / f"{p['no']:03d}"
        d.mkdir(parents=True, exist_ok=True)
        need = ["card1.png", "card2.png", "thumb.jpg", "og.jpg"] + (["video.mp4"] if job["withVideo"] else [])
        stamp, h = d / ".hash", job_hash(job)
        if stamp.exists() and stamp.read_text() == h and all((d / n).exists() for n in need):
            print(f"{p['no']:03d} 건너뜀 (변경 없음)")
            continue
        try:
            generate(job, d)
            stamp.write_text(h)
            print(f"{p['no']:03d} 생성 완료" + (" (영상 포함)" if job["withVideo"] else ""))
        except (FitError, RuntimeError) as e:
            errors.append(str(e))
    if errors:
        print("생성 실패:\n" + "\n".join(f"  - {e}" for e in errors), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
