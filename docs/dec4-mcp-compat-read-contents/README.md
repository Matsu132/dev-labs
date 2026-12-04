# resources/readの返り値を一件に固定しない

MCP 2026-07-28では、1回のリソース読み取りで複数の内容を返せる。たとえば `memo://desk/folder` は読み取りの対象だが、表示する内容のキーは各 `contents[]` にあるURI。最初の要素だけ取得したり、全要素のURIを要求URIで塗り替えたりしない。

[cases.json](cases.json) は単一と複数の保存済み完了応答の対照。複数例は同じ要求URIから見出しと補足の別URIを2件返す。抽出したURI配列を期待値と照合し、片方しか残らない実装を見つける。バイナリ、ホストでの表示順・保存・実取得は扱わない。

[一次資料](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)（2026-12-04確認）。
