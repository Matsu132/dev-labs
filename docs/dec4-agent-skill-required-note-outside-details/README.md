# 実行前の必須条件を補足と一緒に折りたたまない

利用者が補足を開かなくても、この合成例は『入力ファイルを変更しません』と教えます。合成データの由来だけを details 要素へ入れます。対照例では必須条件も閉じられるため、文書の区別が失われます。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-required-note-outside-details/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/components/details/)。
