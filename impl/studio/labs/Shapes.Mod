MODULE Shapes;
(* Lab O2. Type extension is what Oberon has instead of classes: Circle is Shape
   with one more field, a variable of type Shape may hold a Circle, and the type
   guard s(Circle) opens the extra field after a check at run time. *)
  IMPORT Texts, Oberon;

  TYPE Shape = POINTER TO ShapeDesc;
    ShapeDesc = RECORD x, y: INTEGER END;
    Circle = POINTER TO CircleDesc;
    CircleDesc = RECORD (ShapeDesc) r: INTEGER END;

  VAR W: Texts.Writer;

  PROCEDURE Area(s: Shape): INTEGER;
    VAR a: INTEGER;
  BEGIN a := 0;
    IF s IS Circle THEN a := 3 * s(Circle).r * s(Circle).r END
    RETURN a
  END Area;

  PROCEDURE Show(s: Shape);
  BEGIN Texts.WriteString(W, "area"); Texts.WriteInt(W, Area(s), 4);
    Texts.WriteLn(W); Texts.Append(Oberon.Log, W.buf)
  END Show;

  PROCEDURE Demo*;
    VAR p: Shape; c: Circle;
  BEGIN
    NEW(p); Show(p);
    NEW(c); c.r := 5; Show(c)
  END Demo;

BEGIN Texts.OpenWriter(W)
END Shapes.
