# CNC Vector Studio manual

## Getting started
%% capitol: pornire
%% acopera: vedere.paleta, vedere.lista, vedere.proprietati, vedere.proiectare, vedere.tema, editare.manual

CNC Vector Studio draws parts for a CNC router and writes the program (G-code) the machine cuts. You work on a **sheet** (the
board of material), put shapes on it, each with its own cutting **operation**, then export the G-code.

**The screen.** At the very top sits the **application menu**, in every window: the brand, the window tabs (**Design** and
**Machine**), the job indicator (with the machine connected, see [The machine](#masina)), then “Search commands”, the
language (RO / EN), the theme and the **Account** button. The pressed tab is the current window; the app reopens in it the
next time it starts. On a phone, the menu has two rows: the brand and the other buttons on top, the tabs and the job
indicator below; the open tab shows its name, the others only their icon.

In the **Design** window, the canvas fills the screen; floating above it are:
- the **top bar**: the drawing tools, Snap and Grid, Undo and Redo and, at its end, the files: **Import** and
  **Export**;
- the **bar extension** just below: alignment, mirroring, copying, offset, the boolean and, together, “Check vectors”, “Show toolpath” and the 3D view;
- on the left, the **On the sheet** panel: the sheet's shapes, with the part and operations of each; on the right, the
  **Properties** panel;
- at the bottom: what is selected, the cursor on the sheet (in mm, from the sheet's bottom-left corner), the zoom, and the error
  journal (on a phone, also “Show toolpath”);
- on the canvas, in the bottom right corner: **+** (Zoom in), **−** (Zoom out) and **Show the whole sheet**, as icons
  only (each one's name is in its tooltip).

Each panel folds and opens from the button in its corner (“Sheet list panel”, “Properties panel”). The “Theme” button cycles
through light, dark and as the system.

**Search commands** (`Ctrl+K`): the command palette. Type a few letters, pick with the arrow keys and press Enter; Esc closes
it. The palette lists every command, with its key; for the ones done with the mouse it says how.

The **Manual** opens from the **Account** menu in the top-right corner (the **Manual** row) or with `F1`. With F1 it opens
at the chapter for what you are
doing now (the chosen tool, the 3D view, the open window, the Machine). You can search the manual by words, with or without diacritics.

**Where it is saved.** The project saves itself, in this browser, on every change. See [The project and
saving](#proiect).

## Interface appearance
%% capitol: aspect
%% acopera: vedere.aspect

The **Appearance** window opens from the **Account** menu (the **Appearance…** row, which also shows the current layout) or
from the command palette (“Interface appearance”). What you choose shows right away; **Keep** keeps the choice, and
**Cancel** (or Esc) puts back what was there when you opened the window.

The **layout** is how the bars and panels sit around the canvas:
- **Islands** (default): the canvas fills the screen; the bars float above it;
- **Classic**: a menu bar and a status bar, as in desktop programs;
- **Workshop**: big buttons, for a tablet and next to the machine;
- **Step by step**: takes you from the drawing to the machine, step by step.

For now, Islands, [Classic](#clasic) and [Workshop](#atelier) can be chosen; Step by step shows in the window as “coming
soon” and comes later.

The **theme** is the same as the “Theme” button in the bar: as the system, light or dark. **Big buttons** makes the buttons
taller (48 px; 56 on a touch screen), with any layout: easier to hit on a tablet or with gloves.

The choice stays on this device (in the browser): the tablet in the workshop can look different from the office computer.

## The Workshop layout
%% capitol: atelier
%% acopera: export.trimite

**Workshop** is the layout for a tablet and for the screen next to the machine. Choose it in the **Appearance** window
(**Account** menu, **Appearance…** row). The first time, it starts with the dark theme and **Big buttons**; you can change
them in the same window before **Keep**.

- The **drawing tools** sit in a column on the left, with their names and keys in view (Select `V`, Rectangle `R`…).
- **On the sheet**: **Snap** and **Grid**, with their names, in the top left corner (with the grid step next to them while
  it is on); the zoom in the bottom right corner: **+** (Zoom in), **−** (Zoom out) and **Show the whole sheet**. The fitted
  sheet sits, with its rulers, beside Snap and Grid, not under them. Two fingers move and zoom the sheet.
- The **top bar** has Undo and Redo with their names, then **Import** and **Export**. The bar extension
  (alignment, mirroring, copying, offset, boolean, 3D) sits below it, over several rows when it does not fit.
- The **panels** sit together on the right: **Properties** on top, **On the sheet** below.
- The chosen shape's **cut** comes first in **Properties**: its kind as big buttons (**Outside**, **Inside**, **On the
  line**, **Pocket**, **V-carve**, **Drilling**…, then your own roles), depth and step with **−** and **+** (0.5 mm at a
  time; you can also type them) and the tool card (for example **T1**, **Flat end mill Ø6**). **Change** opens the
  **Export G-code** window, where the tool is chosen.
- **Send to machine** sits at the end of the panel, in view however far you scroll it. It opens the export window with
  the **Send to machine** button: the program is downloaded, as with an export, then goes into the **Machine** window
  without starting. With a controller the app does not speak (NcStudio, RichAuto), the button is **Export** and the
  program is only downloaded.
- On a tablet held upright and on a phone, the tools move to a row at the bottom, under the canvas, which scrolls with a
  finger; the panels sit side by side below it.

The commands are the same as in Islands: any of them is also in the command palette (`Ctrl+K`). **Send to machine** is
in the palette in Islands too.

## The Classic layout
%% capitol: clasic

**Classic** is the layout for people who come from desktop programs or other CAD programs: the commands sit in menus, and
the state of the view in a bar at the bottom. It is chosen from the **Appearance** window (the **Account** menu, the
**Appearance…** row). On a narrow screen (a phone), it looks like Islands.

- **The menu bar**, under the top menu: **File**, **Edit**, **Vectors**, **Toolpaths**, **Machine**, **Extensions**,
  **Help**. Each row is a command of the app, with its key next to it; a row that can't be used right now is dimmed, and
  holding the mouse over it says why. `Alt` or `F10` move the focus to the bar, the arrows move between menus and rows,
  `Enter` runs, and `Esc` closes the menu.
- **The status bar**, above the bottom row: **Snap**, **Grid** and **Guides** (while the sheet has guides), with their
  names, and the grid step while it's on; the toolpath state and the job time; the cursor; **All sheets on the canvas** and
  **Show toolpath**; at the end, **zoom as a list**: the current zoom, the steps (from 10 % to 400 %) and **Whole
  sheet**.
- **The bottom row** keeps the state of the project: the active sheet, the selection, the warnings, saving and the log.
- **The left dock has tabs**: **Project** is the usual list (the sheets, the pieces and their operations), and **Vectors**
  shows the layers of the active sheet, by kind of cut (outside, inside, pocket, drilling, V-carve…; a piece without
  operations is "No operation"), with how many pieces each has. **The eye** hides a layer from the canvas, and **the lock**
  keeps it in view, but the click and the selection rectangle no longer pick it. Both are on screen only: the document, the
  toolpath and the G-code stay the same, and the roles decide what gets cut. A selected shape that ends up on a hidden or
  locked layer leaves the selection. The left and right arrows move between the tabs. A hidden layer no longer gives snapping
  points either; a locked one does.
- **The Toolpaths tab** shows the order in which the operations of the active sheet are cut, with the time of each, the total
  (the same as the time next to the toolpath) and the bits, each with its time. Without a toolpath, the **Show toolpath**
  button calculates it (like the T key); after a change to the drawing, the tab says "Calculating…", and a toolpath that
  cannot be made gives its reason. A click on an operation's name selects its piece, and **Animate** starts the toolpath
  animation. A shape on a hidden or locked layer can't be selected from the tree either: it stays unselected, and the
  message at the bottom says why.
- **The sheet tabs**, under the canvas, like the sheets of a spreadsheet: one tab per sheet, with its name (the size, the
  material and the pieces in the tooltip). A click makes the sheet active, **+** adds a sheet, and a right-click on a tab (or
  the Menu key) gives the sheet's menu: the properties, "Arrange on sheets…", the copy, moving it in the list and deleting.
  The left and right arrows, Home and End move between the tabs. With many sheets, the row scrolls, keeping the active tab
  in view.
- **The right panel** has two tabs: **Properties** (the grid) and **Tool**, with the options of the chosen tool. With the
  **Transform** tool, the Tool tab holds the anchor (one of the 9 points of the box), the rounded corners when scaling, "What
  Alt holds fixed" and **Skew…**, which opens the skew right in the tab; in Classic, they are no longer in the top bar. With
  another tool, the tab says the tool has no options here. The left and right arrows move between the tabs, and `Esc` closes
  the skew. With the panel collapsed, the Transform options and the skew sit in the top bar and its extension, as in Islands.
  Choosing the Transform tool (and switching to Classic with it chosen) brings the Tool tab by itself; a tool without options
  takes the tab to Properties and closes the skew, without applying it.

- **The context bar**, under the top bar, with the **Transform** tool and something selected: the width and height of the
  selection's box, the proportion lock and **Rotate by (°)**. Type a value and press Enter: the selection scales or rotates
  about the anchor (the box centre, unless you moved it), like the handles, in a single undo step. With the lock closed,
  width and height change together; open, only the side you typed. A positive angle rotates counterclockwise. Escape puts
  the value back, and text that isn't a number is refused, with the reason at the bottom. The lock stays as you left it.

- **The Properties panel as a grid:** the same fields as in Islands, in rows with the label on the left and the value on
  the right, with the line between them and the same column across the whole panel; each section's title is a group bar.
- **The chosen node, in the grid:** with the Nodes tool, the chosen node has its own section, "Chosen node": X and Y of the
  node, in sheet coordinates, and of its handles, where it has them. A typed value (Enter) moves the node or the handle, with
  one undo step; "Remove the node" does what Delete does.
- **The text, in the grid:** with the Text tool, the text panel sits in Properties, not over the sheet, in three groups:
  **Text** (the text, the spacing of the chosen letters, the font), **Letter shape** (bold, italic, the size, the
  proportions, kerning) and **Layout** (vertical, the box, the curve, the spacing, the line spacing, the alignment). The
  fields and buttons are the same as in Islands; Escape closes the tool.

The anchor and the skew, in the Tool tab, and the command line come in the next slices.

## The canvas: zoom, panning, rulers and grid
%% capitol: panza
%% acopera: vedere.potriveste, vedere.mareste, vedere.micsoreaza, foaie.ghidaje, vedere.lipire, vedere.grila, editare.ghidaje

- **Zoom**: the mouse wheel, around the cursor. **Zoom in** and **Zoom out** (in the command palette and
  the **+** and **−** buttons in the bottom right corner of the canvas; bigger in [Workshop](#atelier)) change the zoom by one step, around the
  middle of the free area between the panels.
- **Pan**: drag with the middle button, or hold Space and drag.
- **Two fingers** (on a tablet or a touch screen): move the sheet and, spread or pinched, zoom it in or out.
- **Show the whole sheet** (`Home`): fits the sheet in the space between the panels.

The **rulers**, in mm, sit on the sheet's edges: the top one above it, the left one to its left, as long as the sheet. Each
also writes its end: the sheet's width, respectively its height, even when they do not fall on a round tick. When
you pan and zoom they move with the sheet, under the bars and panels too. If shapes go past the sheet, a **dimension line** continues the ruler and shows by how many mm, on each side.

**Sheet guides** are made by dragging out of a ruler: the top one gives a
horizontal guide, the left one a vertical guide. Drag a guide to move it and drop it back on the ruler to delete it;
double-click it to type its exact position (Enter, Tab or a click anywhere outside the field applies it, `Esc` cancels). Guides are saved with the project. **Guides** (the button next to Snap and Grid,
while the sheet has guides) hides them on screen only: they stay in the project, but are no longer shown and nothing snaps to
them. The choice is kept in the browser, per project; a new guide dragged out of a ruler shows them again.

**Grid**: the grid button in the top bar shows it on the sheet; its step (0.1 to 1000 mm) goes in the field next to it.

**Snap**: while it is on, whatever you drag (a shape, a handle, the end of a new shape, a guide) snaps to the guides, the
sheet's edges and centre, the other shapes and the grid; the alignment lines show what it snapped to. `Shift+L` turns it on
or off, also while dragging (the button shows the state). When you move a shape, a guide or a node, hold `Alt` while dragging
to invert it; on the handles and when drawing, `Alt` means “from the centre” (see [Transforms](#transformari)).

## The sheet
%% capitol: foaia
%% acopera: foaie.stoc

The sheet is the board of material. When nothing is selected, the Properties panel shows the **Sheet size**: the width, the
height and the thickness, in mm (width and height up to 10,000 mm, thickness up to 1,000 mm). Type the value and press Enter
(or leave the field); Escape goes back to the old value.

All positions are measured from the sheet's **bottom-left corner**, with X to the right and Y up, as on the machine. The
thickness matters for cutting: an operation does not go below the sheet's bottom face, and the 3D view shows what goes
through it.

A shape that goes off the sheet is flagged in the On the sheet panel, at the bottom in the status bar, and on the ruler, with
the dimension line (by how many mm it goes past). A project can have several sheets: see [Sheets](#foile).

## Sheets
%% capitol: foile
%% acopera: foaie.adauga, foaie.duplica, foaie.sterge, foaie.muta-sus, foaie.muta-jos, foaie.eticheta, selectie.muta-pe-foaie, vedere.foaia-anterioara, vedere.foaia-urmatoare, vedere.toate-foile, foaie.aseaza, selectie.muta-si-aseaza, document.ghilotina

A project can have several sheets of material: different boards (another material, another thickness) or parts that do not
fit on one. Each sheet has its own size, its own parts and, if you like, a name and a material.

**The active sheet.** You work on one sheet at a time, the active sheet: the canvas, the tools, the Properties panel, the
check, the toolpath, the time, the 3D view and the [export](#export) are all its own. The **On the sheet** panel shows all the
sheets, one below the other, with the size, the material and how many parts each has; the parts show only under the active
sheet. A click on a sheet's row makes it active (the selection is cleared); `PageUp` (**Previous sheet**) and `PageDown`
(**Next sheet**) go through the list. With several sheets, the bottom bar shows the active sheet and its place ("Sheet 2 · 2
of 3"). The app remembers the active sheet in the browser: when you open the project again, it starts on it.

**All sheets on the canvas.** The sheets sit on the canvas side by side, in the order of the list, 100 mm apart, each with its
name above it. The active one is live, with its rulers; the others are dimmed and cannot be edited. A **double click** on a
dimmed sheet makes it active, without the canvas jumping. The **All sheets on the canvas** button, at the bottom right, turns
the dimmed sheets off and on: on, it frames them all; off, only the active sheet stays, framed. The choice is remembered in
the browser. `Home` frames the active sheet.

**New sheet.** The **+ New sheet** button, under the list, adds a sheet after the active one, with the same size and the same
material, and makes it active. A sheet without a name is called by its number ("Sheet 2"); the number stays when you move or
delete other sheets.

**The sheet menu** (the ⋯ button on its row, or a right click on the row):
- **Name, size and material…** makes the sheet active and opens the Properties panel, where you write the
  **Sheet name and material** (up to 200 characters; an empty field removes them) and its size. The material is a label
  ("white MDF 18"): it does not change the cutting.
- **Duplicate the sheet** makes a new sheet after it, with the same size, the same material and separate copies of its parts
  (like `Ctrl+D`).
- **Duplicate the sheet with the same parts** does the same, but with the same parts: see [Parts placed more than
  once](#piese-legate).
- **Move the sheet up** and **Move the sheet down** change the order of the sheets in the list.
- **Delete the sheet** removes it, with its parts; if it has parts, the menu asks first. The project's last sheet stays.

**The sheet commands, on the canvas.** The same commands also sit under every sheet on the canvas, as a row of icons, at the
left, under its bottom edge: **Name, size and material…**, **Arrange on sheets…**, **Duplicate the sheet**, **Duplicate the
sheet with the same parts**, **Move the sheet up** (the left arrow: on the canvas, the sheet goes before its neighbour), **Move
the sheet down** (the right arrow) and **Delete the sheet**. Each one's name shows when you hold the mouse over the icon; one
that cannot be used is dimmed, with the reason next to the name. The active sheet's row is always visible; a dimmed sheet's
row shows while you hold the mouse over the sheet or over the row. When deleting a sheet with parts, the row asks first:
**Delete the sheet** or **Cancel**. On a touch screen only the active sheet's row is visible. The row never goes past its sheet's width: with the canvas zoomed out, when the seven icons no longer fit under the sheet,
the row folds into a single button, **⋯** (“Show the sheet commands”), which opens it; moving the mouse off the row or pressing
Escape folds it back, and under a sheet that is very small on screen the row is not shown. With the cursor on the row, the wheel
zooms the canvas, as anywhere on it.

**Move to another sheet.** The chosen parts go to another sheet from the canvas [right-click menu](#meniu): **Move to** and the
sheet's name, or **Move to a new sheet**. Or drag a part's row from the list onto another sheet (if it is in the selection, the
whole selection goes). Each part keeps its place and rotation; if it goes past the new sheet, the usual warning shows. Dimensions with
all their ends on the moved parts go with them, still linked; a dimension to a part left behind stays on the old sheet,
unlinked. The active sheet stays the same.

**Arrange on sheets.** **Arrange on sheets…** (from the canvas right-click menu or from the sheet menu) opens the
arranging window. You choose what is arranged (the chosen parts or all on the sheet), the starting corner (top left by
default), the sheet margin and the distance between parts, on X and on Y (with **Same on X and Y** ticked, a single
number). The parts are placed by the box of each one, with its rotation, row by row; the ones staying on the sheet are
avoided. Whatever no longer fits goes to the next sheet, if it is empty, then to new sheets, like the active sheet. A part
larger than the sheet stays where it is. No size changes. The distance is at least the cutter of the outside profile
(otherwise one part’s cut would run into its neighbour), and the window says the minimum. With tabs on the outside profile,
the window starts at 2 × the cutter + 3 mm, rounded up (10 mm with a 3.175 cutter), and says why: below 2 × the cutter, the
cuts of two neighbouring parts merge, and the tabs facing the neighbours have no wood left to hold on to. A smaller
distance, but at least the cutter, is accepted, with a warning. On export, the app checks anyway, on the program, whether
the tabs hold (see [Exporting G-code](#export)). **Order**: as in the list (default) or largest first. **Layout**: free, row
by row (default), or **in strips (guillotine)**: the strips run along the long side of the sheet, the thickest parts come
first, each in the first strip it fits in, and the parts staying on the sheet take a whole strip. The sheet then comes apart
with straight cuts, from one edge to the other: first between the strips, then between the parts of each strip.
**Rotation**: none (default) or by 90°, lying down, only when more fit that way. Before **Arrange**, the window says the result (“25 parts on 2
sheets: 15 + 10.”). The choices are remembered in the browser.

**Cut with the guillotine.** On rectangles arranged in strips (see **Arrange on sheets**), **Cut with the guillotine** in the
right-click menu (or the palette) separates them with straight cuts, from one edge to the other: each chosen rectangle loses
its outside profile (what it cuts inside stays), and the lines come onto the sheet as a new part, with an on-the-line profile,
through the whole sheet, marked as a separation. Two edges one cutter apart get a single line, in the middle of the gap: one cut
instead of two. The short lines, inside the strips, are cut first, the outside contour last. It works only on rectangles
parallel to the sheet, cut on the outside through the whole sheet with the same flat cutter and the same step, without tabs, at
least one cutter apart; otherwise the bottom bar says why. Undo puts everything back, in one step.

**Move and arrange at the end.** In the right-click menu, next to **Move to**, **Move and arrange at the end of** and the
sheet’s name moves the chosen parts onto it and arranges them after its parts, with the choices of the last arrangement
(the distance rises by itself to the cutter, and with tabs to 2 × the cutter + 3 mm); **Move and arrange on a new sheet**
arranges them on a new sheet, like the active one. Whatever does not fit goes, as
above, to the next sheets.

Each gesture (a new sheet, one deleted, moved or renamed, a move between sheets, an arrangement) is a single undo step
(`Ctrl+Z`).

## Parts placed more than once
%% capitol: piese-legate
%% acopera: piesa.inca, piesa.plus-unu, piesa.desprinde, foaie.duplica-legat

A part can be placed more than once: the same shape, with the same operations, in several places, on the same sheet or on
others. Each place is an instance of the part, with its own place and rotation; the shape and the operations belong to the
part, so a change to them shows on all of them.

**More and +1.** With a single part chosen, the Properties panel shows, under **Part**, how many times it is placed and on
which sheets. **More…** asks **How many in total** (more than now, at most 1,000) and shows, before you add them, where the
new ones go: on the part's row, to its right, then on rows below, from the sheet's margin (10 mm), going around the parts on
the sheet. At least 5 mm stay between parts, or the diameter of the largest cutter of the outside profiles, if larger;
with tabs on an outside profile, at least 2 × the cutter + 3 mm, rounded up (see “Arrange on sheets”).
Whatever does not fit goes to the next sheet, if it is empty, then to new sheets, like the part's sheet. **+1** places one
more after the last. `Ctrl+D` stays a separate copy, with its own part.

**How they show.** The row of a part placed more than once shows in the list, in violet, which one it is ("(3 of 12)"). While
one is chosen, a violet band at the bottom of the canvas says how many times the part is placed (with the text panel open, the panel says it): a change to the shape, the
nodes, the text, the scale, the mirroring, the skew or the operations is made for all of them. The place and the rotation stay
each one's own. Two chosen instances of the same part, rotated differently, would change differently on a non-uniform scale,
a mirror or a skew: then the change is refused, with the reason.

**Detach.** **Detach** (in the panel, or **Detach just this one**, from the band) gives each chosen instance a part of its
own, a copy, in the same place: from then on it changes on its own. The last instance keeps the part.
[Ungrouping](#degrupare) and the [check](#verificare)'s repairs do not change a part placed more than once: detach it first.
[Cutting](#taiere) and converting ask (below). A deleted instance goes alone; the part goes with its last instance.

**Grouping.** With a part placed more than once among the chosen shapes, **Group** asks: **Just this one** (detaches it, then
groups) or **In all N** (the other shapes go into the part, so they show next to each of its instances; it works with a single
part of this kind among the chosen ones). The **Remember the choice** box keeps it in the browser: grouping no longer asks.
The right-click menu has both rows, **Group just this one** and **Group in the whole part**.

**Cutting and converting.** When a cut ([Cut vectors](#taiere), the Knife, Cut into panels, Cut at intersections, Clip) or a
conversion (Arcs, To circle, To rectangle, Smooth) would change a part placed more than once, the question shows at the top:
**Detach and cut** (the main one: each cut shape gets a part of its own, and the others stay linked to each other) or **Cut
the part (all N)** (the cut goes into the part: each instance of it, on any sheet, is cut in the same place, and the pieces
stay placed as many times). **Cut the part** is only offered for cuts that do not depend on what is around each instance (the
line, the guide, the last chosen shape, the Knife with Line, Pen, Freehand, Shape and Scissors); with Clip, Cut at
intersections, Trim and Cut into panels, only **Detach and cut**. Two chosen instances of the same part cut in different
places of it, and the template of some plates (each with its own letters), cannot be cut as a part: the reason says so. When
converting, **Detach and convert** or **Convert the part**. **Remember the choice** keeps it in the browser; the **Parts
placed more than once** row in the cutting options and in the conversion panel shows it, changes it or forgets it (**ask**).
**Cancel** changes nothing. Each operation stays a single undo step.

**Duplicate the sheet with the same parts**, from the sheet menu, makes a new sheet after it, with the same parts (new
instances, in the same places): a change to a part shows on both sheets. **Duplicate the sheet** makes, as before, separate
copies.

**Plates.** A field is written in the text of a part between braces: `{name}`, `Table {no}`. The part becomes a template: the
shape, the font and the size are its own, and each instance is a plate with its own values. With one chosen, the Properties
panel shows **On this plate**, with a row per field; a value written (`Enter`) makes the letters of the plate from the font of
the text (the font must be on this computer; otherwise the panel says why not). A field without a value stays empty. On the
sheet, when cutting and in the export, the plate has its own text; the list names it after it. The operations of the template
that cut its text (the outside profile, the inside one, the engraving) cut the letters of every plate the same way; the frame
and the holes stay the template's. **More…** and **+1** place copies with the same values. The text of the template is edited
with the Text tool, on any plate: **Apply** redoes the letters of all the plates, with their values (the panel says how many).
The cutting role and the scale of the part are changed for all of them. The letters of the template are not edited as nodes
and are not skewed: the plates would keep the old text (the reason says so). **Detach** on a plate (even a single one) gives it
a part of its own, with its ordinary text; grouping and ungrouping detach it the same way.

**From CSV.** On a part with a text (even a grouped one, with a frame), **From CSV…** (in the panel, under **Part**) makes one
plate per row of a table: a `.csv` or `.txt` file (**Choose the file…**), or cells pasted from Excel. The separator (`;`, `,`
or tab) and the encoding (UTF-8 or Windows-1250, as Excel saves in Romanian) are found automatically and can be changed; the
**The first row has the column names** box gives the column names. Each field takes the column with the same name (ignoring
capitals and diacritics: **matched automatically**) or, by choice, another column, **a value** written in, or **numbering**
(from, step, digits). A text without a field: choose in **The text of the part** the piece that changes from one plate to
another and press **Make the chosen text the field {Name}** (the name is the column's, or the one written in). **Rows from …
to** chooses the rows. Below them, where the plates go (“6 plates on 3 sheets: 2 + 2 + 2”), with the margin and spacing of
“Arrange on sheets” (**Change…**; the spacing is at least the outside profile's cutter; with tabs, it starts at 2 × the
cutter + 3 mm, and below that a warning appears). **Make the plates**: the first row on
the chosen plate, the others new plates, all arranged on sheets (as “Arrange on sheets”), in a single step. With the **Limited
by the box** box on the text, the panel says how many plates were shrunk and by how much.

**Text coming out of the plate.** The plate is the largest closed contour of the part, outside its texts (the frame, the edge
of the plate). When the text of a plate goes past it (a name too long, without a box), the plate is red in the list, the
bottom bar says so, and the panel says so under **On this plate**: shorten the text, make it smaller or put it in a box. In the
**From CSV…** window, **If the text comes out of the plate** chooses what happens: **warning** (by default) or **warning and
confirmation at export**; with the second, the export window shows the plates and **Export** starts only after the tick.

**The text of a frame.** On a template with a frame (the text grouped with other shapes), the Text tool chooses the text with a
click on its letters; **Apply** changes it and keeps the frame and its place on it, and the plates are redone.

Each gesture is a single undo step (`Ctrl+Z`).

## Drawing
%% capitol: desen
%% acopera: unealta.dreptunghi, unealta.cerc, unealta.elipsa, unealta.linie, unealta.arc, unealta.poligon, document.deseneaza, document.adauga-dreptunghi, document.adauga-cerc

The drawing tools are in the top bar; each has a key. Pick the tool, then drag on the canvas. **Draw** makes a new shape, with
its default operation; the tool stays chosen for the next shape.

| Tool | Key | How to drag | With Shift | With Ctrl | With Alt |
|---|---|---|---|---|---|
| Rectangle | `R` | corner to corner | square | as with no key | from the centre |
| Circle | `O` | from the centre; the drag gives the radius | — | ellipse, with the cursor at the corner of its box | — (starts from the centre anyway) |
| Ellipse | `E` | corner to corner | circle | as with no key | from the centre |
| Line | `L` | end to end | 15° steps | — | from the middle |
| Polygon | `P` | from the centre (a regular polygon) | 15° steps | stretched: the vertices on the ellipse of the box, the first at the top | — |

- The keys can be held together (Alt + Shift: a square or a circle from the centre); with Shift and Ctrl, Shift wins. They
  can also be pressed while dragging, with the mouse still. Next to the cursor, the label shows the shape's size and what the
  keys do. On a Mac, `Ctrl` is `⌘`. In the bottom bar, the **keys row** says what Shift, Ctrl and Alt do with the chosen
  tool; a held key is filled.
- With **Circle**, a click without dragging places a circle with the radius from the field next to the tool; a drag writes
  its radius in the field. The list next to the radius chooses where the circle starts: **Circle: from the centre** (the
  default, as in the table) or **Circle: from a corner**: the circle of the dragged box, like the ellipse with Shift; with Alt,
  from the centre (the cursor at the corner of the box), with Ctrl, an ellipse. The list is kept in the browser.
- The **stretched** polygon (Ctrl) is no longer regular: the panel shows it as a path, without sides and radius.
- With **Polygon**, the number of sides (3–64) goes in the field next to the tool.
- The ends of the shape snap like anything else (see Snap in [The canvas](#panza)).
- `Esc` cancels the shape you started; another Esc goes back to Select.

The **Arc** (`A`) is not dragged: you put it with three clicks. The list next to the tool chooses its kind. **Arc:
through three points** (default): one end, the other end, then a point on the arc; with Shift, the semicircle on the
cursor's side. **Arc: from the centre**: the centre, the start (the radius), then the end; the arc follows the mouse
around the centre, in the direction you move it, and can pass half a circle; with Shift, in 15° steps. The points snap
like everything else; `Backspace` removes the last point, `Esc` gives up the arc you started. The arc is an open path,
like the line; past half a circle it has a node in the middle. The kind is kept in the browser.

The **default operation** of a new shape: a circle is a hole (inside profile, 8 mm in two passes); a rectangle, an ellipse, a
polygon and a closed outline are islands (outside profile, 3 mm); a line and an arc are cut on the line, a groove of at most 1 mm. The
cutter is the sheet's (at first, a Ø6 flat cutter); each operation can have another, in the export window: see [The operations](#operatii).

The command palette also has **Add rectangle** (100 × 60 mm) and **Add circle** (radius 15 mm), which put the shape in a
fixed place on the sheet.

## The Pen tool
%% capitol: pen
%% acopera: unealta.pen

The **Pen** tool (`B`) draws a path node by node, with lines and curves. Each node is a **corner** or makes a **curve**, on both
sides or on one side only; the types are the same as in the [Nodes](#noduri) tool, where they can be changed at any time.
- **Click**: a corner (the segment up to it is straight, unless the node before has a handle towards it).
- **Drag**: a node with a **curve on both sides**; you drag the forward handle, and the backward one mirrors it (the node is
  smooth).
- **Shift + drag**: a **curve on one side**, forward only: the line coming in enters the node straight, the next segment curves.
- **Click on the last node**: removes its forward handle (the curve stays backward only); a drag from it gives it a new one.
- **Click on the first node** closes the path. A drag there sets the handles of the first node, with the closed path shown while
  you drag; with **Shift**, only the closing curve changes (the first segment stays as you drew it). A closed path has at least
  three nodes, or two with a curve between them.
- A **double-click** places the last node and closes the path on the first (with too few nodes to close, it finishes it open);
  **Enter** finishes the open path; **Backspace** (or Delete) removes the last node placed; **Esc** drops the path you started
  (another Esc goes back to Select).
- **Ctrl+Z** while you draw undoes the last step of the path (a node, a drag), not what was on the sheet before; **Ctrl+Y** (or
  Ctrl+Shift+Z) redoes it. Once you have finished, Ctrl+Z undoes on the sheet, as usual. **Ctrl+Shift+Z right after** you
  finish a path (with nothing to redo on the sheet) reopens it, with its steps: Ctrl+Z undoes them in turn, and finishing puts it
  back. Dropped with Esc, the reopened path comes back with Ctrl+Y.

Nodes snap like anything else (see Snap in [The canvas](#panza)); handles do not. The next segment shows dashed up to the
mouse. The finished shape is chosen, with the default operation of a path (see [Drawing](#desen)): closed, an island; open, cut
on the line. The Pen stays chosen for the next path.

## Text
%% capitol: text
%% acopera: unealta.text, document.text, editare.text.fonturi, editare.text.aldin, editare.text.cursiv, editare.text.vertical, editare.text.caseta, editare.text.unitate, editare.text.proportii.latime, editare.text.proportii.inaltime, editare.text.crenare, editare.text.spatieri, editare.text.anvelopa.scoate

The **Text** tool (`X`; `T` is “Show toolpath”) writes text to cut. With it chosen:
- a **click on the sheet** puts the anchor (a cross): there the baseline of the first line starts (left aligned), has its
  middle (centred) or its end (right aligned);
- a **click near a shape's outline** (a circle, an arc, a curve, a rectangle) puts the anchor on the outline, at the
  nearest point, and the text **follows the curve** (below);
- a **click on a text** chooses it, to edit it.

In the tool's panel you type the text (Enter: new line) and choose:
- the **font**: the **included** ones (Roboto, Droid Serif and Relief SingleLine, a single-line engraving font), **My
  fonts** (loaded by you or downloaded from Google Fonts) and, once you allow access, the **system fonts**; below the fields
  you see the text as it will be cut;
- the **capital height**, with the **size unit** beside it: in mm (at “20 mm”, H, N or E are exactly 20 mm tall; round
  letters, like O or C, go slightly over the line, as in any font), in inches (still the capitals: 1 in is 25.4 mm) or
  in pt, where the number is the **font size**, as in Word or CorelDRAW (72 pt = a 1 inch em; below the field, the panel
  says which capitals it gives, for example 18.06 mm in Roboto). Changing the unit doesn’t change the text: the number is
  converted;
- the **letter width** and the **letter height**, in percent (100 %: the font’s letters): at 70 % width the text gets
  narrow, with the same capitals; at another height, the cut capitals show below the fields, for example 30 mm at 20 mm
  and 150 %;
- **font kerning**: on, pairs like “AV” or “Te” close up after the font’s table; off, each letter sits at its own
  advance (vertical text doesn’t use it);
- the **space between letters** (in mm; negative, tighter), the **distance between lines** (a multiple of the font's line)
  and the **alignment** to the anchor;
- **between selected letters**, right under the text: select some letters in the text (with the mouse or Shift + arrows)
  and change the space between them, all at once, in the field (mm; negative, tighter), with − / + or with `Alt+←` /
  `Alt+→` right in the text (0.1 mm); with the cursor between two letters, only that pair. The field is empty when the
  chosen spaces differ. The space adds to the space between letters (on a curve, along it; in vertical text, between the
  letters of the column) and stays on its letters while you type elsewhere in the text; **Clear letter spacing** removes all
  of them;
- **Bold** and **Italic**, for any font, even without its own bold or slanted faces, **Vertical**, letters one under
  another, and **Box**, the text fitted into a width and a height (below).

**Bold** thickens the letters: ticked, it asks for the **Thickening on each side** (mm; it suggests 3 % of the height, for
example 0.6 at 20 mm; at most a fifth of the height). Each stroke grows by twice that, small holes shrink (they may close)
and close parts of a letter (the comma of ș, the dot of i) may join. The height stays the one you asked for: a 20 mm H is
still 20 mm, with its outer corners rounded by the thickening, and the space between letters stays the same. Bold letters
are cut from lines and arcs, within 0.001 mm of the exact shape. **Italic** slants the letters: ticked, it asks for the
**Slant** (°; it suggests 12°; negative, to the left; at most 45°), each letter about its own baseline, exactly. With both,
the letters are slanted first and thickened after, so the strokes thicken the same in every direction. The text keeps its
bold and italic: it reopens with them, and uniform scaling grows the thickening too.

The letter width and height scale the letters before any other step: the space between letters, the bold and the
distance from a curve stay in mm, and italic slants the already scaled letter. Dragged with the handles in width only (or
in height only), a straight text without bold stays text: its letter width changes (and its size, when you drag in
height). A text on a curve or a bold one becomes vectors (the arcs of the bold, curves), and the handles’ label says so;
uniform scaling grows them all.

**Vertical** puts the letters one under another, upright: each line becomes a column, and the columns go from left to
right, at the **distance between columns** (as a multiple of the font's line). Each letter is centred on the column's axis,
and two neighbouring letters keep the same gap: what the font's em leaves under a capital (between two capitals, the step is
exactly one em), plus the **space between letters**. The breve of Ă or the comma of Ș get their room, so the letters do not
touch; a space takes the place of a capital. The **alignment** becomes **Top** (the column starts at the anchor and goes
down), **Middle** or **Bottom** (the column ends at the anchor). Vertical text stays straight: put on a curve, it does not
follow it. Bold, italic and single-line fonts work the same, and the text reopens vertical.

**Box** fits the text: **Limited by the box** keeps the capital height you wrote and shrinks it only as much as needed to
fit; **Scaled to the box** makes the text as large as fits, and the box gives the height (its field is off). What fits is
the cut letters (not the space around them), in the **Box width** and **Box height** (mm); the space between letters and
the bold stay as you wrote them, in mm. Under the fields, the panel says the height that fitted and the size of the text; if
the text does not fit even at the smallest height (for example, with too large a space between letters), it says so and
does not put it on the sheet. The box does not move the text: it still starts at the anchor. Text in a box stays straight
(it does not follow a curve), it can be vertical, and uniform scaling grows the box too.

**Text in an envelope**: a text picked alone with two guides and distorted with **Envelope** (in the Convert panel, below)
stays a text, if it sits straight on the sheet (not rotated, not mirrored) and does not follow a curve. The panel says the
text sits in an envelope: on **Apply**, the new text is laid out straight and stretched again between the guides it had
(copied into the text, so the guides on the sheet can be moved or deleted), with the same guiding and the same tolerance.
**Remove from envelope** lays it out straight, on **Apply**. Uniform scaling grows the guides too; dragged only in width or
only in height, like a rotation before the distortion, the text becomes vectors.

**Single-line fonts** (engraving, “stick” fonts) have no filled letters, only strokes: the cutter goes once along each line.
Relief SingleLine is included; one you load into My fonts (TTF, OTF or an SVG font, the format of the Hershey and EMS
engraving fonts) is recognised on its own, whether it writes its strokes there and back or open, like the fonts made for CAD
and the SVG ones. With such a font, the preview shows the lines, **Bold** is off (a stroke
has nothing to thicken; **Italic** works), and the text put on the sheet is made of open lines (a closed loop stays a loop),
engraved on the line at the depth of imported lines (1 mm, at most half the sheet thickness, in one pass). You change the
cutter and the depth in the export window, with a V cutter for example.

**Add** puts the text on the sheet as a part: each letter is a group, with its holes, cut like an import (the outside
profile on the outer outlines, the inside one on the holes; you change them in the export window, to a V-carve for example).
**Apply** replaces the chosen text with the one in the panel, in a single undo step; its operations stay, moved onto the new
letters (the outside profile onto the outer outlines, the inside one onto the holes, the rest onto all). In the palette the
command is **Write the text**.

On a curve, the panel shows the **On the curve** section (with the curve's length), with:
- the **Position to the curve**: **Above** (the letters sit over the curve, their descenders on it), **On the baseline**,
  **Centred on the curve** (the middle of the capitals on the curve) or **Below** (the top of the capitals on the curve);
- the **Distance from the curve** (mm), extra, upwards (negative: towards the curve and past it);
- **On the other side**: the text moves to the other side of the curve (on a circle, inside);
- **Upright letters**: the letters stand upright instead of turning with the curve;
- **Stretched over the whole curve**: the space between letters grows until the text covers the curve (an open one from
  end to end, a closed one all the way round, with the same space between the last letter and the first too).

On a circle or another closed shape, the text sits outside and reads from left to right; the anchor stays where you clicked
and the text is aligned to it (left, centred or right). Longer than an open curve, the text continues straight past the
ends; on a closed one it wraps round. The letters move whole, they do not bend, so the outlines stay exact. **On a straight
line** writes the text straight, from the anchor (the curve stays chosen: **On the curve** puts it back). The curve is kept
in the text: if you change or delete the shape, the text stays as it was; to follow the new shape, click near it again.

**Add fonts…**, below the font, opens the fonts window. At the top, the **Sample text** (the panel's first line or, when
empty, a default sample) is shown written with every font in the list: in My fonts and in the system fonts, drawn from the
font's outlines, as it will be cut (the letters missing from the font are named); in Google Fonts, with each family, in the
chosen style, **before downloading** (the browser fetches from Google only the alphabets of the sample text, and what is cut
comes from the downloaded file). The tabs:
- **My fonts**: **Load fonts…** takes TTF, OTF (CFF outlines too, like Adobe fonts), TTC (all the faces), WOFF and SVG
  fonts (the engraving ones, Hershey or EMS); the fonts stay in this browser, work offline and go nowhere. A variable font (like Roboto Flex) gives one row for each of its
  named styles (Thin, Bold, Bold Italic…), as separate faces. **Use** chooses the font in the panel, **Delete** removes it (a
  text made with it stays, it just cannot be edited here until you load the font again);
- **Google Fonts**: you search a family (by name, by category, only with the Romanian diacritics), choose the style and
  **Download**: the font comes once and goes into My fonts. On another computer, a text in a Google font asks for it again
  in one click (**Download again**);
- **System fonts**: **Allow access to the system fonts** (Chrome and Edge, on a computer) puts the installed fonts in the
  panel's list and in the window, with a search, each one's sample and **Use**. They are copied nowhere: the text can be
  edited only where the font is installed.

The height in mm is measured on the font's letter **H** (its top is at “20 mm”); a font without an H uses the capital height
written in it. A variable font (like Bahnschrift) is cut in the chosen style (SemiBold, Condensed…), with its outlines,
widths and kerning; the text keeps the style and reopens with it. A WOFF2 is loaded after converting it to TTF or OTF.

The text stays editable after saving too, as long as its outlines are not changed some other way: moving, rotating,
mirroring and uniform scaling keep it (scaling also grows the height in the panel), and so does scaling a straight text
without bold on one axis; scaling a text on a curve or a bold one on one axis, a skew or a node edit turn it into ordinary
vectors. **Ungroup** takes it apart into letters, as vectors. Ș and Ț are written with a comma
(Ș ș Ț ț), as in Romanian. A character the font does not have is not drawn, and the panel says so.

## Selecting and editing
%% capitol: selectie
%% acopera: unealta.selectie, selectie.la-punct, selectie.din-lista, document.muta-selectia, document.duplica-selectia, document.decupeaza, document.copiaza, document.lipeste, document.lipeste-pe-loc, document.sterge-selectia, istoric.anuleaza, istoric.reface, document.pozitioneaza, document.roteste, document.forma

With the **Select** tool (`V`), a click on a shape selects it; a click on a row of the On the sheet panel does the same. A
click on empty canvas clears the selection. A part imported from one file is one shape, with all its outlines.

**Several shapes** are picked with a rectangle dragged on the canvas, started from an empty spot, as in CAD programs:
- **left to right** (blue frame, solid line): only the shapes **entirely** inside the rectangle are picked;
- **right to left** (green frame, dashed): every shape the rectangle **touches** is picked (its outline, not its inside: a
  rectangle dragged in the middle of a circle, without touching its edge, does not pick it);
- **Shift + click** on a shape adds it to the selection or takes it out; **Shift + drag** adds the shapes caught to those
  already chosen;
- a click on a shape in a selection of several keeps them all, and the drag that follows moves them together;
- `Esc` drops the rectangle you started.

The rectangle also works with the Transform tool, outside the handles.

- **Move selection**: drag the shape on the canvas (it snaps, if Snap is on), or press the arrow keys: 1 mm, with Shift
  10 mm, with Alt 0.1 mm.
- **Cut** (`Ctrl+X`), **Copy** (`Ctrl+C`), **Paste** (`Ctrl+V`) and **Paste in place** (`Ctrl+Shift+V`): the selected
  parts, with their shapes, roles and operations, go through the app's clipboard, which every tab of the app in the same
  browser sees (so another project too). Paste puts new parts on the active sheet, moved as with Duplicate (20 mm to the right
  and 20 mm lower), selected; Paste in place puts them exactly where they were. A part placed several times comes as a new
  part of its own. Cut also deletes them, and Ctrl+Z brings them back. An SVG copied from another program (Inkscape, a text
  editor) and pasted with `Ctrl+V` on the drawing opens the Import window with it; so does a pasted image or file. Dimensions
  don't go through the clipboard. Parts copied by an older version of the app are copied again.
- **Duplicate** (`Ctrl+D`): a copy next to it (20 mm to the right and 20 mm lower), selected. Dimensions with every end on the duplicated parts are copied too, linked to the copy; Ctrl+Z removes them with it.
- **Delete selection** (`Delete`).
- **Undo** (`Ctrl+Z`) and **Redo** (`Ctrl+Y`, or `Ctrl+Shift+Z`): every change to the project can be undone.
  After each change, its name (for example "Add rectangle") shows for a few seconds at the bottom middle of the canvas,
  with **Undo** next to it.

Next to the selection, its own bar appears, with Duplicate, Delete and the properties panel.

**The Properties panel**, for the selected shape:
- **Position the selection**: X and Y of the bottom-left corner of its box;
- **Rotate**: the angle, in degrees (on a single shape);
- **Change the shape**: the shape's sizes, by kind: the rectangle (width, height, corner radius), the circle (radius), the
  regular polygon (radius, sides), the ellipse (radius on X, radius on Y). The shape is recognised even after it was scaled
  or rotated. A part used by several shapes is not changed from here.
- the shape's operations, read only: they are changed from the Export G-code window.

A value applies on Enter or when you leave the field; Escape goes back. A value that cannot be applied says why under the
field.

## Transforming, mirroring, copying and offset
%% capitol: transformari
%% acopera: unealta.transformare, document.transforma, vectori.oglindeste-orizontal, vectori.oglindeste-vertical, vectori.inclinare, document.copiaza-in-retea, foaie.chenar, foaie.guilloche, vectori.offset

The **Transform** tool (`S`) shows the handles on the selection's box and transforms the shape exactly (arcs stay arcs while
the scaling is proportional):
- the **corners** scale proportionally, with the opposite corner fixed; the **sides** scale on one axis, with the opposite
  side fixed;
- **Shift**: proportional on any handle (on a side too: the other axis grows by the same factor, symmetric about the middle);
- **Ctrl** (`⌘` on a Mac): free on any handle (on a corner too, each axis with its own drag);
- **Alt**: about the **anchor** (the centre of the box by default): the anchor stays put, not the opposite handle;
- the keys can be held together (Alt + Shift: proportional about the anchor; Alt + Ctrl: free about the anchor); with Shift
  and Ctrl, Shift wins. They can also be pressed while dragging, with the mouse still;
- the **round handle above** rotates around the anchor; with Shift, in 15° steps.

The **anchor** is the fixed point of the transforms: rotation is around it, Alt scales about it, mirroring and skewing use it.
On the canvas it is the blue target, a circle with a cross. It starts from one of the 9 points of the box (the corners, the
middles of the sides, the centre), chosen in the **picker** next to the tool and kept in the browser. You drag it by hand
anywhere, outside the box too: it snaps to the 9 points of the box and to the targets (`Alt` inverts snapping); a
**double-click** on it brings it back to the chosen point. When the anchor sits on a handle (a corner chosen in the picker),
the handle wins, and you move the anchor from the picker. It goes with the selection when you move it or scale it from
another handle; after a rotation, an Alt scaling, a mirroring or a skew around it, it stays put. A new selection brings it
back to the chosen point; the anchor is not saved in the project. In the properties panel, the **Transform anchor** row shows
where it is, with X / Y: written there, they move the anchor, not the shapes.

The **What Alt holds fixed** list, next to the picker, kept in the browser: **Alt: anchor** (the default) or **Alt: centre**:
then Alt scales about the centre of the box, wherever the anchor is, and rotation is about the centre too (the anchor stays
for mirroring and skewing).

While you drag, the shape is drawn dashed as it would come out, and the dimensions linked to it show their measure at that
moment (the **live preview**; turn it off in **Settings › Canvas**, and then only the outline of the box shows). The label
above shows the size and what the keys do (for example “50 × 40 mm · one axis · from the opposite
side”), and a blue dot shows what stays put. The handles snap to guides, the sheet, the other shapes and the grid, only on the
axis they scale, while snapping is on (`Shift+L` toggles it). A **circle** scaled on one axis becomes an **ellipse**: the same
ellipse as one drawn with the Ellipse tool, with its radii editable in the panel. The arcs of a path (the corners of an offset,
imported arcs) scaled on one axis become **curves**, within 0.001 mm of the stretched arc; the label says “arcs become
curves”, and `Ctrl+Z` brings them back.

The **rounded corners** of a rectangle follow the list next to the anchor picker, kept in the browser:
- **Corners: keep on stretch** (the default): dragged on one axis, the radius stays the same and the rectangle
  stays a rectangle, with its radius editable in the panel; scaled proportionally, the radius grows with the shape;
- **Corners: always keep**: the radius stays with proportional scaling too;
- **Corners: scale**: the radius always grows with the shape; dragged on one axis, the corners become quarter ellipses, made
  of curves (the shape becomes a path).

A corner that no longer fits in the scaled side (for example R 10 in a 15 mm side) is refused, with the reason shown at the bottom middle of
the canvas. A shape
**rotated at an angle** (other than 90°), dragged on one axis, is scaled in the sheet's axes through the geometry, like
skewing: it becomes a path (a rotated rectangle comes out a parallelogram), arcs become curves, and its place and rotation
stay; the label says “shapes rotated at an angle become paths”. Changing a part used by other shapes too stays refused, with
the reason. In the bottom bar, the **keys row** says what Shift, Ctrl and Alt do with Transform; a held key is filled.

**Mirroring** is in the bar extension: **Flip horizontally** (`Shift+H`, left ↔ right) and **Flip vertically** (`Shift+V`,
top ↔ bottom), about the anchor (the centre of the selection's box by default). The mirror image is what gets cut, with the
same cutting direction.

**Skew** (next to mirroring, the button with a square and its parallelogram) opens a panel with two angles, in degrees,
between −75° and 75° (empty = 0): **Horizontal** moves points to the right the higher they are (a negative angle, to the
left), then **Vertical** raises them the further right they are, about the anchor (the centre of the selection box by
default). The area stays the
same. While the panel is open, the skewed box shows on the canvas, dashed. Skewing goes exactly into the geometry: lines and
curves stay lines and curves, and a rectangle becomes a path (a parallelogram). A shape with arcs (a circle, a rectangle with
rounded corners, a path with arcs) is skewed only with the tick **Arcs become curves (the circle becomes an ellipse)**, which
shows in the panel only then: the arcs become Bézier curves, within 0.001 mm of the skewed arc, and the circle comes out an
ellipse (a path). Without the tick, the panel says why not, and Skew stays inactive: a circle stays a circle unless you ask
otherwise. The tick starts cleared each time the panel opens. A single undo step.

**Copy in an array** (the Copy section of the bar extension, the button with four squares) makes copies of the selection, in
a single undo step. The copies are independent parts (as with Duplicate): each one can be changed or transformed on its own.
- **Rows and columns**: how many columns and rows (with the original in the bottom-left corner, at most 1000 shapes), and the
  gap between copies in each direction (mm, between their boxes). The copies go to the right and up.
- **On a circle**: how many shapes, with the original; the angle (360°: the full circle, at equal steps; less: from the
  original to the last copy); the circle's centre (empty: the sheet's centre); **Rotate the copies** turns them with their
  position, otherwise they only move.
- **On a curve**: choose the shapes to copy, then the curve (a line, a path, a circle, a rectangle), with Shift + click: the
  curve is the last shape chosen. **How many copies on the curve** (1–1000) are placed at equal distances along its length,
  with the centre of the shapes' box on the curve: on an open curve, from one end to the other; on a closed one, all around,
  from its first node. **Rotate the copies along the curve** turns them with the curve's direction at each place (a shape drawn
  "pointing right" follows it). **From the curve**: **On it** (the centre on the curve; a distance moves it to the left of the
  curve's direction, a negative one to the right), **On the left** or **On the right** (the shapes beside the curve, on that
  side, looking along it, with their nearest point at the distance written: 0 = touching). A drawn rectangle or circle runs
  counterclockwise, so "on the left" is inside. The originals and the curve stay in place; the curve is not copied. The curve
  must be a single shape (not a part with several outlines).
- **Border**: a motif repeated all around a contour, like the frame of a plaque or the border of a picture. Pick the side
  motif first, then (optionally, with Shift + click) the corner motif, and the contour last (a rectangle, a circle, a closed or
  open path, a single shape). The contour splits into sides at its corners (where it turns by more than **Corner above**
  degrees, 30° by default). **On curved edges**: **Bent** (the default: the motif follows the curve, so neighbouring motifs
  always touch) or **Rigid** (the motif only turns). **On each side**: **Exact fill** (the default: the nearest whole number of
  motifs, stretched or squeezed by at most 50% to fill the side), **Keep width** (the gap left is shared equally) or **Set
  count** (the same on every side). **Side**: **Outside**, **Inside** or **On the contour**, with **Away from the contour** in
  mm. The corner motif sits in every corner; without one, the sides meet cut along the bisector. **Tolerance** (0.01 mm by
  default) is how far the border curves may stray from the exact shape. While the panel is open, the border shows on the
  canvas, dashed, and the panel says how many motifs, sides and corners come out, or why it cannot be made (a curve tighter
  than the motif, motifs stretched over 50%, a vertex that would leave a gap). **Make border** puts the motifs in a new grouped
  part, with no operations, chosen, in one undo step; the motifs and the contour stay.
- **Guilloche**: the pattern of interlaced lines on banknotes, diplomas and watch dials, to engrave with a V bit.
  **Hypotrochoid** (a small circle, of radius **r**, rolls inside a fixed circle of radius **R**: a flower with petals towards
  the centre) or **Epitrochoid** (outside: loops towards the outside); **d** is how far from the small circle's centre the
  traced point sits. The curve closes by itself, after as many turns as R and r ask (over 500, refused). **Layers** (1–5)
  adds more curves, with d raised from one to the next by the **d step**, so they interlace; **Rotation** turns it. With no
  shape chosen, the spirograph sits at the centre of the sheet; with a closed shape chosen, at its centre, and it is clipped
  to it (only what is inside stays, in open pieces). **Rosette**: the chosen shape repeats **Copies** times around its centre
  (or, with a second closed shape chosen with Shift + click, around that one's centre, clipped to it), over the full circle or
  the **Angle** given, shrinking step by step to the **Scale** of the last copy and turned by the **Twist** on each copy.
  **Tolerance** (0.01 mm by default) is how far the curve may stray from the exact one. While the panel is open, the guilloche
  shows on the canvas, dashed, and the panel says how many paths come out; **Make guilloche** puts them in a new grouped part,
  with no operations, chosen, in one undo step.

While the panel is open, the copies show on the canvas, dashed. If the array cannot be made (wrong values, nothing chosen,
the project at its cap, copies too far away), the panel says why and Copy stays inactive. After copying, the original and
the copies are chosen.

**Offset** (in the bar extension, next to Copy, the button with a square inside a dashed outline) draws a contour parallel to
each shape chosen, at the distance written (mm, between 0.01 and 1000), **outwards** or **inwards**. The contour comes
from the same engine as cutting, exact, made of lines and arcs. **Corners:**
- **Like the original** (the default): a sharp corner stays sharp, with the sides extended until they meet. A corner sharper
  than ~11° stays rounded (otherwise the tip would run far from the shape), as does one that would come close to another part
  of the shape.
- **Rounded**: every corner is rounded with a radius equal to the distance, in both directions. On a rectangle, inwards too.
- **Sharp**: like the original, but with a limit you choose (the field **Limit, × distance**, between 1 and 100, 4 by
  default): a corner whose point would reach farther than the limit times the distance is cut straight there, instead of
  staying rounded. With the limit 4, corners sharper than ~29° are cut, as in vector drawing programs.

**Open paths** (a line, a path drawn with Pen or imported) have their own row in the panel, **Open paths**:
- **Band** (the default): the closed contour around the path, at the chosen distance on both sides, with round ends (like the
  track of a cutter twice as wide). The corners of the path follow the choice above.
- **Left** / **Right**: a parallel, open path, on the left or on the right of the direction the path was drawn in.

The direction (outwards / inwards) only matters on closed shapes. The band cannot be made when the path comes closer to itself
than twice the distance (a narrow U, for example): the panel says why; try a smaller distance or a parallel path. Curves
(cubics) go in as arcs, within 0.001 mm, as for cutting. A path that touches itself (or has its ends at the same point) stops
the whole offset, also for the shapes chosen with it: the panel says so; take it out of the selection or fix it with Check
vectors.

Each shape is offset by its own inside (for a part with several outlines, each outline on its own), and a contour that breaks into pieces gives several shapes. The new shapes are independent paths, with their default
operation, chosen after Apply; the originals stay, and it is all a single undo step.
- While the panel is open, the new contours show on the canvas, dashed.
- Reliefs and 3D models chosen are skipped (the panel says how many); with only them, there is nothing to offset.
- Inwards, a shape too small for the distance asked stops it all, with the reason: nothing is done halfway.

## The boolean: unite, subtract, intersect
%% capitol: boolean
%% acopera: vectori.boolean-uneste, vectori.boolean-scade, vectori.boolean-intersecteaza

The Boolean section of the bar extension works on **two or more closed shapes** (at most 200), chosen in order: first one,
then the others with Shift + click on the canvas. The result replaces the shapes that counted, in a single undo step, and stays
chosen.
- **Unite**: the shapes that touch become one (their union). A rectangle and a circle centred on one of its corners give a single
  outline, with the circle's arc that stays outside; four bars laid out in a square give a frame with a hole. A shape that
  touches no other (or lies wholly inside a hole of the frame) stays as it was.
- **Subtract**: **all the other** shapes are taken out of the **first** one chosen. Those inside it become holes, two that overlap
  become a single hole, one that crosses the edge makes a notch. A shape that does not touch the first stays as it was.
- **Intersect**: only the part all the chosen shapes share remains.

The outlines are the ones the cutter would cut, and the result is exact: lines stay lines, arcs stay arcs of the same circles. A
curve (drawn with the Pen or imported) goes in as arcs, at the project tolerance (0.001 mm), as for cutting. A result with
holes stays a single part: the outline with an outside profile, the holes with an inside profile (as on import). If the result
has several separate pieces, each is a new shape.

The buttons are active from two shapes chosen. The calculation runs in the background; if the drawing changes meanwhile, the
boolean is not applied and asks you to start again. The boolean is refused, with the reason shown at the bottom middle of the
canvas, if a shape is open (a line) or has several outlines (an imported part), if no shape touches the others (uniting or
subtracting would not change them), if they have nothing in common (intersecting), if nothing remains of the first
(subtracting) or, rarely, if the result would have a shape left inside one of its own holes (then do it in two steps). Two
frames united, with their holes overlapping or one inside the other, give their common holes, in whatever order you chose them.

## Joining paths
%% capitol: legare
%% acopera: document.leaga-caile, editare.legare.optiuni

**Join paths** (the button next to the boolean, the right-click menu, `Ctrl+J`) turns the chosen open paths into a single path,
in one undo step: the lines of an SVG written separately, an outline drawn as two paths with the Pen, what remains after Trim.
Closed shapes and shapes that are not paths, among the chosen ones, are left alone.

- Ends that touch (at most 0.01 mm apart) become one node: the end of the path that comes earlier in the project. Only two ends
  at a point: three ends (a T) stay unjoined, and the message says how many.
- When exactly two paths remain after snapping, their closest ends are joined with a straight line, however far apart. With more
  paths and gaps between them, join them two at a time. A single open path chosen is closed with a line (so `Ctrl+J` again,
  after a join, closes it).
- A path whose ends meet becomes closed; its operation stays the one it had (an engraving on the line stays on the line until
  you change it).
- The joined path takes the place of the first path (the same part, the same name, the same direction); the others go.

What was joined (how many paths, how many closed) shows for a few seconds at the bottom middle of the canvas, with **Undo**
next to it. Joining is refused, with the reason shown in the same place, if no open path is chosen, if the gap is larger than the options
allow, if **the paths have different operations**, if one path is in a part with several shapes and another is not (ungroup
first) or if the part is placed more than once.

**Joining options** (the arrow next to the button) are kept in the browser, the same in Checking vectors:

- **Snap below**: the distance under which two ends become one node (0.01 mm by default);
- **The gap between two paths**: **With a line** (default), **Line, up to** a given gap (1 mm by default) or **Snap only**;
- **Link over the gap**: **Line** (default, straight); **Smooth curve**, tangent to both ends; **Extend**: the ends go along
  their direction until they meet (an end on a line moves along it, one on an arc or a curve gets a new line); **Fillet**, an
  arc of the given radius (2 mm by default), tangent to the extended ends; **Chamfer**, a side at the given distance (2 mm by
  default) from the corner of the extended ends. The last three are refused if the extended ends do not meet ahead of them
  (parallel, or turned back) or if the fillet or the chamfer does not fit in them;
- **Snapped ends**: **On the first path’s end** (default: the first path stays exact) or **In the middle** (both ends move by
  half);
- **Different operations**: **Do not join** (default) or **Take the first path’s operation**.

## Ungrouping
%% capitol: degrupare
%% acopera: document.degrupeaza

An import (SVG, DXF, PDF) is a single part, with all the outlines of the file; so is a shape with holes made by the boolean.
**Ungroup** (the button next to the boolean, the right-click menu, `Ctrl+Shift+G`) takes it apart: each outline becomes a part of
its own, which is chosen, moved, scaled and deleted on its own. It goes one level down: a subgroup (a letter with its hole)
stays whole.

Each part stays exactly where it was and keeps its operation (the side, the depth, the cutter): **what is cut stays the same**.
The cutting order keeps its classes (insides first, then lines, outsides last); a part with several operations on the same
outlines (roughing and finishing) cuts them, after ungrouping, outline by outline. After ungrouping, all the parts are chosen,
and a single `Ctrl+Z` puts them back together.

Ungrouping is refused, with the reason shown at the bottom middle of the canvas (also on `Ctrl+Shift+G`), if a **V-carve** cuts its outlines
together (letters with their holes: apart, the holes would be cut too), if the part is placed more than once (detach it first,
see [Parts placed more than once](#piese-legate)), or if none of the chosen shapes is a group.

## Grouping
%% capitol: grupare
%% acopera: document.grupeaza

**Group** (the button next to Ungroup, the right-click menu, `Ctrl+G`) makes the chosen shapes, at least two, a single part: it
is chosen, moved, rotated and aligned as one block, so its shapes no longer pile up when aligned. A part that was already a
group (an import, a text, a shape with holes) goes in whole, as one level of the new group; **Ungroup** takes apart only that
level.

Each shape stays exactly where it was and keeps its operation (the side, the depth, the cutter): **what is cut stays the
same**. The group takes the place of the first chosen shape in the cutting order; if other shapes stood between the chosen
ones, they are cut, in the same class, after the group. Inside a group, a text is only vectors; after ungrouping, it can be
edited again. After grouping, the group is chosen, and a single `Ctrl+Z` undoes the grouping, with each shape back in its
place.

Two texts (or shapes) each with a **V-carve** with the same values can be grouped: the cutter carves them in one go, and each
letter comes out the same. Grouping is refused, with the reason shown at the bottom middle of the canvas (also on `Ctrl+G`), if a single shape
is chosen, if two shapes with the same V-carve touch or overlap (grouped, they would be carved as a single region, and the
overlap would be left uncut). With a part placed more than once among the chosen ones, grouping asks first: see [Parts placed
more than once](#piese-legate).

## The right-click menu
%% capitol: meniu
%% acopera: editare.meniu

A right click on the canvas opens the **right-click menu**, with what can be done to the selection: **Group** and **Ungroup**, then **Unite**,
**Subtract** and **Intersect** (the boolean), then **Duplicate** and **Delete selection**, each with its key. On a shape that is
not chosen, the right click chooses it first; on empty space, the selection stays. A row is active only when it can run (the
boolean with at least two shapes, grouping with at least two, ungrouping with a group chosen); a refusal shows its reason in the menu.
With several sheets, at the end: **Move to** each other sheet and **Move to a new sheet** (see [Sheets](#foile)).

The menu opens next to the click and floats over the bars and panels, so it shows all its rows; it scrolls only when it is
taller than the window. The arrow keys move between rows, `Enter` runs the row, `Esc` closes the menu; it also closes on a click
outside it, on the wheel or after a command has run. In the 3D view, a right click does not open the menu.

## Nodes
%% capitol: noduri
%% acopera: unealta.noduri

The **Nodes** tool (`N`) shows the nodes (vertices) of the chosen shape and changes them:
- **drag a node** to move it; it snaps like anything else (see Snap in [The canvas](#panza)), and the control points of the
  neighbouring curves move with it;
- **double-click on a side** to add a node there, without changing the shape (a line, an arc or a curve is split exactly);
- a **click on a node** chooses it; **Delete** (or Backspace) removes it, `Esc` lets it go. For now only the nodes between two
  lines can be removed; a closed shape keeps at least three nodes. A refusal (for instance the letters of a plate template) is
  shown at the bottom, and the node stays chosen.

**The node type.** A node is a corner (square on the canvas) or makes a curve (round), on both sides or on one side only, as in
the [Pen](#pen) tool. The chosen node shows its handles; the buttons in the top bar, next to the tools, change its type:
- **Corner**: removes the handles (a curve left without handles becomes a line again);
- **Curve on both sides**: puts the handles on one line, on the bisector of the directions at the node, and with the same length
  (the node becomes smooth): the average of the two, the length of the one there is, or, with none, a third of each segment. On
  a node with split handles, it joins them again;
- **Curve on one side**: keeps the forward handle (or puts one in line with the incoming line, so the line flows into the
  curve) and removes the other; another click moves the curve to the other side;
- **Split**: cuts the shape right at the chosen node, like the [knife's scissors](#cutit): a closed path opens there, an open
  one becomes two shapes (the first stays chosen). The end of an open path is not split.
- **Join**: on the end of an open path, dragged onto the end of another open path (snapping puts it exactly there), joins the
  two paths into one, with the rules and [options of joining](#legare) (you choose the ends, not the nearest ones; no lines
  are drawn over gaps here). Dragged onto the start of the same path, it closes it. When several ends meet there, the button
  stays off: it is not clear which one.

**Drag a handle** to change the curve; on a smooth node, the handle on the other side turns with it (keeping its length). With
`Alt`, the handles split (the node stays a curve on both sides, but with a corner); on split handles, `Alt` joins them again:
the other becomes the mirror of the one dragged, on one line and with the same length. The end of an open path has a single
side.

**Any node, from any tool.** A node on an arc (the circle, rounded corners, the results of offset and boolean) is a curve too
(round), and its handles are the arc's tangents. When you change its type or drag one of its handles, the neighbouring arc first
becomes curves of the same circle, with new nodes between them (a semicircle of radius 15 becomes 3 curves), off the circle by
at most 0.001 mm, the cutting tolerance: the shape does not change until you change it.

Nodes are edited on a single shape whose part is not used by other shapes. For a part with several outlines (an import, a
boolean with holes), each outline shows its nodes and is edited on its own. A rectangle or a circle becomes a **path** with the
same outline at the first change (the rounded corners stay arcs), and its fields no longer show in the panel. Each change can be undone with `Ctrl+Z`. At the
bottom, a hint says what can be done or why the chosen shape cannot be edited. When a request on a node cannot be done (too
few nodes, the end of an open path), the reason shows at the bottom middle of the canvas.

## Alignment
%% capitol: aliniere
%% acopera: editare.aliniere, editare.aliniere-bloc, document.muta-instantele, vectori.aliniaza-stanga, vectori.aliniaza-centru-x, vectori.aliniaza-dreapta, vectori.aliniaza-sus, vectori.aliniaza-centru-y, vectori.aliniaza-jos, vectori.aliniaza-centru-foaie, vectori.aliniaza-distribuie-x, vectori.aliniaza-distribuie-y

The **Align** section of the bar extension is always there; its button folds it to the left and opens it again. The
buttons **align** the boxes of the chosen shapes:

| Button | What it does |
|---|---|
| Align left / Align right | the left / right edges, on one line |
| Align centres horizontally | the centres, on one vertical |
| Align top / Align bottom | the top / bottom edges, on one line |
| Align centres vertically | the centres, on one horizontal |
| Centre on the sheet | the chosen shapes' centre in the sheet's centre, on both axes, in one click; several shapes move together, as a block |
| Distribute horizontally / Distribute vertically | equal gaps between shapes (at least three) |

With a single shape chosen, alignment places it against the sheet (for example, “Align left” takes it to the sheet's left
edge). **Centre on the sheet** always works against the sheet: it moves all the chosen shapes by the same amount, so their
arrangement stays and their common box ends up in the middle of the sheet. Several shapes are picked with the selection rectangle or with Shift + click (see [Selecting and editing](#selectie)).

The **As a block** toggle (the first button after the one that folds the section) moves the chosen shapes together, against
the sheet: their common box is aligned to the sheet's edge or middle, and their arrangement stays, so they don't end up on
top of each other. Without it, each shape is aligned to the common box, and they may overlap. The toggle is kept in the
browser, like Snap; distributing and centring on the sheet work the same with it or without. To have some shapes always
move together, group them (see [Grouping](#grupare)).
Each alignment can be undone with `Ctrl+Z`.

## Importing SVG, DXF, PDF, AI, EPS, WMF and images
%% capitol: import
%% acopera: import.svg, document.importa

The **Import** button in the top bar (the first of the files, next to **Export**; in its tip and in the palette, its full
name: **Import SVG / DXF / PDF / AI / EPS / WMF / image**) opens the file window (you can pick several). Or drag the files straight onto the canvas: each one lands
centred where you drop it.

For each file a window opens that shows the drawing's size and how it will be cut:
- **closed outlines**: the outer ones on the outside, the holes in them on the inside (from nesting);
- **open paths**: on the line, a groove of at most 1 mm (half the sheet, if it is thinner), in one pass; the line width in the
  file does not matter, the groove has the cutter's diameter;
- for an SVG, **what a px means**: 1/96 inch (the CSS standard, Inkscape) or 1/72 inch (Illustrator); a file written by
  Illustrator is recognised;
- for a DXF, **the units**: the ones the file declares are used as they are; a file that declares none (an R12, for example)
  is read in mm, and the window lets you choose mm, cm, m, inch or foot (the drawing's size changes at once);
- for a WMF without a placeable header, **the unit**: 1/96 inch (px, as in LibreOffice), 1/1440 inch (twip), 0.01 mm, 0.1 mm
  or mm (see below);
- for a PDF with several pages, **the page** to import (see below);
- for an SVG or a PDF with open paths, the **Join the path ends** box (off by default: the file says what it is; kept for the
  next imports): open paths whose ends touch (at most 0.01 mm; in a PDF, only on the same layer) become one path, as in
  [Joining paths](#legare), by snapping only; one that comes back to itself comes in closed, so on the outside or the inside,
  not on the line; where three ends meet (a T), they are not joined; larger gaps stay. The window says how many paths were
  joined;
- for an image, **the tracing**: how the drawing's pixels become outlines (see below); with **Relief**, at the top of the
  window, the image becomes a relief (see [Relief from an image](#relief));
- what is not imported or is read differently, with their count (for an SVG: texts, `<use>` clones, images, hidden shapes).

**Import** puts the drawing on the sheet as a single shape, selected; **Skip** moves on to the next file; **Cancel** and
**Cancel all** close the window. SVG, DXF, PDF, AI, EPS and WMF files are imported, and so are PNG, JPEG, WebP, GIF, BMP and
TIFF images, up to 16 MB, not compressed (no `.svgz`). Text has to be converted to outlines in the drawing program before export.

A **DXF** is read like this:
- the text (ASCII) DXF, from R12 to the new ones; a binary one is refused (save it as ASCII);
- the drawing lands on the sheet where it is in the file: the DXF's origin is the sheet's corner (dropped on the canvas, it
  lands where you drop it);
- every shape keeps the name of its layer;
- lines, arcs, circles, polylines with arcs, ellipses and curves (splines) come in exactly: a circle stays a circle, curves
  become Bézier curves; blocks are taken apart, with their scale, rotation and array;
- open pieces on the same layer that touch (ends at most 0.01 mm apart) are joined: four lines that make a rectangle become a
  closed outline; where three ends meet (a T), they are not joined;
- skipped, and counted: texts, hatches, dimensions, points, 3D entities, images, layers that are off or frozen, and paper space
  (the layouts).

A **PDF** is read like this (an **AI** saved by Illustrator 9 or newer is a PDF too and is read the same way):
- one page is imported: the window reads the first one, and for a file with several pages you pick another from the
  **Page** list, also after a refusal (a cover with only text has nothing to import);
- the drawing lands on the sheet where it was on the page: the lower left corner of the displayed page (with its crop and
  rotation) is the sheet's corner;
- lines and curves come in exactly, at 1:1 scale (curves stay Bézier curves); a shape filled by the nonzero rule is redrawn
  as for SVG;
- every shape keeps the name of its layer (OCG), if the file has layers; shapes on layers that are off are skipped;
- skipped, and counted: texts, images and shadings (gradients); clipping paths are not applied (what they clip is imported
  whole);
- a **scanned page** (no vectors, one image: from an office scanner or a phone app) is **traced** by itself, like an image
  (below), at its size on paper; on a page with vectors and images, the **Trace the page image** button traces the largest
  image instead of the vectors, and **The page vectors** takes you back;
- a protected file (with a password or editing restrictions) is refused: save a copy without protection. An AI saved
  without “Create PDF Compatible File” shows only a text notice, and the window tells you to tick it.

An **EPS** (and an **AI** from before Illustrator 9, which is PostScript, not PDF) is read like this; whether it is AI or EPS is
decided by the start of the file, not by the extension:
- the drawing lands on the sheet where it is in the file: the PostScript origin is the sheet's corner, at 1:1 scale (a binary
  EPS, with its preview, is read the same way);
- lines and curves come in exactly, with their transformations (move, scale, rotate, skew); a shape filled by the nonzero
  rule is redrawn as for SVG;
- for an AI, every shape keeps the name of its layer; shapes on hidden layers are skipped;
- skipped, and counted: texts, images and shadings; clipping paths are not applied;
- the reader is limited: it reads drawings written out step by step, with their simple procedures. A file that uses loops or
  conditions (an EPS from CorelDRAW, for example), an operator the reader does not have (`arc`, for example) or an EPS saved
  by Illustrator 9 or newer is refused, and the window says why: save it as PDF, SVG or PDF-compatible AI.

A **WMF** (the Windows metafile: old clipart, exports from CorelDRAW, Office or AutoCAD) is read like this:
- with the placeable header (almost every WMF on disk), the drawing lands on the sheet where it is in its frame: the frame's
  lower left corner is the sheet's corner, and the size comes from the header (the units per inch, shown in the window);
- without the header, the file does not state its size: the window lets you choose the unit (1/96 inch by default, as
  LibreOffice shows it), and the drawing lands in the sheet's corner; a file drawn in a metric mode (in 0.01 mm, for example)
  states its units by itself;
- polylines, polygons (also those with several outlines), rectangles, rounded rectangles, ellipses, arcs (also those closed
  by a chord or by two radii) and lines drawn from point to point come in as Windows draws them, with the file's window,
  viewport and mapping mode: a circle stays a circle, ellipses become Bézier curves;
- a shape filled by the “winding” rule is redrawn as for SVG; an invisible one (no outline and no fill) is skipped;
- skipped, and counted: texts, images and raster operations, painted regions, unknown records; clipping is not applied;
- a WMF has no Bézier curves: a circle a program drew freehand becomes a polygon, and is imported as one;
- an EMF (the 32-bit metafile) is refused: save it as WMF, SVG or PDF.

An **image** (PNG, JPEG, WebP, GIF, BMP or TIFF: a logo, a scanned drawing, a signature) is **traced**: the application finds the
drawing's edge and writes it as vectors, in black and white. The window is as tall as the screen and does not scroll: the
settings are on the left (their column scrolls on its own), the preview on the right (it grows with the window), and at
the bottom, always in view, the short report and the buttons. At the top are **Source** and **Result**; the other settings
sit in four groups, in working order: **Image** (lighting, sheet, scan, edge), **Tracing** (the threshold or the colours,
the centre-line options), **Clean-up** (smoothness, specks, holes) and **Size**. A click on a group's title opens or
folds it; folded, the title sums up what is chosen (for example “Balanced · specks under 0.3 mm · holes under 0.3 mm”).
The first time, Image and Clean-up are folded; the window remembers in the browser which groups you opened. The
**Simple** box, under the groups, hides Image and Clean-up altogether (their values stay as they are). The settings:
- **Source**: what counts as drawing. **Chosen automatically** takes **Transparency** for an image with a transparent
  background (the drawing is everything that is not transparent, whatever its colour) and **Brightness** for an opaque one
  (the background has the colour of the image's edge); the line under the list says which it chose;
- **Result**: **Outlines** (the drawing's edge) or **Centre lines** (the middle of each stroke, cut on the line: see
  below; with Colours, of each colour);
- **Threshold**: where the drawing separates from the background. **Automatic** picks it from the image, between its two
  tones; without it, the slider moves it;
- **Invert**: the background becomes the drawing and the other way round (for example, white text on a black plate);
- **Lighting** (with Brightness; with Colours, below): **Even** (the default) uses one threshold for the whole image,
  for a clean scan or a logo; **Uneven** compares the paper with a smooth surface fitted on it, for a photo lit from one
  side, with dark corners or solid patches; **With shadows** compares it with the background around each point, for the
  shadow of a phone or a hand (a solid patch wider than a twelfth of the image comes out hollow: then use Uneven). With
  both, the drawing is whatever stands out from the paper, whatever the image's edge is (a sheet photographed on a
  table); if it still comes out inverted, use **Invert**. When the paper varies a lot under Even, the report suggests
  Uneven;
- **Smoothness**: **Faithful** follows the edge closely and keeps small corners, **Balanced** smooths the pixel steps,
  **Smooth** rounds small corners and gives fewer nodes;
- **Ignore specks under** and **Fill holes under** (in mm, with the pixels beside them): specks of drawing and holes in it
  smaller than that disappear (the dust of a scan, the noise of a photo); a shape touching the image's edge stays;
- **Ignore what touches the edge**: a piece of drawing touching the edge of the image (or of the area) is removed, however
  large: the table around a photographed sheet, a letter cut by the area; the report counts them. It works on colours too;
- **Straighten the sheet** (on an opaque image; off by default): for a sheet photographed at an angle, on a table darker
  than it. The app finds its corners by itself and makes it a rectangle; from then on, the traced image is the straightened
  sheet (the area, the lighting, the threshold and the colours work on it). The **Paper size** gives it its size: **A4**
  (the default), **A5**, **A3**, **Letter** or **Other size** (the sheet's width and height, in mm), landscape or portrait
  as in the photo; the drawing then has its true size. **From the photo** takes the sheet's proportions from the
  perspective, and the size comes as without a sheet (the DPI, 96 px per inch or the Width); when the photo does not pin
  them down (tilted one way only, or small), the report says they are uncertain. The report shows the paper size, where the
  corners come from and the proportions in the photo, says when they do not match the paper size and, without
  straightening, suggests it when it sees a slanted sheet. If the sheet is not found (a scan, a sheet on a white table),
  the corners sit near the photo's edges: move them with the **Corners** button;
- **Straighten the scan** (on an opaque image; off by default): for a crooked scan (the sheet put askew on the scanner
  glass or pulled in crooked by the feeder). The app finds the angle from the lines, text rows and shape edges of the
  drawing (up to 10° either way) and turns the image back, on a canvas enlarged so that nothing is lost; the new corners
  take the paper's colour, and with **Ignore what touches the edge**, what touched the scan's edge touches the new one too.
  The pixel size does not change. **Angle (°)** shows the angle found; type another one if you want (positive: the drawing
  is turned counterclockwise; at most 45°), and empty looks for it again. The report says how much it was straightened and
  where the angle comes from; without straightening, it suggests it when the scan looks turned by at least 0.1°. A drawing
  without straight lines (circles, a sketch) has no sure angle: the report asks you to type it. With **Straighten the
  sheet** ticked, the drawing on the straightened sheet is straightened; the area is drawn on the straightened image;
- **Size**: **Size you type** **Of the drawing** (the default) or **Of the image**. For the drawing, **Drawing width** and
  **Drawing height** (in mm) are those of the vectors' box and are linked: type one and the other follows, since the
  drawing is not stretched; left empty, they show the current size. **When you change the settings, keep**: **The typed
  size** (the default: after another threshold or clean-up, the drawing stays as you typed it, with one more tracing if
  needed) or **The scale** (the scale from the moment you typed; the drawing may change by fractions of a mm, and the
  fields show the new size). For the image, **Image width (mm)** is that of the whole image (or of the area). With no size
  typed, it comes from the straightened sheet's paper size, from the DPI written in the file, and without them from 96 px
  per inch, as for an SVG; the line under it shows the height, the pixel's size and where the scale comes from. On the
  preview, a dotted box shows the drawing's box, with its size.

The preview shows the **Image**, the **Vectors** or **Both** (with **Fade the image**, so the vectors show over it); the wheel
zooms around the mouse, dragging moves the image, **Zoom in** and **Zoom out** do the same from buttons, and **Fit** shows the
whole image. **Area** picks only part of it: while the button is pressed, dragging on the preview draws the
rectangle, moves it or stretches it by its sides and corners (Shift + drag draws it without the button), and **Whole image**
removes it. Only the area is traced, as if it were the image: the automatic threshold and the lighting no longer see what
is outside it, its bottom-left corner lands on the sheet's corner, and **Image width** is its width. With the sheet straightened,
the preview shows the straightened sheet with the vectors; **Corners** shows the photo, with the sheet's outline and four
handles you drag onto its corners (Area and Corners are not pressed together), and **Find automatically** looks for them
again; new corners or another paper size remove the area. At the bottom, the short report: how many outlines (or centre
lines), the **Drawing** (its size) and the deviation. Under it, the suggestions, each with its button: **Apply “Uneven”**
(paper lit unevenly), **Straighten the sheet** (a sheet photographed at an angle), **Straighten the scan** (a turned
scan), **Switch to Outlines** (dots without a centre line); the button changes the setting and opens its group, and the
Image group's title has a dot while there is a suggestion for it. **Details** (kept open, if you open them) show the
rest: the **largest deviation** of the vectors from the edge in the image (in mm and in pixels, measured on every
outline), the image's size, how many specks and holes were cleaned up, whether the edges were hard (no shades: then the
pixel steps are smoothed), the outlines by side and what was skipped. Every change traces the image again, on the side:
the window stays responsive, and a new change stops the one under way.

With **Source: Colours**, the image is traced by colour: each colour becomes a shape of its own, and two neighbouring
colours share exactly the same edge (no strip and no overlap between them), so you can carve them at different depths or
inlay them. The threshold and **Invert** are hidden; the other settings stay. **Lighting** (on an opaque image) compares
each channel of the colour with the paper: with **Uneven**, the paper becomes white everywhere and the palette shows the
drawing's colours, whatever the photo's light or colour cast (and coloured chalk on a board); **With shadows** also fixes the
shadow of a phone on a line drawing, but empties filled shapes wider than a twelfth of the image (then use Uneven). Neither
fixes a hard shadow over filled shapes. Then:
- **Number of colours**: **Automatic** finds the image's distinct colours by itself (the shading of a surface stays one
  colour, and a small but clear colour, such as a thin line, keeps its own); without it, the slider picks from 2 to 16. A
  new number makes the colours again, without the earlier links and ticks;
- **the swatches**: each colour, with its share of the drawing and the **Trace** tick. On an opaque image, the colour of
  the image's edge is the **background**, unticked (you can tick it); on a transparent one, transparency is not a colour;
- **linking**: drag a swatch onto another and the two become one colour (for example, a letter's shadow and the letter);
  **Link to…** does the same from the keyboard, and a linked swatch has **Unlink**;
- the mouse over a swatch shows its region in the preview; the **Image** here is the image painted in the colours found.

**Import** adds one shape per ticked colour, all aligned as in the image, in a single step (one Ctrl+Z removes them all);
each one's name has its colour (for example “logo #0c619c”). You then pick each one's role (pocket, V-carve, inlay) in the
panel.

With **Result: Centre lines**, each stroke becomes its middle line, not its outline: handwriting, a signature, a line
drawing. A line ends at the centre of the stroke's round end (where a cutter as wide as the stroke stops); where strokes
meet, the lines meet at one point, and those that carry on (the bar of a T, an X, a loop that crosses itself) stay one
line; an O or a ring becomes a loop. A filled blob gives its middle line (a long rectangle, a line; a disc, only a dot):
dots, that is strokes shorter than their width, have no line, and the report counts them. The report also gives the
**usual stroke width**, in mm, and, if the sheet has a single cutter, how it compares with the stroke: wider (the
engraving would eat into its surroundings), narrower (it would come out thinner) or as wide. **Show the width** draws,
under the lines, the band a cutter as wide as the stroke would cut. **Import** adds the lines as one shape, all cut on the
line (the loops too), like the open paths of an SVG.

Under **Result: Centre lines** sit their options:
- **Line ends:** **Centre of the end** (the default) or **Tip of the stroke**: the line runs to the stroke's edge, for a
  V-bit that has to reach the tip;
- **Wide parts:** **Centre lines** (the default: a filled blob gives its middle line) or **Outlines**: parts wider than the
  threshold stay closed outlines, cut on the outside (their holes on the inside), and the lines that reach them stop on
  their outline, with no bridge; **Wider than**: **Automatic** (twice the usual stroke width) or a value in mm;
- **Show the wide parts** (on by default): the preview colours them and the report says how many there are and what share
  of the ink, so you see that the drawing has filled parts before you import;
- **Loops:** **On the line** (the default) or **Closed vectors**: an O or a ring becomes a closed outline, cut on the
  outside, and a loop inside another one, on the inside.

With **Colours** and **Result: Centre lines**, each ticked colour gets its own centre lines (linked colours together),
with the same options for all: a diagram, a felt-tip drawing. The automatic threshold of the wide parts comes from the
usual stroke width of the whole drawing, so a filled colour (a background, a blot) comes out “wide”. **Join across other
colours** (ticked by default): a line broken by a colour drawn over it (a crossing) carries on across it, as one path:
two ends of the same colour, facing each other, at most three of its widths apart, with the way between them over
another colour (not over the paper); the report counts the joins. Each swatch gives the stroke width of its colour and,
if the sheet has a single cutter, how it compares with the stroke; **Show the width** draws each colour's band with its
own width. **Import** adds one shape per colour, with its lines cut on the line.

**Each colour's result:** under **Trace**, each swatch has its own list: **Same as Result** (the default: the kind
chosen above), **Outlines** or **Centre lines**. This way, a logo with filled shapes in one colour and lines in another
comes out of a single trace: the filled shapes as outlines (to pocket or to inlay), the lines as centre lines (cut on
the line). A linked colour follows the first one. The centre line options show while at least one colour is on centre
lines and are shared by them; the automatic threshold of the wide parts then comes only from their width, and joining
also crosses the colours on outlines. A new number of colours clears the choices, like the ticks and the links.
**Import** adds one shape per colour, each with its own kind.

The traced drawing comes in as one shape, with the image (or the area) as its page: the image's bottom-left corner is the
sheet's corner.
Outer outlines are cut on the outside, holes on the inside, from each outline's direction. For now:
- the image itself can stay on the sheet, under the drawing, as an aid: see [Images on the sheet](#imagini-foaie);
- an image over 16 megapixels is reduced first (the report says so); one with over 20,000 outlines is refused, with their
  number, as is a tracing that takes over 30 seconds: raise **Ignore specks under** or move the threshold;
- a photo is read turned the way the phone shows it (the orientation stored in the file);
- TIFF (from scanners, fax and CAD programs) is read by the application itself: uncompressed, LZW, Deflate, PackBits or
  CCITT (G3, G4: black-and-white scans), with its DPI; for one with several pages, the window lets you pick the page, as for
  a PDF. A TIFF with JPEG inside (or BigTIFF, floating-point colours, YCbCr, CIELab) is refused, naming what it cannot
  read: save it as PNG then. Images inside SVGs are skipped, as before;
- the image of a scanned PDF (JPEG, CCITT G3 / G4 or uncompressed) is traced at its DPI on the page, turned the way the
  page shows it; a JBIG2 or JPEG 2000 one is refused, naming it: save the page as PNG then.

## Images on the sheet
%% capitol: imagini-foaie
%% acopera: foaie.imagini

An image (a photo, a scan, a hand sketch) can stay on the sheet, under the drawing, faded: a drawing aid that you follow with
the drawing tools or compare with the vectors traced from it. It is not cut and not exported.

**How to place it:** from “Import…”, in the tracing window:
- the **Keep the image on the sheet** tick (off by default; the choice is kept until you reload the page): **Import** adds
  the vectors and, under them, the image, exactly on top of each other, in a single undo step;
- the **Image only** button places it without vectors; it also works when the tracing fails (a photo with too many
  outlines). Dropped on the board, the image has its centre at the drop point.

What lands on the sheet is the image in the window: with the sheet or the scan straightened, if you ticked them, at the
window's scale (the DPI, the width, the sheet format), and one over 16 megapixels, reduced. It sits under the drawing at
40 % opacity.

**Sheet images:** with nothing selected, the Properties panel has, under the sheet's fields, the **Sheet images** list.
Each image has its thumbnail and name, the eye (visible or hidden), the padlock (locked or unlocked), the bin (removes it
from the sheet) and **Opacity**, in per cent (1–100). Every change is one undo step.

**Locked** (the default), the image is not selected: clicks reach the drawing, and the tools draw over it. **Unlocked**
(open padlock), with the Select or Transform tool, it has a dashed outline and handles:
- drag its inside to move it;
- a corner to scale it, in proportion, with the opposite corner kept in place;
- the handle above it to rotate it (with Shift, in steps of 15°).

On a line of the drawing, the click stays with the shape; inside shapes, it goes to the image. Escape cancels a drag.

**Calibrate** (under the opacity) brings the image to its true size from a known length in it (a photographed ruler, a
dimension): click on the image on the first end, then on the second (with Shift, along the image's horizontal or vertical).
The ends can then be dragged where they belong, and the band at the top shows the distance now. Type the **True distance
(mm)** and press **Apply** (or Enter): the image is scaled the same on both sides, around the first end, which stays in
place, in one undo step. Escape or **Cancel** leave without changing anything.

**Trace…** traces from the image on the sheet: drag the area to trace over it (on a rotated image, the rectangle turns
with it), or choose **Whole image** (or Enter). The tracing window opens with the image and the chosen area (the area can be
changed there too), and **Import** places the vectors exactly over the image: at its scale, place and rotation, in one undo
step. Here the window has no Size (the scale is the image's) and does not straighten the sheet or the scan: for that, place
the image again, straightened, from “Import…”. Both buttons work only on a visible image, read in the browser.

The sheets report (from the export window) names, for each sheet, its images.

Images are kept in the browser, next to the project, not in the document: on another computer or in another browser, the
sheet shows only their place, dashed, and the list says they are missing. An image that no kept version of the project uses
any more is deleted at a start-up, after at least a day. On a phone, images show but are not placed or changed.

## 3D model
%% capitol: model3d
%% acopera: document.taie-felii

A **3D model** (a triangle mesh, from **STL** files, binary or text, **OBJ**, **3MF**, **3DS**, **VRML** 2.0 or **3D DXF**) becomes a 3D shape of the part, seen from above. On
the board it shows shaded, under the vectors, with its frame; it is selected, moved, rotated and mirrored like any shape.
It is cut like a relief: in the **Cutting** section, the **3D relief** role (roughing, then finishing), as for a
relief, or finishing only.
The bit follows the model's field (the highest point of the mesh in each precision cell), so it never goes into the model;
with its top at the stock face, unless you write the zero plane. Their rows in the export window are those of the relief.

**How to open one:** from “Import…”, choose an `.stl`, `.obj`, `.3mf`, `.3ds` or `.wrl` (also `.wrz`, compressed) file. A `.dxf` opens as vectors first; if it has 3D faces (`3DFACE`, polyface
or mesh polylines), the vectors window has **Open as a 3D model**, and the unit comes from the file, if it writes one. The **3D model** window has, on the left:
- **File unit**: mm (default), inch, cm or m. STL, OBJ and 3DS files do not state their unit, and VRML says metres but is often written in millimetres: choose it from the program that
  wrote the file. The choice is kept until you reload the page. A 3MF writes its unit: the model is read in mm, and the
  choice is turned off;
- **Top face**: which side of the model ends up on top (Top, Bottom, Front, Back, Left, Right), with **Rotate 90°** about
  the vertical, and **Mirror in X** / **in Y**;
- **Size (%)**: the model scaled the same on every axis;
- **Precision (cell)**: the side of the squares the model is read on from above. Chosen from the size (long side / 4000,
  at least 0.05 mm, rounded up to 0.05, 0.1, 0.2, 0.25, 0.5 …), it can be typed. Next to it, how much extra material it
  leaves on a 30° slope (never less than the model).

On the right, the model seen from above, shaded; below, the triangles (and how many were removed, with no area or broken
numbers), what was skipped (the lines and points of an OBJ, the supports of a 3MF, the lights and cameras of a 3DS, the boxes, spheres and lines of a VRML), the placed size and the field (the
cells). Only the geometry of an OBJ is read (faces with more than three vertices are split into triangles); from a 3MF,
the objects of the build, with their components and moves, also those in other files of the archive (as Bambu Studio
and OrcaSlicer write them). The format is recognised from the content, not only from the name: a 3MF saved as `.stl` is
still read as a 3MF. Colours, materials and textures are skipped. A file that cannot
be read, one with no triangle with area, or one over 5,000,000 triangles (300 MB) is refused, with the reason.

**Import** puts the part on the board, in one undo step. With the part selected, the **Properties** panel has the **3D
model** section: the file, the triangles, the placed size and the precision. The mesh is kept in the browser, next to the
project, not in the document: on another computer the model only arrives through the project file (`.cvs2`), otherwise the
board shows only its place, dotted. The handles scale it only evenly on every axis. On export, the field is made from the mesh in the browser: without it (a
project brought without its file), the export says the mesh is missing.

**Vectors from the model.** At the top of the window, **Vectors** instead of **3D model** puts the part into the sheet as
vectors, to edit like any other (circles come as short lines; **Convert → Arcs** makes them arcs). What is lost: the 3D part
and its values. You choose **Which vectors**:
- **An outline on every step** (default): the part is cut slice by slice, at the middle of each layer (**Layer height**,
  0.2 mm by default, as on the printer); layers in a row with the same outline make a step, and each step becomes a part,
  with its heights in the name (“gear 0–2.4 mm”). All of them stay aligned, one over the other, and come in one undo step;
- **The outline seen from above**: a single part, the shadow of the part on the sheet;
- **The section at a height**: the outline of the part at the height you write (by default, at its middle).

The top face, the rotation, the size and, for an STL, the unit work as for the 3D model. On the right, the vectors seen
from above; below, how many parts come out and their size. A mesh that does not close at some height is refused, with the
height; then **3D model** remains.

A part sent from **Easy 3Draw** (“Into the cvs2 drawing”, next to “Download STL”) comes as a `.cvd` mesh (in double
precision, so that its bodies join well) and opens on **Vectors**, with no unit to choose; it can switch to **3D model** too.

**Make a relief from the model.** With the model selected, in the **3D model** section, **Make a relief from the model**
turns it, in the same place, into a relief on the same grid (the model's cell) with a single layer, **From the model**,
made from the model's field (what the bit sees from above). The part's operations stay. From there you work as on any
relief: new layers, operations on a layer, the analysis. What is lost: the 3D model (the top face, the rotation), which one
undo step (Ctrl+Z) brings back. The mesh must be in the browser; without it, the button says it is missing. The relief's
heights are stored in tiles, rounded by at most 1 / 131 068 of the tile's height range (under 0.0001 mm at 12 mm).

**Cut into slices.** A 3D model or a relief taller than the board (or than the bit) is cut from glued slices. With the part
selected, in the **3D model** or **Relief** section, **Cut into slices…** opens the window: **By thickness** (the sheet
thickness by default; the last slice is what is left) or **By count** (equal slices, up to the top of the model), **Skin at
the bottom** (0.5 mm by default) and, if you want, **Alignment holes** (two, with the dowel diameter, Ø6 by default). The
window says how many slices come out and the thickness of each. **Cut into slices** makes, in one undo step, a new sheet
per slice, after the current sheet, as thick as the slice and of the sheet's material, and on each a part at the same place
(“Dome 1/3”, “Dome 2/3”…): the slice of the model, with its roughing and finishing (the zero plane at the bottom of the
slice, the depth down to the skin), and **the slice outline**, cut through the sheet with tabs, last (the holes of the
footprint inside, without tabs). The skin holds the slice while it is finished; the outline frees it. There are at most
four tabs on each outline (on a small outline, as many as fit), 8 mm wide and at least the bit plus 2. The roughing and
finishing leave their places alone: from each tab, a lane out to the edge of the sheet stays at the tab's top (it stops
before another island of the slice), so the tabs (2 mm) hold the slice after the outline too, without tape; next to them,
inside the part, a little wood may stay above the model, to sand off. Where a tab's place reaches onto another island of the
slice, that part is not spared: the island is cut as without tabs, except for a strip next to the gap, at most the bit's
radius wide (with roughing and no finishing, the radius plus the allowance), which the export reports, with the wood left. Only tabs “picked on the drawing” are spared: with
another placement (“evenly spaced”, “where it holds”…), they stay as thick as the skin, and the export says so. The alignment holes sit
outside the outline, on its diagonal, in the same places on every sheet, and are drilled before the outline, with its bit
(the diameter between the bit's and twice it): with the sheets stacked on dowels, the slices are glued in place. The whole
model leaves its sheet (undo brings it back). The slices are cut and glued from the bottom up: the bottom slice is the first.
A slice is not sliced again, and a change of the model does not redo the slices: cut the whole model into slices again.
A slice looks like its own part: on the drawing board, shaded only within its window (what is below its bottom is flat, what is
above it sits at the face of the board), and in the 3D view, **Model** shows it with the top at the face of its board and at most
as deep as its thickness; the relief analysis (heights, slopes, numbers) is also of its window. **Where the cutter can't reach**
judges the slice too: hidden from above is only the air within its thickness, and too narrow is about its own walls (a thin
slice has lower walls, so less wood next to them).

## Relief from an image
%% capitol: relief
%% acopera: editare.text.relief, foaie.contur-relief

From an image (a photo, a logo, a grey height map) you can make a **relief**: a 3D shape of the part, with one cell for each
pixel, whose height comes from the pixel's grey. On the board, the relief shows shaded (light from the top left), under the
vectors, with its frame; it is selected, moved, rotated and mirrored like any shape, and a part with a relief is placed
several times and on other sheets. In the [3D view](#vedere-3d), the **Model** button shows it in three dimensions, in its
pocket in the sheet. The relief is cut with **finishing** and, before it, with **roughing** (below).

**How to make one:** from “Import…”, pick an image (PNG, JPEG, WebP, GIF or BMP), then, at the top of the window, **Relief**
instead of **Vectors**. The choice is kept until you reload the page. On the left, the window has:
- **Height from**: the luminance (the default) or a single channel (red, green, blue);
- the direction: **White = high** (the default) or **Black = high**;
- **Height** (mm): how far white (or black) rises above the base; **Base (zero plane)**: the height of the darkest (or
  lightest) grey;
- **Width** (mm): one cell is one pixel, so the width gives the cell; if you do not type it, it comes from the file's DPI or,
  without one, from 96 px per inch;
- **Smoothing** (σ, in cells): 0 = none; transparent pixels stay empty, and the smoothing skips them.

On the right, the shaded relief, and under it the grid (the cells, the cell, the size in mm) and the heights, from the lowest
to the highest. What you see is computed from the saved relief, so it is exactly what is kept. **Import** places the part on
the sheet, selected, in one undo step; dropped on the board, with its centre at the drop point. A transparent pixel has no
height: there the relief is the zero plane. A fully transparent image, one larger than 8192 × 8192 pixels, or a width that
gives a cell outside its limits (0.001 to 100 mm, at most 10 m a side) is refused, with the reason.

**The lithophane:** choose **Lithophane** instead of **Relief**. A lithophane is a translucent plate whose thickness follows
the image: thin where the image is light, thick where it is dark, so with light from behind the plate shows the image. The
relief is the map of the remaining thicknesses (linear light): **Minimum thickness (white)** (0.8 mm by default) and
**Maximum thickness (black)** (3 mm by default); a transparent pixel is at the maximum thickness. **Frame** (mm, 0 by default)
adds a band around it at the maximum thickness; **Cut from**: **The front** (the default) or **The back (mirrored)**, so the
image reads the right way from the uncut face. The preview shows the lithophane with light from behind. It is cut with the
finishing (and the roughing) with **the zero plane at the plate thickness** (in Cutting, “Relief on Z”): exactly the
thicknesses here then remain under the surface, and with “The wall stays” the plate around it is the frame. The plate must be
at least as thick as the maximum thickness.

**In the panel:** with the part selected, the **Relief** section shows the size, the cell, the cells, the heights and the
**layers**, top to bottom, as in the composite. The relief is the sum of its layers, from the bottom up, each with its mode:
**add**, **subtract**, **keep higher** (the higher of the layer and what is below it), **keep lower**, **replace** or
**multiply**; an empty pixel of a layer changes nothing there. Each layer has:
- the eye: a hidden layer is not in the relief, so it is not cut either (the export window says so on the relief's row);
- the name (empty = shown by its id) and the mode;
- **↑** / **↓**: higher or lower in the composite; **×**: deletes it (the last layer stays).

Each change is one undo step, and undo puts the layer back exactly as it was.

**Layer from the simulation:** in the **Relief** section, the button simulates the sheet's cut (like the 3D view, “Cut”) over
the relief, at its cell, and puts it as a new layer, hidden, “replace”, named “Simulated cut”: what is cut does not change.
Shown with the eye, the relief shows what remains after cutting (the wood a ball leaves next to a wall, for example); exported
as a 16-bit image, the cut can go to another program. With no operations on the sheet, nothing is cut, so no layer is made.

**Layer from shape:** select the relief and, with Shift + click, the vectors that give its region (the closed contours, read
even-odd: an “O” has a hole; open ones are skipped). The **Layer from shape** section turns them into a new visible layer, on top
of the others, which is cut from then on. The height in each cell comes from the distance d to the contour, on the sheet (an
enlarged relief takes it at its scale), following the **profile**: **Flat** (H everywhere), **Angled** (d · tan α: a cone on a
circle, a pyramid on a square), **Rounded** (the edge filleted with radius ρ, then a plateau at H) or **Dome**
(H · √(1 − (1 − d / D)²), with D the largest distance: on a circle of radius R, with H = R, a hemisphere). On top of the
profile: **Start height** (added), **Scale** (multiplies the profile) and **Limit** (the height does not go above it; empty:
none). **How it combines** is the layer's mode: “add” puts it on top of the relief, “subtract” carves the same profile. The
layer is one undo step; outside the region it is empty, so it does not touch the rest of the relief.

**The recipe of a layer from shape:** the layer keeps its recipe in the project (the contours, the profile and the values). On
its row under **Layers**, **✎** reopens it: another profile or another height, with the same contours, and **Remake the layer**
puts the new map into the same layer (the name, mode and eye stay), in one undo step. Opened on another computer, where the
layer's tiles are not in the browser, the layer remakes itself from the recipe, with exactly the same map.

**Zero and Zero Rest:** with the relief and the vectors selected, as for a layer from shape, the **Zero and Zero Rest** section
changes a chosen layer (the top one by default) in the vectors' region: **Inside the region (Zero)** or **Outside the region
(Zero Rest)**. The cells there become **empty** (they no longer touch the relief: what is under the layer shows) or **0** (it
touches the relief by the layer's mode: with “add” nothing changes, with “replace” it lowers the relief to the zero plane). It is
one undo step. A layer with a recipe loses it (the panel says so first): it becomes baked and can no longer be reopened from ✎.

**Relief from text:** a text placed with the Text tool becomes a relief with its letters. In the text panel, on a selected text,
**Relief from text** selects the text and the sheet's relief (when the sheet has a single relief; with several, select them with
Shift + click) and takes you to the Properties panel, where the section is called **Relief from text**. The profile starts on
**Rounded**, with **Radius: half the greatest thickness of the letter**: the thickest stroke is rounded up to its middle, the
thinner ones rise less. Unticked, you write the radius; the other profiles work as for a layer from shape. The letters are the
ones that are cut (with bold, italic, on a curve). The layer takes the text's name, and the radius used goes into its recipe. A
text with a single-line (engraving) font has no region: it makes no relief, and the panel says why.

**Relief from vectors:** a drawn profile (an open path) is carried along a path, stretched between two paths or spun. Select the relief, then, with Shift +
click, the vectors, **the profile last**: the **Relief from vectors** section says what it took as the profile and as the path.
The profile is read as you see it on the sheet: X is the width, from the left end to the right end; Y is the height, above its
lowest point, in mm, 1:1 (a semicircle of radius 3 gives 3 mm). Each X has a single height: a vertical side is a step, and a
profile that turns back in X is refused, with the reason. **Kind:**
- **Extrude:** the profile along the path, the shape selected before it (open or closed). **Profile relative to the path:**
  **Centred** (looking along the path, the profile appears as on the sheet; on a closed path, the left half of the profile is
  inside) or on one side, **Left of the path** / **Right of the path** (on a closed path, **Inside** / **Outside**), with the
  left end of the profile on the path. **Path corners:** **Mitred (like a frame)**, joined on the bisector (a corner sharper than
  about 11° is rounded), or **Rounded**. **Path ends** (on an open path): **Square** or **Rounded**. A semicircle along a line
  gives a lying cylinder; along a circle, the top half of a torus; a moulding profile along a rectangle, a frame. Where the
  path comes close to itself, each spot takes the profile from the nearest part of the path that reaches it: a square end
  does not cut into the profile of another side. On one side, a corner is rounded (or mitred) only on its outside, and a
  rounded end only behind it: nothing crosses to the other side of the path.
- **Spin:** the profile turned around a vertical axis through the left end of its base: a line from (0, H) to (R, 0) gives a
  cone, a quarter circle a dome. **All 360°**, or, unticked, **From angle** / **To angle** (in degrees, from the sheet's X,
  anticlockwise): only that sector.
- **Turn:** the turned shape, lying on the board, with its axis along the profile's base: the profile is the outline of the top
  half, so seen from above the shape is the profile and its mirror. A semicircle gives a sphere; a line with its ends brought
  down to the axis, a lying cylinder.
- **Two rails:** the profile stretched between two open paths, the **rails**, selected before it: at each step along them (by
  the length travelled, the same fraction on both), the profile spans from the first rail to the second. The direction they
  were drawn in does not matter. **Profile height:** **Scaled with the width between the rails** (the shape keeps its
  proportions: where the rails spread apart, it grows) or **Kept**. Two parallel rails with a semicircle give a lying cylinder;
  two concentric arcs, a piece of a torus.

On top of the profile: **Start height**, **Scale** and **Limit**, as for a layer from shape; **How it combines** is the layer's
mode. **Make the layer** adds a new visible layer on top of the others, named after the kind (“Extrusion”, “Spin”, “Turn”), in one
undo step; outside it the layer is empty. The layer is baked: a change means a new layer.

**Layer operations:** with a single relief selected, under the layers, the **Layer operations** section changes a chosen layer (the
top one by default): **Scale the height** (by a factor, from the zero plane), **Negative** (the heights turned over: the “female”
shape from the “male” one), **Limit** (at most one height, at least another, or both) and **Tilted plane**, added to the layer or
**Instead of the layer’s values**. The plane is given by **Angle and direction** (how much it rises, which way, from X towards Y,
and the height at the relief’s centre) or by **Three points on the sheet** (X, Y and the height of each): the plane passes
exactly through them, and three points on a line do not make a plane. The layer’s empty cells stay empty. **Smoothing** is
Gaussian: the **Radius** is how far it reaches (at least one cell), **Passes** repeats it (from 1 to 20), and the layer keeps its
volume. **The layer’s empty cells** either **Fill in (as 0)**, so a shape’s edge softens around it, or **Stay empty**; by default
they fill in on a layer that adds or subtracts. **Thicken or thin** moves the layer’s surface by the **Distance**, like a ball
rolled over it: a plateau rises or drops by exactly that much, a cap of radius R becomes one of radius R plus or minus the
distance, and the layer’s outline grows when thickening and shrinks when thinning. **Wall draft** leaves no wall of the layer
steeper than the **Angle from vertical**: a steeper wall spreads outwards until it meets the angle, so the piece comes out of a
mould, and the peaks stay; the empty cells, as for smoothing. On a very large relief, a radius or an angle that is too large is
refused, with the largest value that fits. It is one undo step; a layer with a recipe loses it, said beforehand.

**Fade:** with a relief selected, the **Fade** section adds a mask (a new layer, **Fade**, in the “multiply” mode) **Above the
layer** chosen, which lowers the relief under it smoothly towards the zero plane: full at the first mark, gone at the second.
**Linear, between two points** (full at the first, gone at the second), **Radial, from a centre** (full up to the full radius,
gone from the radius) or **Between two outlines**: full on the vectors chosen next to the relief, gone on the last one chosen
(Shift + click), with the outlines one inside the other or apart. A mark left empty takes its default: from the middle of the
relief’s left side to its right side, or from its centre to half of the shorter side. **Reverse** swaps the marks. It is one
undo step.

**Joins and deformations:** with a relief selected, the **Joins and deformations** section changes a chosen layer (by default the
top one). **Mirror at the middle** copies the chosen half, mirrored, over the other, about the middle of the relief (**Which
half**: **Left over right**, **Right over left**, **Bottom over top** or **Top over bottom**, on the relief’s own axes, so also on
a rotated relief); the halves meet at the middle without a step. **Apply the join** is one undo step; a layer with a recipe loses
it, as said beforehand.
**Cut out by outline** and **Blend towards the outline** need closed vectors chosen next to the relief (their region,
even-odd). Cutting out empties the layer outside the region; the **Edge** is **Straight (like Zero Rest)** or **Chamfered**, with
the **Chamfer angle (°)** to the board: near the outline, the relief rises no higher than a cone starting from the zero plane at the
outline. Blending towards the outline brings the layer smoothly, over a band of **Band width (mm)** inside the outline, to the
**Height at the outline (mm)** (0 is the zero plane; higher raises the relief towards the outline), with the **Profile** **Linear**,
**Smooth** (no edge at the ends of the band) or **Rounded**; outside the region, the layer stays as it was.
**Blend into another layer** blends the chosen layer smoothly with another one (**Into the layer**; by default the one under
it): the chosen layer stays full at the first mark, the other at the second, with the **Blend** **Linear, from left to right**,
**Radial, from the centre** (out to half of the shorter side) or **Between two outlines** (the chosen layer on the closed vectors
chosen next to the relief, the other on the last one chosen, Shift + click). The **Smooth** **Profile** starts and ends without an
edge; **Reverse** swaps the marks. Where one layer is empty and the other is not, the gap counts as the zero plane. The other layer
stays as it was.
**Envelope between two guides** stretches the layer between two open paths chosen next to the relief (each a single path; the
bottom one has the lower mean y), like the vector envelope: the box of the layer’s full cells ends up between the guides, with
**Guiding** **Along the guides’ length** or **Along X** (each point moves up or down without moving on X; the guides must then go
only to the right, across the whole width of the box). **Paste along a vector** stretches the layer along a single open path
chosen: its width along the path’s length, its height across, centred on it, with the top on the path’s left (travelled from its
left end); **Keep the proportions** widens the band with the length too. All of it happens on the relief’s own axes; outside the
strip, the layer is left empty. Guides that cross, or a curve tighter than half the band, are refused, with the reason.

**Analysis:** in the **Relief** section, **On the sheet** chooses what the sheet (and the 3D view) shows for reliefs: **Shaded**,
**Height colours** (from the lowest point, blue, to the highest, red-orange, with the scale below) or **Slopes** (the slope angle
from the horizontal, from 0°, almost white, to 90°, dark blue). For slopes, **Slope limit**: **From the finishing bit** (a V-bit
of angle α follows slopes up to 90° − α / 2; a ball, bull nose or flat bit follows any slope, so nothing is marked), **Typed**
(an angle strictly between 0° and 90°) or **None**; anything steeper than the limit is red. The slopes are those of the surface
that gets cut: an empty part of the relief is the zero plane, so the wall down to it shows. Below, **Steepest slope**, **Filled
area** (of the cells covered by at least one visible layer) and, with a limit, how much is **Over the limit**. The choice stays in
this browser, for all projects; it changes nothing in the project or in what is cut.

**Surface, volume and weight:** also in the **Relief** section, figures for a quote, for **The whole relief** (the visible
layers, composited) or, under **For**, for one visible layer measured on its own (its gaps are the zero plane). **Projected
area** is that of the filled cells; **Surface area** is that of the surface that gets cut, from the triangles between the cell
centres; **Piece volume** is the wood above the zero plane; **Wood removed** is how much the finishing takes off from the sheet
face, over the whole relief rectangle. The sheet face is at the top of the relief or, if the finishing (or roughing) has a zero
plane, that many mm above it; anything above the face is cut there, and the panel says so. **Weight** is the piece volume times
the **Density**: from the sheet material, by name (MDF, particleboard, pine, spruce, lime, beech, oak, walnut, acrylic), or typed
by you; a typed density stays in this browser for that material, and clearing the field takes it from the list again. The density is
written without a thousands separator (1190, not 1,190): a form with dots or commas for thousands is refused, with the reason next
to the field. Real wood
differs from the listed values by up to 15 %, so the weight is an estimate. On a slice (from **Cut into slices…**), only the
slice is measured, as the job cuts it: the area is that of its footprint, and the volume and wood removed are those between its
bottom and its face; the panel says which slice it is. Nothing here changes the project or what is cut.

**Contour from relief:** also in the **Relief** section, the vector outline of the cells whose height is between **From** and
**Up to** (mm, as in the panel's Z row; **Up to** empty: no upper limit). **Make the contour** puts it on the sheet as a **new
piece, with no operations**, selected, in one undo step, over the relief, wherever it was moved or rotated: the outline of a
plateau, of a terrace between two heights (a ring, on a hill), of all the areas above one height. The curves are smoothed as in
tracing, close to the true level, and the panel gives the deviation; a contour touching the edge of the relief is
closed along it. You then choose the cutting role, as for any shape (for example a pocket on the terrace, or a profile on the
outside). On a slice the heights of the whole relief are used. A range with no cell is refused, with the reason.
**Wand…** (with **Wand tolerance**, mm, 0.5 by default) starts a canvas mode, with its band at the top: a click on the relief
takes the area connected to the clicked point, within ± the tolerance of the height there, and puts its contour on the sheet,
also as a new piece with no operations; the mode stays, for other areas. A click outside the relief is refused; **Done** or
Escape leave.

**The relief as a 16-bit image:** in the **Relief** section, **Export as a 16-bit image…** downloads the relief (the visible
layers, composited) as a 16-bit grey PNG: 65,536 steps between the lowest and the highest cell, with Z and the cell written in
the file, so the relief can go to another computer or another program. Brought back through “Import…” as a relief, the window
offers **Z and cell from the file** (ticked by default): the relief comes back as it left, and exported again it gives exactly
the same file. Any 16-bit PNG (from a 3D scanner or another program) is read on 16 bits, not 8; without Z in the file, the
height and the base come from the window. The same goes for a **TIFF** (8 or 16 bits, the first page, with its DPI): the
browser does not decode it, so the application reads it, with every grey step; what it cannot read yet (JPEG in TIFF, for
example) says why.

**The relief as STL or OBJ:** also in the **Relief** section, **Export as STL / OBJ** downloads the relief (the visible layers,
composited) as a 3D mesh, for a 3D printer, another CAM program or a client. The **File** is STL (binary) or OBJ; the **Shape**
is **Closed, with a base** (the default: the surface, the walls down to a flat base and the base, ready to print) or **Surface
only**. The base sits at the **Base thickness** (2 mm by default) below the lowest point of the zero plane and the relief. The
**Tolerance** (0.02 mm by default) is how far the surface may sit, vertically, from any point of the relief: the mesh is
simplified only as long as every point stays within the tolerance (a smooth relief gives few triangles, a noisy one many); 0
makes the surface pass through every point of the relief (only points lying on a plane with their neighbours are dropped). In the file, in mm: X and Y from the corner of the relief, at its size on the sheet, Z = 0 at the zero plane;
the vertices sit at the cell centres, so the mesh is half a cell smaller on every edge. The rotation and the place on the sheet
are left out. A mesh of over 10 million triangles (~500 MB of STL) is refused, with the advice to raise the tolerance.

**A new layer from an image:** with a relief selected, the “Relief from image” window also has **A new layer on “…”**, next to
**A new part** (the default). The image is centred on the relief, at **Image width on the relief** (by default the relief's
width): each cell takes the pixel its centre falls in, what falls outside the relief is cropped, and around the image the
layer is empty. **Import** puts it on top, in “add” mode, which you then change from the panel. A relief has at most 32
layers.

The relief is kept in the browser, next to the project, not in the document (the document keeps only its fingerprint), like
the sheet images: on another computer or in another browser, the panel says the layers are missing. Whatever no kept version
of the project uses any more is deleted at a start-up, after at least a day.

**Finishing:** with the relief's part selected, the **Cutting** section offers the **relief finishing** role (on a part with
reliefs only). The cutter follows the relief on parallel lines, one stepover apart, going down in passes of at most the
**step**, the last one on the model; it never goes below the relief's surface, nor below the **depth** (the floor, by default
the sheet's thickness). The fields:
- **Cutter**: ball nose (the default), flat, V-bit or **bull nose** (a flat bottom with rounded corners), and its
  **diameter**; for the bull nose, also the **Corner radius** (above 0 and below half the diameter; 1 mm by default, at most a
  quarter of the diameter). On a flat, the bull nose leaves no scallop while the stepover is at most its flat bottom (the
  diameter minus twice the corner radius), so gentle slopes need fewer lines than with a ball nose; on steep slopes and in
  narrow valleys its rounded corner works like a small ball nose;
- **Stepover** (by default 10 % of the cutter): the distance between lines; through the cell centres, it is rounded down to
  whole cells (at least one), so the lines are never further apart than you asked; a cell wider than the cutter is refused;
- **Line angle** (0° to 180°) and **Lines**: through the cell centres (at 0° and 90°) or not aligned, where ripples can show on
  fine detail;
- **Relief edge**: **the wall stays** (outside the relief is the stock face, so the cutter does not cut there) or **the cutter
  goes past the edge** (it goes out by its radius, and outside it goes down to the floor);
- **Relief on Z**: **top at the stock face** (the default) or **zero plane below the face**, at the depth you type; what would
  stand above the face is cut at the face, and the export says so;
- **Floor**: **at the zero plane** (the default for a role set now) or **at the cutting depth**. At the zero plane, the export
  works the floor out from the relief: the zero plane, but never above the lowest point of the relief (a pit below the zero
  plane is cut whole). That way, with **the cutter goes past the edge**, the cutter does not go deeper than the zero plane at
  the corners of the relief. The depth in the Cutting section stays the lower limit: the cutter never goes under it. A flat
  relief at the stock face has nothing to cut at the zero plane, and the export refuses it, with the reason.

**Roughing:** the **3D relief (roughing and finishing)** role puts two operations on the relief's part: roughing first, then
finishing (with the fields above). Roughing takes most of the wood away with a flat cutter, in passes of at most the **step**,
and leaves the **allowance** above the relief, in every direction, for finishing; its last pass follows the allowance surface.
Its fields:
- **Roughing tool (flat)**: the diameter; roughing works only with a flat cutter;
- **Roughing stepover** (by default 40 % of the cutter): the distance between lines;
- **Allowance for finishing** (by default 0.5 mm, at most 10 mm): how much wood stays above the relief; on a slope a little
  more stays vertically;
- **Roughing line angle** (0° to 180°).

**Relief edge**, **Relief on Z** and **Floor** are shared by the two operations: you change them once, for both. Where the flat cutter
does not fit (a valley narrower than it), roughing leaves the wood and finishing takes it away in its passes.

**Zone** cuts only part of the relief or model, on roughing and finishing at once:
- **The whole element** (default): as before;
- **A rectangle**: starts from the element's box; you type its corner (X, Y), width, height and angle, in the piece's system,
  so it moves and turns with the piece;
- **The piece's outlines**: the closed outlines in the same piece (draw one and group it with the model); an open path won't
  do;
- **Around the model**: the model's silhouette (or, on a relief, everything above its base), widened by the **distance
  around**; only on an operation with a single model or relief.

**Zone edge** says where the cutter stops: it **stays inside** (default), its **centre is on the edge**, or it **goes past
the edge** by its radius. **Around the model** says how far the cutter goes down where there is no model: **down to the
floor** (as before), **down to a level** below the face, which you type, or it **doesn't go down** at all.

With the piece selected, the zone's rectangle and outlines show dashed on the board (the zone around the model isn't drawn:
it is the model's silhouette). In the export window, the operation's sheet says which zone it has; you change it from the
panel.

Roughing and finishing come before the contour cuts, each with its own cutter, roughing first. With **Cutting order: Mine**,
if you move finishing before the roughing of the same relief, the export says so among the warnings: the program is fine, but
finishing takes all the wood with its cutter and roughing cuts almost only air. In the **Export G-code** window each has its
own row, in its place in the cutting order, with a sheet where you can change them there too: the cutter (number, diameter,
shape; roughing, flat only), the lines (stepover, angle, through the cell centres or not aligned), the allowance for roughing,
the edge and the height, the floor (at the zero plane or at a depth), the depth and the step down. The sheet tells the step used (with the lines through the cell centres,
rounded down to whole cells) and, for finishing, the scallop on a flat. The edge and the height, changed on one row, change on
the other row of the same relief too; **Export** writes the values into the project, and the Cutting section then shows them. You
can also take the cutter **From my bits**: for finishing, a flat, a V, a ball or a bull nose cutter (with its corner radius); for roughing, a flat one only. Once
chosen, the cutter brings its number (while it is free), diameter, shape, step down and its own stepover (a finishing ball usually
has a small one); changed later in the library, the row says what differs, with **Take the new values**, as on the other rows.
Each group of the sheet has its drawing, made from your values: the bit, the lines seen from above (through the cell centres, at
the stepover used), the allowance in section, the edge and the height, the floor with the passes in Z (the bottoms one step apart,
the last on the model); the dimension of the field you are on lights up. With **Cutting order: Mine**, its row moves like any other. In the [3D view](#vedere-3d), **Cut** shows the
sheet after the program. On slopes the cutter stays a little above the ideal surface (about 0.1 mm on a 45° slope): it is the safe side of the
computation, which never digs into the relief. The export needs the relief's tiles from this browser; on another computer, it
says they are missing.

## Cutting vectors
%% capitol: taiere
%% acopera: editare.taiere, document.taie

**Cut** (the scissors button, after the booleans and ungrouping, in the toolbar extension) divides the chosen shapes,
**Cut with**:
- **Vertical line X =** or **Horizontal line Y =**, the position in sheet millimetres (it starts in the middle of the chosen
  shapes);
- **The line through a point, at an angle**: the point (X, Y, in sheet millimetres) and the angle (0° is horizontal, 90°
  vertical), exact too;
- **Guide**: one of the sheet guides, dragged from the ruler;
- **The last chosen shape (Shift + click)**: the knife is one of your shapes. Choose the shapes to cut, then, last, the
  knife, with Shift + click; the knife stays unchanged, and with **and delete it after the cut** it goes in the same step as
  the cut.

While the panel is open, the line shows on the canvas, dotted. **Cut** turns each shape the line crosses into two shapes:
what is on one side of the line and what is on the other, each chosen after the cut, in its place. A shape the line does not
cross stays as it is. The cut is exact: an arc is cut into two arcs of the same circle, a curve stays on its curve, and the
nodes the line does not touch stay unchanged. Only a crossing cuts: a circle tangent to the line or a corner that only
touches it is not cut.

A closed knife (a circle, a rectangle) leaves two shapes from each shape: what is inside it and what is outside it. A closed
knife lying wholly inside a shape, without touching its edge (a text on a plate), cuts it too, with **Close the
pieces**: the letters come out of the plate, and the plate keeps their holes. An open
knife (a polyline, a curve) makes each piece a shape; the contours it does not cross stay together, and an uncut hole goes
with the piece it lies in. The knife cuts where it crosses the shape and where its end enters the shape through a side; a
knife that only touches the shape does not cut it.

**Close the pieces** (ticked by default; the app remembers the choice): each side of a closed shape is closed along the
cut: with a straight line, for the line and the guide, or along the knife, with its nodes. A shape with holes is read as a
region: a ring cut in two gives two closed “U” shapes. Unticked, the pieces stay open: a circle cut through its centre gives
two half circles, one arc each. Ticked, a knife that stops inside a shape or crosses itself inside it cannot be used (the
panel says why): extend it (or choose “until they leave the shape”, below) or cut without the tick.

**Extend the ends** (only for an open shape knife; the lines are whole already): **no** (the default); **until they leave the
shape**: an end stopped inside a shape to cut goes on along its tangent (the line, the arc or the curve at the end) until it
leaves the shape, and the shapes it enters that way, so that the cut goes right through; **whole line**: the ends go on along
the tangent past all the shapes to cut (for a straight line, the line without ends).

**Keep**: **both parts** (the default), the **left** or the **right** of the cut, relative to its direction: for the
vertical line, left is the smaller x; for the horizontal one, the parts are called **above** and **below**; for the line at
an angle, the left of the direction the angle gives; for an open shape knife, of the direction it was drawn in; for a closed
one, **inside** or **outside**. The other part of the cut shapes goes in the same step; a shape the cut does not touch
stays, even on the other side. The app remembers the choices, the same in the [Knife](#cutit) bar.

**Between pieces** (it needs **Close the pieces**): **nothing** (the default), a **gap** or an **overlap**, of the given
**width** (in mm, 3 by default, from 0.01 to 1 000), centred on the cut. Each part is cut with the cut moved by half the
width: for a gap, towards it, so an empty strip stays between the pieces, like the cut of a saw blade (the 100 × 100 square
cut at X = 50 with a gap of 6 gives two rectangles of 47 × 100); for an overlap, towards the other one, so the pieces
overlap over the whole width (53 × 100 each). For an open shape knife, the moved cut is its path moved in parallel (the
corners come out rounded on the outer side); for a closed one, the inside shrinks and the outside grows. While the panel is
open, the strip shows on the canvas, with two lines dotted more sparsely. Only the shapes the cut goes through are cut: one
next to it stays, even if the strip would touch it. A gap that would eat a whole piece on the kept side (a strip narrower
than it, an island inside the strip) is not made, and the message at the bottom says why; a hole inside the strip goes with it. Neither can
a knife that cannot be moved (it breaks in a curve tighter than half the width) be used.

**Joint** (it needs **Close the pieces**; only on straight cuts: the lines of the panel, the guide and the Line kind of the
[Knife](#cutit)): the new edge of the pieces follows a pattern, so that they hold each other: **straight** (the default, no
pattern), **zigzag**, **wave**, **square teeth**, **dovetail** or **puzzle**, with the **pitch** (the length of a tooth, 40
mm by default), the **height** (from the bottom tip to the top one, 20 mm by default) and the **radius** of the corners (3
mm by default; 0 leaves the corners sharp). On each stretch of the cut that goes through a shape, the whole teeth stay in
the middle, and at each end a straight margin of at least half a pitch stays, so no tooth is cut by the edge of the shape:
the 100 × 100 square cut at X = 50 in a zigzag with a pitch of 20 and a height of 10 has four teeth, with 10 mm straight at
each end, and each piece is 55 × 100. Each corner belongs to both pieces (hollow in one, bulging in the other), so it is
rounded with the given radius, for a cutter of that radius to cut both; the wave and the puzzle are made of arcs, and their
arcs must have at least the given radius. The dovetail has its sides slanted 1 : 6, and the puzzle, its head wider than its
neck (as long as the height is over four radii): both hold the pieces together along the cut as well. The patterns are
symmetric about their middle, so the two pieces of a symmetric shape have the same area. With **Between pieces**, the teeth
are cut with the given gap between them (the clearance, so that the pieces fit into each other) or with the given overlap.
While the panel is open, the teeth show on the canvas, on the chosen shapes, instead of the strip. Not made, and the panel
says why: a cut where no tooth fits, a pattern that does not work with the given sizes (a rounding that does not fit in a
tooth, a radius of the wave or of the puzzle below the given one) and teeth that would touch the edge of a shape (a slanted
side or a hole too close to the cut).

**Cut into panels** (a block of the panel): a sign bigger than the machine bed is cut into panels, which then fit together.
The chosen shapes (with nothing chosen, all the shapes on the sheet) are cut on a grid over their box: with the **Panel
size**, width × height in mm, or with the **Number of panels**, across × up. With the size, the **Panels** are **equal** (the
default: the fewest that fit, all the same size) or **from the corner** (full panels from the bottom-left corner, plus what
is left): a 2 400 × 1 000 mm sign with a 1 200 × 900 panel gives four panels of 1 200 × 500, or two of 1 200 × 900 and two of
1 200 × 100. By default, the size is what fits on the sheet in **Arrange on sheets**: the sheet without the arrangement
margins (the ones kept from the last arrangement, each at least the radius of the outside profile's cutter) and without the
teeth, clearance or overlap on both sides; on a 1 200 × 900 sheet with 10 mm margins, 1 180 × 880, and with 20 mm teeth, 1
160 × 860 (the sign above then comes out as six panels of 800 × 500). The default size follows the options until you write
another; **What fits on the sheet** puts it back. If the largest panel, with its teeth, would not fit on the sheet (as it is
or, with the arrangement's kept rotation, lying down), the block says so before the cut. Under the fields, the panel says how
many panels come out, and while you work in the block, the grid shows on the canvas. The cuts are those of the panel's lines,
with **Close the pieces**, **Between pieces** and the **Joint** above: the teeth hold the panels together, and the clearance
lets them slide into each other. The teeth of each cut sit between the lines of the other axis: where four panels meet, the
edges are straight for at least half a pitch, so no tooth is cut by the neighbouring cut. The pieces of each panel become a
group, **Panel 1**, **Panel 2** … (row by row, from the bottom, from the left), stay where they were and stay chosen:
**Arrange on sheets…**, in the block, opens the arrangement window on them (its margins, distance, order and rotation), to
put them on sheets, as many as fit on each; a panel with a single piece is that piece, with the panel's name, and an empty
cell of the grid gets no number. A text with its letters on both sides of a line that does not touch them is split too, each
letter in its panel. More than 100 panels are not cut; a shape placed more than once asks first (only **Detach and cut**).
With **Engrave each panel’s number** (off by default: the digits show on the front), each panel gets its number (“3”), in the
single-line font (Relief SingleLine), engraved on the line, near the bottom-left corner, inside, at least a quarter of the
digit height (at least 2 mm) away from edges, cuts, teeth and letters; **Digit height** is 10 mm by default. The number goes
into the panel’s group (a text, editable later in the Text panel); a panel with no room gets no number, and the message at the bottom says
how many. **Cut into panels** is a single undo step, numbers included.

**Clip to the last chosen shape**: the boundary is the shape chosen last (with Shift + click), closed, and it stays. **Keep**
**inside** or **outside**: each chosen shape keeps only what is on the chosen side, and one with nothing there goes.
**Shapes crossing the boundary** are cut (the default), are deleted or stay whole. With **Close the pieces**, a closed shape
that is cut stays closed along the boundary: a rectangle clipped to a circle becomes their common part; unticked, only its
pieces inside remain, open. **Clip** is a single undo step too.

**Cut at intersections** (the button at the bottom of the panel, or from the right-click menu) cuts the chosen shapes by
each other, at all their common points: where they cross, where they touch and at the ends of a shared side. Each piece
becomes a shape, chosen, so you can delete the one you do not need. A shape that crosses itself is not split from here
(that is the checking's job), and a closed contour with a single common point stays whole.

The pieces keep their cutting role: a square cut on the outside gives two rectangles that are also cut on the outside. An
open piece of a closed shape is cut on the same side of the bit (outside or inside, following the drawing direction). A
pocket, a V-carve and drilling need a closed shape, so they leave the open pieces, and the message at the bottom says how many. A shape
placed more than once asks first: see [Parts placed more than once](#piese-legate). Each cut (**Cut vectors**, from the
panel) is a single undo step (Ctrl+Z). What was cut (or why not) shows at the bottom middle of the canvas, with
**Undo** next to it after a successful cut; the panel only shows that it is working.

## The Knife tool
%% capitol: cutit
%% acopera: unealta.cutit

The **Knife** tool (`K`, after Nodes) cuts the shapes it crosses, right on the canvas. It cuts the chosen shapes; with nothing
chosen, all the shapes of the sheet. The drawn knife does not stay in the drawing, and the cut is the one from [Cutting
vectors](#taiere): exact, with the pieces in their place and with their cutting role. The choice stays as it was: with nothing
chosen, nothing stays chosen (the next cuts still have all the shapes of the sheet), and a chosen shape that is cut is replaced
by its pieces. Pick the knife mode in the bar:
- **Line**: a drag across the shapes, from end to end; **Shift** gives 15° steps, and the ends snap as in drawing (Alt
  inverts snapping).
- **Pen**: the knife nodes, as in the [Pen](#pen) tool (click = corner, drag = curve); **Enter** or a double-click cuts,
  **Backspace** removes the last node, **Esc** cancels.
- **Freehand**: drag by hand; the stroke is smoothed when you release the mouse, finer when zoomed in, with sharp corners
  kept.
- **Shape**: click a shape that already exists (a text, a circle, a piece with several contours) and it becomes the knife; it
  stays unchanged. A text cuts the letters out of the plate under it, and the plate keeps their holes (the middle of an “O”
  stays in the plate). **Shift + click** adds shapes to the knife (their contours are read together); a click without Shift,
  or **Enter**, cuts with all of them; **Esc** drops them.
- **Scissors**: a click on the outline of a shape splits it there (near a node, right at it): a closed path opens at that
  point, an open one becomes two shapes. An opened circle stays a circle, as a path: two half circles. The end of an open path
  is not split.
- **Trim**: the piece of the outline under the mouse, between the two nearest places where other outlines cross it (of the
  chosen shapes or, with nothing chosen, of all the shapes of the sheet; and the other outlines of the same piece), shows in
  red, and the click removes it. With something chosen, the chosen shapes are the edges, and the shape under the mouse can be
  any, even one not chosen. What is left stays in the same shape, so that a DXF with overshooting lines stays, once cleaned, a
  single shape: the eight ends of a “#” leave the square in the middle. An outline without two common points (an open path:
  without any) goes entirely. Where an outline crosses itself is not a common point: that is the checking's job. The lines
  left are not joined.

While you drag, the stroke is dotted and the places where it cuts show in red. The cut happens when you release the mouse
(for Pen, on Enter), as a single undo step (Ctrl+Z). What was cut (or why not) is said in the corner of the canvas.

The **Cutting options** button (the sliders after the knife kinds; Scissors and Trim have none, they have no options) opens
**Close the pieces**, the same checkbox as in the Cut panel, then **Extend the ends**, **Keep**, **Between pieces** and
**Joint**, the same as in the [Cut panel](#taiere): an end stopped inside a shape goes on along the tangent until it leaves
the shape, the part on the right or on the left of the direction you drag in goes in the same step, the gap (or the overlap)
moves the knife by half the width for each part, and the joint, only for the Line kind (a straight cut), puts its pattern on
the cut. For the Shape kind, the parts are called **inside** and **outside**, and **Delete the knife** removes the knife
shapes after the cut. When an option is not the default (the pieces left open too), the button has a red dot, and the hint
in the corner of the canvas says it. While you drag (Line, Freehand), the extended ends show dotted, and the part that goes
is faded, with a red tint, over the shapes the knife splits right through; with a gap or an overlap, their strip shows on
both sides of the trace, dotted more sparsely; with a joint, the teeth show instead of the strip, on the shapes the trace
goes right through.

## Dimensions and measuring
%% capitol: cote
%% acopera: unealta.cote, foaie.cote, vedere.cote, foaie.desen-din-cota

The **Dimensions** tool (`D`; its button sits in the bar's extension, after Convert) puts dimensions on the drawing that show a size: the length of a side, the
distance between two points along X, along Y or straight, the radius or diameter of a circle or an arc, the angle between two
sides. A dimension is **never cut**: the exported G-code is the same with
or without dimensions. Dimensions belong to the sheet they were put on (**Sheet dimensions**), are saved with the project and
have their own colour on the canvas. Pick the type in the bar that opens right next to the Dimensions button, in the
extension:
- **Automatic** (at first): a click on a straight side takes its length, and a click on another side, before placing the line,
  makes the angle between them (or, for two parallel sides, the distance between them); a click on a circle takes its
  diameter, on an arc its radius; otherwise two points, and the dimension is horizontal if you take the line above or below
  them, vertical if you take it to the left or right, aligned if you take it between them (**Shift**: aligned anyway). The
  centre of a circle or arc and a named point on it (a quadrant, a vertex, a midpoint) give the radius, which stays the same
  when you rotate the circle (with **Shift**, still aligned); with **New dimensions are linked to shapes** on (in Settings ›
  Dimensions), a point placed on the outline with Ctrl gives the usual dimension, and with it off, the centre and a point
  placed on the outline with Ctrl still give the radius. A click right on a vertex or on a side's midpoint starts a two-point dimension
  (on a rotated shape, a horizontal one between two vertices shows the projection; a click on the side gives its true length);
  on a circle's quadrant too, and **Shift** + click on the quadrant takes the circle (the diameter);
- **Horizontal**, **Vertical**, **Aligned**: two points, then the place of the dimension line;
- **Radius**, **Diameter**: a click on a circle or an arc, then where the figure goes, inside or outside; the line goes through
  the circle's named point (vertex, midpoint, quadrant) nearest the cursor, linked. On a line, an ellipse or a curve, refused,
  with the reason in the message at the bottom (like any refusal of the tool);
- **Angle**: a click on a side, then on the second; or three points: the vertex, then one on each side. Then take the arc into
  the angle you want (one of the four between the two lines) and click;
- **Chain**: first a dimension from two points, as in Automatic (horizontal, vertical or aligned, depending on where you take
  the line); then each click on a point puts a new dimension from the end of the one before, with its line on the same line
  (for aligned, at the same distance from its path). **Esc** ends the chain;
- **Baseline**: like Chain, but all dimensions start at the first point, and each new line sits further from the shape by two
  text heights, as they show on screen when you put it down, on the same side as the first. Chain and baseline also start from a horizontal,
  vertical or aligned dimension already put down: select it, then pick the type. Each dimension is one undo step;
- **Position**: the X or Y of a point from zero (ordinate dimensions, as for the holes of a board). Click the point, then take
  the line: up or down gives the X, left or right gives the Y; the number sits at the end of the line, with no arrows. Zero is
  the sheet origin, the bottom-left corner: with the export's XY0 there too (the default), the numbers are the very
  coordinates in the program; with another corner or the sheet centre as XY0, the program has them shifted by how far XY0
  is from the bottom-left corner, and to read them as in the program, put the zero there. **Shift** + click on another point
  makes it the zero for the position dimensions you put down after it (a cross in a circle shows on the canvas), and
  **Shift** + click on it again takes you back to the sheet origin; a position dimension keeps its own zero, and a new sheet
  starts again from its origin. The number can be negative (a point left of or below zero). A line that is too short is
  still drawn, at its shortest length, so the dimension never disappears. In DXF, with “Dimensions
  (DIMENSION)”, it comes out as an ordinate dimension;
- **Measure** (`M`): two points, no trace. The distance, Δx, Δy and the angle from the horizontal show next to the cursor and
  in the bottom bar; **Enter** (or **Keep**) makes it an aligned dimension, **Esc** clears it. With **All sheets on the canvas**,
  Measure also snaps to the points of the other sheets, as they sit on the canvas; a measurement with an end on another sheet is
  not kept (“Between sheets: measurement only”): sheets are separate boards, and their place in the row changes with the list
  order.
  **Angles**, also from Measure: hold the pointer on a corner of a shape (two straight sides that meet) and you see its angle,
  with no click (“Corner: 90°”); **Enter** keeps it as an angle dimension. For the angle between any two sides, click one,
  then the other: next to the distance between the two points, the measurement says “Between the sides: …”, on the side
  where you clicked (30° or 150°, as the case may be), and **Keep the angle** makes it a dimension. If the sides are
  parallel, the measurement gives the distance between them. A click right on a vertex measures the point, not the side.

**Live distances:** while you drag a selected shape, drag a handle of the Transform tool (with the live preview on, in
Settings › Canvas) or draw a new shape, dashed lines with their figures appear from its box to the sheet
edge, on the left and at the bottom (where the origin is), and to the nearest shape horizontally and vertically, if it is
close enough on screen (50 px by default). They go away when you release; they do not go into the drawing and are not cut.
Turn them off, or change how close the neighbour must be, in Settings › Dimensions › Measuring › **While you draw**.

**Length** (in the right-click menu): right-click right on a shape’s outline, then **Dimension the side’s length** (the side under
the cursor: a line, an arc or a curve, measured along it) or **Dimension the contour’s length** (the whole outline, open or closed,
with “L ” before the number); the Dimensions tool starts, with the new dimension selected. The dimension is a label with an arrow:
the arrow touches the side at its middle, and the number sits on a horizontal shoulder, away from the shape; drag the label to
move it. On an arc or a curve, the arc symbol appears above the number. The dimension stays attached to the shape (the number
changes with it); when the shape is deleted, or after **Unlink**, it keeps the last length seen. In DXF, with “Dimensions
(DIMENSION)”, a length comes out as lines and numbers.

**Dimension selection** (in the right-click menu): select the pieces with Select, right-click, **Dimension selection**; the
Dimensions tool starts by itself. Each selected piece gets the width (below) and the height (on the right) of its box, attached to the box
corners, so they follow it when it moves, rotates or scales; the lines sit at the dimension line distance from Settings. All
the new dimensions go into a single undo step. A straight line gets only its width or only its height. A dimension that already
exists (the same kind, between the same points) is not added again: if the selected pieces have them all, nothing changes, and
the message at the bottom says so.

**Dimension the holes** (in the right-click menu): select the circles with Select (or pieces that have circles), right-click,
**Dimension the holes**; the Dimensions tool starts by itself. The centre of each circle gets a position dimension on X (the
lines going up, above the topmost circle) and one on Y (the lines to the left of the leftmost), from the sheet origin, attached
to the circle, all in a single undo step. When two numbers would touch, the line takes a small jog. Two circles with the same
centre get a single pair; a hole already dimensioned is not dimensioned again. A “D” or a shape that isn't a circle is skipped.

Putting one: click the first point, click the second, then take the dimension line where you want it and click a third time;
**Esc** cancels the dimension you started. Between the first and the second point, next to the dashed line, you see the value
the dimension will have (with Automatic, Δx and Δy). Points snap to vertices (a square next to the cursor), to the midpoints of sides
(a triangle), to the centres of circles and arcs (a circle), to the quadrants of circles (a diamond), to the corners and
midpoints of a shape's box, to the sheet's corners, midpoints and centre, and to the grid when it is on. With **Ctrl**, the
nearest point on the contour; **Alt** reverses snapping, as everywhere.

A dimension put on a shape's points is **linked** to it: move, rotate, scale, flip or skew the shape (also from the
panel) and the dimension follows and changes its figure. **Delete the shape and the dimensions put on it are deleted
with it** (those between it and another shape too), in the same undo step: Ctrl+Z brings them all back, linked as
before. If the shape is moved to another sheet, gets other nodes (a node added or removed) or is replaced by another
shape (united, subtracted, cut), the dimension **unlinks**: it stays where it was last seen, dashed, in red, in the same
undo step (Ctrl+Z brings both back). “Duplicate sheet” copies the dimensions too, linked to the copy's shapes.

With the Dimensions tool, a click on a dimension line selects it: drag its ends onto another point (it links to it again),
drag the line (snapped to 1 mm; with **Alt**, free) or move it with the arrow keys (1 mm; Shift: 10 mm, Alt: 0.1 mm; for radius, diameter and angle, up and right
take the figure or the arc further out, down and left closer in), **Delete** removes it. Dragged, an angle's arc can also move
into another angle between the sides. With Select and the
other tools, dimensions are not selected: the click goes to the shape under them. A double click on a dimension, with any
tool, switches to Dimensions with it selected.

With a dimension selected, the **properties panel** shows only what is its own: the type; the **exact value**, with all its
digits, and **Copy** (puts it in the clipboard); the link (linked to the shape, free or unlinked, with the reason) and
**Unlink** (the ends stay where they are and the dimension no longer follows the shape); on an unlinked dimension (after a
Boolean, a cut or a repair), **Link again** links each end to the point of a shape lying exactly where it stayed, and an end
with no point there stays unlinked; the **text**, in which `<>` is the
value with its prefix (for instance “4× <>” gives “4× Ø10”; empty, only the value shows); the dimension **line distance**, in
mm (for radius and diameter, the **figure position** from the circle, positive outside; for an angle, the **arc radius**);
**Delete**. The distance between two oblique parallel sides is a free dimension: a fixed drawing, since its foot on the second
side is not a point of the shape.

**The dimension changes the drawing** (a driving dimension): with the Dimensions tool, a double click on a dimension (or
**Change value…** in its panel) opens a field over the figure, with the exact value; type the new value and press **Enter**
(**Esc** cancels). Between two shapes (horizontal, vertical or aligned), the shape at the end placed second moves along the
dimension, and the one at the first end stays put. With both ends on the same shape (a width, a height), the shape
stretches, with the first end fixed. For radius and diameter, the circle grows or shrinks around its centre. For an angle,
the shape of the second side (the one placed second) turns around the vertex until the angle reaches the typed value, on the
same side; the first side stays put, so the second side must be on one shape, other than the first side's. The angle is
typed in degrees, between 0° and 180°, as a decimal (“22.5”) or in degrees-minutes-seconds (“30°15'”). It is all one undo
step. The value is typed in the figures' unit (in inches, also as a fraction: “1 1/2”). For a length, the shape grows or
shrinks equally in every direction, so the side (straight or curved) or the whole outline reaches the value exactly: for a
side, its first end stays put; for an outline, the middle of the shape. All its points must be linked to shapes; a position
dimension does not change the drawing, and a slanted aligned dimension on one shape cannot stretch it: the reason shows
under the field. After Enter, the dimension is an ordinary one again: it does not hold the
drawing at that value when something else moves it.

**The hint at the bottom** starts with the name of the chosen kind (“Horizontal: Choose the first point…”), so you know
which dimension you are placing without looking for the highlighted icon.

**A shape's area:** in Measure, a free click (not on a point, a side or a curve) inside a closed shape shows its area
(without holes), its perimeter (with the holes) and its box, with **Copy**; Esc clears it. With **Alt**, the same click
places the first point of an ordinary measurement. The length of an open path comes from **Dimension the contour's length**,
in the right-click menu.

**The distance between two shapes:** in Measure, **Shift + click** on a shape (on its contour or inside it), then **Shift +
click** on another: the smallest distance between their contours, with its line on the canvas. If one of them has an outside
profile and the distance is smaller than its cutter (the larger one, if both have one), the measurement says “Below cutter T1
Ø6”: the cutter does not fit between them. Esc or an ordinary click clears it; nothing stays in the project.

**Several dimensions at once:** with the Dimensions tool, a click selects a dimension, and **Shift + click** adds another to
the selection (or removes it). The first one selected is the reference; its panel says how many are selected and has two
buttons, for horizontal, vertical and aligned dimensions: **Align dimensions** puts each line at the same distance from its
points as the first one, and **Space dimensions** (parallel ones only) places them one after another, from the shape
outwards, at the baseline step (two figure heights), the one nearest the shape staying put. Each is one undo step.

**Figures that would overlap** move by themselves along their line, side by side (only on horizontal, vertical and aligned
dimensions), on the canvas and in the export; the lines stay where they are, and the drawing does not change. When there is
no room on the line, the figure stays put.

**Tolerance** (in the panel of the selected dimension): **None** (the default), **Symmetric (±)**, with its deviation (0.1 by
default), or **With deviations (+ / −)**: the upper and the lower deviation, with their signs (the upper one cannot be below
the lower one). The deviations are in mm (for an angle, in degrees), at most 100, and are written after the figure, in the
unit and with the decimals of the figures from Settings: “100 ±0.1”, “100 +0.2 -0.1” (zero, without a sign); with the unit
shown, it comes at the end (“100 ±0.1 mm”). In the dimension's text, the tolerance stays next to the value, in place of
`<>`. Like any dimension, it is not cut; on export it goes into the dimension's figures (and into the text of a DIMENSION).

**Make a drawing from the dimension** (in the panel of the selected dimension): the dimension's drawing becomes an ordinary
piece, exactly where the dimension was: lines and figures as strokes (the figures in the single-line font), the ends as small
closed contours. The new piece has no cut: it is selected, with Select, and in the **Cutting** section you give it a role
(on-line engraving, for example); from there it works like any shape. With **Delete the dimension** ticked, the dimension
goes with the drawing, in the same undo step; without it, the dimension stays.

In the **list**, under the active sheet's pieces, the **Dimensions (N)** row: open, it shows the sheet's dimensions (the value,
the type, “unlinked”), and a click on one switches to the Dimensions tool with it selected. The **eye** on the row of a sheet
that has dimensions (next to its name, before **⋯**) hides all that sheet's dimensions on the canvas, also for a sheet that is
not the active one (it does not delete them; with the Dimensions tool they show anyway). **Show dimensions**
(from **Search commands**) hides or shows them all, like the “Dimensions on the canvas” setting. With **All sheets on the
canvas**, the neighbouring sheets' dimensions show faded next to their sheets (or hidden, from Settings).

How dimensions look (the numbers, the unit, the ends, the extension lines, the colour) and how the tool behaves is chosen in
the **Settings** window, **Dimensions** section: from the ⚙ in the tool's bar, from the account menu or with `Ctrl+,`.

## Settings
%% capitol: setari
%% acopera: vedere.setari

The **Settings** window (`Ctrl+,`; also from the account menu, “Settings…”, from **Search commands** and from the ⚙ of the
Dimensions tool) holds the app's settings, not a project's: every change applies at once and is kept in this browser. The
sections are on the left: **Dimensions**, **Canvas**, **Toolbar**, **My machine**, **Drill bank** and **Collet and spindle**. In **Canvas**, **Live preview while scaling and rotating** (on by
default): while you drag a handle of the Transform tool, the shape is drawn as it would come out, and the dimensions linked
to it show their measure; off, only the outline of the box shows, and the shape and the dimensions change on release (for
very large drawings, if the canvas moves slowly). In **Dimensions**, at the top is the **sample dimension**, drawn with the
current settings; each group has **Back to defaults**. A number is typed with a comma or a point; one outside the limits stays in the
field, said in red, and is not kept. **Close** (or Esc) closes the window.

**Toolbar** holds the **category colours**. The row under the toolbar has seven groups of buttons, separated by lines:
aligning and distributing; mirroring and skewing; copying and offset; shapes (unite, subtract, join paths, group); trimming,
converting and dimensions; checking vectors; the 3D view. With **Colours by category** (on by default), each group gets a
background in its own colour, so you find it at a glance. For each category you pick the colour from the list (blue, teal,
green, yellow, orange, red, pink, purple, grey) or **No colour**; the swatch next to the name shows it. **Colour strength**
(subtle, normal, strong) changes how strong the background is, for all of them at once. With the box unticked, the row has
no backgrounds, and the choices are kept for when you turn it back on. **Back to defaults** puts back the starting colours.
The colours are kept in this browser.

In **My machine** are the export choices that belong to your machine, the same as in the export window (see [My
machine](#export)): the **Post**, **Units**, **XY0 origin**, **Z0**, **Safe Z**, what the machine does **At the end** (with X and Y
for a point), the **Overtravel** with its box and the pasted **controller's $$ settings**. A change here is seen by the export
window the next time it opens, and one made in the window shows up here. **Back to defaults** sets the starting values (GRBL 1.1,
mm, the bottom-left corner, Z0 on top, a 5 mm safe Z, no parking and no overtravel). The tool change is chosen only in the export
window (it depends on the post and on the program's bits), and it is kept too.

With the **account open**, My machine is also kept in the account: on another computer, with the same account, it comes by
itself a few seconds after you sign in (without opening Settings), so the export window opens with it. A change (from the export
window, from here, or read from the machine) goes to the account 2 seconds after the last one, and the line under the title says
how things stand, as for the dimensions. If the same value changed differently here and on another computer, a band asks: **Keep
mine** or **Take the account’s**; until you choose, the ones here stay and nothing is sent. Without an account, My machine stays
only in this browser.

The $$ settings don't have to be pasted by hand: with the machine connected in the [Machine](#masina) window, **Read the settings
from the machine** asks the controller for `$$` and puts the lines it gets (`$0=…`, `$110=…`) into their field, replacing what was
there; under the button it says how many settings it put. It is only a read: the controller is sent nothing but `$$` (you see it in
the Machine journal, with its answer), and nothing changes in its settings. Without the Machine window open, without a connection,
with a job started, in alarm, while the machine hasn't reported yet that it is standing still (Idle; also right after connecting,
until its first report) or while it is answering another command, the button is disabled and says why; it turns on by itself when
the machine is ready. The read leaves at once or not at all, so it never stands in front of **Unlock**. If the connection drops
before the answer or the controller answers with an error, the field stays as it was.

In **Drill bank** you describe the machine’s boring head, if it has one: the drills beside the spindle, each lowered by a
piston. **Add a drill** puts a new one 32 mm after the last one (the pitch of furniture drill banks), Ø5 at 118°, with the
codes `M64 P<n>` and `M65 P<n>` (the immediate digital outputs of grblHAL and FluidNC; the program first stops the machine,
with `G4 P0`); change them to match your machine. For each: its number in the bank, the X and Y offset from the spindle (negative too, with a leading “-”), the
lowered tip relative to the spindle tool tip (Z), the diameter, the point angle (from 100°) and the codes that lower and
raise it. The bank also has its motor codes (empty if it has no motor of its own) and the pause after lowering, while the
pistons come down. A code is an `M` with 1–3 digits, with at most whole `P`, `Q` or `E` (for example `M64 P1`), but not one
that stops the program, the spindle or the tool (`M0`–`M6`, `M30`, `M60`, `M61`): anything else is shown in red and stops
the bank. Two drills with the same number or in the same place are refused. With **Use the drill bank when exporting**,
holes at the centre the size of one of its drills are drilled by the bank (see [Drilling](#export)); off, as before. The
bank belongs to the machine, not to the project: it is kept in this browser.

In **Collet and spindle** you describe the nut that holds the bit and the machine’s spindle, so the export can tell whether
they would touch the wood in a deep cut (only for bits with the **stick-out** written in “My bits”). The **Collet shape** is
a **Cylinder** (an ER nut, with the **Collet diameter**) or a **Cone** (a nut tapered towards the bit, with the **Bottom
diameter**, at the face of the nut, and the **Top diameter**); then the **Collet height** (from the face of the nut up to the
spindle), the **Spindle diameter** (the widest part above) and the **Margin** (wood closer than this counts as a touch). The
drawing above the fields shows them from the side. The starting values (cylinder Ø32 × 20 mm, spindle Ø80 mm, margin 1 mm)
are only a start: **measure them on your machine**, with calipers, with the nut tightened. **Back to defaults** puts them
back. They belong to the machine, not to the project: they are kept in this browser.

With the **account open**, the dimension settings are also kept in the account: on another computer, with the same account,
they come by themselves, when the Settings window or the Dimensions tool opens. A change goes to the account 2 seconds after
the last one, and the line under the title says how things stand (in the account, no network, or only in this browser, if
the account's plan doesn't write to the account). If the same setting changed differently here and on another computer, a
band asks: **Keep mine** or **Take the account’s**; until you choose, the ones here stay and nothing is sent. Without an
account, the settings stay only in this browser, as before.

- **Numbers:** the unit (mm, cm, inch, fractional inch; the drawing stays in mm), the decimals (automatic: 2, in inch 3; or
  0–6), for fractions the smallest fraction (1/2 … 1/64; the number is written reduced: 1 1/2, 3/8), trailing zeros (dropped
  or kept), rounding (to the decimals or to a step, for instance 0.5), the decimal separator (by the app
  language, comma or point), the unit written after the number, the height on screen (8–32 px), the height on paper (1–20 mm)
  and the text position (above the line, in the line, with the line broken, or always horizontal). **On the canvas,
  dimensions keep the same size on screen at any zoom:** the number has the height on screen, and arrows and gaps follow it,
  so they stay readable on a sheet several metres wide. Seen from very far (below the app's zoom threshold, 6 % by default), they shrink with the drawing,
  so they do not cover the sheets. The height on paper is for exports, the sheet report and **Make a drawing from the
  dimension**.
- **Lines and ends:** the ends (filled arrow, open arrow, oblique tick, dot or none) and their size, the extension lines
  (shown or hidden), their gap from the shape, the overshoot past the dimension line and the dimension line distance for
  **Keep** in Measure and for **Dimension selection**. The sizes are given in mm for the numbers on paper; on the canvas
  their proportion to the number is kept (the 10 mm distance, with 3.5 mm numbers, is almost three text heights).
- **Radius, diameter, angle:** the radius and diameter prefixes (by default “R” and “Ø”; at most 8 characters, empty: none),
  angles in decimal degrees (30.5°) or in degrees, minutes and seconds (30°30′0″), the angle decimals (0–4; in degrees,
  minutes and seconds, those of the seconds) and the radius line (from the centre, from outside, or by the figure's position:
  from the centre with the figure inside, from outside with the figure outside).
- **Behaviour:** whether new dimensions are linked to shapes, which type the tool starts with (Automatic or the last used),
  what comes after a dimension (the Dimensions tool stays or back to Select), whether dimensions show on the canvas (hidden,
  they show only with the Dimensions tool), the neighbouring sheets' dimensions (faded or hidden), below how many screen
  pixels the numbers hide and the dimensions' colour (the theme's or chosen). **Operation notes on the canvas** (off by
  default) write above each part what the machine does to it and how deep, for example “V-carve 3 mm” or “Outside through”
  (a cut at least as deep as the sheet). They are read from the operations at every redraw, so they change by themselves with
  the role; they are not kept in the project and are not exported. **Numbered holes on the canvas** (off by default)
  write once the circles with the same diameter and the same cut, next to the highest of them, with an arrow to it: “4× Ø8
  through”, “Ø6 deep 5 mm”; a circle without an operation is just “Ø10”. **Select the new dimension after placing it** (off by default):
  after you place a dimension, the panel switches to it, so you can edit it without another click; not in a chain or a
  baseline series.
- **Snapping:** the points the ends snap to (vertices, midpoints, centres, quadrants, the box, the sheet, the grid), the
  tolerance in pixels and the nearest point on the outline (with Ctrl, always or never).
- **Measuring:** what Measure shows (the distance, Δx and Δy, the angle) and where (next to the pointer, in the bottom bar).
- **Export:** whether the “With dimensions” tick box in the [vector export](#vectori) starts ticked, the dimension layer's name
  (unaccented letters, digits, “_” and “-”, at most 31, not another layer's name; COTE by default), its colour (in DXF, also
  the nearest basic AutoCAD colour), the thickness of the dimension lines in PDF and SVG (0.05–1 mm, 0.1 by default),
  **Dimensions in DXF** (**Dimensions (DIMENSION)**, the default: in AutoCAD and LibreCAD they stay dimensions; or **Lines and
  numbers**, for programs that don't know dimensions) and **Numbers** (**Strokes**, the default: the same in any program, with
  no fonts; or **Text**, editable in another program, but drawn with its font), then whether the “With operation notes” tick
  box in the vector export starts ticked (unticked by default) and **Notes** (**Text**, the default; or **Strokes**, in the
  numbers' single-line font).
- **Sheets report:** whether the “With dimensions” and “With operation notes” tick boxes in the [sheets report](#raport)
  start ticked (unticked by default).

## Converting vectors
%% capitol: conversie
%% acopera: editare.conversie, document.converteste

**Convert** (the button with the polygon turning into a circle, next to Cut, in the bar's extension) changes the form of the
chosen shapes without changing their place, their names or their operations. The panel has five blocks, each with its
button:
- **Arcs instead of curves**: each curve becomes arcs and lines, straying from it no more than the **tolerance** (0.01 mm by
  default); lines and arcs stay. With **and the short lines lying on a circle** (ticked by default), a run of short lines
  whose vertices lie on a circle (a polyline from a DXF) becomes an arc, of at most half a circle; corners (where the path
  turns by more than 30°) and long lines stay.
- **Smooth**: runs of short lines (a polyline from a DXF, the steps of a trace) become smooth curves, straying from them no
  more than the **tolerance** (0.01 mm by default). Lines longer than **Keep lines longer than** (5 mm by default), arcs and
  curves stay, and the new curve joins them without a kink; sharp corners (where the path turns by more than 60°) stay
  corners. Steps smaller than four times the tolerance are not corners: for a stepped trace to become a curve, choose a
  tolerance as large as the steps.
- **Envelope**: the chosen shapes are stretched between two guide curves, like text on an arc, but whole. The guides are the
  **last two shapes picked** (Shift + click), each a single open path (a line, an arc, a curve): the lower one holds the bottom
  edge of the shapes, the other the top edge, whichever you picked first; the guides stay. **Along the guides** (the default)
  stretches the width of the shapes over the whole length of each guide, starting from its left end; **Along X** keeps each
  point at its x and only moves it up or down between the guides (the guides must only run to the right and cover the width
  of the shapes); **Along the normal** keeps each column of the shapes perpendicular to the lower guide, and the upper guide
  only gives its height, however long it is (letters stand upright on an arc; the lower guide may have no corners, and its
  perpendicular must meet the upper guide everywhere). **Distort** turns each shape into lines and curves, straying from the stretched shape no more than the
  **tolerance** (0.01 mm by default); a circle or a rectangle becomes a path. Between two straight, parallel lines, a
  rectangle stays four lines. A text picked alone stays a text (see [Text](#text)).
- **Into a circle**: **only if it is a circle** (tolerance 0.1 mm by default), the shape becomes the circle through its
  nodes, if all of it lies within the tolerance of it: a Ø100 circle drawn with 64 sides stays Ø100 (its sides stray from the
  circle by 0.06 mm). **With the diameter** given (8 mm by default), any closed shape becomes that circle, at the centre of
  its box: the drilling marks from a DXF become circles you can drill.
- **Into a rectangle**: **only if it is a rectangle** (0.1 mm), the shape becomes the smallest rectangle around it, however
  rotated, with rounded corners if it has them. **With the size** given (40 × 20 mm by default), any closed shape becomes that
  rectangle, straight on the sheet, at the centre of its box. A drilled shape does not become a rectangle: drilling needs a
  circle.

The deviation is measured along the whole shape, at the nodes and along the sides, both ways. A shape stretched unevenly
(more along one axis than the other) gets no arcs. The message at the bottom, in the middle of the canvas, says what was done (the shapes, the curves replaced, the new
arcs and lines, the largest deviation; with **Undo**) or why nothing changed: how far the closest one is from a circle or a rectangle,
how many were open paths (only closed shapes become a circle or a rectangle). A shape placed more than once asks first: see
[Parts placed more than once](#piese-legate). Each conversion (**Convert vectors**, from the panel) is a single undo step
(Ctrl+Z).

## Checking vectors
%% capitol: verificare
%% acopera: vectori.verifica, document.repara

**Check vectors** (the button with the circled node, after boolean and ungrouping, in the bar extension) looks for what
can spoil a cut, without changing anything in the project:
- **duplicates**: the same shape placed more than once in the same spot (also across parts): the first one stays, the
  others are copies; the cutter would cut them all, and the export refuses contours that touch;
- **intersections**: two shapes that cross, touch or share a stretch (a common side is an overlap);
- **self-intersections and loops**: a shape that crosses itself, with the area of the smaller loop and its share of the
  shape; below the “Small loop” threshold (1 % by default), the loop is “small”, like the knots left by an import;
- **nodes too close**: a segment shorter than the tolerance, or the nodes of two shapes closer than that (for example the
  ends of two paths that should be one);
- **open shapes**: every open path, with the distance between its ends.

The **tolerance** (0.01 mm by default) is the distance below which two nodes are the same spot and two shapes are the same
shape. With shapes selected and **Only the selected shapes** ticked, the check looks only at them, among themselves;
otherwise at the whole sheet. While the panel is open, the list redoes itself after every change. It works the same on
drawn and on imported vectors.

On the canvas, every problem has a circle, the same size at any zoom: **red** in the same shape, **green** between shapes;
an overlap is a thick line, and the gap of an open path a dotted line. A click on a row selects its shapes and enlarges its
circle.

The check helps you find the mistakes first; the drawing stays yours. A few can be repaired from the panel
(**Repair vectors**), each with a single undo step (Ctrl+Z). What was repaired (or why not) is said at the bottom, in
the middle of the canvas, with **Undo** next to a repair that was made:
- **Remove all copies**, under the list of duplicates: the first shape of each group stays, with its operation. A copy
  with an operation the first one does not have stays too, and the row says how many stayed;
- **Close**, on an open path with its ends at most **Close below** apart (1 mm by default): below the tolerance the ends
  are snapped, above it a straight line is added between them. The operation stays the same; you change the role in the
  properties panel. A path with its ends farther apart (an engraving line) stays open, without a button;
- **Remove** or **Split**, on the loop of a closed shape: below the “Small loop” threshold the loop is removed and the
  contour goes straight through the crossing; above it, the loop becomes a separate shape, in the same part and with the
  same operation (an “8” becomes two shapes, which touch at the crossing). **Repair all loops** does them all at once;
- **Merge**, on the nodes too close in the same shape: the run of short segments becomes a single node. **Merge all
  nodes** does them all. The ends of two paths are joined, on their row, with **Join** (by snapping: they become one path),
  and **Join all paths** joins them all (see Joining paths); other nodes of two different shapes are only shown.

In the Atelier layout, each problem is a card: the text on top, below it **Show** (selects the shapes and enlarges the
problem's circle, like a click on the row) and its repairs, as large buttons.

Intersections between shapes are only shown: they may be intended, since the bit follows each shape with its role, and the
export says what cannot be cut. A shape from a part placed more than once is not repaired from here, since the repair
would change all of them: the row says how many times it is placed.

## My bits
%% capitol: freze
%% acopera: vedere.freze

The **My bits** window keeps your bits. It opens from the **Account** menu (the **My bits…** row) or from the command
palette. It works without an account and offline: without an account, the library lives in this browser; with your account
open, it lives in your account and you have it on any computer where you sign in (see below). You pick a bit from the
library for the chosen shapes in the Cutting section of the properties panel (see [The cutting operations](#operatii)) and,
for each operation, in the export window (the **From my bits** list, see [Exporting G-code](#export)).

The **list**, on the left, groups the bits by kind (Flat, V, Engraving), each with a small profile, the preferred T, the
spindle speed and the feed. **Search for a bit** filters by name, and the **All**, **Flat**, **V** and **Engraving** buttons
show a single kind. A bit you pick shows its **details** on the right, read-only: the kind, the profile to scale, the geometry,
the working values and the note, with the **Edit**, **Duplicate** and **Delete…** buttons. On a phone, the list comes first;
a bit's details open full screen, and **Bits** takes you back.

**List** and **Configurator**, next to the filters, choose how the window works: in **List** (how it starts), the editor
opens only with **Edit** and **New bit**, and after **Save** or **Discard changes** you are back at the details (on a phone,
**Details** does the same); in **Configurator**, a bit you pick opens straight in the editor, with **Duplicate** and
**Delete…** there. The choice is kept in this browser.

**Groups** are yours. A bit without a group sits under its kind (Flat, V, Engraving), as at the start. The **Group** list in
the details moves it: to another group, back to **No group (by kind)** or, with **New group…**, to a new group with the name
you type (at most 40 characters). Your groups come first in the list, by name; **✎** next to a group's title renames it, with
all its bits (a name that already belongs to another group merges them, and an empty name puts them back under their kinds).
The group travels with the bit in the file and in the account.

**The catalogue**, below your bits (**Catalogue (149)**, folded at first), holds the common bits: flat from Ø1 to Ø19.05,
surfacing from Ø19.05 to Ø50.8, V (30°–150°), engraving (10°–60°, with a 0.1–0.5 tip), ball, bull nose, tapered ball nose,
drills, roundovers, ogees, Roman ogees and raised panels, with their sizes in millimetres and in inches (the note “1/4"”). Their working values are starting values, from the diameter, to check on your material. A
catalogue bit shows its details; **Add to my bits** copies it to the library, with the first free T, while **Add all**, next to
a group, and **Add everything shown**, next to the title (after the search and the filter), add several at once. A bit you
already have (same kind, diameter, angle, tip, radius and fillet) is not added twice: the details say **Already in my bits.**

**Ball, bull nose and the profiles** (roundover, ogee, Roman ogee, raised panel) can be picked in projects too: ball and bull
nose on the line, in a pocket and on one side, the profiles on the line (a groove) and on one side (a profiled edge). **Tapered and drill bits** sit
in your library and in the catalogue, marked **coming to projects**: in the Cutting section you can pick them once the app can
cut them. A veining (core box) bit is a **Ball**.

**Drawn** is a bit whose outline you draw yourself, point by point: a profile bit the catalogue does not have (a custom edge,
a stepped bit). In projects it is picked like the profiles: on the line (a groove) and on one side (a profiled edge, with a
flat bottom). In the editor, **Drawn outline** has the drawing to scale, the **Start from…** list and the table of points:
- each point has **r**, the distance from the bit axis, and **h**, the height above the tip, in mm. The first point is the bit
  tip, fixed at (0, 0); r grows from one point to the next and h does not go down (the outline does not turn down). The last
  point gives the diameter: its r is half of it. From 2 to 200 points;
- **+** adds a point after the one on its row (halfway between two points; after the last one, 1 mm further out), and **✕**
  removes the point;
- on the drawing, drag a point with the mouse (or a finger): it snaps to 0.1 mm and stays between its neighbours. With the focus
  on a point, the arrow keys move it by 0.1 mm, and with Shift by 1 mm;
- **Start from…** copies the outline of a bit from your library or of a catalogue profile (roundover, ogee, Roman ogee, raised
  panel), which you then change. An arc becomes lines, at most 0.001 mm away from it;
- a mistake (an r that does not grow, an h that goes down) is shown under the table with the point's number, and its row turns
  red.

Points are kept to 0.0001 mm. The details of a drawn bit show the diameter, the **Outline height** and the **Outline points**.

**New bit** opens the editor, with the fields:
- **Name**: left empty, the bit gets the name proposed from its kind and diameter (“Flat Ø6”, “V60 Ø6”, “Engraving 30° tip
  0.2 Ø3.175”). Two bits cannot share a name (case does not matter);
- **Kind**: **Flat**, **V** (with the **Included angle**, between 1° and 179°), **Engraving** (a V bit with a **Flat tip**,
  smaller than the diameter), **Ball**, **Bull nose** (with the **Corner radius**), **Tapered** (with a round tip: the
  **Included angle** and the **Tip radius**), **Drill** (with the **Point angle**, usually 118°), **Roundover** (with the
  **Roundover radius**), **Ogee** (two arcs of the same radius, the **Arc radius**, below a quarter of the diameter),
  **Roman ogee** (the ogee with a **Fillet** at the bottom and the top) or **Raised panel** (the **Flat bottom**, the
  **Bevel**, from the panel face, below 90°, and, if it has one, the **Cove radius**); otherwise a radius is above 0 and
  below half the diameter. For a profile, the diameter changes by itself only if the one you wrote cannot hold it;
- **Diameter** (at most 100 mm), **Cutting length** (if you know it; for V and engraving bits, at least the cone),
  **Flutes** (if you know them) and **Preferred T** (1–999, the number on the tool holder);
- **Holding in the collet**: **Stick-out** (how far the bit sticks out of the collet, from the tip to the nut, at most
  1,000 mm) and **Shank diameter** (empty: the bit's). Both are optional; with the stick-out filled in, the export checks
  whether the collet or the spindle would touch the wood. They are copied onto the project's bit along with the cutting
  length, and the "changed in the library" note compares them like the other values;
- **Working values**: **Spindle speed** (rpm), **Feed** and **Plunge** (mm/min), **Step-down** (mm) and **Stepover** (% of
  the diameter, at most 50);
- **Note**: the maker, the code, where it came from;
- **Group**: left empty, the bit sits under its kind; the list under the field has your groups.

The profile on the right is to scale. Numbers take a comma or a point; the spindle speed, feed and plunge, no dot or comma
between thousands: “18,000” is a mistake on the field, and the message gives both readings (“write 18000 or 18, whichever you
meant”). A value with exactly three decimals (98.425 mm/min, a feed from inches) is written “98.4250”, and the window shows it
so. A spindle speed below a tenth of `$30` (from the settings
kept in **Settings › My machine**), or below 1000 rpm without them, asks for the **This spindle speed is what I want** tick
before **Save**. **Save** keeps the bit, and **Discard changes** puts
back what was there (in **List**, it also closes the editor). If you pick another bit or close the window with unsaved changes, they are saved on their own when they
are valid; otherwise the window stays and shows the fields to fix. **Duplicate** makes a copy of the bit, and **Delete…** asks
first; projects that use it keep their copy.

**Values per material**: besides the working values, a bit can have one set per material (at most 16). **A set for a
material** adds one, starting from the current working values, with the material to type; **✕** removes it. On a sheet
whose material (from **Name, size and material…**) has every word of a set, the bit cuts with that set’s values: “MDF”
matches “MDF white 18” and “mdf 16”, “Hard wood” matches “hard wood oak” but not “soft wood”; capitals, accents and word
order do not matter. If several match, the one with the most words wins (“MDF white” before “MDF”), and on a tie the first in
the list. On a sheet without a material or without a match, the bit cuts with the working values. The card shows the sets in a
table.

**The feed calculator**, folded under the working values and in each set, fills in the feed from the **Chip load (fz)**:
feed = spindle speed × flutes × fz, rounded to 1 mm/min. With a **Cutting speed (Vc)** typed, it also fills in the spindle
speed, from the diameter: spindle speed = Vc × 1000 / (π × diameter), rounded to 10 rpm (Vc = 300 m/min on Ø6 gives 15,920 rpm;
with 2 flutes and fz = 0.05 mm, a feed of 1,592 mm/min). The plunge stays yours. Without the number of flutes (under
Geometry) or with a result outside the limits, it says why and fills in nothing; fz and Vc are not kept.

**The standard bits** come by themselves: the first time the window or the properties panel opens, the library gets six common
bits (flat Ø3.175, Ø6 and Ø12, V60 Ø6, V90 Ø12 and an engraving bit of 30° with a 0.2 tip and Ø3.175), with the app’s
default values (18000 rpm, a feed of 1000 mm/min, a plunge of 300 mm/min). Change them afterwards to match your bits. They
come only once: a deleted one does not come back by itself. With an empty library, **Add the standard bits** puts back the
missing ones.

**Export…** saves the library to the file `frezele-mele.cvs2freze.json`, which you bring in with **Import…** on another
computer. **Import…** also reads a CSV (saved from Excel, for example) with a header row and the columns `nume`, `fel`
(`plata`, `v`, `gravare`, `bila`, `toroidala`, `conica`, `burghiu`, `rotunjire`, `ogee`, `ogee-roman`, `panou` or `desenata`), `diametru`, `unghi`, `varf`, `raza`, `treapta`, `numar` (the T), `turatie`, `avans`, `plonjare`, `pas`,
`pas_lateral`, `tais`, `taisuri`, `nota`, `grup`, `puncte`, `lungime_libera` and `coada`, in any order (`raza` for bull nose, tapered and profile bits, `treapta` for the Roman ogee, `varf` for engraving and raised panel bits). A drawn bit (`fel` `desenata`) has its points in `puncte`, r and h pairs separated by “|” (for example `0 0 | 2 0 | 3 1.5 | 6 4`); without a diameter, it comes from the last point. Only `nume`, `fel` and `diametru` are required; without the others,
the T is 1, the spindle speed 18000, the feed 1000, the plunge 300, the step-down half the diameter (for a flat bit) or
1 mm, and the stepover 40 %. The separator (`;`, `,` or tab) is found on its own; numbers may use a decimal comma, and with `,`
as the separator only inside quotes (“"98,4250"”). With `,`, a number with a comma and no quotes splits into two cells: a row
with more cells than the header has named columns is skipped, even when the extra cells are empty (a separator at the end of
the row), however the header ends (it does not come in with its values moved to the next column). With any separator, a row with a value under a column
with no name is skipped as well. The window says how many were skipped so. The spindle
speed, feed and plunge are written without a dot or comma between thousands (signed too): a row with “18.000”, or with a
quoted “18,000”, is skipped (it does not become 18 rpm or 1 mm/min), and the window says how many were skipped so; a feed
with exactly three decimals is written “98.4250”, with a point, which reads right with any separator.
Before importing, you choose what happens to a name that already exists: **Keep both** (the default; the new one gets
“(2)”), **Replace** or **Skip**. Rows that are wrong are skipped and counted. The values per material travel only in the JSON
file: a CSV does not have them, and imported over a bit with sets, it leaves them.

At the bottom, the window says where the library lives: **Only in this browser** (without an account). In a private window or with the site’s
data blocked, the bits last only as long as the tab, and the window says so. A library written by a newer version of the app
is read-only.

**With your account open**, the window works on the account's library, also kept in this browser, so it works offline too. It
syncs with the account when you open the window, a few seconds after each change and when the connection comes back; the
**Sync** button at the bottom does it right away. The bottom line reads **In the account, up to date**, **Syncing with the
account…** or **Offline: sent when the connection is back**. The account holds at most 500 bits; one that no longer fits stays
in this browser, and the window counts them. With the trial over or the account disabled, the library in the account is
read-only: changes stay here.

An account that never had any bits gets the standard bits at its first sync; an account whose bits were deleted does not get
them again. The first time you open it with your account, if this browser has bits the account does not have (other than the
standard ones), the window asks **Add the N bits from this browser to the account?**: **Yes, add them** copies them into the account (a bit with a taken name gets
“(2)”), and **Not now** asks again another time. The library without an account stays untouched: you see it again after
signing out.

If the same bit was changed on two computers between two syncs, the fields changed on only one of them are merged by
themselves. A field changed on both (or a bit deleted on one and changed on the other) is a **conflict**: a band above the
list names the bit and the fields, with **Keep mine**, **Keep the one in the account** and **Keep both** (yours stays as a new
bit, with “(2)”).

## The cutting operations
%% capitol: operatii
%% acopera: document.aplica-operatii, document.rol, taiere.salveaza-rol

Each shape has an operation: a **profile** (the cutter runs along the outline, in passes, down to the depth), a **pocket**
(the cutter clears all the material inside a closed outline, down to the depth), on circles a **drilling** (a hole the
size of the circle, see below) or a **V-carve** (the V bit carves the shape along its middle, see below). Operations are changed in the **Export
G-code** window, one card per operation (see [Exporting G-code](#export)); on export, the window does **Apply the operations**: it writes them into the project.

The **Cutting role** can also be chosen in the properties panel, in the **Cutting** section, for any number of chosen shapes:
**outside**, **inside**, **on the line**, **left** or **right** (on an open path), **pocket**, **drilling** (circles only),
**V-carve**, **chamfer**, **pillow** or **texture** (see below), **V inlay** (see [The V inlay](#incrustatie)) or **straight-walled inlay** (see
[The straight-walled inlay](#incrustatie-drept)). The list shows only the roles that fit all the chosen shapes; “—” when they have different roles. The role is the
whole shape's: on a letter with holes, outside cuts the outline on the outside and the holes on the inside, while the pocket
and the V-carve carve the letter with its holes in one go. When the role changes, the cutter, the direction, the depth and the
step stay; the rest goes back to the defaults. A V bit only works on the line and in a V-carve: for a V-carve, a flat cutter
becomes a V60 of the same diameter, and for another role a V bit becomes flat. For a V-carve, the depth is at most the bit's
cone (5.196 mm for a V60 Ø6). Under the role, **Depth** and **Step down** are
written on all the operations of the chosen shapes (with different values, the field is empty). A part with several copies
changes its role for all of them. A shown toolpath updates by itself.

The **chamfer** carves, inside the shape's closed outlines (like the V-carve, with its holes), a wall with the chosen section,
down to the depth, with any cutter (flat, ball, bull-nose, V or profile): the cutter steps down ring by ring towards the inside,
and each pass cuts at most the step down. Under the role, **Wall**: **Straight, angled (V)**, with the **Included wall angle**
(90° gives a 45° wall), **Rounded (round-over)** or **Hollow (cove)**, with the **Wall radius** (by default, the depth); where the
wall reaches the depth, the bottom is flat. **Chamfer stepover** is the distance between the rings (by default, 10 % of the
cutter; smaller gives a smoother wall). For a chamfer the cutter stays the one it had; a V bit with the same angle as the wall
cuts it exactly, and the depth is at most its cone. A V-carve's flat bottom stays, as the bottom's straight cutter. A wall drawn
from points only comes from a project that already has one. In the export window the chamfer is a **Cut type** card: its sheet
has the **Wall** group (the kind, the angle or the radius, the stepover, with the section drawn) and **Flat bottom**, with the
straight cutter (without rest cutters); switched to chamfer there, a row gets the 90° V wall and a stepover of 10 % of the cutter.

The **pillow** (Raised Round) is a chamfer with its pillow: the shape stays in relief like a cushion, with the chamfer's wall on its
edge. Under the role, **Pillow**: **Raised (the island stays up)** (the operation also lowers a band all around, as wide as **Width
of the band around**, at least the cutter; by default 2 × the cutter, rounded up to a millimetre) or **Sunk (hollowed into the
shape)** (the shape is hollowed, like a chamfer down to the axis; no band). **Pillow height**: **Scaled to the local width (crest
at the face everywhere)** (the default: the section spreads over each part's whole half-width, so a narrow part comes out as high
as a wide one) or **From the distance to the edge** (the section is taken from the outline, so a part narrower than the wall
comes out lower). The wall, the stepover and the flat bottom are the chamfer's. The raised pillow's band does not enter another
part: the job refuses it, with the place. Switched to **chamfer**, the shape loses its pillow (the wall stays); switched to another
role, the wall too. In the export window the chamfer's sheet has the **Pillow** group, before the wall: **none**, **raised** or
**sunk**, **Height** and, when raised, **Band width (mm)**; a band narrower than the bit stops Export, with the reason in the
group.

The **texture** fills the inside of the shape's closed outlines (like the chamfer, with its holes) with short scoops, like the
marks of a gouge: parallel rows at the **Row angle**, **Row spacing** apart; along each row, scoops one after another, each with a
random length between **Shortest cut** and **Longest cut**, starting before the end of the previous one by at most **Largest
overlap**, and a random depth between **Shallowest depth** and the operation's depth. **Cut shape**: **Rounded (arc)** (the
default) or **V**. **Edge**: **Whole cut inside** (the default: nothing leaves the drawing) or **Bit centre on the drawing** (the
texture runs over the edge by half the cut, for an area cut out on its outline afterwards; it does not enter another part: the
job refuses it, with the place). With the same values the texture comes out the same every time; **Another variation** gives
another pattern of scoops with the same values (one undo step). The texture is a single pass from the face: its depth is at most
the step (by default 1 mm, at most the step), with any bit except a profiled one (the ball is recommended; a profiled bit becomes a
ball of the same diameter). By default the scoops are 2 to 4 bit diameters long, the overlap half a diameter, the rows two thirds
of a diameter apart, and the shallowest depth half the depth. With equal lengths, overlap 0 and the shallowest depth equal to the
depth, the texture is regular (equal scoops, aligned). Switched to another role, the shape loses its texture. In the export window
the texture sheet has, under **Cut type** (the **texture** card), the groups **Rows** (the angle and the spacing, drawn from
above), **Scoops** (arc or V shape, the lengths, the overlap, the shallowest depth and **Another variation**, drawn from the side)
and **Edge**; an operation switched to texture there gets the role's values from Cutting. A wrong field stops Export, with the
reason in its group.

**Cutter**, under the step (while the [My bits](#freze) library has bits), lists the library bits that work on all the chosen
shapes: a V bit and an engraving bit only on the line and in a V-carve, a flat bit everywhere else (but not in a V-carve).
Chosen, the bit goes onto all the operations of the chosen shapes, in one undo step, with its working values (spindle speed,
feed, plunge), its cutting length, its step down and, for a pocket, its stepover (from its percentage); the depth, the flat
bottom and the rest bits stay. The T number is the library's, if it is free in the project; otherwise that of an identical
bit (same diameter, same shape, same spindle speed), otherwise the smallest free one, and a note under the list says so. The
list shows the chosen shapes' library bit, **Entered by hand** when they share a bit typed in the export window, or “—” when
they have different bits. On a sheet with a material, the chosen bit takes the values of its matching set (see
**Values per material** in [My bits](#freze)), and a note under the list names the set.

**My roles.** A role with all its values (the cutter, the direction, the depth, the step down, the tabs, the ramp, the leads,
the corners, the descent, the pocket toolpath, the rest cutters, the flat bottom) is kept with **Save as role…**, under
the Cutting fields: type the name (at most 40 characters; it is suggested from the role, the cutter and the depth) and press
Enter. It works when the chosen shapes have the same role and the same values. Saved roles show in the Role list, under the
base ones, in the **My roles** group: only those that fit the chosen shapes. Choosing one gives the shapes exactly its values,
in one undo step; for outside and inside, the holes get their own values, if they were different when saved. The cutter keeps
its number (T) as long as no other cutter in the project has it; otherwise it takes the number of an identical cutter, or the
lowest free one. The **My roles (N)** list shows them all, with **Rename** and **Delete**. The shapes keep their operations
(the values are copied), and after a value changed by hand, the Role list shows the base role. Roles live in this browser, for
all projects: another computer, another browser, or the test address versus the live one each have their own list.

| Field | What it means |
|---|---|
| Cut | **outside** (the part stays inside), **inside** (a hole), **on the line** (the cutter on the outline), **pocket** (clears the outline, see below), **drilling** (only on an operation with nothing but circles), **V-carve** (carves the shape with the V bit, see below), **V inlay** (the pocket and its plug, see [The V inlay](#incrustatie)), **straight-walled inlay** (a pocket with its plug, see [The straight-walled inlay](#incrustatie-drept)); on an open path: on the line, **left** or **right** (the side the cutter runs on, looking along the arrow on the drawing) |
| Direction | **climb**: the material that stays is on the right of the travel (M3 spindle); **conventional**: the opposite. It does not matter on the line; there, next to it, **Line direction**: **as drawn**, **reversed** or **shortest path** (an open path starts from the end nearer to where the bit was left; a closed loop stays as drawn) |
| Depth, Step down | how deep it cuts and how far one pass goes down (mm) |
| Tabs | bridges that hold the part in the sheet on the last passes: how many per loop, the length and the bridge thickness (from the bottom face); **Placement**: evenly spaced, picked on the drawing, where it holds or on the sides (see [Tabs picked on the drawing](#export)). Tabs that would not exist (the cut does not reach their top, thicker than the sheet, shorter than the bit) show in their group, before Export |
| Ramp | the cutter goes down along the loop, not straight into the material; the ramp length (at least 1 mm) |
| Leads | the cutter enters and leaves the outline on a quarter circle, through the waste, so the part's wall keeps no mark |
| Corners | relief for the corners the cutter cannot reach: **dog-bone** (on the diagonal) or **T-bone** (into the longer wall). A corner whose relief would leave less than 1 mm of material to another wall of the part, or to the relief of another corner (at the base of a thin tongue or finger), goes without it, with a warning. Corners with a curved side (a “D”, a round shoulder, a lens, an imported curve) get the relief too; where the cutter cannot reach the corner at all, a warning says so |
| Split | an open path cut through the whole sheet, outside the parts: it is cut last, to split the sheet |
| Side step | only on a pocket: the distance between the rings, at most half the cutter diameter (40% by default) |
| Descent | only on a pocket: how the cutter enters the material on each pass: **plunge** (default), **ramp along the ring**, **zigzag** or **helix**, with their values (see below) |
| Clear every … step | only on a drilling: after how many steps the cutter leaves the hole to clear the chips (1–100, 1 by default) |

The **pocket** clears the material in rings parallel to the outline: the first one a cutter radius from the wall, each next
one a side step further in, cut from the inside out to the wall, on every pass. The cutter goes from one ring to the next
without lifting as long as the way stays inside the pocket. With a side step of at most half the diameter, the floor comes out
clean everywhere; only the corners no round cutter can reach are left (with the cutter's radius). Where the pocket is
narrower than the cutter, the cutter does not go in. A pocket has no tabs, leads or corner relief, and the profile's ramp
is replaced by the descent.

**Pocket path.** On a pocket's card, under **Clearing**, **Path** chooses between **rings (offset)**, the default, and **parallel lines**, at the
given **Angle** to X (from 0 up to below 180°), with the stepover between them. On each pass, the bit first runs the lines,
linked at depth only to the next line and only when the way stays inside the pocket (otherwise it lifts), then a **profile pass**
along the edge, so the wall comes out exactly on the vector, not in steps. Lines plunge straight (the ramp, zigzag and helix
belong to the rings); on the lines the bit cuts back and forth, so alternately climb and conventional, and the profile pass
follows the operation's direction. Islands and rest bits work as with rings.

**Rest machining.** On a pocket's card, under **Rest machining**, **Add a rest bit** puts a smaller bit after the operation's bit (by default half the diameter,
with the next free T and a 40 % stepover); you can add several, each smaller than the one before, and remove them with ×. Each
one cuts only where the one before could not reach: the corners and the strips narrower than it, on the same passes; it does
not run again along the walls the big one has already cut. The corners keep the radius of the smallest one. For example, an
80 × 40 pocket with Ø12 and then Ø3: Ø12 clears almost everything, Ø3 only the four corners, rounded to 1.5 mm instead of 6.
A rest bit with nothing to clear (a circle the big one empties entirely) is not mounted, and the export says so. Each bit needs
its own number (T); the program changes to it after the one before. They plunge straight, at most one step deep.

**Descent.** On every pass, the cutter enters the pocket at the start of the first ring (and wherever it has to lift between
rings). The kind is chosen under **Descent**:

- **Plunge (no ramp)**, the default: straight down, at the plunge feed.
- **Ramp along the ring**: the cutter goes down along the ring, with the slope given by the **angle** (between 0.5° and 45°,
  3° by default), then makes one more full round at depth, over everything the ramp cut higher up.
- **Zigzag**: back and forth on the first millimetres of the ring (the **length**, 20 mm by default), with a slope of at most
  the angle; the window shows how many ramps one pass takes (from the angle, the length and the depth per pass). Then one
  full round at depth.
- **Helix**: on a circle of the given **radius** (half the cutter diameter by default), with the centre picked by the app
  where it fits; after the helix, a full circle at depth, then the ring. Where the helix does not fit, the cutter goes down
  along the ring at the same angle, and the export summary says so.

The ramp and the zigzag (and a helix that does not fit) do not go down on a ring shorter than π mm (for example the one in the
middle of a pocket barely wider than the cutter): the cutter goes down on the first ring that is long enough, and the short ring
is cut afterwards, at depth, linked from it in a straight line. If the short ring cannot be reached from where the cutter
stopped, the cutter goes on along the ring it has already cut (removing no new material) to the first point from which it can,
and links it from there. If it cannot be reached from that ring either, it is linked from any other ring cut in the pass: the
cutter lifts, moves above it and goes down on the path already cut, at the plunge feed, then straight to the short ring. A short
ring is linked only from rings in the same part of the pocket: a channel narrower than the cutter (by more than 0.0002 mm)
separates the parts, while one exactly as wide as the cutter does not. A long ring beyond such a narrower channel gets its own
descent, as at the start of the pass (with plunging, one more plunge), unless it can also be reached another way, through a
channel as wide as the cutter: then the link may also go through the narrower channel (by at most 0.01 mm), cutting into its
walls by at most 0.005 mm, like any link. A short ring that cannot be reached from any cut ring (an
isolated hole barely wider than the cutter, a small lobe beyond a channel narrower than the cutter) stops the export, whatever
the angle: going down on it would be a plunge. The reason says where it is (X and Y on the sheet, as on the rulers) and what to
do: choose plunging or a smaller cutter.

Each one first goes down, at the plunge feed, to the floor of the previous pass (where the material is already cleared),
then cuts on the slope with a feed chosen so that the cutter never goes down faster than when plunging. The descent paths
stay inside the pocket: on the ring, or on the helix's circle, in its piece. On every pass, the ramp, the zigzag and the helix
have the same length (the one for the deepest step down between passes), so every pass follows the same path, only deeper: no
move cuts more than the step down. The opening under the shoulder of a stepped inlay first goes down to the shoulder.

A channel as wide as the cutter (6.000 mm with a Ø6, or narrower by less than 0.01 mm: 5.9905 mm, yes; 5.990 mm, no) is not cut by any ring: between two
chambers, between an island and the wall, between two islands or as a blind slot, the cutter goes through it only if a link
crosses it. The same goes for a channel as wide as a rest cutter. When no cutter of the operation clears it, the program stays
the same and the export says where the channel is (X and Y on the sheet) among the pocket's warnings, at most five places per
cut, then how many more there are: widen it in the drawing beyond the cutter's diameter (to 6.001 mm with a Ø6; for the opening
under the shoulder of a stepped inlay, add twice the shoulder width), add a smaller rest cutter or choose a smaller cutter. A
very sharp point (under about 3°) is also a channel that narrows below the cutter.

**Islands.** Pockets on the sheet with the same depth are one pocket, whatever their part: a shape with a pocket lying
entirely inside another is an **island** (it stays standing and the cutter goes around it, cutting its wall like the
pocket's), and one lying inside an island is a pocket again. For example, a rectangle and a text, both with a 3 mm pocket:
the letters stay raised and their counters (in "O", "A") are cleared. The side step and the direction come from the outer
outline; the island's own do not matter. With a different depth, each pocket is cut whole: a deeper pocket inside another
makes a step. Two outlines with the same depth that touch or cross are refused (join them first with the boolean, or give
them different depths). Between an island and the wall, a place narrower than the cutter stays uncut.

**Drilling.** On an operation with nothing but circles, Cut also offers **drilling**: the hole comes out the size of the circle in the
drawing, with the operation's flat cutter, written with plain moves only (G0, G1, G2, G3), without the G81–G83 drilling cycles GRBL
does not have.
- A **circle the size of the cutter** (its diameter, ± 0.02 mm) is drilled at its centre, **by pecking**: the cutter goes down
  by the step per pass, at the plunge feed; after each step it lifts 1 mm (breaks the chip), and every Nth step, the number
  under **Clear every … step**, it goes up to safe Z (clears the chips) and comes back down fast to 0.5 mm above the floor.
- A **larger circle**, up to two cutter diameters, is cut **as a helix** along the wall: turns of at most one step per pass,
  then a full circle at the floor, so the floor comes out clean. The direction: climb is counter-clockwise, conventional
  clockwise. The cutter never goes down faster than when plunging.
- A circle smaller than the cutter, or over two cutter diameters, cannot be drilled (over two diameters, a core would stay in
  the middle: use a pocket). The window says so next to the bit, with the smallest bit that works, and keeps **Export** off
  until you change it. A drilling has no tabs, ramp, leads, corner relief or split; holes are cut with the insides.
- The drilling drawing shows how the app drills with your circles and bit: pecking step by step, or the helix from the side,
  with its turns and the circle the cutter follows. **Clear every … step** appears only where it pecks.
- **With a drill bit:** choose the **V** shape with the drill's point angle (at least 100°; drill bits are usually 118°), or a
  drill bit from **My bits**. A drill bit only drills at the centre, by pecking as above, on a circle its own size; a larger
  circle is refused next to the bit (a drill bit does not cut sideways, so it cannot go in a helix). **The depth is the
  point's:** the full-diameter part of the hole is the depth minus the point cone (at 118°, radius · 0.6).
- **With the drill bank** (turned on in **Settings › Drill bank**): the window says so next to the post and says, before
  **Export**, how many holes go to the bank and in how many plunges (for example “10 holes go to the bank, in 2 plunges.”),
  updated as you change the cutter, the depth or the overtravel; with **All sheets**, over all sheets. If two holes sit on top
  of each other with a different depth, step or exit, only the program knows the plunges, so the window gives just the holes.
  A bank with a mistake is reported there: the export stops until you fix it. Holes at the centre
  the size of one of the bank's drills are drilled by it, first, before the cutters, as many at once as possible: where drills
  fall over holes of the same depth, they come down together and the head plunges once (with the drilling steps). No drill
  comes down over a place without its hole, and the spindle tool stays above the face; a hole too deep for the bank stays
  with the cutter. The other holes use the row's cutter. The bank needs the controller's outputs: it works on **grblHAL** and
  **FluidNC**; on the other posts the window warns you, and if any hole goes to the bank, **Export** says why not. With one
  file per cutter, the bank has its own file, the first.

**V-carve.** On closed outlines, Cut also offers **V-carve**: the V bit runs along the middle of the shape (its medial axis)
and goes down at each point as far as fits between the walls: the depth is the distance to the nearest wall divided by
tan(θ/2), where θ is the bit's angle (at 90°, the distance itself; at 60°, 1.73 times more). The walls come out sloped, right
on the outline, and sharp corners stay sharp: lettering, ornaments, the outline of a logo.
- The operation's outlines are read together, even-odd: an "O" is the ring between its two outlines, not two shapes. So are the
  V-carve operations of the same shape with the same values (the cutter, the depth, the step, the flat bottom): a text set to
  V-carve operation by operation is carved with its holes. With different values, each operation is a separate region.
- **Depth** is the maximum. Where the shape is wider than the bit at that depth, the bit runs at it along the middle and along
  an outline parallel to the wall, and a **flat floor** remains between them.
- **Flat floor with a straight bit**: the box on the V-carve's card (the **Flat bottom** group), with the straight bit (its own number, a different T from
  the V bit; the V bit's T + 1 and Ø3.175 by default) and its stepover (at most half the diameter, 40 % by default). The
  straight bit clears the floor first, level by level, without touching the walls; then the V bit cuts the walls and the
  corners the straight bit cannot reach (the floor's sharp corners and channels narrower than it), with close rings: a ridge
  of at most 0.05 mm stays there. The program has a bit change between them. Without the box, the floor is left uncut and the
  export says so, as a warning; a shape with no flat floor does not mount the straight bit at all. Under the straight bit,
  **Add a rest bit** adds more straight bits after it, each smaller, that clear the floor only where the one before could not
  reach (as in a pocket); the V bit comes after all of them, only where the smallest one could not reach.
- **Step**: on each pass, the bit goes at most one step deeper than the pass before.
- The operation's bit must be a **V** bit (see [Exporting G-code](#export)), and its cone, ((diameter − tip) / 2) / tan(θ/2), must
  reach the depth asked for; otherwise the export is refused, with the reason. A V-carve has no tabs, ramp, leads, corner
  relief or split, and an open path is refused.

**A V bit with a flat tip (an engraving bit).** For a V bit, next to the angle, **Tip** is the diameter of the flat at its
point, in mm: 0 = a sharp tip (the default), otherwise below the bit diameter. The simulation and the export take it into
account: on the line, the bottom of the groove is as wide as the tip; in a V-carve, the bit goes down only where the shape is
wider than the tip, and sharp corners stay rounded by half the tip (a region narrower than the tip everywhere is refused, with
the reason). Two bits with the same T, the same angle and a different tip are two bits: the export asks for different numbers.

**Engraving on the line.** On the line, the bit can also be a V bit: its centre runs exactly on the vector, at the operation's depth,
and the groove comes out tip + 2 · depth · tan(θ/2) wide (with V90 at 1 mm: 2 mm), with sloped walls. The bit's cone must reach
the depth, as in a V-carve. **On a side** (outside, inside, left, right), **in a pocket** or **for drilling** (except a drill
bit of at least 100°, see [Drilling](#export)), a V bit is refused, with the reason: there the job would offset it like a flat bit, and the wall would not come out where it is drawn
(chamfering along an outline comes later).

**Smart engraving** is a V-carve with a flat bottom and an engraving bit: the straight bit clears the inside of the letters,
then the V bit with a flat tip (usually 15° per flank, that is 30° as the V angle) cuts the sloped walls and rises into the
corners to sharpen them. For example, a 20 mm square at 2 mm, with a Ø2 straight bit and a 30° engraving bit with a 0.25 mm
tip: the walls come out at 15°, and the corners at the surface have a 0.13 mm radius (with Ø2 alone it would be 1 mm). Several
straight bits can clear the bottom, from the largest to the smallest (rest bits).

Each operation has its own cutter (see [Exporting G-code](#export)). With no values written on the cutter (spindle speed,
feed and plunge), the spindle runs at 18000 rpm (with a 3 s wait), the feed is 1000 mm/min and the plunge 300 mm/min; the
safe Z is 5 mm until you change it in **Machine and file**. Insides are cut first.

## The V inlay
%% capitol: incrustatie

A **V inlay** sets a plug of one wood into a pocket carved in another: the pocket is a V-carve of the drawing, and the plug is
the same drawing, mirrored, V-carved on its own blank so that it goes into the pocket and stops before the bottom. Choose it as
a role: **V inlay**, in the **Cutting** section of the properties panel or in the Cut list of the **Export G-code** window.
The operation's bit is a sharp V bit (no flat tip), and the flat floor with the straight bit is on: it clears the bottom of the
pocket and the wood around the plug.

**Without a straight bit**, untick **Flat floor with a straight bit** on the inlay's card: the V bit then does it all. It clears
the pocket floor with dense rings, glue gap · tan(θ/2) apart (a crest of at most half the gap, so at least half of it stays
under the plug for glue), and the lowered face of the plug or the band floor with rings saw gap · tan(θ/2) apart (a crest of
at most half of it, between the boards). It is slower than with a straight bit: the warning says how many rings it cuts;
above 400 in one region, the export is refused, with the advice. With the band, cutting the plug out of the board then needs
**Another bit for the cut-out** (a straight bit); without one, untick the cut-out.

The inlay's values, under Depth and Step down in the panel and on its card in the export window:

- **Glue gap** (g; default 0.5 mm, at least 0.1): what stays under the plug. The plug is carved from the pocket depth minus
  the gap (S = D − g), so it stops on the walls, with g above the bottom.
- **Saw gap** (H; default 2 mm): what stays between the two boards after gluing, so you can saw off or plane away the back
  of the plug blank. In the export window, **Same space for glue and saw** keeps a single value for both.
- **Plug margin** (default 5 mm): how much wood stays around the drawing on the plug blank (with the band, beyond the band
  and its groove).

**Wood around the plug**, chosen in the panel's **Cutting** section (for all the selected shapes) or on the inlay's card
in the export window; the band values are chosen in the window:

- **whole face lowered** (default): the straight bit lowers the whole face of the plug blank, past its edges, so the blank is
  held without edge clamps (with double-sided tape, for example), and its back is cut off after gluing;
- **narrow band**: only a band around the plug, cut with the V bit and the flat floor, and the blank edges stay whole, for
  clamps. Its values, each your choice:
  - **Band width**: empty, the narrowest, worked out by the app and shown next to the field: 2 · H · tan(θ/2) (the plug and
    band walls) plus the flat-floor bit (or, with the cut-out, the wider of it and the cut-out bit) plus 2 · 0.5 mm to spare.
    You can widen it; narrower, the window refuses it.
  - **Cut the plug out of the board, with tabs** (on by default): last, the cut-out bit cuts the plug through the whole board,
    on the band floor, H · tan(θ/2) + 0.5 mm from the drawing, leaving the tabs. Unticked, only the band stays, and you saw the
    plug out yourself, on its floor.
  - **Plug board thickness**: empty, depth − glue gap + saw gap + 1 mm (S + H + 1). The cut goes through the whole board, so
    the thickness must be exact; at least the band floor plus the tab thickness.
  - **Tabs per loop**, **Tab width**, **Tab thickness** (default 4, 4 mm and 1 mm): like hold-down tabs; the thickness is
    measured from the bottom of the board, so once seated the tabs sit above the board and are planed off with the rest.
  - **Another bit for the cut-out**: by default, the flat-floor straight bit; ticked, the number and diameter of another one (a
    new number, like any bit).

**On paper**, the panel shows, for the chosen shapes with the same values: how far the plug goes into the pocket (S), over
how much the walls touch from the outline (S · tan(θ/2)), the gap under the plug, the space between the boards, how much of
the bit's cone the pocket and the plug use, and the smallest thickness of the plug blank (S + H + 1 mm). For example, with a
V60 Ø6, depth 3, glue gap 0.5 and saw gap 2: the plug goes in 2.5 mm, the walls touch over 1.44 mm, the plug is carved down
to 4.5 mm of the 5.20 mm cone, and the blank is at least 5.5 mm thick. With the band (as soon as you choose it, before the first export too), it also shows its width (and the
narrowest), the blank in plan (the drawing's box plus the band, the groove at the face and the margin, on each side) and the
cut-out: the board and the tabs, or where you cut by hand. In the example, with a Ø6 flat floor, the band is at least 9.31 mm,
and the blank is the drawing's box plus 15.75 mm on each side.

**The export.** On **Export**, besides the sheet's program (with the pocket), one file per plug is downloaded: the name of the
sheet's program with “-dop-1”, “-dop-2”… (on short names, DOP1…). The window shows each one's blank: width × height (the
drawing's box, plus the margin on each side) and the smallest thickness. The plug is the drawing mirrored left to right; XY0
is at the corner chosen for the sheet, on the plug blank, and Z0 on its face. The program first lowers the blank face with
the straight bit, down to S + H (the wood around the plug), then the V bit cuts the plug walls from S down; the bit change is
the one chosen in the window, as for the sheet. With the band, the straight bit clears only the band floor, and with the
cut-out, last, the cut-out bit cuts the plug through the board; the window then shows the board “exactly” as thick as chosen.

**Gluing.** Turn the plug face down over the pocket (the mirroring brings it back to the drawing) and press it in with glue:
it stops on the walls, with the gap under it and the space between the boards. Then saw or plane its back down to the face
of the board. With the cut-out, first cut the tabs and clean them flush with the walls, so the plug goes in whole.

**Refusals**, with the reason, on export: a flat bit or one with a flat tip; a glue gap under 0.1 mm (the ridges in the
pocket's corners would hold the plug) or at least the depth; a plug carved (depth − gap + saw gap) deeper than the bit's cone;
more than 400 rings with the V-bit-only floor. With the band: narrower than the narrowest; with
the cut-out, a board thinner than the band floor plus the tabs, a V cut-out bit, or one with another bit's number and another
diameter, or, without a straight bit, no cut-out bit. The plug in the 3D view comes in a later slice; straight walls have their own chapter ([The straight-walled
inlay](#incrustatie-drept)).

## The straight-walled inlay
%% capitol: incrustatie-drept

A **straight-walled inlay** sets a plug with vertical walls into a pocket cut in another board: the pocket is a pocket of the
drawing, and the plug is the same outline, cut with the flat bit on its own blank, smaller by a side gap all around. Choose it
as a role: **straight-walled inlay**, in the **Cutting** section of the properties panel or in the Cut list of the **Export
G-code** window. The operation's bit is flat; the pocket keeps its rest bits, strategy and ramping.

**The app matches the corners.** The bit is round: in the pocket, the tips of the drawing come out rounded with its radius (R),
and on the plug, which the bit goes around from outside, the inside corners get rounded (with the plug bit radius, r). So the
app also rounds the pocket's inside corners, with r minus the gap, and the plug is the pocket's cut outline shrunk by the gap:
paired arcs are concentric, and the gap is the same all along the outline, corners included. How far the sharpest tip moves
back from the drawing appears as a warning after export. A part of the drawing narrower than the bit does not fit in the
pocket: the export refuses it.

The inlay's values, in the panel (under Depth and Step down) and on its card in the export window:

- **Side gap** (c; default 0.1 mm): what stays between the plug walls and the pocket walls, on each side. The pocket keeps the
  drawing size, the plug shrinks by c. It must be under the radius of the pocket's smallest bit.
- **Recess** (in the export window only): a **pocket**, with a floor, at the operation's depth; or a **hole through the sheet**: the
  recess goes through the board, as a pocket the whole thickness deep, and the depth is the sheet thickness (plus the
  overtravel), kept up to date with the sheet (the card and the panel show “through the sheet”). A hole has no floor: a cut-out
  plug sits flush with the bottom face (press it onto a flat surface while gluing; the part above, H, is planed off), and a
  raised plug rests with its face on the board, as tall as the board.
- **Step** (in the export window only): **none**; **inward**: the recess gets a shoulder, with the upper level as big as the
  drawing, down to the **Shoulder depth** (d; by default half the recess depth, for a hole half the sheet thickness), and
  below it an opening narrower by the **Shoulder width** (s; default 3 mm) on each side, down to the floor (or through the
  sheet); or **outward**: the drawing is the opening, and the upper level is wider by s on each side (like a window rebate).
  Both levels get their corners matched like the plain recess, with the same side gap. The plug gets a **flange** on the
  upper level and a **stem** in the opening, and is always cut mirrored, stem up; then you flip it into the recess. Without a
  step, the shoulder fields are hidden (the values stay on the card).
- **Plug** (in the export window only): **raised on a blank**: the plug stands on its own blank (drawing mirrored, face
  lowered around it); you flip it into the pocket and cut off the back; or **cut out of a board**: the plug is cut through its
  whole board, with tabs (drawing not mirrored), and goes into the pocket without flipping.
- **Rests on** (raised plug; with a step, the cut-out one too): **the pocket floor**: the plug is as tall as the depth plus
  the **saw gap** (H; default 2 mm), which stays between the boards; or **the board face**: the lowered face of the blank sits
  on the board, and the plug is as tall as the depth minus the **glue gap** (g; default 0.5 mm, at least 0.1 and under the
  depth). With a step: **the shoulder** (default): the flange rests on the shoulder, and the **gap under the stem** (g) stays
  below it: the stem is D − d − g, the flange d + H; or **the pocket floor**: the stem rests on the floor, and the **gap above
  the shoulder** (g) stays above it: the stem is D − d + g, the flange d − g + H. In a stepped hole, the plug rests on the
  shoulder, with the stem flush with the bottom face (T − d), without a gap. “The board face” is for a plug without a step
  only.
- **Above the board** (cut-out plug; also H): the plug board is as thick as the depth plus H, and the part above the board is
  planed off after gluing.
- **Plug margin** (default 5 mm): how much wood stays around the drawing on the plug blank; for a cut-out plug, at least its
  smallest bit diameter (stepped, the first bit plus 0.5 mm). When you choose the cut-out plug, the window raises a margin that is
  too small to the smallest good one (with Ø6, 6 mm); one written too small afterwards shows in the Plug group, before Export. In
  the properties panel, under **Plug margin**, a margin too small for the cut-out plug's bits is shown with the same rule.
- **Tabs per loop**, **Tab width**, **Tab thickness** (in the export window only, for a cut-out plug; default 4, 4 mm and
  1 mm): like hold-down tabs; the thickness is measured from the bottom face of the plug board. A small loop (the dot of an
  “i”) gets fewer, with a warning. The defaults are not written into the project until you change them.
- **Another bit for the plug** (in the export window only): by default the plug is cut with the pocket bits; ticked, with a bit
  of its own (T, Ø, stepover) and its rest bits. A smaller bit sharpens the inside corners: the pocket rounds them with its
  radius minus the gap. The same T means the same bit in the plug file too.

**On paper**, the panel shows, for the chosen shapes with the same values: the pocket corners (tips R, inside corners r − c) and
the plug corners (tips R − c, inside corners r), the gap along the outline, the plug height and the blank thickness (the
smallest for a raised plug, the height plus 1 mm; exact for a cut-out one) and, for a cut-out plug, its tabs. For example, with a Ø6 bit, depth 6, gap 0.1 and a
raised plug resting on the floor: pocket tips R3, inside corners R2.9; plug R2.9 and R3; the plug is 8 mm tall, and the blank
at least 9 mm. With a step, the panel also shows the shoulder (which way, d, s) and the stepped plug (stem and flange): the
40 × 30 rectangle with a Ø6 bit, depth 8, an inward shoulder at 3 mm, 5 mm wide, resting on the shoulder, g 0.5 and H 2, has a
30 × 20 opening, a 4.5 mm stem and a 5 mm flange; the plug is 9.5 mm tall, on a blank at least 10.5 mm thick.

**Export.** As with the V inlay, a file for each plug is downloaded too (“-dop-1”…), with its blank: XY0 at the chosen corner,
Z0 on its face. For a raised plug, the face is lowered around it with the plug bits, past the edges of the blank: hold it
without clamps on the edges, for example with double-sided tape. For a cut-out plug, the outline is cut as an outside profile,
through the board, with the chosen tabs (by default 4 per loop, 4 mm wide and 1 mm thick), and the drawing's holes as insides;
cut the tabs and clean them flush with the walls before gluing. With a step, the recess is cut in two levels: first the upper
level, down to the shoulder, then the opening, from below the shoulder to the floor. The stepped plug is always mirrored, stem
up: around the stem, the bit goes down to the flange; then, for a raised plug, the face is lowered around the flange, and for
a cut-out one the flange is cut through the board, with tabs. Outward, the blank is the drawing's box widened by s, plus the
margin.

**Refusals**, with the reason, on export: the inlay on anything but a pocket; a V bit for the plug; a side gap at least the
radius of the pocket's smallest bit; on the face, a glue gap under 0.1 mm or at least the depth; a part of the drawing narrower
than the bit; a cut-out plug margin smaller than its bit; tabs at least as thick as the plug board; a loop with no room for a
single tab (the width plus the bit); for a hole, a raised plug resting on the floor (there is none). The cut-out plug margin is already judged in the window, before the click. With a step: the plug on
the face, or on the floor in a hole; the shoulder at the floor or lower (in a hole, at the bottom face); a shoulder no wider
than the side gap; a gap g under 0.1 mm, on the shoulder at least D − d, on the floor at least d; an opening that vanishes
under the shoulder (a part narrower than the bit, with its element); for a cut-out plug, a margin smaller than its first bit
plus 0.5 mm, or a flange no thicker than the tabs. Without a step, resting on the shoulder.

## The toolpath on the canvas
%% capitol: traseu
%% acopera: vedere.traseu, editare.traseu, trasee.animeaza

**Show toolpath** (`T`, or the button in the top bar's extension, next to “Check vectors” and 3D; in Atelier and on a phone, in the bottom bar; in Classic, in the status bar) computes the document's program and draws the cutter's path on the
canvas: cuts in green, rapid moves in grey. Next to it the **job time** appears, estimated for the machine's settings (GRBL
1.1h's factory settings, or the `$$` settings pasted in the export window).

While it is shown, the toolpath updates by itself after every change (the drawing, the cutting role, the depth, an undo): the
old toolpath dims under “computing”, then the new one appears. `T`, on a shown toolpath, hides it. If the program cannot be
computed, the note at the bottom says why. The toolpath needs WebGL2 in the browser.

With the toolpath shown, a **click on the toolpath** selects the part it belongs to (an outline near the click wins, as
usual), and the **toolpath bar** appears under the selection bar: **Move** (the Transform tool, with its handles), **Rotate
90°** (about the anchor), horizontal and vertical mirroring, **Copy…** (the copy panel: grid, circle or along a curve) and
**Join with its tool**. Each changes the part, and the toolpath is recalculated exactly, with all the rules (tabs, lead-ins,
relief cuts). **Mirroring keeps the cutting direction**: climb stays climb, so the mirrored toolpath is not the literal mirror
image of the old one (the order around the loop and the lead-ins are placed again). **Join with its tool** moves the part's
toolpaths, in the [cut order](#export), right after the others cut with the same tool, with no tool change between them; the
order becomes “Mine”. An operation only moves among those of its kind (inside cuts, on-line, outside cuts), so an outside cut
never goes before a hole inside it; in the automatic order, toolpaths with the same tool are already together. What was joined, or why not, shows at
the bottom middle of the canvas (a join, with **Undo** next to it). Copies that
touch and copies that leave the sheet are reported as before: the toolpath note at the bottom and the off-sheet warning.

The computing (the toolpath, the time, the export, the 3D view) runs apart from the drawing: on a large project, the canvas
does not stop while it computes. If you change the drawing before the toolpath is ready, its computing stops and starts
again, on the drawing as it is now.

**Animate**, next to the job time, opens the toolpath animation: the bit moves along the toolpath in machine time (the same
estimate as the job time), and the path covered is coloured on the canvas. In the panel: **Play** / **Pause**, **Previous
step** and **Next step** (one program move at a time), **Speed** (1× is real time; by default the whole animation lasts about
a minute) and the slider (`Home` to the start, `End` to the end). Below: the time out of the total, the step, what the bit is
doing (rapid move, cutting with its feed, arc, dwell, tool change) and its operation, the X Y Z position and the mounted bit.
The bit's circle is its diameter, filled while it is in the material. `Esc` or **×** closes the animation; if you change the
drawing, it closes by itself.

## Exporting G-code
%% capitol: export
%% acopera: export.gcode, export.program, export.vectori, export.ordine, masina.deschide-program

**Export** (in the top bar; in the palette, **Export G-code / DXF / SVG / PDF / EPS / laser**) opens the export window, for the
active sheet (with several [sheets](#foile), the window's title says which). At the top, next to the title, you choose what
you export: **G-code**, for the machine, or the sheet's vectors, as **DXF**, **SVG**, **PDF** or **EPS**, or for the **Laser**
([vector export](#vectori)). The window opens on what you chose last; **Export G-code** from the palette, “Send to machine” and “Edit
in Export G-code” open it on G-code. From the palette, **Export vectors** opens it on vectors (on DXF), **Cut order** on G-code, with the list in cutting order, and **Open the program in Machine** takes the last
export to the Machine window, without starting it. “Export” works with shapes on the sheet (on the active sheet or, for **All
sheets**, on another); the vectors are the active sheet's, so on an active sheet with no shapes the window says so and writes no
empty file. A G-code program also needs an operation and a
plan that includes it: without them, with G-code chosen, the window says why, and vectors still work; when the reason is the plan,
**Subscription…** opens the subscription panel. With G-code, the window
has three parts:
- the **list**, on the left: **Sheet and origin**, **Machine and file**, then the [operations](#operatii), in the order they
  are cut. An operation's row shows on its first line the piece's name, if you gave it one (an imported piece takes its name
  from the file), otherwise its shape and size; below, smaller, its place on the sheet; then what it cuts, the bit and the
  depth. The operation's card has the full name, with the place, as its title. After the export, also the **Result**, with the estimated time and how
  many warnings it has (a coloured dot, if any). Its card holds, in order: **Check before cutting** (the warnings, with element
  names as in the list and, for those about an operation, **Take me to …**; only when
  there are some), **Files** (with **Open in Machine**, **Print the job sheet** and **the start of each file**: its first
  lines, as the controller reads them, up to the first cutting move, exactly as in the downloaded file, at most 40; one row
  per file, the first one open), **Job summary** and **Simulation**. **Print the job sheet** opens the browser's print
  dialog (from there, on paper or as a PDF) with a page to keep by the machine: the sheet (size, material) and its drawing,
  XY0, Z0, the safe Z, the post and the units, the file to load with the start of its fingerprint (12 characters, to compare
  with the one in the machine), the bits in mounting order and the operations in cutting order, each with its bit, cut depth
  and time, from the job summary. With **All sheets**, there is one page for each sheet (identical sheets once, named in the
  title), each with its sheet and drawing, its bits, operations and time, and its files from the archive, each with its own
  fingerprint; each sheet starts on a new page, and you pick only some in the print dialog. With an inlay, each plug gets a
  page after the sheet’s: its stock, Z0 on its face (whatever the sheet’s Z0), its files with their fingerprints, and its
  program’s bits and time. Nothing changes on screen; after
  printing, the button stays, for another sheet. A click brings the chosen card
  to the top; as you scroll, the list marks the card you have reached. From the keyboard, Enter on a row moves the focus to
  the card's title, and Tab then goes through its fields; a screen reader reads, at each field, its group's explanation, in
  full, and its errors. On a narrow screen, the list sits at the top, on a row
  that scrolls, with the cutting order at the end; with **Big buttons** (see [Appearance](#aspect)), the window's fields and
  checkboxes get the large target too;
- the **cards**, on the right, one under the other. Each has its fields grouped by question (Cut type, Bit, How deep, Cut
  direction, Ramp, Lead-ins, Corners, Tabs; on a pocket, Clearing, Descent, Rest machining; on a V-carve, Flat bottom;
  on an inlay, its own). On the left of each group, its explanation; when you hover over a field or go into it, the field's
  explanation. A long explanation shows up to the end of its first sentence, with “…”: **More**, under it, shows all of the
  group's explanations in full (and those of the fields you move over next), and **Less** folds them again; the same goes for
  the automatic order note and the plug notes. Above the explanation, for the XY0 origin, Z0 and overtravel, the bit, depth, direction, ramp, lead-ins and
  tabs, the question's drawing, made from your values: the sheet with the chosen corner (a click on another corner in the
  drawing chooses it), the section of the sheet on the table with Z0 and the cuts that go into the table, the bit profile, the
  section of the cut with its passes, the bit path around the part or the hole (in climb, what stays is to the right of the
  path), the ramp from the side, the lead-ins from above, the tabs where the chosen rule puts them and their section. On a
  pocket: the passes seen from above, with the bit's swath, at the stepover (the first one a bit radius from the wall, and two
  neighbours overlap by what is written below; on parallel lines, turned to their angle), the descent from the side, on one
  pass (the ramp, the zigzag with its ramps, the helix with its turns; a wrong value is not drawn) and the corner where the
  bit leaves its radius, and the smallest rest bit, its own. On a drilling: the peck cycle step by step (how far it goes
  down, the 1 mm lift, leaving the hole every so many steps). On a V-carve: the section with the walls cut by the V bit down to
  the maximum depth and, between them, the straight bit's flat bottom (from what width it starts), the V rings of an inlay
  without it, or the wood that stays without a flat bottom. On a V inlay: the pocket and the turned plug, with how far the plug
  goes in, the gap under it, the space between the boards, where the walls touch and the plug's margin; with the narrow band, its
  group shows the plug blank in section, with the band, the cut-out through the board (how far from the design) and the bridge.
  For a straight-walled inlay: the pocket, with a floor or through the board, with the side gap (enlarged in the drawing); the
  step, towards the inside (the design stays on the face) or the outside (the design drops to the shoulder); the plug seated on
  the chosen support (floor, face, shoulder), with the gap under it, how tall it comes out (with the stem and the flange, on a
  step) and how thick the blank or the board must be. The values sit on dimension lines, and the one of the field you
  are on is coloured. How many ramps the zigzag makes on a pass is counted on the equal pass, as in the program. Under the
  step down, how many passes come out and
  how much each removes: the passes are equal (10 mm with a step of 4 gives 3 passes of 3.33 mm), in the drawing too. The cut
  and the choices with few options (the corners, the tab places, the direction on line, the pocket's path and descent, the
  wood around the plug, the straight-wall inlay's pocket, step, plug and support, the units, the bit change, the sheets) are cards with a picture of each option; drilling sits among the cuts on a row without circles too, disabled, with
  “circles only”, and in the list, under the operation's name, is the picture of its cut. On the cards: click anywhere on a card, or use the arrow keys once you are in the group; the chosen
  one has a coloured border, and one that cannot be chosen now says why (for example “not on line”). The sheet separation has
  its picture too, next to the box. What does not apply to the operation is not shown: on a pocket, a drilling or a
  V-carve, the profile's ramp, lead-ins, corners and tabs are missing, and a note under Cut says why;
- the **bottom**, always in view: **Export**, **Close**, **Sheets report…**, the confirmations and, while a value is wrong,
  the reason, with **Take me to …**, which brings its card, with the mistake in view, and goes into the field to fix. The wrong value is also told in the
  field's group, and its card has a red dot in the list. The window closes with **Close**, with Esc or with a click outside
  it; the operation values changed in it go into the project only on **Export**.

On the sheet and machine cards you choose:
- the **XY0 origin**: where X/Y zero is on the machine, in a corner of the sheet (bottom left, bottom right, top right, top
  left) or at the **sheet centre**. You choose it from the list or by clicking its point in the drawing. With the centre,
  the program has negative coordinates in the left and bottom halves; on the machine, set X/Y zero in the middle of the
  sheet (where the diagonals cross, or half way along each measured side). The program says in its header where the origin
  is, and the Machine panel shows it next to zero;
- **Z0**: the top of the material or the bottom of the material (the spoilboard);
- the **Overtravel** (mm, from 0 to 2, 0 by default): how far through cuts go below the bottom of the board, into the
  spoilboard, so that a board a little thicker than the one written leaves no skin. The inlay [hole](#incrustatie-drept)
  and the plug cut-outs go that much deeper by themselves. With an overtravel above 0, the box **also cuts as deep as the sheet**
  appears (ticked by default; at 0 it is hidden, since it would change nothing): with it, a profile, a pocket or a drilling written as deep as the sheet goes that much deeper too, as if you had written the thickness
  plus the overtravel (in the project, the depth stays as written); V-carves and inlays do not change. The depth drawing and the
  note next to the step then show the depth and the passes that are cut (for example, 18 mm with a 6 step and 0.3 overtravel:
  4 passes of 4.58 mm, down to 18.3 mm). Unticked, the cuts stay as written. Either way, a depth you write may exceed the sheet thickness by at most the overtravel (for example 18.3 in an
  18 mm sheet, with 0.5 overtravel). Tabs keep their thickness, measured from the bottom of the board. The overtravel and the
  box are kept by **My machine** (below) and do not go into the project; the toolpath and the 3D view leave them out;
- the **Post**: the machine's controller. The GRBL family (GRBL 1.1, grblHAL, FluidNC) talks to this app's sender;
  **NcStudio, RichAuto, Syntec, Mach3** and **Mach4** get a file that you run from their own controller (it doesn't reach the
  machine panel). A post written only from the controller's documentation, not yet tested on a machine, carries a note: watch
  the first program run in the air;
- the **Units**: mm (the default) or inch (with 5 decimals and the feed in inch/min); the header stays in mm. RichAuto reads mm
  only;
- the **File name**, without the extension: by default the sheet's, if you gave it one in its properties (without
  diacritics, with hyphens: “Ușă Țarc 2” gives `usa-tarc-2`), otherwise `cncvs2-` and the origin (the corner, for example `stanga-jos`, or `centru`). You can change it
  before **Export**; under the field it says what is downloaded, and the per-bit files, the plug files and the sheets archive
  put it in front too. It cannot be empty, longer than 80 characters, contain `< > : " / \ | ? *`, start or end with a space
  or a dot, or be a name reserved by Windows (CON, PRN, AUX, NUL, COM1…, LPT1…). On RichAuto, which reads only short names
  from the stick, the name is the controller's (`CNCVS2.NC`) and the field is off. The result says the name of the file
  downloaded;
- the **Tool change**, only when the operations have different bits: **stop in this app's sender** (the default for the GRBL family:
  the job stops at `T… M6`, you take the bit out, put in the next one, probe Z and **Continue**), **M6 at the controller**
  (grblHAL, FluidNC, with the change set up there; the default for Syntec, Mach3 and Mach4), **M0, with the bit in a comment**
  or **one file per bit** (all of them are downloaded; the default for NcStudio and RichAuto, which have no M06);
- **Safe Z and parking**: **Safe Z** (mm, from 1 to 100, default 5) is the height at which the bit travels above the sheet
  between cuts, measured from its top. The bit goes down from it into every cut, at the plunge rate: a higher safe Z clears the
  clamps, but every descent takes longer. With Z0 at the bottom, the program writes it above the sheet thickness. **At the end**
  you choose where the machine goes after the last cut: **Stays up** (the default: above the last cut, as before), **At XY0** or
  **At a point**, with X and Y from XY0, as the machine shows them (they can be outside the sheet, negative to the left or down;
  at most 10,000 mm on each axis). The bit first rises to the safe Z, the spindle stops (`M5`), then the machine moves, still at
  the safe Z, to the chosen point; in every file (per bit, for the plugs, for the sheets). Like overtravel, they are kept by
  **My machine** and are not saved in the project. With the defaults, the program is the same as before. Try a new safe Z or a
  new parking point in the air first.

**My machine.** What belongs to the machine and to the way you work at it is kept in the browser, for all projects: the post,
the units, the tool change, the XY0 origin, Z0, the safe Z and parking, the overtravel with its box and the pasted `$$`
settings. The window opens with your last choices, even after you close the app; a note in “Machine and file” says so, and
you also find them in [Settings › My machine](#setari). Only a good value is kept: while a field is
wrong (an empty safe Z, a 3 mm overtravel), its last good value stays. Nothing goes into the project. Without an account, the
values stay only in this browser: on another computer or in another browser, the window opens with the defaults. With the
**account open**, they are also kept in the account: on another computer, with the same account, they come by themselves, a few
seconds after you sign in, and the note in the window says “in this browser and in your account” while the account’s plan
writes them to the account (see [Settings › My machine](#setari)). With the window open, a value changed meanwhile in Settings,
in another tab or coming from the account shows in it right away, and the result of an earlier export goes away (it was for the
old values). For the same values, the program has
the same bytes; still check the origin, Z0 and the post before every export, since they no longer start at the bottom-left
corner and GRBL 1.1.

The workshop posts write what the controller's documentation asks for. The settings the file depends on appear in the window
and in the program's header: check them on the controller before you start.
- **NcStudio**: comments start with an apostrophe, the `G4 P` dwell is in milliseconds, no `G94`. Settings: **N4063 = 1**
  (arcs with I/J from the start point), **N4034 = 0** and **N4035 = 0** (the feed and speed from the file);
- **RichAuto**: no comments, no units word and no WCS (it works in the controller's active system), no `G4` (the controller
  waits after the spindle starts), helices as segments, short names for the FAT stick (`CNCVS2.NC`, `CV2T3.NC`). A confirmed
  run past the sheet can't be written into the program, so the export refuses it. Settings: **F Read = Read**, **AbsCntr =
  Off** and a spindle start delay of at least 3 s;
- **Syntec**: the program starts with `%` and `O0001`, the units are `G71` (mm) or `G70` (inch), the dwell is in
  milliseconds. At the start and at each change, `T… M6`, then `G43 H…`: the bit's length from the tool table (0, if you set Z
  for each bit);
- **Mach3**: `G91.1` (arcs with I/J from the start point), `T…` on the line before `M6`, the dwell in seconds. Profile
  settings: **G04 Dwell param in Milliseconds** unticked and **Tool Change = Stop Spindle. Wait for Cycle Start**;
- **Mach4**: like Mach3, with `%` after `M30`; the `G4 P3.000` dwell means 3 s in both editions of the Mach4 manual.

On these five posts, a rapid move that changes both XY and Z is written as two lines (going up first, going down last):
there, `G0` may move each axis at its own speed.

Each operation has its own **bit** (the card's **Bit** group): the tool number (T), the diameter (mm) and the shape: **flat** or **V**, with the included angle
of the tip (from 1° to 179°, 60° by default; for a V bit, the diameter is that of the cutting part). Operations with different bits
are cut with a change between them: in the automatic order, in each class (insides, then on the line, then outsides), the bit
already mounted first, so there are as few changes as possible. The same number with two diameters or two shapes is refused:
each bit needs its own number. Next to the error, **Make it T{n}** gives the bit another number: that of the same bit, if it is
already on another T, otherwise the lowest free one. Only the bits on the clashing number are red.

**The ball nose and the bull nose on the line.** On a cut **on the line** (a groove), the shape can also be **ball nose** or
**bull nose**; for a bull nose, **Corner radius (mm)** is the radius of the rounded corner, above 0 and below half the diameter
(with the radius at half the diameter, the bit is a ball nose). The centre of the bit runs on the line, as with a flat bit, and
the groove comes out with a round bottom (ball nose) or a flat one with rounded corners (bull nose). When drilling and in
V-carving, the ball nose and the bull nose are not cut yet: pick "on the line" or another bit. The sheet report names the bit
("ball nose", "bull nose r1.5"), so the right one gets mounted at the machine.

**The ball nose and the bull nose in a pocket.** On a **pocket** too, the shape can be **ball nose** or **bull nose**. The rings
are those of a flat bit of the same diameter (the centre at half the diameter from the wall), so the walls stay on the drawing,
and the bit's rounded corner is left at the floor. The floor does not come out flat: a scallop is left between the rings, given
under **Side step**, as "Scallop on the floor: 0.25 mm between the rings, at most 1.2 mm". At the ring corners and in the middle
of the pocket the scallop is larger, up to the second value. A smaller side step makes the scallop smaller. With a rest cutter or
a straight-walled inlay, the export stops: rest cutters and the plug need a flat bit.

**The profile bit on the line.** A roundover, an ogee, a Roman ogee or a raised panel bit from **My bits** is picked on a cut
**on the line**, from the **From my bits** list: the shape becomes **profile (from “My bits”)**, and the bit drawing shows its
silhouette. The silhouette and the diameter belong to the bit in your library: the diameter cannot be changed by hand, and
picking another shape removes the profile. The centre of the bit runs on the line, as with a flat bit, and the groove comes out
with the silhouette's section, mirrored: at the depth you wrote, as far as the silhouette reaches below the face; deeper than
the profile's height, the walls go down straight, at the bit's diameter. In a pocket, when drilling and in V-carving, the
export stops, with the reason. The sheet report names the bit "profile".

**The ball nose and the bull nose on one side.** On a profile **on one side** (outside, inside, left, right) too, the shape can
be **ball nose** or **bull nose**, if the depth is at least the corner radius (for a ball nose, half the diameter). The path is
that of a flat bit of the same diameter, with its tabs, ramp, lead-ins and dog-bones, so nothing cuts into the part. The wall
comes out straight only down to the depth minus the corner radius: under **Depth**, the note says, for example, "The wall is
vertical from the face down to 1 mm; at the floor a 3 mm radius fillet remains". On a cut through the sheet, with the overcut
below the corner radius, the fillet stays on the bottom edge of the part, and the note says so. Shallower than the corner
radius, the export stops: the wall would not reach the drawing.

**The profiled edge.** On a profile **on one side** (outside, inside, left, right), a profile bit makes an edge: a roundover,
an ogee on the edge of the part. The centre of the bit sits as far from the drawing as the silhouette's flat bottom (for a
roundover, the radius of the pilot below the arc), so at the floor the wall falls exactly on the drawing, and higher up it steps
back along the bit's silhouette; under **Depth**, the note says how far, for example "At the floor, the wall falls on the
drawing; the top edge sets back 0.76 mm, following the cutter’s silhouette". The depth is at most the profile's height (for a
roundover, its radius): deeper, the bit's cylinder would cut a step into the part, and the export stops, with the height in
the reason. On one side, the **From my bits** list offers only the profiles tall enough for the depth you wrote. A silhouette
without a flat bottom (one that rises from the axis), tabs, dog-bones, lead-ins and the sheet split do not work on a profiled
edge yet: the export stops, with the reason.

**The edge offset.** On a profiled edge, under **Depth**, the **Offset (mm)** field moves the bit path from the edge (0 = the
edge above). **With a minus, towards the part**: the bit's flat bottom enters the part and leaves a flat shoulder at the depth,
as wide as the offset, with the roundover starting from it; for example −1 gives a 1 mm shoulder. **Without a minus, towards the
waste**: the bit cuts only the top of its silhouette, so the roundover comes out smaller. The note under the depth gives the
shoulder and how far the top edge sets back. Towards the part, the offset stays under the silhouette's flat bottom (beyond it
the bit centre would reach the drawing), and towards the waste under how far the edge sets back at the depth you wrote (beyond
it the bit would stay entirely in the waste; at the profile's full height, the bit radius minus the flat bottom): past them,
the field turns red and the export stops, with the limit in the reason. The offset
works only with a profile bit, on one side.

**The groove ends.** On a profile **on the line**, with all its paths open, the **Groove ends** group says how the bit enters
and leaves: **Square** (straight down at each end, as before), **At the start**, **At the end**, **At both** or **Spindle**
(the depth rises to 0 towards both ends, along the whole length). On a ramp, the depth grows from 0 to the groove depth over
the **Ramp length (mm)**, **Linear** (the same slope) or **Smooth** (no edge where the ramp ends); with a V, ball or profile
bit the groove narrows towards the end. The start is the end the bit begins from, so **Direction** changes it. Each pass cuts
at most the step below the one before, and the group's drawing shows the bottom and the passes. The ramps must fit on the
row's shortest path (with "At both", two ramps), and ramped ends do not work with splitting the sheet: otherwise the field
turns red and the export stops, with the reason.

**Woven crossings.** On a profile **on the line**, with open or closed paths, the **Woven crossings** box turns the paths of
the operation into a weave: where two paths cross (or a path crosses itself, like a knot), one goes over, unchanged, and the
other does not cut next to it. On each path the crossings alternate (over, under, over), in the order of the paths in the
operation. The path underneath stops at the **Gap (mm)** from the groove on top (depth 0 there) and comes back down over the
**Ramp length (mm)**, **Linear** or **Smooth**; each pass cuts at most the step below the one before. The crossings are found
exactly on the drawing; on Export, the toolpath refuses, with the reason and the place: paths that only touch, paths crossing
at less than 10°, a point where three paths cross, a crossing next to the end of a path, and two crossings too close (the
passage on top of one would fall on the ramp of the other). Crossings do not go with the lead-in ramp, with splitting the
sheet or with tabs: with tabs ticked, the “Crossings” group shows the error and Export stays off.

**Flip on the drawing…**, below the ramp shape, hides the window and shows the paths of the operation on the canvas, as a weave:
at each crossing the path underneath is broken and the one on top runs over the gap. A click on a crossing flips it (the path
underneath goes over), on every copy of the part on the sheet; a second click puts it back. Flipped crossings have a filled
circle, and the band at the top says how many there are. **Done** (or Enter) writes them to the project in one step (Ctrl+Z
removes them) and brings the window back; **Cancel** (or Escape) leaves them as they were. Next to the button, the window says
how many flipped points the operation has; a point left without a crossing (after you changed the drawing) goes on Done.

The **From my bits** list, in the Bit group, has the bits from your library (see [My bits](#freze)) that suit the operation's
cut: flat ones on a profile, a pocket or drilling, V bits on a V-carve. Once picked, the bit puts on the operation its T number
(its own, if no other bit in the window has it; otherwise that of the same bit, if there is one; otherwise the lowest free one),
the diameter, the shape, the step-down and, for a pocket, the stepover; **Export** writes it to the project with its working
values (spindle speed, feed, plunge) and its cutting length. A diameter or shape changed by hand makes it **Entered by hand**:
the project no longer records that it came from the library. You can change the T number without losing it. On a sheet with
a material, the list gives the values of the bit’s matching set (“With the values for “MDF”, the sheet’s material.”). With
**All sheets**, each row takes the set of its own sheet: on a beech sheet, the values for beech, whichever sheet is active. A
material changed after the choice does not change the bit by itself: the “changed in the library” note shows the difference,
with **Take the new values**.

A bit **Entered by hand** has, in the Bit group, right under the **From my bits** list, a collapsed row that says the spindle
speed, feed and plunge it cuts with (for example “Spindle speed, feed and plunge: the defaults (18000 rpm, 1000 and 300
mm/min)”). Expanded with a click, it has the **Spindle speed** (rpm, a whole number), **Feed** and **Plunge** (mm/min) fields. An
empty field takes the value used by any bit without its own values (18000 rpm, 1000 and 300 mm/min), shown in it without a
thousands separator, so you can type it as you see it; with all three empty, the program is the same as before. Speeds are
written without a dot or comma between thousands: “18,000” or “18.000” is a mistake on the field, with both readings in the
message (“Spindle speed: “18,000” could mean thousands or decimals. Write 18000 or 18, whichever you meant.”); “1.5” or “1,5”
stay 1.5. A value with exactly three decimals, from the project or the library (98.425 mm/min, a feed from inches), is shown
“98.4250”: untouched, it stays valid. A spindle speed below a tenth of the
machine's maximum speed (`$30` in the settings pasted under **Machine settings**), or below 1000 rpm without them, asks for
the **This spindle speed is what I want** tick next to **Export**: a bit that spins too slowly can break in the wood, but on a
controller that takes the speed as a scale (`$30=1000`) a small value is right. With one filled in, **Export** writes all three into the project, on the
operation's bit, and the program cuts with them: the spindle starts at its speed, and the cuts and descents run at its feed and
plunge. A mounted bit (one T) has a single spindle speed: two operations with the same T and different speeds are refused. A
library bit has its own values, so the fields appear only after **Entered by hand**. With values entered, the list says
“Entered by hand (as “…”)” only when a library bit also has the same values, besides the diameter and shape.

An operation's extra bits have their own **From my bits** list too, with flat bits only: the flat-bottom bit (on a V-carve and
a V inlay), each clean-up bit (only the ones smaller than the bit before), the first bit of a straight-walled plug and the bit
that cuts out the band. Once picked, the bit puts its T number (by the same rule, among all the window's bits), the diameter and
the stepover; **Export** writes it with its working values. A diameter changed by hand makes it **Entered by hand** on that bit
only.

The project keeps a copy of each bit picked from the library. If the bit then changes in **My bits**, the row says what changed
(for example “In the library, “Flat Ø6” now has the feed 1400 (here 1000).”), with **Take the new values** for that bit and, if
other bits in the window come from it too, **On all (N)**; the T number and the steps stay, and **Export** writes the new values.
A bit deleted from the library stays in the project, with the note “is no longer in the library” and **Put it back in the
library**: the bit goes back into **My bits** from the project's copy (the name, the T number, the diameter, the shape, the
working values, the cutting length and the operation's steps; it no longer knows the number of flutes, the note or the group),
and with the account open it also goes to the account. If its name was taken by another bit in the meantime, it comes back with a
free name (for example “Flat Ø12 (2)”), which the operations with the same copy take too; **Export** writes it. A profile bit
(roundover, ogee, Roman ogee, raised panel) goes back as a **Drawn** bit, with the project's silhouette: the project knows its
points, not the profile's kind and values. The points are kept to 0.0001 mm and the row keeps its silhouette, so the program does
not change; the bit put back and the project's copy are the same bit, on the same T. A bit entered by
hand that is the same as one in the library (same diameter, same shape) shows as **Entered by hand (as “…”)**, without changing
anything in the project.

The **Cutting order** sits in the list, above the operations. The operations appear in the order they are cut, with their place
on the left (the card says “N of M in cutting order”):
- **Automatic** (the default): insides first, then lines, outsides and sheet separations last; in each, grouped by bit. A side
  or a bit changed in the window redoes the order on export;
- **Mine**: cut from top to bottom. You move an operation by dragging its handle (the six dots) or with the **↑** / **↓** arrows. The
  list starts from the automatic order, and **Back to the automatic order** brings it back. The order is written in the project
  on **Export**: the window shows it when reopened, and the toolpath, the time, the animation and the 3D view follow it. A new
  operation (a drawn shape, an import, a text) comes at the end. The bit changes follow your order, so there may be more than in
  the automatic one.

The V-carves of the same piece, with the same values (the bit, the depth, the step, the direction, the flat bottom), are
carved as a single region: in the list, the operations after the first show **with N**, meaning they are carved together with
place N. Pockets are
not merged: each one is cut at its own place. If in your order the outside of a piece comes before another operation of the
same piece or of a shape inside it (a circle drawn in a rectangle), or a sheet separation before another operation, the piece
may come loose before it is done: the window names the operations, and **Export** asks for the **Cut in my order** tick. The
risk names every operation at risk (“before rows 2 and 3”). The tick belongs to the risks you have seen: any move clears it, and
so does a new risk (say, a side switched to outside after you ticked) or one more operation put at risk by the same outside (a
circle switched from outside to inside); a change that doesn't touch the risks (the depth) leaves it.

The **Export** button downloads the file and shows how many lines it has and its SHA-256 fingerprint (with it you check that
exactly this file reaches the machine). While the program is being computed, the window says “Computing the program…”,
**Export** is off, and the previous export's result is no longer shown; a value changed during the computation stops it, and
the window says “The export stopped at the change; press Export again.”: until then nothing is downloaded. If the cutter would leave the sheet, the window says by how much and where, and the
export asks you to confirm that nothing is in the way there (clamps, screws); the confirmation is written in the program's
header. After an export this app's sender sends (the GRBL family), **Open in Machine** closes the window and loads the program
in [the Machine](#masina), without starting it. With several sheets, the button names the sheet whose program it loads (“Open
in Machine: Sheet 2”), and so does **Send to machine** (“Send to machine: Sheet 2”).

**The shank, collet or spindle that would touch the wood.** A bit that has its stick-out in the project (how far it sticks
out of the collet, from [My bits](#freze)) is judged on export against the collet and spindle in [Settings › Collet and
spindle](#setari): where the shank, collet or spindle would go into the wood left, the export stops. The window lists every
touch: the operation, what would touch (the shank, the collet or the spindle), the bit T, how many millimetres too low and
where it would first touch, with “Take me to …” at its operation. Below the list, **What would be enough**: for each bit that
touches, how many millimetres further to stick it out of the collet (for the collet and the spindle) or how much longer its
cutting length should be (for the shank), rounded up to a tenth, on the wood in the project. A bit that sticks out further, a
shallower depth or a collet
measured again solves it. On a 2D cut, the **Export anyway** tick lets the export through (the program does not change, byte
for byte); on a relief or a 3D model it does not: there the wood touched is the one in the drawing. Instead, on a relief or a
model, **Go around (leave wood)** raises the finishing and roughing exactly as much as is missing, only where it would touch,
then judges the raised program again and writes it: wood is left above the model there, at most as much as the rise, and a pass
after a rise never goes down more than the step on the wood left. The program header says so (“(ocolire: 3 locuri, cel mult
6.000 mm)”), and in the Result, **Places gone around** lists each place (the operation, the bit, what touched, how much it
rises, where and over how much path), with “Take me to …”. If 2D touches remain on the same sheet, the window shows them after
going around and they go through with **Export anyway**. While the document stays the one exported, **Cut** in the 3D view
simulates the program that went around and says the wood left is shown, and the sheet report puts an **Attention** on that sheet,
with the places and the largest rise. Also on a relief or a model,
with the stick-out and the cutting length known, the cutting-length refusal (a cut deeper than the cutting length) no longer
appears: the shank is judged exactly, on the wood left, so a deep relief with sloping walls can be cut with a bit shorter than
the depth, as long as nothing touches. A bit without a stick-out is not judged.

**Parts that come loose.** On every export, the app follows the program down to the bottom face of the sheet: where the
cutter goes through the whole sheet and what wood is left on the bottom, connected to the sheet's edge. A part cut on the
outside with tabs that no connected wood reaches any more (usually because the cuts of neighbouring parts merge and its tabs
face nothing) would come loose while the cutter is still cutting next to it. The export says so among the warnings, with
the plate's values or the part's name and its place on the sheet (“near X 70, Y 119”); with **All sheets**, on each sheet.
The program is downloaded anyway: it is a warning, not a refusal. The check is on the program, so it catches any layout,
including one moved by hand.

**Tabs picked on the drawing.** In an operation's tabs, **Placement: evenly spaced / picked on the drawing**. With
**picked on the drawing**, the “Count, per loop” field is switched off (the count is how many you placed), and **Pick on the
drawing…** hides the window and puts the canvas into the operation's tab mode: its outline shows on every copy of the part on
the sheet, with the picked tabs as small dots. A click on the outline adds a tab at the nearest point on it; a click on a tab
removes it; dragged, a tab slides along the outline. Two tabs never come closer than their length divided by 0.9, centre to
centre (the band at the top says why). The places belong to the part, so every copy has them, rotated with it. **Done** (or
Enter) writes them in a single step (Ctrl+Z takes it back) and brings the window back with everything you had typed in it;
**Cancel** (or Escape) leaves the tabs as they were. On export, each picked tab lands on the nearest point of the cutter path,
and the loop starts in the middle of the longest gap between tabs (with lead-ins, the lead-in is chosen away from the tabs), so
the cutter never enters the wood on a tab. Two tabs too close on the cutter path, or one on a loop that is too short, stop
the export, with the place. An element with no picked tab is cut without tabs. With **Show toolpath**, the picked tabs show
as dots on the outline. This is how you put them towards the edge of the sheet or a wide strip, where they hold, or keep them
off a side where they would spoil the part.

**Tabs where they hold.** The third placement, **where it holds**, leaves them to the app, on every export and on every copy
(two copies of the same part have different neighbours). The app first cuts the program with these operations without tabs and
looks at the bottom of the sheet: where there is wood still joined to its edge. A place is good when the whole tab, carried a
cutter's width past the cut, lands on that wood (on an inside profile, on the part's wood: the tab holds the core to the part).
Then it puts as many as “Count, per loop” asks, as far apart as possible; with wood all around, they are exactly the evenly
spaced ones, byte for byte. If not all of them fit, it places the ones it found and says on which parts; a part with no place
at all stays among the loose ones (usually one surrounded by neighbours that are too close). It does not work on the line: the
cutter has no waste side. With **Show toolpath**, the tabs the app placed show on the cutter path as small rings. Next to the
warning about loose parts, **Put the tabs where they hold** switches their operations in the window to “where it holds”; then
export again.

**Tabs on the sides.** Three simple rules, for plaques and rectangles: **on the long sides**, **on the short sides** and **in
the middle of each side**. Sides are the straight stretches of the cutter path long enough for a tab (the tab length divided by
0.9); rounded corners, arcs and small chamfers are not sides. “Long” means the longest sides (and those at most 1 % shorter),
“short”, the shortest. The number in “Count, per loop” is shared between the rule's sides, evenly spaced on each: two tabs on
the long sides of a rectangle sit in their middles, four, at a quarter and at three quarters of the side; on a square, two tabs
sit on opposite sides. If they do not all fit, it places the ones that do, and the export says how many. **In the middle of
each side** puts one tab in the middle of every side, whatever the number (its field is switched off). On an outline with no
straight sides (a circle), the tabs stay evenly spaced. On plaques laid out in rows and columns, tabs in the middle of the sides
face the neighbours' tabs: even where neighbouring cuts merge, the plaques hold on to each other through them. With **Show
toolpath**, the tabs placed by a rule show on the cutter path as small rings.

**All sheets.** With several [sheets](#foile), the window asks **What to export: The active sheet / All sheets (N)**. If the
active sheet has nothing to cut and other sheets do, **Export** in the bar works anyway and opens the window on **All sheets**:
the window says the active sheet is empty and that the Machine gets no program (**Send to machine** doesn't send another sheet
either); on **The active sheet**, **Export** is off, with the reason. **All
sheets** makes one program per sheet, each exactly the one you would export from its sheet alone, and downloads them in a
`.zip` archive (`cncvs2-stanga-jos-foile.zip`), with the sheet in each file's name (`cncvs2-stanga-jos-foaia-2.nc`); on
RichAuto, `CNCVS2.ZIP`, with each sheet in its own folder (`F2/CNCVS2.NC`). Identical sheets (the same parts in the same
places, with the same operations, as after “Duplicate the sheet with the same parts”) come out once, with ×N in the name
(`…-foaia-1-x3.nc`: cut it three times), and a sheet with nothing to cut is left out. With **All sheets**, the list and the
cards show the operations of each sheet, under its name, and you can change them here: **Export** writes them all. A part
placed on several sheets (a linked copy, the plates from CSV) has the same operations on all of them: its card stands once, on
the first sheet it is placed on, and its row stands on each sheet, in its place, with “card on Sheet 1” (a click on it goes to
the card); the sheet's header says “With N operations of the pieces on Sheet 1, marked in the list”. The order numbers start
at 1 on each sheet, and in **Mine** a row moves only within its sheet (each sheet is a program of its own). Each sheet is cut in
exactly the order shown, with the shared parts in their place, and the sheet's risk (an outside before an operation inside it)
is worked out on it, with its shapes: a shared rectangle moved before the circle drawn in it only on Sheet 2 is a risk of Sheet
2. A part has a single order, on all its sheets: if you put two shared parts in one order on a sheet and the opposite on
another, the sheet that cannot be cut that way says “It cannot be cut in the order shown”, and **Export** asks for the tick;
the risk also gives the order it is really cut in (the sheet's rows, for example “2, 1, 3”). The app then cuts in the order that
breaks the fewest sheets, and on a tie in the order of the sheet above (the first sheet); put them in the same order. **Mine**
starts from the order all the sheets can be cut in: where the automatic order puts the shared parts differently on two sheets,
one of them shows them moved, as they are cut, with no conflict as long as you move nothing. The rows start from the order at
opening: a bit changed in the window does not regroup them. The tabs of a shared part are checked on the thickness of each of its sheets: if they don't fit
on one, the mistake names the sheet. A mistake on another sheet stops only **All sheets**. The **Mine** order of the active
sheet carries over to **All sheets** and back: what you moved on it is cut that way in the archive too, and a move on another
sheet doesn't touch it (it stays on **Automatic**, if it was). With **The active sheet**, the window shows, as before, only the
active sheet. After
the export, the window shows the sheets, the files and the time of each, then the time of all, and under the time the summary
of each sheet (the active sheet's, open); the simulation is of the active sheet. A sheet the cutter leaves (other than the active one, whose confirmation you give here)
is exported alone, with its own confirmation. **Open in Machine** (and **Send to machine**) loads the active sheet's program,
the very file from the archive, with its name there (`cncvs2-stanga-jos-foaia-2.nc`; a sheet identical to an earlier one gets
that sheet's file, `…-foaia-1-x2.nc`, with the same fingerprint as on the job sheet): the button and the Machine name the sheet. The plates the text comes
out of are, here, those of all sheets: if you chose the confirmation in **From CSV…**, **Export** waits for the tick.

The **job summary** shows the estimated time, per operation and per tool, on every post: the program is read the way its
controller reads it (on RichAuto, whose program carries no pause, the 3 s the controller waits for the spindle, from its
setting, are counted). For your machine's times, paste the controller's
answer to `$$` (from the sender's console) under “Machine settings”; the program does not change. With the GRBL factory
settings, a feed above their maximum speed is told as a note; with your own `$$` pasted, as a warning: then it is your machine.

After the download, the window **simulates** the program: the depth map of the sheet, the material removed, the deepest cut
and whether the cutter goes through the sheet. For the sheet seen in 3D, see [The 3D view](#vedere-3d).

## Sheets report and cut list
%% capitol: raport
%% acopera: export.raport

The **Sheets report and cut list** opens from the [export](#export) window, with **Sheets report…**, or from the command
palette (Ctrl+K). It shows the whole project, not only the active sheet.

For each sheet: the preview (the shapes, coloured by operation, as in [exporting vectors](#vectori)), the material, the sheet
size, how much of it the parts use (the area of their boxes against the sheet's) and the operations (the kind, the cutter,
the depth with its passes, the tabs). Then the parts: the name (for a part without one, the kind of shape), how many, the
size, the rotations and the CSV values of the [plates](#piese-legate). Identical sheets (the same parts, in the same places,
with the same operations) are listed once, with ×N, as in the export. At the end, **Totals per part** (how many in the whole
project, with the material and the sheets they are on) and **Sheets, by material** (how many sheets of each size and
material: what you buy).

**Part size:** **cut** (the default) is the box of the contour that cuts the part out of the board (the outside profile
through the whole sheet thickness), in the part's own axes: its rotation on the sheet does not change it. A part without
such a profile gets the size of its drawing, marked “(drawing)”. With **drawing**, all get the box of their whole drawing.
Z0 and the origin corner are the export's: those chosen in its window, when the report comes from there.

**With dimensions (N)** appears when a sheet of the report has [dimensions](#cote). Ticked, each sheet with dimensions shows
them on its drawing, with the colour and numbers from [Settings](#setari) › Dimensions › Export, and the drawing takes the whole row, above
the sheet's data. The numbers, arrows and gaps grow until they can be read (at least a 60th of the sheet's long side); each
dimension line stays where you put it. A dimension that goes outside the sheet widens the drawing, so it is not cut off.
Identical sheets show the first one's dimensions. The tick box starts from Settings › Dimensions › Sheets report (unticked by
default); the CSV has no dimensions (it is the cut list), and **Print** takes the drawings as you see them.

**With operation notes (N)** shows when a sheet has parts with operations or holes; N counts the notes and the hole groups.
Ticked, each sheet’s drawing writes above each part what the machine does to it (“Outside 3 mm”, “V-carve through”) and,
next to the highest circle of each group, the numbered holes (“4× Ø8 through”), as on the canvas, in the export’s dimension
colour and at the report’s number size. The tick box starts from Settings › Dimensions › Sheets report (unticked by default).

**Download CSV** writes the list to `cncvs2-lista-de-taiere.csv`, in UTF-8, with three tables one under the other: the
sheets (one row per part, with the sheet, how many times it is cut and how much of it is used), the totals per part and the
sheets by material. **CSV with `;`** (the default) has the decimal comma, so Excel in Romanian opens it directly; with
**`,`**, the decimal point, for Excel in English. **Print** opens the browser's printing (and “Save as PDF”), with the report
only, over as many pages as it needs.

## Exporting vectors
%% capitol: vectori

**Export** (in the top bar) opens the export window; there, at the top, you choose **DXF**, **SVG**, **PDF** or **EPS**
instead of G-code, and the window shows only what belongs to vectors. **Export** then writes the active sheet as a drawing
file, for other programs (ArtCAM, Inkscape, Illustrator / Corel, AutoCAD / LibreCAD) or for the laser:
- **DXF** (R2007), **SVG**, **PDF** or **EPS**;
- in mm, at 1:1 scale, from the lower left corner of the sheet (in SVG, the sheet has its size in mm);
- **circles, arcs and curves stay what they are**: a circle is a circle (CIRCLE), the lines and arcs of a shape are a
  polyline with arcs, curves are curves (SPLINE in DXF, `C` in SVG), with no approximated points. PDF and EPS have no arcs:
  there, circles and arcs come out of a few curves, at most 0.001 mm from them (the R50 circle from 7);
- **one layer per role**, from the first operation that cuts the shape: EXTERIOR, INTERIOR, PE_LINIE (on the line),
  PE_O_PARTE (a path cut on its left or right), BUZUNAR (pocket), GAURIRE (drilling) and FARA_OPERATIE (no operation), each
  with its colour; only the layers in use are written. In PDF they are PDF layers (you can show and hide them in the viewer);
  EPS has no layers, so the role stays only in the colour;
- **With the sheet outline** adds the sheet rectangle, on the FOAIE layer;
- **With dimensions (N)**, on a sheet with dimensions, adds them on a layer of their own (COTE, or the name from **Settings**
  › Dimensions › Export, with the colour from there): the dimension and extension lines, the angle arcs (true arcs in DXF and
  SVG), the ends (filled arrows are filled triangles, dots are discs) and the numbers, as the strokes of the app's single-line
  font, so they look the same in any program, with no fonts. The tick box starts as the Settings say (off by default: vectors
  for a laser or another CAM stay just the shapes); under it, a sentence gives the layer and how the dimensions are written,
  with the **Dimension settings** link. Dimensions never go into the G-code.
  - **In DXF**, as **Dimensions in DXF** in the Settings says: by default, each dimension is a **dimension** (the DIMENSION
    entity, with the CNCVS2 style: the number height, the ends, the gaps, the decimals and the separator from the Settings),
    and its drawing, as you see it in the app, sits in a block of its own: AutoCAD and LibreCAD read it as a dimension (they
    move it, redraw it), a program that only knows blocks draws it. The number is written into the dimension, so it looks the
    same, but it doesn't change by itself when you move the points in another program (write `<>` there instead, to have it
    measured). With **Lines and numbers**, the drawing goes out directly, with no dimensions.
  - **Numbers as text** (**Numbers: Text** in the Settings): in DXF as MTEXT, in SVG as text, in PDF and EPS in Helvetica (no
    font in the file); editable in another program, but drawn with its font. The number sits where the strokes would, and
    Helvetica is about 30% wider, so a number in the line gets closer to the line's ends. In PDF and EPS, the Romanian
    letters (ă, â, î, ș, ț and their capitals) are written with Helvetica's glyphs, and a character Helvetica doesn't have is
    written as “?” and reported after the export; the minute and second (′ ″) are written ' and ".
- **With operation notes (N)**, on a sheet with parts that have operations, or with holes, adds on the dimension layer (same
  name and colour) the same notes as the [sheets report](#raport): above each part what is done to it (“Outside 3 mm”), and
  at the counted holes their text with its arrow (“2× Ø8 through”). The notes come out as text, in the app's language, at
  the height of the dimension numbers: MTEXT in DXF, text in SVG, Helvetica in PDF and EPS, Romanian letters included. With
  **Notes: Strokes** (Settings › Dimensions › Export), they come out instead as the strokes of the numbers' single-line font:
  the same in any program, with no fonts, and they can be engraved; they can no longer be edited as text. The tick box starts
  as **Settings** › Dimensions › Export say (off by default); unticked, the file is the one from before. Notes never go into
  the G-code.

**Export** downloads the file and says how many entities and layers it has (with dimensions, also how many dimensions; the
notes count as entities). A
shape with both lines and curves comes out in pieces joined end to end (a polyline, then a curve).

### The laser

The **Laser** card writes the active sheet for a laser's software: a vector file, not a program. The app does not talk to the
laser and does not write the power into the file. The shapes are the same exact shapes as the vectors, on the drawing's line
(the beam offset is the layer's setting in the laser software).
- **Laser software** picks how the file looks: the format, each layer's color and name, the line width, one file or one per
  layer, and the engraving as a line or filled. The line under the list sums them up, and the note under it says what the
  software reads and what to check on yours:
  - **LightBurn** (the default): SVG, 0.1 mm lines, one file;
  - **RDWorks (Ruida)**: DXF, with each layer's exact color;
  - **LaserGRBL**: a `.zip` archive with one file per layer (`1-GRAVARE.svg`, `2-MARCARE.svg`, `3-TAIERE.svg`, only the layers
    with shapes), to run one after the other: it does not split layers by color;
  - **xTool Creative Space**: SVG, one layer per color;
  - **Glowforge**: SVG, with the engraving filled (each operation as one area, without its islands), since Glowforge engraves
    fills; two operations that overlap stay separate areas, so the shared place is engraved, not left blank;
  - **Print driver (Epilog, Trotec, Universal)**: PDF, with hairlines (0.001″) and the engraving filled; you open it in your
    drawing program and “print” it to the laser;
  - **General SVG (Inkscape, Illustrator, CorelDraw)**: SVG, with the layers as Inkscape groups;
  - **Custom**: you set the **Format** (SVG, DXF, PDF), the **Files**, the **Engraving** (as a line or filled; DXF only as a
    line), the **Line width (mm)** and, in the layers table, each layer's color and name in the file. A wrong value is shown
    next to its field and turns **Export** off: the color is `#rrggbb`, a name has 1–31 letters, digits, `_` or `-`, two layers
    cannot share a color or a name, a name `FELIA-` followed by digits belongs to the Z slices, the width is between 0.001 and
    1 mm.
  The chosen software and the Custom settings stay in this browser, for all projects; they are not part of the project.
- **Laser layers**, each with the color and name from the software profile (by default, the pure colors): **Cut** (red, cuts through the material),
  **Score** (blue, a burnt line, without cutting) and **Engrave** (black, fills the area inside). The table says how many
  shapes each has. In the file they come in this order: engraving, scoring, then cutting, and in the cut, inner contours before
  outer ones (what falls out of a part is cut first; also a slot entering from the edge).
- **Which layer each kind of shape goes on**, by its operation: a profile **through the sheet** (depth at least the sheet's
  thickness) cuts, a **shallower** one scores; a pocket through the sheet (a hole) cuts, a shallower one engraves; V-carve,
  chamfer and texture engrave. The list next to each kind moves it to another layer or leaves it out (**Not exported**), **for
  this export only**: the project does not change. **Back to the default layers** puts them back. Drilling and shapes without
  an operation are not exported; relief and 3D models come out only as Z slices (below).
- **Z slices** (only with a relief or a 3D model that has a finishing or a roughing): a laser does not cut into depth, so the
  relief is engraved in slices, like contour lines. Each point's depth is the one the CNC cuts (the operation's zero plane, at
  most its depth); with **Z step (mm)** (default 0.5), slice k is where the depth is at least (k − ½) × the step, so a point
  2 mm deep, with a step of 0.5, is engraved four times, and the error is at most half a step. The line under the step says
  how many slices come out. Each slice has its own layer (**FELIA-01**, **FELIA-02**…), with its own color, engraved like the
  engraving layer (filled in Glowforge and Printer driver, as a line elsewhere). In the file, the slices come right after the
  engraving, before the scoring and the cut: the cut stays last, so the part does not drop out before it is engraved. In the
  laser software, set each layer's engraving to burn one step. Each slice has a color of its own, so more than 27 slices (fewer,
  if a Custom profile takes a slice color) do not fit in one file: you get an archive, one file per layer, numbered in the
  order they are cut (`1-GRAVARE.svg`, `2-FELIA-01.svg`…, the cut last), as for LaserGRBL. If the relief or the model is not
  in this browser, the window says which one and **Export** is off: open the project where they were made. The
  step belongs to the export and is not saved in the project.
- **Power, speed and passes** you set once in the laser software (for example in its material library), on each layer's
  color.
- **Filled engraving in LightBurn:** the LightBurn profile writes each engraved shape as a line, and you choose the fill on
  the engraving layer. LightBurn sees the shapes, not the operations they come from. An island of a pocket (left untouched on
  the CNC) and a shape engraved inside the same pocket (a V-carve, cut deeper on the CNC) look the same to it: two closed
  contours, on the same layer, one inside the other. So they come out the same, either both empty or both engraved, however
  you set the layer. What is known:
  - **Fill All Shapes at Once** (the default) leaves a gap where two shapes of the layer overlap. It gives what the CNC cuts
    when the engraving has islands (the letters of a text, a pocket with an island) but no shape engraved over another.
  - **Fill Shapes Individually** fills each shape on its own. It is for shapes that only partly overlap (two pockets that
    touch); what it does with a shape lying entirely inside another is still to be checked.
  - When the engraving has both islands and shapes engraved over one another, today only the programs that receive the fill
    ready-made, per operation, give the CNC result: **Glowforge** and **Print driver** (PDF).

**Export** downloads the file (`cncvs2-laser-foaia-N.svg`, `.dxf`, `.pdf` or `.zip`) and says how many entities it has and on how many layers. A
shape made of curves and lines can come out as several entities, so the number can be larger than the one in the table.

## The machine
%% capitol: masina
%% acopera: vedere.masina, masina.conecteaza-usb, masina.conecteaza-wifi, masina.porneste, masina.pauza, masina.opreste

The **Machine** tab in the application menu opens the machine window, full screen, under the menu: it sends the program to
the machine over the USB cable or over WiFi and shows its state. On a wide screen it has three columns: the machine (the
connection, the state and the position in large digits, positioning), the job (its phase with its buttons, and the program)
and the console (the command and the log). On a laptop, the console moves underneath; on a phone, everything is in one
column, most urgent first.

- **The drawing stays one click away.** The **Design** tab takes you back to the drawing at any time, and the job carries on.
  While you are in the Machine window, the drawing's keys (Delete, Ctrl+Z, the arrows, the tools) do not touch the hidden
  drawing; `Ctrl+K` works, and a drawing command picked from the palette takes you to Design first. `F1` opens this chapter.
  **Escape** closes only what is open (the WiFi choice, a confirmation): it does not change the window and sends nothing to the
  machine.
- **The job indicator** sits in the application menu once the Machine window has been opened, and shows from any window:
  “Machine connected”, “Running 42%” (green, with **Pause** next to it), “Paused 42%” (orange, with **Resume**), “Stopped at
  M6”, “Stopped at line …” or “Stopped on an error” (orange), “Alarm” or “Job interrupted” (red), “Job done”. Clicking it opens
  the Machine window. While the machine is moving (a job, a jog, homing, a probe, the spindle on), **Stop** sits next to it too,
  in red, in any window (Design, Printer, an extension's window): the same stop as in the Machine window (the reset; the position
  is lost, but the movement stops at once). With the machine stopped it is not shown. On a phone, while it is there, the tabs
  show only their icons, so Pause and Stop fit. While the job runs, the browser tab's title starts with the percentage.
- **With a job running**, closing or reloading the page first asks for the browser's confirmation: the connection would be cut
  and the job would stop halfway. Meanwhile “New version ready” shows **Reload after the job**, disabled, until it ends.

- **Connect (USB)** lets you choose the machine’s port (GRBL, 115,200 baud). It works only in Chrome or Edge on a computer
  (Web Serial); otherwise, the panel says so. On the test instance there is also **Simulated machine**: a simulated GRBL
  controller, to try the panel without a CNC, with **Speed** 1×, 10× or 100×. **Disconnect** closes the port. A connection
  lost while the machine could still be moving (a job, a command on its way, the spindle on) keeps the extension requests in
  the band (they leave it only when you click them) until you reconnect with the machine stopped, or until you press **The
  machine has stopped**, once you see it stopped. Reconnected, the machine says by itself that it has stopped through an Idle
  report with the spindle off (the report gives the spindle or, for controllers that don't send it, the state read on
  connecting); until then, the panel says why it waits (the report and the spindle) and what you can do: **Stop** (the reset)
  stops it and makes it report its spindle. Do not press **Continue** in Hold or at the door: after a reconnection, Continue
  resumes the rest of the interrupted job from the machine's buffer. The way out that always works: **Disconnect**, then
  **The machine has stopped**. **Disconnect** pressed by you, with the machine stopped, keeps nothing in the band.
- **Connect (WiFi)** links the panel to a controller on the local network, through a WebSocket (Chrome and Edge, from version
  147: the first time, the browser asks to allow devices on your local network, and a refusal is changed in the site
  settings). The window shows the connections saved in the browser, each with its network: **through the workshop network**
  (by name, for example `esp3d.local`, with the last IP as a fallback), **directly**, through the machine’s own network (the
  ESP3D bridge, at `192.168.0.1`), or an address typed by hand. You choose which one to use, with **Connect**: the window never
  connects on its own. **Forget** removes a connection from the list, and **Cancel** closes the choice. If it fails, the panel
  says what it tried (the name, then the last IP) and what to check: the machine switched on, the computer on the same
  network, the controller’s page (with a link to it).
- **Find the machine** tries at once the saved connections, the usual controller names (`esp3d.local`, `fluidnc.local`,
  `grblhal.local`) and the bridge’s own network; the controller is deduced from what answers, and a machine found is linked
  with **Connect**. **Search the whole network**, only on a click, tries every address of the usual networks (192.168.0.x,
  192.168.1.x, or the last IP’s network), first on port 8282 (the ESP3D bridge), then on 81, with a progress bar; the browser
  slows down attempts that get no answer, so it takes about a minute per network and port. It stops at the first machine found,
  or with **Stop searching**. A controller is only sent `?` (a status request, with no `ok` reply), so it does not disturb another
  program already sending it a job. **Back** returns to the list.
- **Other address…** is the form by hand: the **Controller** (FluidNC, grblHAL or an ESP3D bridge on a classic GRBL, which
  brings its default port), the **Address** (a local IP, for example `192.168.1.50`, or a name ending in `.local`) and the
  **Port**, then **Connect**. The last address stays in the form. An address the browser would not allow (an ordinary name, an
  IP outside the local network) is refused before connecting, with the reason.
- **Set up a new bridge** puts the ESP3D bridge on the workshop network, in three steps, without its terminal:
  1. join the computer to the bridge’s network (ESP3D, with the factory password, 12345678), then **Check** (the **Bridge
     address** is `192.168.0.1:8282` by default): the bridge tells its version and target, and the direct route, through its
     network, is saved; **Continue**;
  2. from the **Networks the bridge sees** (with the signal; **Look again** reads them again) choose the workshop network, or
     **Other network** for a hidden one, type the **Network password** and a **New password for the bridge’s network** (the
     factory one is public), then **Send to the bridge**. Passwords only travel from the browser to the bridge and are kept
     nowhere;
  3. join the computer back to the workshop network, and the app looks for the bridge at `esp3d.local` until it answers, then
     saves it, with its network: **Connect** or **Done**. If it does not show up, the bridge went back to its own network
     (with the new password): **Start again from step 1**, or search the whole network for it.
- **Over WiFi, the connection can drop.** Then the machine finishes what it has in memory and stops, and the panel can no longer
  send Pause or Stop, as with an unplugged cable. So, at the first start of a program over WiFi, the panel says this first:
  **Start anyway** or **Cancel**. The warning comes back until a job starts: a **Start anyway**, or a **Start** in a
  confirmation, that started nothing (the plan, a refused confirmation, the machine put on hold or with its door open) shows it
  again at the next **Start**. The machine’s emergency stop stays the physical one.
- **State** comes from the machine’s reports (5 times a second): Idle, Run, Hold:0 (stopped), Hold:1 (still braking), Alarm,
  and the position (the work position when known; otherwise the machine’s).
- **Program**: **Last export** loads exactly the file of the last Export G-code (the SHA-256 fingerprint matches the one in
  the export window); **File…** loads G-code from another program, checked first. A program is refused, with the line, if it
  has characters outside ASCII (on GRBL, “ș” and “ț” would change the spindle speed), Windows line endings (`\r`), lines over
  70 bytes, sets no work coordinate system (`G54`–`G59`) before its first move, changes the tool (`M6`) without being exported
  from here, or has no line end at the end; the reason stays under the buttons until the next load or start. With one file per bit, **File of the last export** picks which one loads. From the export window, after a successful
  export, **Open in Machine** brings the export's first file here, loaded, without starting it. With a job started, it loads
  nothing: the reason stays under the buttons even after the job
  ends, and when the plan refuses a start, until you press **Open in Machine** again (or load or start another program).
  While a program is loading (its fingerprint is being computed), **Start**, **Resume** and the other loads (**Last export**,
  **File…**, **Load received file**, **Open in Machine**) wait, with the reason “A program is loading” written under the buttons.
  While a job is started and not finished (running, stopped on an error or at a pause in the program), **Last export**,
  **File…** and **Load received file** (below) are disabled, and the reason is written under the buttons: another program loads
  once the job ends or after **Stop**, when the reason goes away.
- **Received job**: an app that sends jobs (for example Easy 3Draw, with “Send to cvs2”) opens cvs2 in a new tab.
  The **Incoming job** dialog says who sends it, from where (an address, or a page opened from a file on your computer) and
  which files, with the board, the bit and the time. **Accept** checks each file like one loaded with **File…** and opens the
  Machine window; **No** tells the app you declined the job. The good files sit under the buttons, in cutting order: pick one in
  **File of the received job** and press **Load received file**; the refused ones sit below, each with its reason. Nothing
  starts by itself, and the job is lost when the page reloads (the app can send it again). While the machine is moving, the
  dialog doesn't open: the job waits in the extensions band, at the bottom, with the app's name and “(the app that opened this
  tab)” and **See the received job** (the Extensions chapter). On the live instance, receiving is off for now.
- **From an extension** (the Extensions chapter): a program loaded by an extension shows “from” it next to its name. A start
  or a resume asked by an extension asks you first, in a window of the app: **Start** (or **Resume**) can be pressed after a
  second, and **No** and Escape send nothing. Over a program you loaded (or one from another extension), the extension asks
  you first: the window shows the current program and the new one, **Replace** can be pressed after a second, and **No** and
  Escape keep yours. The first time you press **Start** on a program that came from an extension, the window shows where it
  came from (with the extensions mark and “(extension)” next to the name), the name, the lines and the start of the
  fingerprint (over WiFi, also the connection warning); once **Start** has
  started it, the same program doesn’t ask again (if the machine didn’t take the start, for example it was on hold, it asks
  again). A closed extension takes its requests with it: none still on its way opens a window (not
  even the **Incoming job** dialog) or loads a program. While the machine is moving, these questions don't open over the
  Machine window: they wait in the extensions band, at the bottom, with **See the request** (the Extensions chapter); a start
  asked then is refused.
- If your account plan does not include starting a job, **Start** is disabled, and above it the **Subscription…** button opens
  the subscription panel.
  If the plan expires with the Machine window open, **Start** in a confirmation and **Start anyway** in the WiFi warning no
  longer start anything, and the note above **Start** says why. When the plan comes back, the note goes away.
- **Start** sends the program line by line, as much as fits in the machine’s memory. The job shows its phase and line.
  **Pause** stops the motion (Hold), **Resume** continues it. A machine error on a line stops the job on hold and lists it;
  **Resume after the error** continues from the first line not yet sent. At a tool change (`M6`) or a pause in the program
  (`M0`), the job stops once the machine has finished its moves (at a tool change, with the spindle off); you jog, probe, set
  zero, then **Continue**. At a bit change, the job says which bit to mount (for example “mount T2 freza plata D3.000”); jog the
  bit up before probing: at safe Z it is below the top of the plate.
- **Start**, **Continue** and **Resume after the error** light up only once the machine has stopped (after a jog, a moment
  later): until then, GRBL would refuse the program. A pause in the program (`M0`, `M1`) that comes with the spindle on stops the
  job with the spindle on: jogging, probing and Z zero wait for **Continue**. A program loaded with **File…** where a pause
  (`M0`, `M1`) shares its line with other commands is refused, with the line: put the pause alone on its own line.
- **Stop** is the machine’s reset (Ctrl-X): it stops at once, and the job cannot be resumed (it starts again from the
  beginning). Commands that were waiting no longer go. The same after an alarm or if the cable is lost. **Unlock ($X)** shows
  when the machine is in alarm.
- **Command** sends a line to the machine (for example `$G`, `$#`, `G0 X10`), only when no job is running; the reply shows in
  the **log**. `$` reads go only while the machine is at rest (otherwise GRBL refuses them), and in alarm. While the job is
  stopped midway (at a pause or after an error), the command takes only reads (and jogging, at a stop with the spindle off): a
  zero move or `G91` would spoil the rest of the program.

The job is “done” only after the machine’s last reply and after it reports Idle: a pause does not end it.

**The machine’s errors and alarms.** When the machine answers with a code (`error:N`, a refused line; `ALARM:N`, the machine
stopped), its explanation appears under the state: what happened, where (the program line, the command, the jog, the probing)
and **What to do**, with the buttons that help: **Stop** (when the machine asks for a reset, “Reset to continue”), **Unlock
($X)**, **Resume** (after the safety door), **Go to the jog** and **Go to probing** (they take you to their buttons). **Got it**
hides the explanation until the next code; the error list and the log also show each code’s title.
- The explanation comes from your controller’s table, as it introduces itself when connecting: GRBL 1.1, grblHAL or FluidNC
  (until then, GRBL 1.1, written under the explanation). The same number means something else on each: `ALARM:10` is the second
  switch of a dual axis on GRBL, the emergency stop on grblHAL. A code the table does not have is shown as it is, with no guessed
  explanation.
- After an alarm that loses the position (a limit switch hit, a reset during a move, a failed homing), **Unlock** first asks for
  confirmation: the position is no longer certain, so home it (`$H`) or set the X, Y and Z zero again. **Unlock anyway** sends
  `$X`, **Cancel** sends nothing.
- The explanations work without a network too, after the app has loaded once.

**Positioning** (with the machine connected):
- **Work coordinates**: the machine’s active system (G54–G59), read from it; the work position is shown in it. If the loaded
  program cuts in another one, the panel says so and offers **Switch to** that one.
- **Jog**: the arrows move the bit by the chosen **Step** (0.1, 1, 10 or 100 mm) at the given **Feed**; the diagonals are a
  single straight move; Z+ and Z− on the right. **Stop the jog** shows while the machine is in Jog.
- **Zero XY** and **Zero Z** make the current position 0 in the loaded program’s system (otherwise the active one), named on
  the button. Below: where Z0 is for a program exported from here (the top of the material or the bottom, on the table) and
  the XY origin (the sheet corner or its centre).
- **Z probe**: put the touch plate under the bit (on the material if Z0 is at the top; on the table if it is at the bottom),
  attach the clip and press **Probe Z**. The bit lowers until it touches the plate (at most the **Search distance**, at the
  **Search feed**), backs off 2 mm, touches again slowly, writes Z0 (the touch minus the **Plate thickness**) and lifts 5 mm.
  After probing, the machine is back in its previous mode (usually G90, in mm). With no touch, the machine goes into alarm
  (ALARM:5); if the bit was already touching the plate, ALARM:4: unlock ($X) and try again. Before it lowers, probing reads
  which units the controller reports in (`$13`, or `$Report/Inches` on FluidNC), so Z0 comes out the same when reports are
  in inches; if it cannot tell, it writes nothing. The position on screen is shown in mm too, once the units are known (after
  a probe, a `$$` read or a `$13=` you send).
- What cannot be done now is disabled, with the reason next to it (“Not now: the machine is in alarm…”): in alarm, while a
  job or a procedure runs. Stopped at a tool change, jog, probing and Zero Z work, Zero XY does not.

## The printer
%% capitol: imprimanta
%% acopera: vedere.imprimanta

The **Printer** tab in the app menu opens the 3D printer window, full screen, under the menu. For now it works with Creality
printers of the K1 family (K1C and K1C 2025), over WiFi, on their factory protocol: no root and no setting on the printer. The
printer works alongside the CNC, so the Machine window stays the CNC’s. `F1` opens this chapter.

- **Connecting.** Type the **Printer address** (you see it on the printer screen: Settings → Network, for example
  192.168.1.50) and press **Connect**. The first time, the browser asks whether the page may reach devices on the local
  network: choose **Allow**. It works in Chrome and Edge on a computer. A connected printer stays in the list, with its name
  (for example “K1C-8578”): next time you pick it there, with **Connect**, and **Forget** removes it from the list. The window
  does not connect by itself when you open it.
- **Search the whole network** tries port 9999 on every address of the network, only when you press it, for about a minute;
  **Stop the search** stops it. The first printer that answers gets connected.
- **When it does not work,** the window says what happened (nothing answers, the permission was refused, something other
  than a printer answers) and what to check: the printer is on, the computer is on the same network (not a guest network),
  the address is the one on its screen.
- **The status.** At the top sits the printer strip: the state (Ready, Preparing, Printing, Paused, Stopped, Done), the name,
  the address and the firmware. Below: the job (the file, the progress, the elapsed and remaining time, the layer), the
  **Temperatures** of the nozzle, the bed and the enclosure and the error the printer reported, explained: the code on its
  screen (for example CX2585), whether it is serious or minor, what happened and **What to do**, and where Creality has a
  page for the code, **Creality page ↗** (a new tab). A code cvs2 doesn't know is said as such, with the **Code list ↗** from
  the Creality wiki; its text is on the printer's screen. The dictionary (the K1 family: K1, K1C, K1 Max) comes at the first
  error and works offline too. After a power cut, the card says the printer asks on its screen whether to resume the print;
  you answer there.
- **The plate**, while printing or paused, in the job card: the bed seen from above, zoomed on the parts, with the
  printer’s front at the bottom. It shows the parts (their outline; the **current part** with a teal outline; a
  **cancelled** one, crossed out), the **nozzle** (a white dot, only while printing) and, for files sent from cvs2, the
  **current layer** (orange) over the one below. Next to it, the layer bar (the finished layers, the current one, the pauses
  in the file) and “Layer 6 / 10 · 1.2 mm”: the K1C mixes two layer counters, so the window takes the layer from the
  filament used (for files sent from cvs2) or the one that matches the progress. Below, the **Parts**, with their cvs2
  names. While the printer waits in a pause of the file, the plate shows that pause and its note. Files sent from cvs2
  are kept in the browser (the last 5) so their layers can be drawn; for other files, the plate shows only the parts, the
  nozzle and the layer number.
- **Cancelling one part** (only what the connected printer has; today the K1 family), while printing or paused:
  **Cancel…** next to a part in the list (or a click on it, on the plate) opens the confirmation: **Cancel the part** or
  **Keep it**. The other parts carry on, and a cancelled part is not printed again. The part’s row shows “→ being cancelled ·
  waiting for the printer” until the printer lists it as cancelled; without that within 6 s, “the printer did not confirm”.
  K1 does not cancel the part it is working on at that moment: the request stays in view, with **Withdraw**, and is resent
  until the printer takes it, at most 2 minutes. The last part left has no button: for it, use Stop. Only a name from the
  printer’s own list, made of letters, digits, _ . -, reaches the printer; nothing typed by hand.
- **Notifications** (their card, in the Printer window): **Turn on notifications** asks the browser for permission, once.
  Under **Tell me when** you choose the events: it finished, it stopped, the pause from the file (with its note), another
  pause, out of filament, an error (with the code and what to do), a power cut, the connection lost while printing and the
  first layer done (off at first). While
  cvs2 is hidden, a system notification comes (click it: the Printer window); while it is in front, a banner at the top,
  with **Open Printer** and **Close**. **With sound**: a few short tones. **Also the system notification while cvs2 is in
  front**, if you want it then too. **Percentage in the tab title**: “45 % · CNC Vector Studio”. On the Printer button in
  the top bar, a dot and the percentage, wherever you are in the app, once you have opened the window; with **Connect the
  kept printer when cvs2 opens**, also without that. They come while cvs2 is open, also in the background; on a phone,
  only while it is in front. On Edge, an inactive tab sleeps after 2 hours: add cvs2 to “Never put these sites to sleep”.
- **History** (its card, in the Printer window): the prints, newest first, from two places: the printer's history (all of
  them, also those started from its screen or from Creality Print) and the cvs2 history, kept in this browser (the last 500),
  with the part names, the estimate and the material. For each: the date, the file, the result (✓ done, ⏹ stopped, ⚠ error),
  the duration against the estimate (“19 min · estimated 18 min, +6 %”), the filament in metres and grams, the cost and the
  **Video**: if the printer filmed the print (timelapse turned on on its screen), “Video ↗” opens it from the printer, in a
  new tab, where you save it (nothing from cvs2 goes to the printer); otherwise “—”. Below, the month's totals, **Export CSV** and **Clear the cvs2 history…**, with a confirmation: **Clear** or **Keep it** (the
  printer keeps its own history). You set the **Price per kg** of each material; until then, the cost is “—”. Electricity
  joins the cost once you set the printer's **Average power** (W) and the **Price per kWh**. In “From drawing…”, **Correct
  the estimate from history** (on) shows the estimate learned from the finished prints of files sliced in cvs2, on the same
  printer and with the same material (the median of the last ones, at least 3): “~21m after 5 prints on K1C-8578 (slicer:
  18m)”. The file does not change.
- **Pause**, **Resume** and **Stop** stay at the top, in the strip, while it prints. Pause goes at once. Stop asks for a
  confirmation, because a stopped print cannot be resumed: **Stop printing** or **Let it run**. **Disconnect** only closes the
  connection; the printer is not touched.
- **Controls while printing** (only what the connected printer has; today the K1 family). A requested value shows as
  “→ 120 % · waiting for the printer” until the printer reports it; if it does not within 6 s, the window goes back to the
  printer’s value, with “the printer did not confirm”. A slider sends when you let go, a field on `Enter` or when you
  leave it; a number outside the range is not sent.
  - **Temperatures:** **Nozzle target** and **Bed target** are written directly, in whole degrees, between 0 and the
    maximum the printer reports (320 and 115 °C on the K1C). With the printer free, **Preheat** opens the slicer’s material
    list (the same as in “From drawing…”), with the first-layer temperatures, and **Cool down** sets the targets to 0. While
    a target is on without a job, the strip says **Heating**, with **Cool down** next to it. **Cool down by itself after**
    30 **min without a print** (ticked by default, the minutes can be changed): after a preheat from the app, if no print
    starts, the window sets the targets to 0 and says when; it works only while the window is open and connected. While
    printing, the file may change the targets on the next layers.
  - **Speed** and **Flow**, while printing or paused: between 1 and 200 %, with the slider, the field and **100 %**, which
    brings them back.
  - **Fans and light:** **Light**, on or off; the part, enclosure and side fans, between 0 and 100 % (on the K1 an `M106`
    written only by the app goes out: the window has no G-code console). **Home (X, Y, Z)**, only while the printer is
    free, after the **The bed is clear** tick: the head moves on X and Y first, then the nozzle comes down to the bed for
    Z; **Cancel** closes the confirmation.
- **The files on the printer** (sent from Creality Print or OrcaSlicer): **Start** opens the confirmation, with the file, the
  material and the estimated time. **Start printing** lights up only after the **The bed is clear** check (no part left under
  the nozzle); **Cancel** closes the confirmation. The printer heats up and runs its own checks; right after the start it
  closes the connection, and the window reconnects by itself. **Refresh** asks for the list again.
- **Send a file…** (under the list) sends a `.gcode` from this computer to the printer, already sliced in Creality Print or
  OrcaSlicer. First the window checks it on the computer: the printer it was sliced for, the nozzle, the material, the
  temperatures, the estimated time and the thumbnail, then whether every move fits the printer’s bed (220 × 220 × 250 mm on a
  K1C). A move outside the bed (with its line) or a file sliced for another printer gives a warning, and the button becomes
  **Send anyway**; otherwise it is **Send**. **Another file…** picks a different one; **Cancel** (or `Escape`) closes the
  window and stops a sending under way. The name loses its spaces, and a file already on the printer is never replaced: the
  new one gets “-2” in its name. After sending, the window looks for it in the printer’s list (and, when the list has the
  sizes, with the same size); once found, **Start
  printing…** opens the confirmation above (with the **The bed is clear** check), and **Close** leaves it on the printer. If it
  does not arrive, the window says why (the printer does not answer on port 80, the file is not in its list, or its size
  differs), with
  **Try again**.
- **From drawing…** (under the list; with no printer connected, under the opening text) slices flat parts from the drawing
  here, without Creality Print: a plate, a spacer, a template, a calibration cube, that is a closed outline raised to a
  thickness. Holes come from the drawing (a shape inside another is a hole, one inside a hole is an island), overlapping shapes
  are joined, text prints too, and open paths are left aside, with a message. In the **Flat part for the printer** window:
  - **What to print:** **The parts of the sheet**, **The selected parts** or **One part**, picked from the list. The parts keep
    their layout from the sheet and are centred on the bed; what does not fit (220 × 220 mm on a K1C, with a 5 mm margin on
    each side) is said.
  - **After CNC: pockets, drillings and partial profiles as steps** (the tick box under “What to print”): each part prints as
    the cutter leaves it, from its operations, not from the drawn shapes. The edge and the holes come from the through
    profiles (outside or inside, at least as deep as the sheet); a pocket, a drilling or a partial profile (the cutter’s width,
    on the side of the cut) lowers its area to the height minus the depth, and the depth stays in mm, measured from the top,
    whatever the chosen height; what goes all the way through (or deeper than the height) is a hole. Each step gets the solid
    top layers, like the face of the part. Tabs, ramps and leads do not count; V-carves and engravings with a V bit do not
    print (a V engraving has no straight steps), and the window says how many there are. A part without a through outside
    profile has no edge: the window says so.
  - **Height:** **One for all** (the **Height for all** field, by default the sheet thickness) or **Each part’s own, kept in
    the project**: the list of the chosen parts, each with its height, written into the part (in the project, with the usual
    undo), so next time it comes by itself; a part without one takes the height for all (with the project open read-only, the
    list cannot change).
  - **Material** (PLA, PLA High Speed, PLA Matte, PLA Silk, PLA-CF, PETG, ABS,
    ASA, PC, PA-CF, TPU, with the values of the Creality K1 profiles in OrcaSlicer), **Quality** (0.08, 0.12, 0.16, 0.20 or
    0.24 mm layers), the **Nozzle** and **Bed** temperatures, **Walls**, **Infill** (the sparse infill percentage)
    and **Brim** (Automatic: for narrow or tall parts; Yes; No).
  - **Advanced** shows the other settings, in groups. Layers: Layer height, First layer height, Top layers, Top thickness at
    least, Bottom layers, Ensure vertical shell thickness (All (also under the walls of steps), the default: on a part with
    steps, solid infill also goes under the walls above a step, so they do not stand on sparse infill; Moderate; Critical
    only; None: solid only under top faces, with narrow solid regions widened or, with None and Critical only, the very
    narrow ones removed). First layer temperatures: Nozzle, first layer; Bed, first layer. Line widths: Outer wall width, Inner
    wall width, Solid infill width, Sparse infill width, Top surface width, First layer width. Speeds: Outer wall speed, Inner
    wall speed, Solid infill speed, Sparse infill speed, Top surface speed, First layer speed, First layer infill speed, Travel
    speed. Accelerations: Wall acceleration, Top surface acceleration, Infill acceleration, First layer acceleration, Travel
    acceleration. Retraction: Retraction length, Retraction speed, Z hop. Cooling: Part fan, minimum; Part fan, maximum; Fan
    off for the first layers; Auxiliary fan; Minimum layer time (a shorter layer prints slower, so it can cool); Slowest
    cooling speed. Material flow: Flow ratio, Maximum volumetric speed (speeds are capped so the material fits through the
    nozzle). Edges: Elephant foot compensation (the first layer, shrunk a little), Sparse infill overlap on walls, Solid infill
    overlap on walls, Brim width, Brim gap. Infill patterns: Sparse infill pattern (Grid, the default; Rectilinear, turned
    by 90° from one layer to the next; Aligned rectilinear; Line, every other line slightly slanted; Triangles; Tri-hexagon;
    Cubic, Cross hatch and Gyroid, which change with height, as a 3D infill; Honeycomb; Concentric; Hilbert curve;
    Archimedean chords; Octagram spiral; at 0.12 mm the profile starts with Cross hatch), Sparse infill direction, Internal
    solid infill pattern, Top surface pattern and Bottom surface pattern (Monotonic line, the top default; Monotonic, the
    bottom and internal default: the lines always in the same order, for an even face; Rectilinear; Aligned rectilinear;
    Concentric; Hilbert curve; Archimedean chords; Octagram spiral), Solid infill direction. Wipe: Wipe while retracting (on
    in the K1C profile: before a travel, the nozzle moves a little along the line it just made, so it leaves no blob), Wipe
    distance, Retract amount before wipe (the rest of the retraction happens on the way), Role-based wipe speed (at the
    speed of the last line), Wipe speed, of travel speed. Seam: Seam position (Aligned, the default: in the most hidden
    corner, the same on every layer; Aligned back; Back; Nearest, to the nozzle; Random), Staggered inner seams (each inner
    wall starts a little further along, so the seams do not stack), Seam gap. Ironing: Ironing type (No ironing, the
    default; All top surfaces; Topmost surface only; All solid layers): one extra pass with a small flow over the face, to
    smooth it; Ironing pattern (Rectilinear, Concentric), Ironing flow, Ironing line spacing, Ironing speed, Ironing inset
    (0: half a nozzle), Ironing angle offset (from the lines of the face). Skirt: Skirt loops (0: no skirt, the default),
    Skirt distance (from the parts or the brim), Skirt height, Skirt speed, Skirt type (Combined; Per object), Skirt minimum
    extrusion length (loops are added until they reach it), Draft shield (the skirt as tall as the parts, against drafts,
    for ABS or ASA), Skirt start point (the angle, from the centre of the parts), Single loop after first layer. The skirt
    is printed first, on the first layer: it primes the nozzle and shows whether the bed is level. **Profile values** puts
    back those of the chosen material and quality. The chosen settings are kept in the browser, for next time.
  - On the right, the chosen layer, seen from above, with the lines coloured by role (outer wall, inner walls, solid, top
    surface, sparse infill, brim, ironing, skirt) over the part outline, thin and red: where only the red shows, the part is narrower than one
    line and nothing prints there (the window also says the area). The **Layer** slider picks the layer; below it, its role (on a part with steps, a layer can have several: **with a
    step:** the top surface of the step, the solid under a face, the sparse infill),
    then the layers, the estimated time (without heating) and the filament, in metres and grams. The **travel moves** check
    also shows, dotted, the nozzle’s paths between lines.
  - **Pause before this layer** (under the slider) adds a pause at the layer shown: the printer stops after the layer
    below, for example to change the filament for a second colour from a height upwards (sunken text or a drawing), or to
    place something into an open pocket; then you press **Resume** in the Printer window or on its screen. Another click
    on the button removes it. Pauses show as red marks on the slider and in the **Pauses** list, each with its layer and
    height (a click on it shows the layer), a **Pause note** (for example “black filament”) and **Remove the pause**. A
    pause keeps the height printed so far: with another layer height it stays at the same place in the part, and above
    the parts it is left out of the file. Pauses are kept in the browser for the same parts (they come back when you
    reopen the window on them), and the summary counts them. In the file, a pause is the printer’s `PAUSE` command, before
    the first part of the layer; the estimated time does not include how long the printer waits. There is no pause before
    the first layer.
  - **Nozzle** and **Bed** in “Simple” also change the first layer temperatures (with the same difference from them as the
    material profile has: PC starts 10 °C lower). The brim is one for all the parts: it goes around neighbouring parts.
    Everything extruded, the brim included, must fit the bed with its 5 mm margin, and the last layer must stay under
    250 mm; otherwise no file is made, and the window says how far it goes out. If the drawing changes in Design while the
    window is open, the parts are read again.
  - **Send to the printer** (only with the printer connected) passes the file through the same check and sending as **Send a
    file…**, with the same **The bed is clear** check at start. **Save .gcode** downloads it, for a USB stick or to send later;
    **Cancel** (or `Escape`) closes the window. The file uses only the commands OrcaSlicer writes for the K1C: the start
    (`START_PRINT`) and the end (`END_PRINT`) stay the printer’s, with its levelling, purge line and cooling; each part is an
    object the printer can skip if it comes loose.
- **From Easy 3Draw:** the parts in the print list of the Easy 3Draw extension (with the **Parts to the printer**
  permission) come here in two ways: with **Send to printer**, under its print list, or with **From Easy 3Draw…**, next to
  “From drawing…”, which asks for them (it starts the extension if it is closed; with an empty list, it shows you the
  extension, at its print list; if it is not installed, it opens its page in the library). They open the **From Easy 3Draw**
  window, the same as “From drawing…”: the material, the quality, the settings, the layers,
  saving and sending. At the top is the list of parts, each with how many pieces and its verdict: **in steps: sliced here**
  (each layer rests on the one below, sticking out by at most one and a half layers), or **an overhang at … mm** (a bridge,
  an arch, a blade in the air), with **Download STL**, so you slice it in OrcaSlicer, with supports. The parts in steps are
  laid out on the bed by themselves, in rows, with room between them for a brim. Nothing goes to the printer without you.
  Parts sent by an extension that closes in the meantime no longer open the window. A **From Easy 3Draw…** request made
  while Easy 3Draw is starting belongs to that start only: if you close it, open another extension or its start fails, the
  request is dropped, and a later opening no longer asks it for parts. With Easy 3Draw already failed, **From Easy 3Draw…**
  shows you its state, without keeping the request. While the machine is moving, parts sent by an extension don't change
  the window or open the dialog, not even with the Printer window in front: they wait in the extensions band, at the bottom,
  “… (extension) sent parts to the printer”, with **Open Printer** and **×**, and the Printer tab has a mark (the Extensions
  chapter). The same goes for an empty answer that arrives late to **From Easy 3Draw…**.
- **A lost connection does not stop the print:** the printer keeps going from its memory. The window says “Connection lost”
  and tries to reconnect by itself; while it is gone, the buttons are off. The emergency stop stays the printer screen. A
  printer silent for more than 20 s counts as lost (a connection can die without closing), and one that no longer answers at
  its address is looked for on the network by name (for example “K1C-8578”) and kept at its new address.
- **The frame log** shows what the window sent and what it received; **Copy the log** puts it on the clipboard, for a report.
- On its own, the window only reads the status and tells the printer it is there; every command comes from your click. Port
  9999 has no password: anyone on the workshop network can command the printer, so keep it on a network of your own.

## The 3D view
%% capitol: vedere-3d
%% acopera: trasee.vedere-3d

The **3D** button in the bar extension puts the **3D view** of the cut sheet in place of the canvas. On opening, the current
document's program is simulated over the whole sheet (without exporting), at 0.25 mm; on a large sheet the drawing is in
blocks (the deepest point of each), and the status in the corner says so.

- **Drag** to rotate; the **right button** (or Shift + drag) pans the sheet; the **wheel** zooms towards the point under the
  cursor; a **double-click** or “Fit the sheet” puts it back in the window.
- While the view is open, the row of commands under each sheet is not shown; it comes back when you close it.
- From the keyboard: the arrow keys rotate, `+` and `-` zoom in and out, `0` fits.
- **0.1 mm when zoomed in**: when you get close enough, the area around the centre (at most 204.8 × 204.8 mm) is simulated
  again at 0.1 mm and drawn over the sheet; the rest stays at 0.25 mm.
- **The sheet or a plug**: if the sheet has [inlays](#incrustatie), buttons “Sheet”, “Plug 1”, “Plug 2” … appear at the top,
  in the order of the plugs' files in the export (each one's title names its inlay, as the bottom bar does, and gives its
  blank). “Plug N” simulates the plug's program on its blank (the face at 0, the bottom at its thickness) and frames it: you
  see the plug standing, the lowered face or the cut-out before you cut it. “Sheet” takes you back to the sheet. If a plug
  cannot be cut, the sheet still shows, and the status says why the plugs are missing.
- **Together (section)**: on a chosen plug, the button after the plugs shows the plug seated in its pocket (flipped; the
  straight-walled cut-out one, the way it was cut), in a horizontal section through the middle of the drawing. Next to it, the table puts the
  paper values (as in the panel) beside the ones simulated at 0.1 mm. On a V plug: how far the plug goes in, how much of the
  walls touch, the glue gap under the plug and the space between the boards, for the saw. On a straight-walled plug: the side
  gap, measured exactly on the cutter's passes (the median over the whole outline; the title gives the range), the plug in
  the pocket (no point of its wall outside the pocket), the pocket depth, the plug height and the support: the space between
  the boards (on the bottom), the glue gap under the plug (on the face) or how much the cut-out plug sticks out above the
  board, to plane off. A row more than 0.05 mm off its paper value (the side gap, more than 0.02 mm; walls touching, under
  95 %) is red, with its place, and the section goes through the first red row. In the drawing, the glue is blue (on
  straight walls, the side gap and, on the face, the gap under the plug: only inside the pocket, below the board's face),
  what touches is green and the dashed line is the saw cut (on the cut-out plug, the board's face, down to which it is
  planed). On a hole through the sheet, the board is drawn as thick as the sheet: there is no wood under the hole. If the
  section does not fit on the screen, the buttons stay at the top and it scrolls. The stepped plug goes in flipped, however it
  was cut, and the table has the side gap on both levels (at the flange and at the stem), the plug in the pocket, the flange on
  the shoulder (how far the flange wall goes past the opening below the shoulder, all around; a point where it does not makes
  the row red), the depth of the shoulder and of the pocket, the stem length, the plug height, the glue under the stem (on the
  shoulder; in a hole through the sheet, the stem is level with the bottom face, so 0) or above the shoulder (on the bottom)
  and the space between the boards or how much the cut-out plug sticks out above the board.

- **Model / Cut**: on a sheet with [reliefs](#relief) or 3D models, two buttons appear at the top. **Model** (the default) shows the reliefs
  of the sheet from their tiles, without simulation: each relief sits in its pocket in the sheet, with its top at the sheet's
  face (how it will be cut, unless the operation says otherwise), with its edge up to the sheet's face; the surface is the
  saved relief itself, with one value at the centre of each cell. The status says how deep the deepest point is; a relief too
  large for the graphics card is drawn more coarsely (one value per 2 × 2, 4 × 4 … cells), and the status says so. The model
  follows the document: moved, rotated or mirrored, the relief moves in place without loading again, and a changed relief
  loads only its changed tiles. If its layers are missing from the browser, the status says so, and the sheet's face stays
  whole there. **Cut** simulates the sheet, as below, with the relief's [finishing](#relief) if it has one. A **3D model**
  placed on the sheet shows here too, like a relief: drawn from its field (what the cutter can reach from above; undercuts
  are not shown), with its top at the sheet's face, scaled along with it; a model too large for the graphics card is drawn
  more coarsely, with the highest point of each block. If its mesh is missing from the browser, the status says so.
- **With stock / Piece only**: on a sheet with reliefs or 3D models, below them. **With stock** (the default) shows the piece
  inside its block of stock, as the cutter leaves it: you see what material stays around it. **Piece only** hides everything
  outside the piece's outline seen from above: for a 3D model, its silhouette; for a relief, its whole frame. The edge has
  walls down to the bottom (on **Model**, down to the base of the piece; on **Cut**, down to the bottom of the stock). If a
  model's mesh is missing from the browser (or can't be read), on **Cut** the wood of its whole frame stays, and the status says
  so. It works on **Model** and on **Cut** (on the sheet,
  not on a plug), and the other pieces on the sheet are hidden along with the stock. The choice stays after a reload. It is
  only a view: the program does not change. The 3D view does not open while you choose tab places or crossings, calibrate or
  trace an image on the sheet, or use the magic wand: finish first (the button says why).
- **Where the cutter can't reach**: on “Model”, with a 3D model or a relief with a finishing on the sheet, the button colours what stays
  uncut. **Violet**: hidden from above (under an overhang, under a table top, in a horizontal hole): the cutter comes from
  above and can't get there. **Red**: too narrow for the model's [finishing](#relief) cutter (a valley or a corner the cutter
  can't fit into down to the bottom). **Grey**: what could not be judged (an open mesh). Under the buttons, the sheet's numbers (a model placed twice counts
  twice): the hidden area and the volume under it, the too-narrow area and the cutters judged (“T2 · ball nose Ø6”), the step it was judged
  at (a valley narrower than that is not seen) and the area not judged. With no finishing on the model, only the hidden zones
  show. On a **relief** with a finishing, the button shows only red (a relief has nothing hidden): the valleys and corners its
  finishing cutter can't fit into; a relief with no finishing (or only with a profile cutter) has nothing to show. If a relief's
  layers or a model's mesh are missing from the browser, the band names which. The threshold is 0.05 mm on the sheet. The work runs in the background, a few seconds, and the button stays held in the
  browser; the export, the toolpath and the simulation don't change. **On the sheet:** the same switch is also in the
  **Properties** panel (the **3D model** section; on a relief, only with a finishing that isn't with a profile cutter), as the “Where the cutter cannot reach
  (on the sheet and in the 3D view)” box; when on, the same colours show on the sheet too, slightly transparent, over the
  picture of the model or the relief. The numbers stay here, under the buttons.

The colours: the sheet's face, the cuts (darker with depth) and, in blue-grey, the spoilboard where the cutter went through
the sheet; in the model, the relief has the colours of the cuts. If you change the document while the view is open, the status says so; “Simulate again” simulates it, with the
sheet left as you rotated it. `Esc`, the 3D button or a drawing tool go back to the canvas. The 3D view needs WebGL2.

## The project and saving
%% capitol: proiect

- The project **saves itself**, in this browser (local storage), on every change; no account is needed.
- Open in **two tabs**, the project is written from only one; the other shows it, read only, and says so at the bottom.
- If another tab saved in the meantime, this tab stops saving and asks you to reload the page.
- **Unsaved work.** If you close or reload the tab with changes that have not reached the browser's storage, the browser
  asks first: while a save is under way, after a failed one, in a tab that does not write (conflict, no storage) or when
  the old project could not be opened and a new one was started (“A new project was started and it is not saved”). When a new
  version is out, “Reload” waits for the save and asks if anything is still unsaved.
- The app also works **offline** after the first load (the manual too). On the first visit, “Preparing offline use” appears at
  the bottom, with the percentage; once it is gone, the app works without a network too. When a new version is out, “Downloading
  the new version” appears first, with the percentage, then “New version ready”; it loads on your click, not in the middle of
  your work.
- **The error journal**: at the bottom, the chip says how many errors the browser's local journal holds. If something breaks,
  the app shows “Something went wrong”, with “Copy the report” (you can send it) and “Reload”.

## Projects
%% capitol: proiecte
%% acopera: vedere.proiecte, vedere.salveaza-fisier

The browser keeps **several projects**, each with its drawing and its versions. The **Projects** window (`Ctrl+O`; also
from the account menu, “Projects…”, and from **Search commands**) shows them all; the one open in this tab is marked
“open here”.

- Each project shows the **drawing of its active sheet** and, under the name, the sheet in short: its name, its size,
  how many parts it has; with several sheets, also how many the project has. The drawing is the one from the last save
  (for the project open here, the current one); a very large drawing is shown as the boxes of its shapes. A project not
  opened since the drawing exists has an empty place.
- **Open** switches the tab to the chosen project: the page reloads on it, with an empty undo history. Nothing is lost:
  every change is already saved. If something could not be saved (a failed save, a tab that does not write), the window
  asks first: **Open anyway** leaves without those changes, **Cancel** stays. “Back to it”, on the project open here,
  only closes the window.
- **In a new tab** opens the project in another browser tab; this tab stays on its own. Two tabs can work on two projects
  at the same time; the same project, open in two tabs, is written from only one.
- **Rename** changes the name (at most 80 characters). If another project already has it, the name gets “(2)”.
- **New project**: type a name (or keep the proposed one, “Project N”) and press “Create and open”. The new project opens
  empty, in this tab; the one from before stays in the list, with everything in it.
- **Duplicate** makes a copy of the project, with its latest state (without the older versions) and with its name
  followed by “(2)”. The copy is a project of its own; images, reliefs and 3D models are not doubled in the browser.
- **Delete** moves the project to **Deleted projects**, under the list, without asking: from there, **Bring it back**
  puts it back, for 30 days (the row says how many are left). **Delete for good…** deletes it right away, after a
  question, and it cannot be brought back; after 30 days, the project leaves by itself, at a start of the app.
- **Save as a file…** downloads a copy of the project, `<name>.cvs2`: the document, the drawing on the card and, under
  their fingerprints, the images on the sheets, the reliefs and the 3D models. The panel tells the size both ways; with
  **Without images, reliefs and 3D models**, the file comes out small, but on another computer those will be missing. The project also stays
  in the browser: the file is a copy, to keep safe or to take to another computer. Your fonts and “My tools” do not go
  into it (the letters and the tools used are already in the document). If the archive with resources would be too big
  to open again, the panel says so and it is saved without them.
- **Open a file…** brings a `.cvs2` file into the list as a new project, with its images, reliefs and 3D models put into
  the browser; it overwrites nothing (a name already in use gets “(2)”). A file that is not a project, a damaged one or one
  saved by a newer version of the app is refused, with the reason. A `.cvs2` **dropped on the canvas** opens the window
  with the question “Bring … into the list?”: **Bring it** does the same. The **plain document** of a project also
  opens (`.json`, or `.json.gz`, as a report attaches it): it enters the list under the file's name, without images,
  reliefs and 3D models.
- **The project linked to a file** (in Chrome and Edge). “Save as a file…” opens the browser's save dialog: you choose
  where the file lives, and the project stays **linked** to it. The same for a `.cvs2` brought in with “Open a file…”.
  From then on, **`Ctrl+S`** (“Save to file”, also from **Search commands**) writes the project to its file again,
  with no dialog; the bottom bar says “Saved to …”. The project still lives in the browser and saves itself: the file
  is its up-to-date copy on disk.
  - The card names the file and says whether it is **up to date** or the project **has changes newer than the file**.
    **Unlink** breaks the link; the file stays on disk, as it was.
  - On a linked project, the panel has **Save to “…”** (its file, with the checkbox as it is now) and **Save as another
    file…** (the link moves to the new file; the old one stays).
  - After a reload, the browser may ask again for permission to write to the file: choose “Allow”. Without it, nothing
    is written, and the bottom bar says so.
  - If the file **has changed on disk** since the last save made from here (another program, another computer),
    `Ctrl+S` does not overwrite it: it asks. **Write over it** replaces it; to see first what is in it, bring it in with
    “Open a file…”. A file deleted from disk is written again.
  - If an image, a relief or a 3D model of the project is **missing from the browser**, `Ctrl+S` and “Save to…” take it
    from the linked file. If it is not there either, it asks before writing: **Save without them** writes the copy without
    what is missing, **Cancel** leaves the file as it was. The same missing items are not asked about again at the next
    `Ctrl+S`. The same for “Save to account”, which takes from your account what the account already has.
  - On a project that is not linked, `Ctrl+S` opens the “Save as a file…” panel. The copy of a project (“Duplicate”),
    an old version opened alongside and a plain document (`.json`) are not linked. Firefox and Safari have no link: the
    file is downloaded, as before.
- **Versions**, on the project open in this tab, shows its kept versions (the browser keeps the last 20), the newest
  on top, marked **the current one**: the version number, when it was written and which action wrote it (Add
  rectangle, Undo…). **Open as a new project** brings an old version into the list, alongside, as
  “<name> (version N)”; the current project stays as it was. An old version is never put over the project. A version
  written before the app kept these notes shows only its number.
- **Projects in your account.** With your account open, the window has the **In my account** section: the projects saved
  there, with the version and size of each, and the space used out of the account's. Nothing syncs by itself.
  - **Save to account**, on a project, uploads its current state as a new version of the project in your account (the
    first time, a new project there). It uploads the document with the card's drawing and only the images, reliefs and 3D
    models the account doesn't have yet: a relief used by several projects is uploaded once. The account keeps the last
    10 versions of each project.
  - **Bring here** brings a project from your account into this browser, as a new project (nothing is overwritten), with
    the resources not yet here. The brought project is **linked** to the one in your account: “Save to account” then
    writes the next version there.
  - The card of a linked project says whether it is **up to date**, **newer here** (you worked since the last save to the
    account), whether **a newer version is there** (someone worked on another computer), or both.
  - If the account has a newer version than the one seen here, “Save to account” asks: **Write as new version** (the one
    there stays in the account's list of versions) or **Bring the one from the account as a new project**. Nothing is
    merged.
  - Without the right to write to the account (for instance with an expired plan), the projects there can only be
    brought here.
  - **Versions (N)**, on a project in your account, shows the versions kept there, newest first. **Bring as a new
    project**, on an older one, brings it alongside, as “<name> (version N from the account)”, **not linked** to the
    account: the project there doesn't change.
  - **Delete from account** moves the project to the **Account trash**, where it can be **restored** for 30 days; after
    that it leaves by itself. **Delete for good…**, after a question, removes it from the account at once. The project in
    the browser stays: saved to the account again, it becomes version 1 there.
  - How much space each account has for projects is set by the operator (500 MB by default).
  - **On a phone**, with your account open, the app starts with the projects in your account (if the sheet is empty). A
    project brought from the account is read-only there (you change it on a computer), and **Send to machine**, on its
    card, computes the program and takes it to the Machine window, where you connect over WiFi and start. The program is
    the same as on the computer.
- An open project is not deleted: the one of this tab has “Delete” disabled (open another project first), and for one
  open in another tab the window says to close it there.
- A project from Deleted projects, opened again (from its address or from a tab restored by the browser), goes back to
  the list by itself: a project you work in is not deleted.
- The list lives in **this browser**, like the projects: it goes nowhere. If it is lost, it rebuilds itself from the kept
  versions, with the names “Project N”.
- A tab keeps its project across reloads; a new tab opens the last one opened in the browser. The address
  `…#proiect=<id>` opens a project directly.
- **The project's name** is in the browser tab's title (“Shelf · CNC Vector Studio”), so you can tell them apart across
  tabs. Each project also keeps its own active sheet.
- **With a job running on the machine** from this tab, the tab's project does not change (the reload would stop the
  job): “Open” and “Create and open” are disabled, with the reason written at the top; “In a new tab” works.

## The step-by-step test
%% capitol: test

On the test instance, the app's address with `?test` at the end opens the drawing tools test in a floating panel that you
move by dragging its title and collapse with ▾. Each step says what you do
and what you should see; you mark **OK**, **No** or **Skipped** and can write a note. **Snapshot** saves the image of the
board (the drawing, the rulers, the guides, the handles, the toolpath) in the browser: nothing goes to a server. **Download
the report** writes a single HTML file with the results, the notes and the snapshots, to send on. The list at the top goes
to any step. The results stay after a reload too; **Start over** deletes them, after a confirmation.

Also on the test instance, a suggestion for the owner, with a picture of the sheet, is sent from the **Account** menu (see
[The account](#cont)).

## The account
%% capitol: cont
%% acopera: editare.cont, editare.sugestie, editare.admin

The **Account** button in the top-right corner, next to the theme button (its title: “Account: sign in, the plan, reports and
the manual”), opens the account menu. Signed in, the button shows the initials and the first name. At the top of the menu are
the name and today's plan, with the trial days left; without an account, “Not signed in”. The rows:

- **Your account…** (signed in) or **Sign in or create an account…** (no account) opens the account panel, below;
- **Subscription…** (with an open account) opens the subscription panel: the current plan (the trial with the days left, the
  plan, the renewal or end date, a failed payment and how long the plan still lasts), the plans on sale with what they
  include, at the monthly or yearly price, **Choose** (the payment, at Stripe) and **Manage payment and invoices** (the card,
  the invoices, changing the plan, cancelling, also at Stripe). While the payment is a test one, the panel says **TEST MODE**:
  you pay with Stripe's test cards and nothing is charged. Where payment is not switched on yet, the panel says “Payment is
  coming soon”, and the trial and the plans given by the team keep working. The panel needs the internet;
- **My reports** (with an open account) shows your reports, newest first, with their state (sent, in progress, resolved) and
  the team's replies, below;
- **Manual** (`F1`) opens this manual;
- **Report a problem…** (with an open account) sends the team a problem, an idea or a question, below;
- **Send a suggestion…**, only on the test instance (its title: “Send a suggestion: for the owner, with a picture of the
  sheet”), takes a picture of the sheet, keeps it in the browser and opens the `/admin` page on the **Suggestions** tab, in a
  new tab. You sign in with your staff account and write the suggestion, and the picture goes with it; before sending, you
  can remove it. If the browser doesn't open the tab, a message gives you the link to it;
- **Sign out** (signed in) closes the account in this browser.

The menu works from the keyboard too: the arrow keys move between rows, Enter picks, Escape closes it. The account panel and
the reports need internet: without a network they do not open, but the app goes on with the last rights it received.

**Admin.** With a staff account, the **Admin** button appears in the top menu, between the window tabs and the search (its
title: “Administration, in a new tab (staff only)”). It opens the administration page in a new tab, and the project stays open
in the current tab. With a customer account or without an account, the button does not appear; nor on a phone.

- **Report a problem…:** you choose what you are sending (a problem, an idea or a question), write what happened and, if you
  want, tick **Attach a picture of the sheet**. With **Attach the project (so the team can open it)** the open project goes
  too, exactly as you have it, compressed; its size shows under the tick box. At most 10 MB can be attached: a bigger project
  does not go, and without the tick it does not go at all. With **Attach the last steps in the app**, what you did right
  before opening the report goes too (the actions, windows, tools and dialogs, with their results, without the drawing and
  without what you wrote), so the team can retrace the steps. Below the text, **What else goes with the report** shows
  everything else that goes: the app version, the language, the plan, the browser, the fingerprints of the errors in this
  session (only the fingerprints, without the errors' content, so the team can find them in its log) and, with the ticks,
  the steps and the project. **Send** sends it; an account sends at most 10 reports a day.
- **My reports:** a new reply from the team puts a dot on the **Account** button and the number of reports with a new reply on
  the **My reports** row. When you open the list, the new replies are marked, and the sign goes out. A report with the
  project attached shows its size. Resolved reports are deleted automatically, with their picture and project, after the
  retention period (by default one year after they were resolved; see the privacy notice in the account panel).

- **Signing in:** **Sign in with Google**, or the email address and the password, with **Sign in**. **Create account** makes a
  new account with a password and sends a confirmation email; after you open the link in it, press **I have confirmed**.
  **Forgot password** sends a reset email.
- **The trial:** a new account has a 14-day trial, no card, with all functions. It starts at the first sign-in with a confirmed
  address (with Google, the address is already confirmed). The panel shows how many days are left.
- **After the trial:** G-code export and starting the program from the machine panel stop; drawing, operations, the toolpath
  and vector export stay. The team can give a free plan. The machine's manual commands (jog, zero, stop) always stay.
- **Without internet:** the app keeps the rights it received for 7 days (as the team sets it) from the last confirmation, then
  asks for a connection to confirm them again. At every start with a network, the rights are confirmed again by themselves.
- The display **Name** is changed from the panel, and **Sign out** closes the account in this browser.

Without an account, the app works as before. Below, **What data we keep** says what we keep about the account (and about the
reports) and why.

## Extensions
%% capitol: extensii
%% acopera: extensii.buton, extensii.trimite-selectia, extensii.biblioteca, extensii.din-fisier, extensii.easy3draw

An extension adds a window of its own to the app, for example Easy 3Draw. It isn’t part of the app: you install
it, and the app’s interface stays the same.

- The **Extensions** button (the puzzle piece next to the instance name) opens the menu: the installed extensions, each
  with its icon (one without an icon has the puzzle piece), then **Extension library…**. A click on an extension opens its
  window, and its icon is on its tab too. An installed extension also opens from **Search commands** (Ctrl+K): “Open Easy
  3Draw”. A dot on the button says an installed extension has a new version in the library: the app knows it from the last
  time you opened the menu or the library (it asks for nothing at startup), and the dot goes away after you update or remove it. When the library has a newer version of an installed extension, its row shows the
  versions (“18.6.0 → 18.20.0”) and **Update**: it brings the new version in one click, with its data. An open extension saves its
  work first, then reopens by itself at the new version, without changing your window (if you installed it from the Machine
  window, you stay in Machine); if it has changes it cannot save, it asks you first, and **Stay**
  stops the update. If the new version
  asks for something more, a window first says what it asks for and what is new since your version, and there **Update** installs it; at the end, **Open** opens its
  window and **Close** leaves it for later.
- The **Extension library** is a window, opened from the menu or from **Search commands** (Ctrl+K), from anywhere: the
  list on the left, the page of the chosen extension on the right. **Library** shows
  our extensions, published together with the app, for example Easy 3Draw; **Installed** shows the ones in this browser,
  including those that came from outside the library. An extension’s page has its icon and name, who publishes it, the
  version and the size, a few captures (on a desktop, a click on one enlarges it: ← and → go to the others, Escape closes it), the description, **What it can do** (one row for each thing the extension asks for, with the
  most sensitive one, the machine, first and marked) and **What’s new** (with the date of each version, where it is written). The action is at the top of the page: **Install** downloads the package, checks it against its
  fingerprint in the library and keeps it in this browser (it works offline too); **Update to …** brings the new version,
  with its data, and “What’s new” then shows only what appeared since your version; **Open** opens its window; **Remove**
  deletes it, after a question (also while the library has a new version). On a phone, the list and the page come one at a time: a row opens its page, and **Back to
  the list** (‹) takes you back. From the keyboard: ← and → switch the tab, ↑ and ↓ move between the rows of the list,
  Enter opens the row’s page, and Escape closes the library. The library is read each time it opens and needs an internet connection; without one,
  the window switches to **Installed** by itself (installed extensions work as before), and **Try again** asks for the
  library again. With no extension installed, the page shows the two ways from outside the library. A link like
  `…/#biblioteca=trenulet` opens the library on Easy 3Draw’s page; nothing downloads without your click.
- Under the window’s header, **Search extensions** filters the list as you type: it looks in the extension’s name
  (anywhere in it), then in the description, the author and the categories (at the start of a word), ignoring accents and
  capitals; with several words, all of them must be found. Next to the field you see how many are left (“2 of 5”). “/”
  moves to the field, ↓ moves into the list, Enter opens the first extension found, and Escape clears the field first.
  Beside it, **Categories**: the shelves the listed extensions sit on, each with its count (Drawing and shapes, CNC and
  toolpaths, 3D printing, Machine, Toys and models); a click on one shows only its extensions, and **All** shows them
  again. An extension can sit on up to three shelves: its page lists them under the name, and a click on one selects it.
  When the search finds nothing on the chosen shelf but would on others, **Search all categories** says so, with their
  number; **Show all extensions** clears both the search and the shelf. Both last while the window is open, and the text
  you search never leaves the browser. An extension from outside the library sits on no shelf; without internet the
  categories are missing (they come with the library), but the search still works on the names of installed extensions.
- At the end of the list, “From outside the library”: **Install from file (.zip)…** takes a `.zip` package, and **Install
  from address…** asks for the **Package address** (HTTPS), then **Download**; the host must allow downloads from other
  pages, otherwise you download the file yourself and install it from the file. A link like `…/#instaleaza=<address>` opens
  the same window with the address filled in; nothing downloads without your click. A package installed this way comes from
  outside the library, and the window says so. An extension’s `.zip` package dropped on the sheet opens the same confirmation
  window; any other `.zip` archive stays with Import, which says archives can’t be imported.
- Before installing such a package, the window asks you with the extension’s name (“Install “Easy 3Draw”?”) and shows its
  icon, the version, where the package comes from, its files and their size and, if there is one, the version it replaces. Under
  **What it can do** there is one row for each thing the extension asks for (for example, **Data in this browser**: it
  keeps its data in this browser). For a new version that asks for something more, the list **The new version can also**
  comes first, highlighted. **Install** keeps it in this browser (it works offline too); **Cancel** changes nothing. The
  window also says what the browser can’t stop: the extension’s direct browser-to-browser connections (WebRTC); so install
  only extensions you trust.
- A damaged or wrong package is refused in a window of its own, “The package can’t be installed”, with the file name (or
  the address) and the reason, in plain words. **Choose another file…** opens the file picker again, **Another address…**
  takes you back to the address, and **Close** changes nothing. When a package from the library could not be downloaded,
  **Try again** asks for it once more.
- An extension that asked for it keeps its data (for example, its circuits) in this browser, at most 16 MB. A new version of
  it keeps them.
- An extension that asked for it can save files (for example, the G-code or the parts to print) as ordinary browser
  downloads: only data and drawings (`.zip`, `.json`, `.gcode`, `.stl` and the like), at most 64 MB each, never programs
  or pages.
- An extension that asked for it sees whether you are signed in to cvs2, with what name and plan, read-only: it can’t see
  your email, your password or your projects. Easy 3Draw shows it under **Layouts**; signing in or
  out (in another tab too) reaches the extension at once.
- The extension takes the app’s theme: light or dark (the one picked with **Theme**), the colours and the fonts; a theme you
  change reaches the extension at once. Easy 3Draw keeps only its own colours: the table, the wood, the bricks,
  the signal green.
- The extension also gets the app’s language. Easy 3Draw speaks Romanian or English, following **Language** in the
  top bar; when you change the language, it restarts by itself, after saving its work (the layout, the settings, the
  workshop). The comments in the G-code stay in Romanian, as in the app’s own export.
- A click on an extension in the menu opens its window: a tab with its name appears next to **Design** and **Machine** (a
  long name is cut with “…”), and in the menu its row is marked with a dot and “open”. Below it, on the whole screen, sits the extension. Switch to another window any time: the extension stays open, with what
  you did in it, and a drawing command picked from **Search commands** takes you to Design first. **×**, next to its name,
  closes the extension: first it gives it a few seconds to save what it had to save (Easy 3Draw then saves its
  circuit, its settings and its workshop). If unsaved changes are still left, it asks you: **Stay** (or Escape) keeps it
  open, **Close anyway** closes it, and the changes are lost. Likewise, while the extension has unsaved changes, reloading or
  closing the tab asks you, through the browser’s window. After the page reloads, the app reopens the extension you were in;
  one you closed, or one that didn’t start, is not reopened. F1 opens this chapter.
- If an extension doesn’t start, its window says so (“… didn’t start”) and gives you three ways out: **Try again** starts
  it once more, **See in the library** opens its page (where you can update or remove it), and **Close** closes it. Your
  drawing and projects are untouched. Under **Details** are the error, the version and where the package came from, to
  send to its author (**Copy**). The same ways out appear when starting takes over 10 seconds (“… is slow to start…”),
  without stopping it.
- An extension that asked for it can use the machine, through the **Machine** window: it sees its state (the connection, the
  job with its percentage, the loaded program), loads a G-code program, checked like one loaded with **File…** (the Machine
  window writes next to it where it came from), pauses and stops the job. To start or resume the job, it asks you first, in
  a window of the app: which extension asks, which program (the name, the lines, the start of the fingerprint) and what
  resumes. The button that moves the machine can be pressed only after a second, and **No** or Escape send nothing. The
  connection, jogging, zeroing, probing, unlocking, manual commands and continuing after a stop in the program stay in the
  Machine window. On the live instance, extensions don’t use the machine for now.
- Such an extension can also send a whole job (for example, “Send to cvs2” in Easy 3Draw): it comes in the
  **Incoming job** dialog, like one from an app opened next to it, with the extension as its origin.
- An extension with the **Parts to the printer** permission sends parts to the 3D printer (the Printer chapter).
- **While the machine is moving** (a started job, also on hold, at a pause in the program or at a tool change; or a procedure
  you started: probing, jogging, homing; also while the spindle runs, or while a command has no answer yet and the machine
  hasn't sent its state after it; also after a connection lost while the machine could still be moving, until you reconnect
  it stopped or press **The machine has stopped** in the Machine window), no request from an extension changes the window or
  opens a dialog: **Stop** and **Pause** stay at hand. So does an extension link opened in this tab (an install, a library
  page): it waits in the band, “Link”, with **Open**. The requests wait in the extensions band, in the bottom bar, each with
  “Extension” (with its mark, if it is installed), “Application” or “Link” before the text, never cut, then the extension's
  name and “(extension)”: parts sent to the printer (**Open Printer**; the Printer tab also gets a
  mark), a proposed drawing (**Open Import**), a sent job (**See the received job**), a start, a resume or a program replacement
  that asks for confirmation (**See the request**), the question asked when it closes with unsaved work (**See the
  question**; **×** is **Keep it open**), a file it wants to download (**Download**: the browser may then open its “Save as”
  window, over the page; **×** is **Dismiss the file**), or its window, when it sent no parts to **From Easy 3Draw…** (**Show
  the extension**). A job sent by the app that opened this tab (the Machine chapter) waits there too, with its name and “(the
  app that opened this tab)”. Only the latest request of each kind stays: a new one replaces the earlier one and says so (“sent … again”).
  **×** dismisses it (for example, **Dismiss the parts**). The band stays on a single row and doesn't move or cover anything in
  the Machine window: with one request, its text is cut with “…” (whole when you hold the mouse on it); from two requests, or on
  a phone, the band is a single button, “N extension requests”, which opens the list above it, without covering **Stop**,
  **Pause** or the connect buttons (the list stays between them and the bottom bar, or above them); Escape or a click outside
  closes it. The drawing and the file stay in the band after the extension closes; the job, the confirmation, the question and
  the request to show it go with it, and its parts too, with a notice: the extension has closed, so the parts never reached
  the printer (**Got it**; open it again and send them once more). When the extension starts again (it asks for that, or you
  install a new version over it), the notice says it “started again”. Notices stay one per extension, side by side, until you
  close them. A request the app can no longer open when you click it (for example, the proposed drawing, with
  the tab switched to read-only in the meantime) goes away with nothing else. Parts sent to the printer while another dialog
  is open wait in the band too, so they aren't lost. While the **Incoming job** dialog is open, a new job from the extension doesn't change it (the extension
  gets “busy”), and **No** and Escape always close it, also while the files are being checked. A program an extension sends
  over another one is read only when you click **See the request**; while the machine is moving, one put into an empty sender
  is refused (“in-miscare”), and if you start the machine while it is being read or checked, it is not loaded. A click on
  **See the request** (or on **Open Printer**) only starts reading and checking the program (or the meshes): while that
  lasts, the button says “Getting ready…”, and the check does not freeze the page. When it ends, if the machine is still, the
  confirmation (or the Printer window) opens by itself; if it is moving, or not yet known to be still (right after a command),
  the request stays in the band, ready, and the next click opens it at once. Every window opened from the band (the
  confirmation, the incoming job, the closing question, **Import**, the installation, the library, “From Easy 3Draw”) has
  **Stop** at the top, in red, while the machine is moving: the same stop as in the Machine window; Escape stays **No** (or
  closing the window), and the focus stays on **No**. While a job runs, the click no longer reads the program: the extension
  gets “in-lucru”. Right after a command, the
  request waits up to a second for the machine's next status. A program you load with **File…** while the extension is reading its program stays yours: the
  extension's request is refused (“schimbat”), and if it sends it again, it asks you first. Likewise, the meshes sent to the
  printer are read only when the request opens, and the Printer window opens by itself only if the machine is still stopped
  after the read; otherwise the parts wait in the band. Meshes that, once read, cannot be read (a damaged mesh) are reported
  in the band. While the machine is moving, no extension is installed or updated: from
  the menu, the library, a file or a link you get the refusal, “after the job”, with **Close** and Escape; an update started
  with the machine stopped stops if you start a job meanwhile, and the open extension moves to the new version only the next
  time you open it. An install window (and the library page) closes with **Cancel** and Escape at any step, also while the
  package downloads, while the open extension saves its work or while it is being written: the write stops, so the extension
  is not installed; only in the few milliseconds at the end of the write can Cancel no longer undo it. With
  the machine stopped, a request goes straight through, as before, and one of the same kind in the band goes away. An
  extension that closes itself while the machine is moving, with its window in front, leaves you in the Machine window.
- An extension that asked for it receives shapes from the drawing and proposes shapes for the drawing. Choose shapes on
  the sheet: the selection bar shows **Send to extension**, with the name of the open extension (for example, **Send to
  Easy 3Draw**; also in **Search commands**). The chosen outlines go to the extension, in mm, and its window
  opens; Easy 3Draw raises them in 3D, in its workshop, under **From cvs2**. The extension sees the drawing in no
  other way. The other way round, an extension can propose an SVG or DXF file (Easy 3Draw: a board from its CNC
  export, with **Into the cvs2 drawing**): the **Import** window opens, with “Proposed by” and the extension's name, and
  nothing enters the drawing until you press **Import**.
- Easy 3Draw also uses the machine from its CNC export, under **On the machine, through cvs2**: it loads a file,
  starts it (with the question above), pauses, resumes and stops it. The machine’s state sits above the buttons.
- The extension runs isolated: it can’t see your projects or the machine’s port, and it can’t reach the internet; of your
  account it sees only what you allowed it (above); it talks to the app only through what the app gives it. Its name always
  shows with “(extension)” next to it, and a package whose name has quotes, invisible characters or characters that turn the
  text around is refused at installation: an extension can't speak in the app's name.
- An installed extension’s page says where it came from, when, and how much its data takes. **Remove** asks you first and
  says what is lost: the extension and its data in this browser (for example, the saved circuits), which can’t be brought
  back. There, **Remove** deletes it, and **Keep** (or Escape) takes you back to the page.

## Keyboard shortcuts
%% capitol: scurtaturi

A window opened from the keyboard (a key, or Enter on a row of the palette or of a menu) returns focus, when it closes, to
the button you opened it from, so Tab carries on from there. Opened with the mouse, it leaves focus on the page, so the
drawing keys (R, the arrows) work at once.

| Key | What it does |
|---|---|
| `Ctrl+Z` | Undo |
| `Ctrl+Y`, `Ctrl+Shift+Z`, `Ctrl+Shift+Y` | Redo |
| `Ctrl+D` | Duplicate |
| `Ctrl+X` | Cut |
| `Ctrl+C` | Copy |
| `Ctrl+V` | Paste |
| `Ctrl+Shift+V` | Paste in place |
| `Ctrl+G` | Group |
| `Ctrl+Shift+G` | Ungroup |
| `Ctrl+J` | Join paths |
| `Delete` | Delete selection |
| `Ctrl+K` | Search commands |
| `Ctrl+,` | Settings |
| `Ctrl+O` | Projects |
| `Ctrl+S` | Save to file (the project linked to a file; otherwise, the “Save as a file…” panel) |
| `Home` | Show the whole sheet |
| `PageUp`, `PageDown` | Previous sheet, Next sheet (the active sheet, along the list of sheets) |
| `T` | Show toolpath |
| `V` `S` `N` `K` `B` `R` `O` `E` `L` `A` `P` `X` `D` | the tools: Select, Transform, Nodes, Knife, Pen, Rectangle, Circle, Ellipse, Line, Arc, Polygon, Text, Dimensions (the key is also written in the button's corner; Dimensions sits in the bar's extension) |
| `M` | the Dimensions tool, on Measure |
| `Shift+H`, `Shift+V` | Flip horizontally, Flip vertically |
| the arrow keys | move the selection 1 mm (Shift: 10 mm, Alt: 0.1 mm); in the 3D view, rotate the sheet |
| `Alt+←`, `Alt+→` (in the Text tool's text) | the space between selected letters, 0.1 mm tighter / looser |
| `Shift` + click, `Shift` + drag | add to the selection (on a click, a shape already chosen leaves it) |
| `Shift+L` | turns snapping on or off, also while dragging |
| `Alt`, while dragging a shape, a guide or a node (and with Pen) | inverts snapping |
| `Shift` / `Ctrl` / `Alt`, while dragging a handle (Transform tool) | proportional on any handle / free on any handle / about the anchor (the centre by default); they can be held together, and with Shift and Ctrl, Shift wins |
| double-click on the anchor target (Transform tool) | the anchor back to the point chosen in the picker |
| `Shift` / `Ctrl` / `Alt`, while drawing | square, circle, 15° steps / no proportion (the circle becomes an ellipse) / from the centre (the line, from the middle) |
| `Delete`, `Backspace` (with the Nodes tool and a node chosen) | removes the chosen node |
| `Delete`, the arrow keys, `Esc` (with the Dimensions tool and a dimension selected) | delete the dimension / move its line / let it go |
| `Enter` (with the Dimensions tool, on Measure) | keep the measurement as an aligned dimension; with the pointer on a corner, its angle |
| `Enter` (with the Pen tool) | finishes the path you started |
| `Ctrl+Z`, `Ctrl+Y` (with the Pen tool and a path started) | undoes / redoes the last step of the path |
| `Ctrl+Shift+Z` (right after a path finished with the Pen) | reopens the path, with its steps |
| `Backspace`, `Delete` (with the Pen tool and a path started) | removes the last node placed |
| `Alt`, while you drag a handle (Nodes tool) | splits the node's handles; on split ones, joins them again |
| `Esc` | cancels the shape or path you started, lets go of the chosen node, goes back to Select, closes the 3D view and the windows |
| `F1` | the manual, at the current chapter |
| `F6`, `Shift+F6` | moves through the areas of the screen, forward or back: the top menu, the top bar, its extension, the tools (in Workshop), the drawing, the buttons on the board (in Workshop), the selection bar, the panels, the bottom bar; in Machine, the menu and the window. Focus goes to the area's first button; in the drawing, the editing keys work again. An area that isn't shown is skipped |
| `Shift+F10`, the Menu key | the right-click menu, on the selection (with nothing selected, in the middle of the sheet); the arrow keys move between rows, Enter picks, Esc closes it. In a field, the key stays the field's |

On a Mac, `Ctrl` is `⌘`.
