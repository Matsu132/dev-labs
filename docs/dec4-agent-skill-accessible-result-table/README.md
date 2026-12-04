# Skillの複数行の結果を項目見出しに結び付ける

印刷前確認の合成結果は「余白は確認済み」「折り返しは要確認」です。各データ行の項目名を `<th scope="row">` とし、同じ行の結果と対応させます。caption、列見出し、結果の文字自体が正しくても、行見出しだけが入れ替わると別項目の結果として読まれます。

- [正しい対応](with-headers.html): 余白 → 確認済み、折り返し → 要確認。
- [誤った対応](swapped-row-headers.html): 行見出しの文字だけを入れ替えた対照例です。表の題名、列見出し、データセルの順序・値は変えていません。

複数行を出力するSkillでは、表示の体裁だけでなく、各行の項目名と結果を元の記録に照合します。該当行を色や表示順だけで参照しません。これらの合成テストは固定のローカル例の関係を検証し、一般的なHTML検査や支援技術の実機結果を保証しません。

ローカル検証: `node --test docs/dec4-agent-skill-accessible-result-table/fixture.test.mjs`。追加依存と外部接続は不要です。

一次資料: [W3C WAI: Tables with Two Headers](https://www.w3.org/WAI/tutorials/tables/two-headers/)。
