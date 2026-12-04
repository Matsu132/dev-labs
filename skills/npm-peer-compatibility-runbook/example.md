# Synthetic host and optional peer matrix

This is documentation for fictional packages. The [manifest](example.package.json) is inert and private. Do not install or publish it. The evidence below is only range arithmetic, not runtime test evidence.

| Host version | Optional theme host | Expected declaration decision |
| --- | --- | --- |
| 1.8.2 | 1.0.1 | supported by the declared ranges |
| 2.1.0 | 1.2.0 | supported by the declared ranges |
| 3.0.0 | absent | unsupported primary host |
| 2.1.0 | absent | supported baseline, optional integration unavailable |
| 2.1.0 | 2.0.0 | supported primary host, unsupported optional integration |

The host declaration deliberately starts at 1.8.0 and 2.1.0, not at the beginnings of both majors. An illustrative compatibility report would separately record any actually tested release and the version gaps for which no evidence was collected.
