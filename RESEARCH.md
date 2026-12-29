# Research

Statuses used in the app: **Verified** = stated in the workshop manual for the 8E platform. **Reference-based** = from a related source, not confirmed for this exact car. **Illustrative** = shows the principle. **Not verified** = no reliable value, or sources disagree.

All sources were read for facts. No text, drawing, photograph or 3D model from them is included in this project.

## Sources

| Source | Used for | Confidence |
| --- | --- | --- |
| Workshop manual "A4 Mk2" (covers 8E, B6 and B7): [window frame and regulator](https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/front_door_central_locking/front_door/removing_and_installing_window_frame_and_window_regulator/), [glass](https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/front_door_central_locking/front_door/removing_door_window_from_window_regulator/), [motor](https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/front_door_central_locking/front_door/removing_and_installing_window_regulator_motor/), [installing the frame](https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/front_door_central_locking/front_door/installing_window_frame/) | Construction of the door, order of work, torques, initialisation | High, but a third-party copy with at least two errors (below) |
| [1A Auto guide](https://www.1aauto.com/how-to-replace-front-power-window-regulator-2003-08-audi-a4/video/51834) | Door trim, speaker, connectors, some drive sizes | Medium. Filmed on a 2007 (B7) car |
| [Valeo 850596 listing](https://www.amcarparts.co.uk/valeo/668983-window-regulator-valeo-850596-for-audi-seat-a4-exeo-oe-8e0837461b-3276428505961) | Front left regulator without motor, 8E0 837 461 B/C, lists the A4 B6 Avant (8E5) | Medium. Seller data |
| [You.S kit F-0077-N2](https://you-s.de/AUDI-A4-Avant-8E5-B6-Fensterheber-Reparatursatz-Seilzug-Vorne-Links) | A cable kit exists for the 8E5; contents not itemised | Medium. Seller data |
| [TheCarSpec](https://www.thecarspec.net/car-detail/audi-a4-avant-b6-8e-19-tdi-130-hp-2001) | Exterior dimensions, tyres, engine codes | Medium. Aggregator |
| [Four-view drawing](https://getoutlines.com/blueprints/240/2004-audi-a4-b6-(typ-8e)-avant-wagon-blueprints) | Proportions and shutlines, measured | Medium. "Creative Commons", variant not stated, so not shipped |
| [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Audi_A4_Avant_B6) | Surface shape, lamps, trim (viewed only) | High for appearance |

## Vehicle data

Length 4548 mm, width 1772 mm, height 1428 mm, wheelbase 2650 mm, tracks 1528 / 1526 mm, tyres 195/65 R15, load volume 442–1184 l, engine 1896 cm³, 96 kW, codes AVF or AWX. Some sources give a height of 1440 mm for 2003–04 cars; roof rails may explain the difference.

## Door and window regulator

Verified from the manual:

- The window frame is a separate part. It carries glass and regulator and lifts out of the door upwards as one assembly.
- Two parallel guide rails, bolted to the frame at the top (countersunk, 6 Nm) and to the inner sheet at the bottom (6 Nm). They must run parallel to the B-pillar guide.
- Glass is held by two hexagon-socket bolts, 4 Nm.
- The motor sits on the inner sheet with three T30 bolts, 3.5 Nm, and can be removed with the window in any position.
- Frame bolts 4, 6 and 9: 32 Nm; 6 and 9 are fitted bolts.
- Initialisation: ignition on, then off; raise the window fully and hold the switch for about 2 seconds.

Conflicts and gaps:

- **Bolt 8:** 10 Nm in the call-out, 32 Nm in the text. Left open in the app.
- **Bolt 10:** 10 Nm in the text only.
- The installation sequence names a bolt "3", which is the door itself in the drawing. Probably a printing error.
- Motor bolts T30 (manual) or T25 (1A Auto). The app follows the manual.
- Speaker screws T35 on removal and T25 on refitting in the same guide. Left open.
- No torque for the trim screws, no clip positions, no cable length, winding direction or tension were found.

## What in the 3D model is measured, estimated or illustrative

| Part of the model | Basis |
| --- | --- |
| Body proportions, window line, shutlines, wheel positions | Measured from the drawing (low resolution; expect errors of 1–2 cm) |
| Surface curvature, lamps, bumpers, grille | Estimated from photographs |
| Door layout: frame, rails, motor, openings, bolt positions | Position follows the manual's drawings; all sizes estimated |
| Glass curvature (radius 1.25 m) and travel (0.40 m) | Estimated |
| Trim clips, tension springs, wiring runs, cable routing, broken cable | Illustrative |
| Interior, engine bay, underbody, wheel design | Representative |

## Materials

| Property | Basis |
| --- | --- |
| Reflectance of aluminium, chromium, iron, stainless steel, zinc and copper; tyre rubber; refractive index of glass and polycarbonate | Published values from [PhysicallyBased](https://physicallybased.info/), released under [CC0 1.0](https://github.com/AntonPalmqvist/physically-based-api). Lacquered, oxidised or plated parts use a reduced value, estimated |
| Paint names and codes: Light Silver LY7W, Dolphin Gray LX7Z, Ebony LZ9W, Moro Blue LZ5J, Garnet Red LZ3F, Cambridge Green LZ6E | [Touch-up paint list for the 2004 A4](https://www.automotivetouchup.com/touch-up-paint/audi/2004/a4). A retailer's list; it does not say which colours the Avant was sold in |
| Paint tints on screen | Estimated by eye. No colour measurement was available |
| Grain, weave, felt, casting and zinc textures | Original work, modelled at true scale and baked in Blender. Yarn width, grain size and relief depth are estimated |
| Tyre size on the sidewall (195/65 R15) | Vehicle data above. Tread pattern is generic, no maker is shown |
| Colours of cabin trim and plastics | Estimated from photographs |

## Models considered but not used

- CGTrader listings: the pages only returned a bot check, so neither licence nor content could be confirmed.
- 3DCADBrowser and similar: paid.
- No freely licensed model of a B6 **Avant** with separate door internals was found. All geometry is therefore original work generated by `scripts/blender`.

## Not accessible

CarSized, ECS Tuning, autodoc club, AudiWorld and Audizine refused automated access and were left alone. The factory page for the front door trim (repair group 70) was not found. Audi erWin and partslink24 require an account.
