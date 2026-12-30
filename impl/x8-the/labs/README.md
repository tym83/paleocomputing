[Русская версия](README.ru.md)

# Labs: THE on the X8

Seven exercises on the reconstructed THE system and the X8 it runs on. Each
takes 10 to 20 minutes. Build the emulator first:

```sh
make -C emu                  # the X8 with CHARON
labs/check.sh 01             # boot THE and watch the console
git checkout the/            # start over
```

Most of these exercises also open in a browser, with checks, an editor and one
more program for the bare machine (`programs/squares.elan`): `web/lab.html`, on
the [site](https://tym83.github.io/paleocomputing/x8/lab.html) and in the
Cozystack application `x8-lab`. The tasks are in `labs/labs.json`.

The clock of the machine is virtual: a run prints the same thing every time,
to the millisecond, so your output can be compared with someone else's.

| # | Task | What you should see |
|---|---|---|
| 01 | **look**: boot THE (LS, IP from tape), watch the console. The operator answers pm2 at 12 s and types `end` at 90 s (`the/operator.keys`) | three user programs share six core pages; the report gives the drum transfers and the most places the segment control buffer ever held |
| 02 | **change**: give segment control fewer core pages: `ncp = 5` in `the/the.elan` instead of 8; then try 4 | with 5: the same primes, the same squares, no errors, the same Kubernetes log, and three times the drum transfers: above level 1 nobody knows how much core there is (EWD 196). With 4: `crash 1`, every page holy at once, which EWD 113 forbids only one way, by never choosing a holy page |
| 03 | **break**: set `layerbreak = 1`: the segment controller (level 1) reports every dump through the message interpreter (level 2) | the machine waits for ever. The message interpreter needs its vocabulary segment, which only the segment controller brings, and the segment controller waits for the message interpreter. This is why EWD 196 puts the message interpreter one level higher |
| 04 | **measure**: change `slice` (the time slice in clock ticks of 10 ms) to 1 and to 50 | the primes, the squares and the Kubernetes log do not change. The order in which the programs ask for their segments does, and with it the drum transfers: 52 with a slice of 1, 56 with 5, 69 with 50 |
| 05 | **change**: make the operator answer `pm2 20` | `pm2: squares printed: 20`, and twenty lines on the line printer |
| 06 | **look**: the X8 test program of the Mathematisch Centrum (1971) on our emulator | 375 tests, and the expectations written in its comments hold |
| 07 | **change**: Kubernetes on THE. The operator switches off node 2 at 40 s (`k kill 2` in `the/operator.keys`); make it node 1 | the API server's log on the line printer: node 1 not ready, its pods evicted, and the replacements bound to node 2 and running there |
