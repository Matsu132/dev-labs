# APMで配置したSkillのリンク先を共有対象と照合する

手元でリンクが開くことは、別の人がクリーンなチェックアウトで開ける証拠とは限りません。[APM v0.39.4](https://github.com/microsoft/apm/releases/tag/v0.39.4)（2026-12-02 UTC）は、同じホストの配置先に展開された別Skillへのリンクを、取得に使う `apm_modules/` ではなく配置先のコピーへ向けるように変更しました。この版の変更であり、他のホストや配置方式の規則ではありません。

[合成例](cases.json)では、あらかじめ解決したリンク先を、同じ起点で記録した共有対象・取得用コピーの一覧と照合します。Skill名が同じでも場所が違うコピーは別物です。

| 判定 | 意味 |
| --- | --- |
| `shared` | 指定された場所が共有対象の一覧にある |
| `acquired-only` | 指定された場所が取得用の一覧にあり、完全な共有対象一覧にはない |
| `absent` | 完全な両方の一覧にない |
| `unknown` | 一覧が不完全で、上のどれとも判断できない |

一覧に掲載されているかを判定する例であり、実際のファイルを開けることやホストがSkillを読み込むことまでは検証しません。リポジトリのルートから実行します。

```sh
node --test docs/dec5-apm-skill-link-placement/check.test.mjs
```

Skill内のリンク構造を調べる [agent-skill-reference-graph](../../packages/agent-skill-reference-graph/) とは別の観点です。この例はMarkdownを解析せず、APM・Git・ネットワークを使わず、合成一覧以外のファイルを調べません。
