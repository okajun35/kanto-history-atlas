# 調査用: 鎌倉 1333 の可視領域（どこから何が見えるか）を DEM5A で計算して画像にする。アプリのデータには書かない。
# 標高は国土地理院 DEM5A（z15、約3.9 m）。地図は地理院タイル淡色地図。現代の地形で、木・建物・当時の地形は入っていない。
import io, json, math, os, sys, time, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
TILES = os.path.join(HERE, "tiles")
OUT = os.path.join(HERE, "out")
os.makedirs(TILES, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
Z = 15
LON0, LON1, LAT0, LAT1 = 139.485, 139.590, 35.283, 35.345
EYE = 1.5      # 見る人の目の高さ (m)
TARGET = 1.5   # 見られる側の高さ (m)。人が立っている高さ
FONT = ImageFont.truetype("/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", 15)
FONT_S = ImageFont.truetype("/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf", 13)

def tile_xy(lon, lat):
    n = 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y

def fetch(kind, x, y):
    p = os.path.join(TILES, f"{kind}-{Z}-{x}-{y}.png")
    if not os.path.exists(p):
        url = f"https://cyberjapandata.gsi.go.jp/xyz/{kind}/{Z}/{x}/{y}.png"
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "kanto-history-research"}), timeout=30).read()
        except Exception:
            data = b""
        open(p, "wb").write(data)
        time.sleep(0.05)
    data = open(p, "rb").read()
    return Image.open(io.BytesIO(data)).convert("RGB") if data else None

