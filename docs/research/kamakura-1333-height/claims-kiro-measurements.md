# 鎌倉 1333年「高さ」の解釈: 新しい史跡の位置と、DEM5A で測った高さ（Kiro）

シーンに足す史跡2件（仏法寺跡、一升桝遺跡）の位置と、新しい分析線2本（`kamakura-ryozen-gokurakuji-section`、`kamakura-toshoji-section`）で測った高さの claim です。高さは現代の DEM5A の値で、1333年の地表の高さではありません。位置は国指定文化財等データベースの地図の点で、遺構の範囲や中心とは限りません。

| id | entity_type | entity_slug | source_slug | locator | assertion | certainty | claim_type | aspect | profile_slug | confirmation |
|---|---|---|---|---|---|---|---|---|---|---|
| KH4-01 | site | butsuhoji-ato | kunishitei-db | 仏法寺跡（heritage/detail/401/00003501）の地図表示の点 | 国指定文化財等データベースの地図の点の座標は 139.53098514, 35.30735768 | estimated | geographic_observation | location | – | 2026-12-22 にページの HTML の mapChange の引数で確認 |
| KH4-02 | site | isshomasu-iseki | kunishitei-db | 一升桝遺跡（heritage/detail/401/00003514）の地図表示の点 | 国指定文化財等データベースの地図の点の座標は 139.52758283, 35.31460511 | estimated | geographic_observation | location | – | 2026-12-22 にページの HTML の mapChange の引数で確認 |
| KH4-03 | site | isshomasu-iseki | bunka-online-isshomasu | 一升桝遺跡の解説 | 一升桝遺跡は、極楽寺地区と大仏切通を結ぶ交通路を監視・防衛する、土塁で囲まれた13世紀後半〜14世紀前半頃の城郭遺構で、標高約86 mの尾根にある | confirmed | historical_fact | content | – | 2026-12-22 に文化遺産オンラインの解説で確認（KH2-22 と同じ箇所） |
| KH4-04 | site | butsuhoji-ato | bunka-online-butsuhojiato | 仏法寺跡の解説 | 仏法寺跡は極楽寺の13世紀後半から17世紀中頃の有力末寺の寺院跡で、文化庁は元弘3年の鎌倉攻め関係史料に「鎌倉霊山寺」とあり一帯は激戦地の一つだったと書く | estimated | historical_fact | content | – | 2026-12-22 に文化遺産オンラインの解説で確認（どの史料かは解説に書かれていない） |
| KH4-05 | step | fall-1333 | gsi-dem5a | 分析線 kamakura-ryozen-gokurakuji-section（5 m 間隔） | DEM5A の断面では、仏法寺跡の点は約73 m、霊山の頂は約82 m（始点から約75 m）、極楽寺切通の道は約17 m（約225 m）、切通の北側の高みは約45 m（約300 m） | confirmed | geographic_observation | content | kamakura-ryozen-gokurakuji-section | 2026-12-22 に npm run data:terrain の出力で確認 |
| KH4-06 | step | fall-1333 | gsi-dem5a | 分析線 kamakura-toshoji-section（5 m 間隔） | DEM5A の断面では、小町の低地は約7〜9 m、東勝寺跡の近く（始点から約480 m）は約24〜25 m、東の尾根は約52〜56 m（約580〜600 m） | confirmed | geographic_observation | content | kamakura-toshoji-section | 2026-12-22 に npm run data:terrain の出力で確認。東勝寺跡の点（139.559152, 35.320463）は線から約3 m |

## 高さの解釈への効き方

- KH4-01〜04: 6コマ目で、切通の南の霊山と北西の一升桝を地図に出す根拠。仏法寺跡の点は寺院跡の代表点で、五合桝の土塁の位置そのものではない。
- KH4-05: 霊山の頂と切通の道の差は今の地形で約65 m。ただし極楽寺坂は鎌倉時代の道が今より高かったとされ（KH2-18・19）、当時の差はこれより小さい。
- KH4-06: 東勝寺跡は町の低地から一段上がり、東を尾根に閉じられた谷戸にある、という9コマ目の読みの根拠。史料が地形の意味を書いているわけではない。
