MODULE Hello;
  IMPORT Texts, Oberon;
  VAR W: Texts.Writer;

  PROCEDURE Go*;
  BEGIN
    Texts.WriteString(W, "Hello from Oberon"); Texts.WriteLn(W);
    Texts.Append(Oberon.Log, W.buf)
  END Go;

BEGIN Texts.OpenWriter(W)
END Hello.
