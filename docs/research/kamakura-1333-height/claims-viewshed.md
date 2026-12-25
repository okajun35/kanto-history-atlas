# 鎌倉 1333年「高さ」の解釈: 可視領域の試算（Kiro）

`viewshed.md` の試算の結果を claim にしたもの。現代の地形（DEM5A）での見通しで、1333年に実際に見えたことを示すものではない。

| id | entity_type | entity_slug | source_slug | locator | assertion | certainty | claim_type | aspect | profile_slug | confirmation |
|---|---|---|---|---|---|---|---|---|---|---|
| KH5-01 | step | fall-1333 | gsi-dem5a | 可視領域の試算 kamakura-ryozen（霊山の頂、地面 約83.5 m、目の高さ 1.5 m・相手 1.5 m） | DEM5A の試算では、霊山の頂から由比ヶ浜・若宮大路・町の低地のほぼ全部が見通せるが、腰越から稲村ヶ崎へ近づく七里ヶ浜は稲村ヶ崎の尾根の陰になり、13点中2点しか見通せない | confirmed | geographic_observation | content | – | 2026-12-25 に tools/viewshed.py の出力で確認 |
| KH5-02 | step | fall-1333 | gsi-dem5a | 可視領域の試算 kamakura-inamuragasaki-top（稲村ヶ崎の上、地面 約43.7 m） | DEM5A の試算では、稲村ヶ崎の上からは七里ヶ浜の13点中6点と由比ヶ浜の両方が見通せ、調べた点の中で西の浜を見通せるのはここだけだった | confirmed | geographic_observation | content | – | 2026-12-25 に tools/viewshed.py の出力で確認 |
| KH5-03 | step | fall-1333 | gsi-dem5a | 可視領域の試算（五合桝のあたり・北の縁・一升桝遺跡） | DEM5A の試算では、極楽寺切通の道は霊山の頂や一升桝遺跡からは見通せず、切通のすぐ上の縁（想定の点、約63 m）まで出ると見通せる | confirmed | geographic_observation | content | – | 2026-12-25 に tools/viewshed.py の出力で確認。五合桝の正確な位置は未確認 |

## 高さの解釈への効き方

- KH5-01・02: 「高さ＝見張り」の読みに条件を付ける。霊山の高みは町の側を見下ろすが、西の浜は見通せない。稲村ヶ崎と沖の船（KH1-04）がその死角を埋める位置にある、という読み（解釈）。
- KH5-03: 切通の道を見張るには、頂ではなく縁に出る必要がある。
