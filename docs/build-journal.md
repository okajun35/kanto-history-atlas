# 開発の記録（build journal）

Amplify Your Ideas への応募準備から書き始めた記録です。日時は日本時間。種類は evidence / decision / problem / aha / architecture / cost / tip。秘密情報は書きません。

それより前の経過（2026-12-10 の Phase 0 から PR #12 まで）は git の履歴と PR #1〜#12 にあります。

| 日時 | 種類 | 何が起きたか | どう判断・対処したか | 関係するコミット |
| --- | --- | --- | --- | --- |
| 2026-12-22 | decision | 鎌倉第5章 `fall-1333` の全11コマの主役（地図か断面）と字幕を決め、8コマ目に霊山の頂から見える範囲（試算）を重ねた | 利用者の了承を得て PR #12 をマージ | c02192b |
| 2026-12-22 | evidence | Agent Toolkit for AWS の Amplify skill を Kiro に入れた。`aws agent-toolkit add-skill --skill-name aws-amplify --agent kiro` → 「Installed aws-amplify (v3) to Kiro — ~/.kiro/skills」。`list-installed-skills --agent kiro` に `aws-amplify` が出た | 以後のデプロイと確認は skill の手順（Critical Rules: 認証の確認、ローカルでの `npm run build`、production は利用者の了承後）に沿う | – |
| 2026-12-22 | decision | 鎌倉シナリオ（シナリオ1件、史跡19件、出来事13件）を draft から published に変えた | 利用者が応募に向けて公開を了承。公開には出来事ごとに日付の claim が要り、巨福呂坂・仮粧坂の攻防に既存の出典（『太平記』巻第十「71」、『梅松論』152頁）から日付の claim を3件足した | – |
| 2026-12-22 | decision | コードのライセンスを MIT にした。地図・標高・史料のデータはそれぞれの利用条件のまま | 応募条件（OSI 承認のライセンス）に合わせた | – |
| 2026-12-22 | problem | `aws amplifygen3 app list` が「Your session has expired」で失敗 | 利用者に `aws login` を依頼 | – |
