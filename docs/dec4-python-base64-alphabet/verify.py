import base64
import binascii

plain = b"sample text"
encoded = base64.b64encode(plain)
altered = encoded[:4] + b"!" + encoded[4:]
assert base64.b64decode(encoded, validate=True) == plain
assert base64.b64decode(altered) == plain
try:
    base64.b64decode(altered, validate=True)
except binascii.Error:
    print("strict validation refused the synthetic delimiter")
else:
    raise AssertionError("expected delimiter to be rejected")
