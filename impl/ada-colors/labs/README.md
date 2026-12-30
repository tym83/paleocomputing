[Русская версия](README.ru.md)

# Labs: what RED, GREEN, BLUE and YELLOW can do

Twelve short exercises on RED, the language that lost the DoD-1 competition to
GREEN in 1979. Each one takes 10–20 minutes. The programs are in `labs/red/`, and
`labs/check.sh` tells you whether a task is done. It translates your file with
`build/redc`, runs it and looks at what came out. GREEN, BLUE and YELLOW have their own
sections below.

The same labs open in a browser, with the same checks: `site/red/labs.html`, on
the [site](https://tym83.github.io/paleocomputing/red/labs.html) and in the
Cozystack application `ada-colors`. Labs 10 and 11 need the repository, so they
are only here.

```sh
make                         # builds redc from its seed and checks the fixed point
labs/check.sh 01 look        # run lab 1 as it is
labs/check.sh 01 change      # check your change to labs/red/01-capsule.red
git checkout labs/red        # start over
```

The tasks follow the series' levels: **look**, **change**, **break**, **measure**
and **build**. The clock in these programs is virtual and the scheduler follows
the RED rules exactly. A run prints the same thing every time, so you can compare
your output with someone else's.

| # | Program | Task | What you should see |
|---|---|---|---|
| 01 | `01-capsule.red` | **look**, then **change**: add `FUNC peek(READONLY s : stack) => INT` to the capsule, export it, print `"peek " & CNVT[STRING[ASCII]](peek(s))` | `peek 7` |
| | | **break**: write `s.top := 0;` in `main` | Exporting a type does not export selection of its components (RM 8.2). This is how RED makes an abstract type, with no `private` section |
| 02 | `02-imports.red` | **break**: remove `hits` from the IMPORTS list of `hit` | A procedure is a closed scope (RM 3.5, 3.7). A variable from outside is known only if imported |
| | | **change**: assign to `limit` inside `hit` | `limit` is imported READONLY |
| 03 | `03-mailbox.red` | **look**: the producer runs three messages ahead. **change**: `CONST size := 0` | A mailbox of size 0 is a rendezvous: `send 2` comes after `got 1` |
| | | **measure**: try sizes 1, 2, 5 | How far ahead the sender can run |
| 04 | `04-wait.red` | **change**: make the sender slower than the WAIT | The timeout wins |
| | | **break**: wait on `SEND(m0, 1)` with `m0 : MAILBOX[INT](0)` | X_EMPTY_MAILBOX. The Rationale forbids this because it can deadlock (RM 10.5) |
| 05 | `05-region.red` | **look**: an exception inside a REGION still releases the lock. **break**: remove the GUARD | The worker dies, `main` waits forever, and the runtime reports that every task is blocked |
| 06 | `06-priority.red` | **look**: `c b a`. **change**: give all three the same priority | `a b c`: equal priorities run in FIFO order (RM 10.2) |
| 07 | `07-generic.red` | **look**: `swap` gets an instance for INT and one for STRING, and nobody names them. **build**: write `GENERIC t : TYPE FUNC max(CONST a, b : t) => t`, call it with integers and strings, print `"max ..."` | An instance per type, made at the call (RM 11.3) |
| 08 | `08-pairs.red` | **change**: set `crash_after` to another request number | Wherever the primary dies, the audit holds |
| | | **break**: in the primary, swap the checkpoint `SEND` (with its `IF`) and the reply `SEND`, so that the crash falls between them | The audit finds a confirmed transfer missing from the books. The total is still right, so nothing looks wrong at a glance |
| 09 | `09-kube-ha.red` | **look**: the API server's primary dies in the middle of a rollout, and the cluster still ends where it should | |
| | | **break**: delete the draining loop in `node_ctl` | Healthy nodes are evicted after the failover |
| 10 | `red/redc/*.red` | **build**: add a built-in `MAX(a, b)` to `builtin` in `07-expr.red`, run `make fixpoint`, then translate a program that prints `MAX(3, 7)` | The compiler that is written in RED accepts your change and reproduces itself |
| 11 | `problems/run/C1-matrix-vector.sed` | **break**: drop one line of the sed script and translate the 1979 sample again | Each line is an error in the text printed in 1979 that a translator rejects |
| 12 | `12-the.red` | **look**: Dijkstra's THE system (1968) in five levels; three programs share three core pages through a drum | No process waits for one above it, and the society finishes |
| | | **change**: `CONST ncore := 8` | `drum transfers 0`: a core page per segment, and the segment controller never needs the drum |
| | | **break**: set `report_dumps` to `TRUE`, so the segment controller (level 1) tells the operator about every dump through the message interpreter (level 2) | Deadlock: the interpreter needs the segment controller to read its vocabulary. This is why THE puts the console above the drum |

Lab 10 checks your own program: `labs/check.sh 10 build myprog.red`. Lab 11 checks
the regenerated sample:

```sh
sed -f problems/run/C1-matrix-vector.sed problems/original/red/C1-matrix-vector.red \
  | sed -n '/^CAPSULE matrix_vector_package/,/^END CAPSULE/p' > /tmp/c1.red
cat problems/run/C1-main.red >> /tmp/c1.red
labs/check.sh 11 break /tmp/c1.red
```

Reference solutions for the change, break and build tasks are in
`labs/solutions/`. `labs/verify.sh` checks the checker: each solution must pass,
and the unchanged program must not. CI runs it on every pull request.

## GREEN

Six exercises on GREEN, the design of Cii Honeywell Bull that won in 1979 and
became Ada. They are about what sets it apart from the other three. The programs
are in `labs/green/`, the lab numbers start with `g`.

```sh
make -C green fixpoint       # builds greenc from its seed and checks the fixed point
labs/check.sh g1 look        # run lab G1 as it is
labs/check.sh g2 break       # check your change to labs/green/g2-guards.grn
```

| # | Program | Task | What you should see |
|---|---|---|---|
| g1 | `g1-rendezvous.grn` | **look**: the server answers at once, then works 20 ms more | The caller goes on at 20 ms: it is held until the accept body ends (RM79 9.5) |
| | | **change**: move the delay after `end ASK` | The caller goes on at 0 ms |
| | | **break**: remove `initiate SERVER` | `TASKING_ERROR`: a GREEN task starts only when it is initiated |
| g2 | `g2-guards.grn` | **look**: a buffer whose select has guards | `put 4` waits until an item is taken |
| | | **change**: `SIZE : constant INTEGER := 1` | Producer and consumer go in step |
| | | **break**: remove `when COUNT > 0 =>` | An item comes out twice, then deadlock |
| g3 | `g3-private.grn` | **change**: add a function `PEEK` to the package | `peek 7` |
| | | **break**: write `S.TOP := 0;` outside the package | `are not visible here` (RM79 7.4) |
| g4 | `g4-generics.grn` | **look**: two instances of `EXCHANGE`, both called `SWAP` | The arguments choose the instance |
| | | **build**: a generic `BIGGER` that takes its comparison as a parameter | `bigger 7` |
| | | **break**: call `EXCHANGE(I, J)` | A generic unit cannot be called, only its instances (RM79 12) |
| g5 | `g5-lock.grn` | **look**: worker 1 fails holding a lock that is a server task | Only one worker gets through |
| | | **change**: call `LOCK.RELEASE` in the handler | `2 of 2 workers through` |
| | | **break**: remove the last `abort` | Deadlock: the main program waits for its tasks |
| g6 | `g6-semaphores.grn` | **look**: P and V of THE made of rendezvous | 54 rendezvous for nine lines |
| | | **change**: `ITEMS` to 4 | 72 rendezvous |
| | | **break**: start `MUTEX` at 0 | Deadlock |

The solutions are in `labs/solutions/g*.grn`.

## BLUE

Seven more exercises on BLUE, SofTech's design of 1978, dropped after the first
phase (see `../blue/`). They show what BLUE has and the others do not, or has in
another shape. The programs are in `labs/blue/`, the lab numbers start with `b`,
and `labs/check.sh` translates `.blu` files with `blue/build/bluec`.

```sh
make -C blue fixpoint        # builds bluec from its seed and checks the fixed point
labs/check.sh b1 look        # run lab B1 as it is
labs/check.sh b5 break       # check your change to labs/blue/b5-region.blu
git checkout labs/blue       # start over
```

| # | Program | Task | What you should see |
|---|---|---|---|
| b1 | `b1-enums.blu` | **look**: the literal `\GREEN` belongs to two types, at a different position in each | `light number 2 and color number 3` |
| | | **change**: add `\FLASHING` to `LIGHT` and make `NEXT_LIGHT` go from `\AMBER` to it | `\FLASHING` in the cycle |
| | | **break**: write `IF S < \SPADES THEN ... END IF;` | An `UNORDERED` type has `=` and `<>` and nothing else (3.4.4.1) |
| b2 | `b2-generic.blu` | **look**: one `SWAP` with `?T`, called with integers, strings and colours; nobody names the instances | `swapped: 1978 BLUE` |
| | | **build**: write `FUNCTION BIGGER (X, Y: ?T) RETURNS (T) WHERE T NEEDS (LESS_THAN_ (T, T) RETURNS (BOOLEAN))`, call it with integers and colours, print `'bigger ...'` | Each instance takes `LESS_THAN_` from where it is called (section 5) |
| | | **break**: `SWAP (# I, K);` | `?T` is bound by one argument, and the other does not fit |
| b3 | `b3-imports.blu` | **break**: remove `ROUTINES: (HIT)` from `PLAY` | `PLAY` calls `HIT`, so it must import `HIT` or every variable `HIT` uses (4.1.1). |
| | | **change**: assign to `LIMIT` inside `HIT` | `LIMIT` is imported as input, before the `#` |
| b4 | `b4-rep.blu` | **look**: a device's status codes as an `UNORDERED` type with `REP ENUM_VAL_REP` | `register 0001 reads \BUSY` |
| | | **change**: add `\OFFLINE AS BIN '0100'` and read `BIN '0100'` from the register | `reads \OFFLINE` |
| | | **break**: move `S := [STATUS]$$(REGISTER);` out of the `SELECT OBJECT_MACHINE` | Bits become a value only in a machine-dependent part (4.5.5.2) |
| b5 | `b5-region.blu` | **look**: worker 1 dies holding a `REGION` semaphore, and worker 2 gets in | The end of the path released it (3.11.1) |
| | | **break**: declare `MUTEX` as `SEMAPHORE (SYNCH)` | Deadlock. A `SYNCH` semaphore is a signal, and a dying path must not send false signals (J3.11-1) |
| | | **change**: wrap the work in a `BLOCK`, catch `FAILED` after it inside the path and `RELEASE` there | Both through and the block signals nothing. Catch without the `RELEASE`, and the path ends normally still holding the semaphore: deadlock again |
| b6 | `b6-the.blu` | **look**: THE in BLUE, the same run as `12-the.red`, on BLUE's own semaphores | No process waits for one above it |
| | | **change**: `CONST NCORE: INTEGER := 8;` | `drum transfers 0` |
| | | **break**: set `REPORT_DUMPS` to `TRUE` | Deadlock. The call upwards was written in the IMPORTS all along: `DUMP` (level 1) imports `TELL_OPERATOR` (level 2), since bluec checks a switched-off call too |
| b7 | `b7-race.blu` | **look**: a timeout is a race of two paths, `GET` and `TIMER`, that `TERMINATE` each other | `2 received` |
| | | **change**: `CONST TIMEOUT: INTEGER := 5;` | `no item for 5 ms` |
| | | **break**: remove `PRIORITY 1` from `GET` | `1 still in the box`: `TIMER` cut `GET` down after it had taken the item's token, so the item stays in the box and no `RECEIVE` will get it. The higher priority makes `GET` run before `TIMER` can do that |

The solutions are in `labs/solutions/b*.blu`, and `labs/verify.sh` checks them
with the RED ones.

## YELLOW

Eight exercises on YELLOW, SRI International's design of 1978, the one that
was told to modify Pascal to fit Ironman (see `yellow/README.md`). The programs
are in `labs/yellow/`; the lab numbers are `y1` to `y8`, and `check.sh`
translates them with `yellow/build/yellowc` after the standard prelude. Line
numbers in the translator's messages are given in your file.

```sh
make -C yellow fixpoint      # builds yellowc from its seed
labs/check.sh y1 look        # run lab Y1 as it is
labs/check.sh y1 break       # check your change to labs/yellow/y1-operators.yel
git checkout labs/yellow     # start over
```

| # | Program | Task | What you should see |
|---|---|---|---|
| Y1 | `y1-operators.yel` | **look**: `(a - b) - c` and `a - (b - c)` | `-` is not associative, and YELLOW makes you say which subtraction comes first |
| | | **change**: print `(a * b) DIV c`, a space, and `a * (b DIV c)` | `13 10`: `*` and `DIV` are on one level and `DIV` is not associative either |
| | | **break**: write `a - b - c` without parentheses | `needs parentheses` (VIII.A). Pascal reads it left to right; YELLOW does not read it at all |
| Y2 | `y2-parameters.yel` | **look**: `Divide` sets its OUT parameter, then fails | `q = 3`: an OUT parameter reaches the actual only at RETURN (X.A.2) |
| | | **change**: add `OUT r` to `Divide`, set `r := a MOD b`, print `"remainder "` and `r` | `remainder 1` |
| | | **break**: write `a := 0` inside `Divide` | `a variable is needed here`: a CONST parameter is never changed, not even by its own routine |
| Y3 | `y3-enumerations.yel` | **look**: an ORDERED `Phase` and an UNORDERED `Fruit` | `SUCC`, `LAST` and `FOR` work on the ordered one |
| | | **change**: add `Failed` at the end of `Phase` and a CASE for it in `WritePhase` | `last phase Failed` |
| | | **break**: compare two fruits with `<` | `< <= > >= apply to ordered values`: an UNORDERED enumeration has only `=` and `#`. Try also adding `Colors = UNORDERED (Red, Orange)`: an unqualified `Orange` then names values of two types |
| Y4 | `y4-templates.yel` | **look**: one TEMPLATE, two INSTANCEs | Each instance is the module written out again with the actuals in place of the formals |
| | | **change**: add a second INTEGER64 instance (`OtherStack`, `PushO`, ...), push 5 on it, print `"two integer stacks, depths "` with both depths | `depths 3 1`: two instances of one type are two modules with their own state |
| | | **break**: instantiate `StackTemplate` for `Fruit` | `apply to ordered values`, from inside the template: it is checked only when an instance is made, and `Largest` uses `<` |
| Y5 | `y5-monitor.yel` | **look**: A waits first with rank 2, B second with rank 1 | `B got 1`, and the waiter runs before the producer goes on: Hoare's SEND hands the monitor over (X.E.4) |
| | | **change**: give A and B the same rank | `A got 1`: first come, first served within a rank |
| | | **break**: remove `SEND(arrived)` from `Give` | `DEADLOCK`, the trap raised in the main process: a signal is not a state, and nobody wakes the consumers |
| Y6 | `y6-functions.yel` | **look**: a FUNCTION and a value-returning PROCEDURE | `calls 0` |
| | | **change**: make `Square` a `PROCEDURE ... RETURNS` that adds 1 to `calls` | `calls 2`: a value-returning procedure may have side effects |
| | | **break**: write `calls := calls + 1` inside the FUNCTION `Square` | `calls is not local`: a FUNCTION assigns only to its own locals (D-33) |
| Y7 | `y7-modules.yel` | **look**: `Counter` exports `count` READONLY, `Stack` exports `S` OPAQUE | `count 2` |
| | | **change**: export `count` VAR, set `count := 0` in the main part, print `"count after reset "` and `count` | `count after reset 0` |
| | | **break**: write `st.top := 0` in the main part | `its components are hidden` (X.B.3). Assigning `count` without the change gives `a variable is needed here` |
| Y8 | `y8-the.yel` | **look**: Dijkstra's THE system with YELLOW's monitors (`os/the_yellow.yel`) | No process waits for one above it, and the society finishes |
| | | **change**: set `ncore` to 8 | `drum transfers 0` |
| | | **break**: set `reportDumps` to `TRUE` | Deadlock: the segment controller, a monitor on level 1, waits for the console, whose interpreter needs the segment controller to read its vocabulary |

The reference solutions are `labs/solutions/y*.yel`; `labs/verify.sh` checks
them with the RED ones.
