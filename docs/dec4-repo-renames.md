# 空白入りの改名前後のパスをGit差分から読む

人向けの表示を空白で分割すると、改名前後のパスを誤って切ります。機械処理では `git diff --name-status -z` の NUL 区切りを保持します。以下は Python 3 も使います。

次のブロックは Bash と Git がある環境で、合成データだけを使います。

```bash
set -eu
demo=$(mktemp -d)
trap 'rm -rf -- "$demo"' EXIT
git init -q -b sample "$demo"
cd "$demo"
git config user.name 'Fixture Contributor'
git config user.email 'fixture@example.invalid'
git config core.autocrlf false
git config commit.gpgsign false
printf 'rename me\n' >'alpha old name.txt'
printf 'before\n' >'beta separate.txt'
git add -- .
git commit -qm 'Start example'
git mv -- 'alpha old name.txt' 'alpha new name.txt'
printf 'after\n' >'beta separate.txt'
git add -- 'beta separate.txt'
git diff --cached --name-status -z -M100% > report.bin
python3 - <<'PY'
from pathlib import Path
parts = Path("report.bin").read_bytes().split(b"\0")
assert parts.pop() == b""
records = []
while parts:
    status = parts.pop(0)
    width = 2 if status.startswith((b"R", b"C")) else 1
    paths = tuple(parts[:width])
    del parts[:width]
    assert len(paths) == width
    records.append((status, paths))
assert (b"R100", (b"alpha old name.txt", b"alpha new name.txt")) in records
assert (b"M", (b"beta separate.txt",)) in records
for status, paths in records:
    print(status.decode("ascii"), len(paths))
PY
```

固定例では同内容の改名 `R100` が2パス、通常変更 `M` が1パスです。`R` または `C` の後のスコアはステータスに含まれます。改名の検出結果はオプションと類似度に依存します。実際のパーサーでは未対応ステータスや切れた出力も検証し、シェル変数への格納でNULを失わないようにします。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-diff)。