x0, y0 = tile_xy(LON0, LAT1)
x1, y1 = tile_xy(LON1, LAT0)
tx0, ty0, tx1, ty1 = int(x0), int(y0), int(x1), int(y1)
W, H = (tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256
dem = np.full((H, W), np.nan, dtype=np.float64)
base = Image.new("RGB", (W, H), (230, 236, 240))
for tx in range(tx0, tx1 + 1):
    for ty in range(ty0, ty1 + 1):
        ox, oy = (tx - tx0) * 256, (ty - ty0) * 256
        im = fetch("dem5a_png", tx, ty)
        if im is not None:
            a = np.asarray(im).astype(np.int64)
            v = a[:, :, 0] * 65536 + a[:, :, 1] * 256 + a[:, :, 2]
            h = np.where(v < 2 ** 23, v * 0.01, (v - 2 ** 24) * 0.01).astype(np.float64)
            h[v == 2 ** 23] = np.nan
            dem[oy:oy + 256, ox:ox + 256] = h
        bm = fetch("pale", tx, ty)
        if bm is not None:
            base.paste(bm, (ox, oy))
sea = np.isnan(dem)
dem_f = np.where(sea, 0.0, dem)  # データの無い所（海）は 0 m として扱う

def px(lon, lat):
    x, y = tile_xy(lon, lat)
    return (x - tx0) * 256, (y - ty0) * 256

lat_c = (LAT0 + LAT1) / 2
mpp = 40075016.686 * math.cos(math.radians(lat_c)) / (256 * 2 ** Z)  # 1ピクセルの m

def viewshed(lon, lat, search_m=25):
    cx, cy = px(lon, lat)
    ix, iy = int(round(cx)), int(round(cy))
    r = int(search_m / mpp)
    win = dem_f[iy - r:iy + r + 1, ix - r:ix + r + 1]
    j = np.unravel_index(np.argmax(win), win.shape)  # 点の近くで一番高い所に立つ
    iy, ix = iy - r + j[0], ix - r + j[1]
    oz = dem_f[iy, ix] + EYE
    vis = np.zeros((H, W), dtype=bool)
    per = [(x, 0) for x in range(W)] + [(x, H - 1) for x in range(W)] + [(0, y) for y in range(H)] + [(W - 1, y) for y in range(H)]
    for ex, ey in per:
        n = int(max(abs(ex - ix), abs(ey - iy)))
        if n == 0:
            continue
        t = np.arange(1, n + 1) / n
        xs = np.round(ix + (ex - ix) * t).astype(int)
        ys = np.round(iy + (ey - iy) * t).astype(int)
        d = np.hypot(xs - ix, ys - iy) * mpp
        curv = 0.87 * d * d / (2 * 6371000.0)
        z = dem_f[ys, xs] - curv
        ang_ground = (z - oz) / d
        ang_target = (z + TARGET - oz) / d
        horizon = np.maximum.accumulate(np.concatenate([[-np.inf], ang_ground[:-1]]))
        vis[ys, xs] |= ang_target >= horizon
    return vis, (ix, iy), dem_f[iy, ix]

PLACES = {
    "極楽寺切通": (139.532282, 35.3092422),
    "稲村ヶ崎": (139.5250559, 35.30271866),
    "七里ヶ浜（腰越寄り）": (139.497, 35.309),
    "七里ヶ浜（中ほど）": (139.512, 35.3035),
    "由比ヶ浜": (139.5445, 35.3098),
    "大仏切通": (139.5345, 35.3215),
    "粧坂": (139.5450347, 35.32607895),
    "州崎古戦場": (139.5211242, 35.33506365),
    "鶴岡八幡宮": (139.5563, 35.3259),
    "東勝寺跡": (139.559152, 35.320463),
    "若宮大路（下馬）": (139.5530, 35.3140),
    "切通の道（断面の最低点）": (139.53194, 35.30923),
}
BEACH = [(139.497 + (139.5235 - 139.497) * i / 12, 35.3092 + (35.3027 - 35.3092) * i / 12) for i in range(13)]

def render(name, vis, obs, oelev, title):
    img = base.copy().convert("RGBA")
    over = np.zeros((H, W, 4), dtype=np.uint8)
    over[vis & ~sea] = (230, 80, 20, 120)
    over[vis & sea] = (230, 80, 20, 60)
    img = Image.alpha_composite(img, Image.fromarray(over, "RGBA"))
    dr = ImageDraw.Draw(img)
    ox, oy = obs
    dr.ellipse([ox - 7, oy - 7, ox + 7, oy + 7], fill=(20, 60, 160), outline="white", width=2)
    dr.text((ox + 10, oy - 9), f"{title}（地面 約{oelev:.0f} m）", fill=(20, 60, 160), font=FONT, stroke_width=3, stroke_fill="white")
    res = {}
    for lab, (lo, la) in PLACES.items():
        x, y = px(lo, la)
        xi, yi = int(round(x)), int(round(y))
        r = 3
        seen = bool(vis[yi - r:yi + r + 1, xi - r:xi + r + 1].any())
        res[lab] = seen
        col = (200, 40, 20) if seen else (80, 80, 80)
        dr.rectangle([x - 4, y - 4, x + 4, y + 4], fill=col, outline="white")
        dr.text((x + 7, y - 7), lab + ("（見える）" if seen else "（見えない）"), fill=col, font=FONT_S, stroke_width=3, stroke_fill="white")
    # 範囲を切り出す
    cx0, cy0 = px(LON0, LAT1)
    cx1, cy1 = px(LON1, LAT0)
    img = img.crop((int(cx0), int(cy0), int(cx1), int(cy1)))
    d2 = ImageDraw.Draw(img)
    d2.rectangle([0, 0, img.width, 44], fill=(255, 255, 255, 230))
    d2.text((10, 6), f"{title}から見える範囲（橙）  目の高さ {EYE} m・相手の高さ {TARGET} m  現代の地形（国土地理院 DEM5A）。木・建物・当時の地形は含まない", fill=(30, 30, 30), font=FONT)
    d2.text((10, 25), "地図: 国土地理院 淡色地図。調査用の試算で、実際に見えたことを示すものではない。", fill=(90, 90, 90), font=FONT_S)
    img.convert("RGB").save(os.path.join(OUT, f"{name}.png"))
    return res

OBSERVERS = {
    "ryozen": ("霊山の頂", (139.53131, 35.30798), 25),
    "gogomasu": ("五合桝のあたり", (139.53152, 35.30840), 0),
    "gogomasu-north": ("五合桝の北の縁（想定）", (139.53163, 35.30862), 0),
    "isshomasu": ("一升桝遺跡", (139.52758283, 35.31460511), 25),
    "inamura-top": ("稲村ヶ崎の上", (139.5250559, 35.30271866), 60),
}
only = sys.argv[1:] or list(OBSERVERS)
summary = {}
for key in only:
    title, (lo, la), sm = OBSERVERS[key]
    t = time.time()
    vis, obs, oe = viewshed(lo, la, sm)
    res = render(key, vis, obs, oe, title)
    beach = []
    for blo, bla in BEACH:
        bx, by = px(blo, bla)
        bxi, byi = int(round(bx)), int(round(by))
        beach.append(bool(vis[byi - 3:byi + 4, bxi - 3:bxi + 4].any()))
    print("  七里ヶ浜 腰越→稲村ヶ崎 13点:", "".join("o" if b else "." for b in beach))
    summary[key] = {"beach_koshigoe_to_inamura": beach, "title": title, "ground_m": round(float(oe), 1), "visible_land_km2": round(float((vis & ~sea).sum()) * mpp * mpp / 1e6, 2), "places": res}
    print(key, title, f"ground {oe:.1f} m", f"{time.time() - t:.0f}s", json.dumps(res, ensure_ascii=False))
json.dump(summary, open(os.path.join(OUT, "summary.json"), "w"), ensure_ascii=False, indent=1)

# --- アプリ用の書き出し: 見える範囲を透過 PNG と四隅の座標で出す ---
def tile_px_to_lonlat(x, y):
    n = 2 ** Z
    lon = (x / 256 + tx0) / n * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y / 256 + ty0) / n))))
    return [round(lon, 7), round(lat, 7)]

