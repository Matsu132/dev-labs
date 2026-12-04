# PythonとTypeScript: UTF-16キー順で同じJSONバイトを生成する

[RFC 8785 §3.2.3](https://www.rfc-editor.org/rfc/rfc8785.html#section-3.2.3)のキー順はUTF-16コード単位で比較します。Pythonの通常ソートでは U+E000 が U+10000 より先で、UTF-16順では U+10000 の先頭サロゲートが U+E000 より小さいため順序が逆です。この例はPythonのUTF-16BEバイト列の辞書順とNodeで実行するTypeScriptの既定の文字列ソートを照合します。

2つの合成キーと文字列配列だけを対象にします。UTF-8・余分な空白なし・末尾改行なしとし、配列順を残します。構造比較、数値整形、整数風プロパティ名、完全なJCS実装は対象外です。Python 3.12 と、TypeScript の型除去に対応する Node.js 26.14.0を使用します。

リポジトリルートで実行します。

```sh
python3 docs/dec5-python-json-utf16-keys/verify.py
```
