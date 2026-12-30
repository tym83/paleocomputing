MODULE Own;
  IMPORT Texts, Oberon;

  VAR W: Texts.Writer;

  PROCEDURE Add*;  (* Own.Add 2 3 *)
    VAR S: Texts.Scanner; sum: INTEGER;
  BEGIN
    Texts.OpenScanner(S, Oberon.Par.text, Oberon.Par.pos); Texts.Scan(S); sum := 0;
    WHILE S.class = Texts.Int DO sum := sum + S.i; Texts.Scan(S) END ;
    Texts.WriteInt(W, sum, 0); Texts.WriteLn(W); Texts.Append(Oberon.Log, W.buf)
  END Add;

BEGIN Texts.OpenWriter(W)
END Own.