def export(key, slug, vis, obs, oe, title, out_dir):
    # 地図に重ねる画像では海を塗らない（見通しの計算では海を 0 m として使う）
    land = vis & ~sea
    ys, xs = np.where(land)
    pad = 4
    x0_, x1_ = max(0, xs.min() - pad), min(W, xs.max() + pad + 1)
    y0_, y1_ = max(0, ys.min() - pad), min(H, ys.max() + pad + 1)
    sub = land[y0_:y1_, x0_:x1_]
    rgba = np.zeros(sub.shape + (4,), dtype=np.uint8)
    rgba[sub] = (232, 104, 26, 255)
    os.makedirs(out_dir, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(os.path.join(out_dir, f"{slug}.png"), optimize=True)
    meta = {
        "slug": slug, "title": title,
        "observer": tile_px_to_lonlat(obs[0] + 0.5, obs[1] + 0.5), "observer_ground_m": round(float(oe), 1),
        "eye_height_m": EYE, "target_height_m": TARGET, "dataset_id": "gsi-dem5a", "zoom": Z,
        "pixel_size_m": round(mpp, 2),
        "coordinates": [tile_px_to_lonlat(x0_, y0_), tile_px_to_lonlat(x1_, y0_), tile_px_to_lonlat(x1_, y1_), tile_px_to_lonlat(x0_, y1_)],
        "note": "現代の地形（DEM5A）で、木・建物・当時の地形は含まない。海のデータが無い所は 0 m として計算し、海は塗っていない。地球の丸みと大気の屈折（係数0.13）を補正。",
        "generated_at": time.strftime("%Y-%m-%d"),
    }
    json.dump(meta, open(os.path.join(out_dir, f"{slug}.json"), "w"), ensure_ascii=False, indent=1)
    print("exported", slug, sub.shape, meta["coordinates"][0], meta["coordinates"][2])

if os.environ.get("EXPORT_DIR"):
    for key, slug in [("ryozen", "kamakura-ryozen"), ("inamura-top", "kamakura-inamuragasaki-top")]:
        title, (lo, la), sm = OBSERVERS[key]
        vis, obs, oe = viewshed(lo, la, sm)
        export(key, slug, vis, obs, oe, title, os.environ["EXPORT_DIR"])
