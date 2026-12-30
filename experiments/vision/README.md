# Board-reading experiment

Put pairs of files here, then run `npm run vision:eval` from the repository root.

- `name.png` (or `.jpg`, `.webp`): a screenshot of a 15×15 board
- `name.txt`: the right answer, 15 lines of 15 characters: `.` empty, `X` black, `O` white.
  On the site, set the board up on Analyze, then press Board tools → Copy as text.

Results go to `results.json` and `results.csv`. `npm run vision:eval -- --mock` tries the script with the stand-in model. `--max-calls=6` sends at most 6 requests in all, to protect the daily quota.

A picture is read 1 to 3 times: a reading that breaks a rule is sent back. One reading is one request when the first model answers. While models are busy it can be 6, since all 3 are asked, twice, and one more for a model that refuses the answer shape. The limit counts every request that leaves, and the summary shows readings (`answersFromTheModel`) and requests (`requestsSent`) apart.

The script sends each file as it is, while the site first shrinks pictures to at most 1280 px. For results that match the site, use screenshots of about that size.

Screenshots from online games may show player names or avatars. Crop them out before committing, or keep those files out of git.

`sample-mock.png` / `sample-mock.txt` are only for the `--mock` run (the stand-in model always "sees" that position); a real run skips them.
