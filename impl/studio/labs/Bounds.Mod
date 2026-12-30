MODULE Bounds;
(* Lab O3. The loop runs one step too far: a has the elements 0 to 3. Wirth's
   compiler puts a check before every index; without the check the store lands
   in the next variable. *)
  IMPORT Texts, Oberon;

  VAR W: Texts.Writer;
    a: ARRAY 4 OF INTEGER;
    neighbour: INTEGER;

  PROCEDURE Fill*;
    VAR i: INTEGER;
  BEGIN neighbour := 7;
    FOR i := 0 TO 4 DO a[i] := 100 + i END ;
    Texts.WriteString(W, "neighbour ="); Texts.WriteInt(W, neighbour, 4);
    Texts.WriteLn(W); Texts.Append(Oberon.Log, W.buf)
  END Fill;

BEGIN Texts.OpenWriter(W)
END Bounds.
