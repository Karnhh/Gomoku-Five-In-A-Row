# Tulu

Notes on the texts in [`tcy/`](tcy). Tulu once had letters of its own, Tigalari; today people write it with those of Kannada, and so does this site.

- All sentences were written for this site. Every word was compared with [SMOL](https://huggingface.co/datasets/google/smol) (Google, CC BY 4.0) and with the Tulu Wikipedia and Wikisource (2.2 million words read, CC BY-SA 4.0); no sentence was copied. Where writers spell a word in several ways, the most frequent one stands: ಬೊಕ್ಕ, ಅತ್ತಂಡ, ಬೊಲ್ದು, ಪಂದ್, and the long endings of ಚಿತ್ರೊನು, ಚಿತ್ರೊಗು, ಗೊಬ್ಬುಡು. Regular forms that the corpora lack (ದುಂಬರಿಪಾಲೆ, ನಡೆಲೆನ) follow the pattern of other words.
- The corpora hold much Kannada. A word that is only Kannada (ಮತ್ತು, ನಿಮ್ಮ, ಮಾಡಿ) has no place here; a word that both share, or a loan that Tulu writers use, may stay.
- The reader is ಈರ್, whose verbs end in ‑ಅರ್ (ಗೆಂದಿಯರ್, ಬುಡ್ಪರಾ); buttons and requests end in ‑ಲೆ (ಗೊಬ್ಬುಲೆ, ತೂಲೆ), those of verbs in ‑ಆವು in ‑ಆಲೆ (ಉಂತಾಲೆ, ತೋಜಾಲೆ). The friend and the opponent take the polite ‑ಎರ್, which says neither he nor she; the bot, the engine and the model take the ‑ಉಂಡು of things.
- Endings follow how long a word is: ಮಣೆಟ್, ಮಣೆತ, ಮಣೆಕ್, but ಕೋಣೆಡ್, ಕೋಣೆದ, ಕೋಣೆಗ್. They are joined to digits and Latin letters without a space: `{point}ನ್`, `AIದ`.
- A loan that ends in a consonant is parted from its ending by a zero-width non-joiner (ಸಾಲ್‌ಡ್, ಸರ್ವರ್‌ಗ್). Never put one before a sign such as ಂ: Safari then draws a dotted circle.
- A value from the code can be any word, so it stands behind a colon: `ಸರದಿ: {player}`.
- Numbers use 0–9 and are grouped as in Kannada; browsers do not know Tulu, so its number and plural rules are borrowed from there.
- The letters come from the device, or from Noto Sans Kannada on this site where there are none: [`i18n/kannada.css`](../i18n/kannada.css).

| Word                            | Used for                                                                   |
| ------------------------------- | -------------------------------------------------------------------------- |
| ಮಣೆ, ಕಲ್ಲ್, ಬಿಂದು, ಗೆರೆ ಸೇರುನ ಜಾಗೆ, ಚೌಕ | board (as in ಚೆನ್ನೆಮಣೆ), stone, point, intersection (where lines meet), square |
| ಒಂಜೇ ಸಾಲ್‌ಡ್ ಐನ್                   | five in one row                                                            |
| ಗೊಬ್ಬು, ಗೊಬ್ಬುನಿ, ಗೊಬ್ಬುನಾರ್, ಜನ     | game, to play, player, person (on the tabs)                                |
| ಸರದಿ, ನಡೆ, ಹೆಜ್ಜೆ                    | a turn, a move, a ply (a step)                                             |
| ಗೆಲುವು, ಸೋಲು, ಡ್ರಾ                | win, loss, draw                                                            |
| ಸ್ಕೋರ್, ಬಿಲೆ, ಆಳ                    | score, value, depth                                                        |
| ಮರ, ಬೇರ್, ಗೆಲ್ಲ್, ಇರೆ, ಗಂಟ್           | tree, root, branch, leaf, node (a knot)                                    |
| ಕಡ್ಪುನಿ                           | pruning (to cut)                                                           |
| ಬಾಕಿಲ್                            | a gate of the board reading (a door)                                       |
| ಮುಚ್ಚಂದಿನ ನಾಲ್, ಮುಚ್ಚಿದಿನ ಮೂಜಿ, ಕವಲು   | open four (not closed), closed three, fork                                 |
| ಅಡ್ಡ, ಉದ್ದ, ಓರೆ                    | horizontal, vertical, diagonal                                             |
| ಸಲಹೆ, ಇಂಜಿನ್                       | advice, the engine and advisor                                             |
| ಎದುರಾಳಿ, ದೋಸ್ತಿ, ಕೋಣೆ ಮಲ್ತಿನಾರ್        | opponent, friend, the host of an online room (who made it)                 |
| ವಿರಾಮ                            | a time-out (a break)                                                       |
| ಮಾದರಿ, ಉದಾರ್ಮೆ                     | the model that reads pictures, a sample                                    |
