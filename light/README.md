# The light at the top

The wall on [my profile](https://github.com/0vertrained) stands in the light Santa Fe has at that hour. A README can't
run a script, so the picture itself is replaced: [a workflow](../.github/workflows/light.yml) draws it again every
hour, and twice an hour around sunrise and sunset.

| 7:18 am | 12:00 pm | 4:24 pm | 5:12 pm | 10:05 pm |
| --- | --- | --- | --- | --- |
| ![Before sunrise: a violet wall under a pale sky](hours/0718.webp) | ![Noon: a white wall and blue sky](hours/1200.webp) | ![Half an hour before sunset: the hills are orange](hours/1624.webp) | ![After sunset: the wall and the sky are purple](hours/1712.webp) | ![Night: a dark blue wall under stars](hours/2205.webp) |

## How it works

1. The workflow opens [wall.html](wall.html) in a headless Chrome. The page uses the code of
   [my portfolio](https://github.com/0vertrained/0vertrained.github.io), which works out where the sun, the moon and
   5,588 stars stand over Santa Fe at that minute, and lights a plaster wall with them in WebGL 2.
2. [photograph.mjs](photograph.mjs) takes two pictures: a wide one, and a narrow one for phones.
3. They go to the branch [`live`](https://github.com/0vertrained/0vertrained/tree/live), which is overwritten each time
   and never has more than one commit. The profile's README shows whatever is there.

The time in the corner is when the picture was drawn. If the workflow ever stops, the picture stays, and still says when
it is from.

## Try another hour

```bash
git clone https://github.com/0vertrained/0vertrained.github.io ../portfolio
npm ci
node photograph.mjs ../portfolio out 2026-07-04T20:15:00-06:00
```

The eight pictures below it on the profile are made by [../tiles/build.mjs](../tiles/build.mjs), out of the portfolio's
case studies.
