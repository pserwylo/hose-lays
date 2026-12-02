# Project description

This is a tool to help firefighters learn about pressure loss in hoses.
They can build a graph, which represents hose lays from hydrant -> pump -> branches, with other connections possible (couplings, gatedY valuves, etc).

By adding more hoses, the pressure drop due to friction loss increases.
By simulating using bigger hoses, or dual laying hoses, they can learn how to more effectively get water to a fire.

The tool should be simple:
 * From a blank canvas to a simple hose lay (hydrant -> pump -> branch) should only take a few clicks.
 * Editing hose lays should be intuitive - e.g. changing the width of hoses or adding new hose.
 * It is NOT meant to be realistic. During a real fire fight it is hard to change hoses once connected and charged. In this simulation it should be easy to do.

The tool should be mobile first. Firefighters will use it on the training ground or in the station.

Friction loss rules are approximate rules of thumb:
 * Doesn't yet take into account altitude changes.
 * 38mm hose - flow rate 0-250LPM - 100kPA pressure loss per 30m length.
 * 38mm hose - flow rate 250-500LPM - 250kPA pressure loss per 30m length.
 * 64mm hose - flow rate 0-500 - 50kPA pressure loss per 30m length.
 * 64mm hose - flow rate 500-1000 - 100kPA pressure loss per 30m length.
 * Loss is interpolated smoothly between these anchors (not stepped at the
   boundaries), so a pressure-driven branch has a single operating point.
 * Pump can't go above 1400kPa (hose is typically only tested to this pressure).
 * Assume hydrants provide 800kPa static pressure for now.
