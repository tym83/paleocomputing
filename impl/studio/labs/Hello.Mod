MODULE Hello;
(* Lab O1. A command is an exported procedure without parameters: the star after
   the name exports it, and Hello.World calls it. *)
  IMPORT Texts, Oberon;

  VAR W: Texts.Writer;

  PROCEDURE World*;
  BEGIN
    Texts.WriteString(W, "hello, RISC5"); Texts.WriteLn(W);
    Texts.Append(Oberon.Log, W.buf)
  END World;

BEGIN Texts.OpenWriter(W)
END Hello.
