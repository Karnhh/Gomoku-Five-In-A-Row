# Board-reading experiment

Measures how many points a vision model reads right from your own pictures, with and without the checks.

## Run it

1. Put pairs of files in this folder:

   | File                          | What it is                                                                   |
   | ----------------------------- | ---------------------------------------------------------------------------- |
   | `name.png`, `.jpg` or `.webp` | a screenshot of a 15 × 15 board                                              |
   | `name.txt`                    | the right answer: 15 lines of 15 characters, `.` empty, `X` black, `O` white |

   For the text file, set the board up on **Analyze** and press **Board tools → Copy as text**.

2. From the root of the repository:

   | Command                                | What it does                                             |
   | -------------------------------------- | -------------------------------------------------------- |
   | `npm run vision:eval -- --mock`        | tries the script with a stand-in model: no key, no quota |
   | `npm run vision:eval -- --max-calls=6` | asks the real model, with at most 6 requests in all      |
   | `npm run vision:eval`                  | asks the real model as often as it takes                 |

3. Read `results.json` or `results.csv` in this folder.

## How many requests a picture takes

A picture is read 1 to 3 times, since a reading that breaks a rule is sent back. One reading is one request when the first model answers. While models are busy it can be 6, because all 3 are asked, twice, and one more for a model that refuses the answer shape.

`--max-calls` counts every request that leaves. The summary shows readings (`answersFromTheModel`) and requests (`requestsSent`) apart.

## Good to know

- The script sends each file as it is, while the site first shrinks pictures to at most 1280 px. For results that match the site, use screenshots of about that size.
- `sample-mock.png` and `sample-mock.txt` are only for `--mock`: the stand-in model always "sees" that position. A real run skips them.

> [!WARNING]
> Screenshots of online games can show names and faces of players. Cut them out before you commit, or keep those files out of git.
