# Icelandic

Notes on the texts in [`is/`](is).

- The reader is `þú`, two players are `þið`.
- `leikur` is a move, `spil` a game, `tölvan` the bot.
- 21 goes with 1: `21 steinn`. A value from the code stands behind a colon, since a name would need a case.
- Long words are divided only in front of an ending that is surely one: a compound cut in the wrong place reads badly. `shared/lineBreaks.ts` knows the rule.
- All sentences were written for this site. The words were looked up in 14.5 million words of the Icelandic Wikipedia, [SMOL](https://huggingface.co/datasets/google/smol) and [GATITOS](https://github.com/google-research/url-nlp).

| English | Íslenska   |     | English      | Íslenska     |
| ------- | ---------- | --- | ------------ | ------------ |
| board   | borð       |     | intersection | skurðpunktur |
| stone   | steinn     |     | prune        | klipping     |
| move    | leikur     |     | check        | prófun       |
| ply     | hálfleikur |     | fork         | gaffall      |
