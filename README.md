# Firebase parent-write path-length repro

This uses only synthetic ASCII keys and numeric values. Its longest actual database path is 761
characters, below Realtime Database's 768-byte path limit.

Create an empty test Realtime Database with these intentionally public rules:

```json
{"rules":{".read":true,".write":true}}
```

Then run:

```
npm install
FIREBASE_DATABASE_URL='https://YOUR-DATABASE.firebaseio.com' npm start
```

The script performs two separately valid child writes, reads their parent, and writes the identical
value back with both `set()` and a no-op transaction. It cleans up `/minimal` afterward.

Observed with `firebase@12.13.0` on 2026-08-08:

- A 12-character sibling key: the identical parent set and transaction commit.
- A 13-character sibling key: both fail with `invalid_parameters`; `set()` additionally reports
  `Path specified exceeds the maximum length that can be written (768 bytes)`.
