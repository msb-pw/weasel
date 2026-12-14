# 46. Scales, charts, and simulations

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Scales map data to positions; marks are nodes that keep their data; a simulation moves nodes without owning
    them.

    The example: Stoat gets a chart as a node, edited by dragging its bars; a force layout is a side example.

    Reference: the [ontology](ontology.md), [§8.8](ontology.md#88-simulation-simulation),
    [§8.9](ontology.md#89-data-joins-d3), and [§10.2](ontology.md#102-scales-and-charts-scale-plot). Also draws on:
    `ScaleDemo`, `PlotKindsDemo`, `PlotXyChartDemo`, `ForceGraphDemo`, `D3SortableDemo`.

- Scales
    - Values onto a range and back; the kinds; ticks.
    - A scale answers in the geometry it lives in.
- Marks
    - A mark is a node that keeps its datum.
- A chart is a node
    - A group holding its spec, with its marks under it.
    - Chart kinds, and compiling a spec to marks.
- Editing a chart on the canvas
    - Dragging a mark writes the spec.
- Data joins
    - `d3Bind`: enter, update, exit over scene nodes; transitions.
- Simulations
    - An integrator with d3-force's protocol; the kit never writes to the scene for you.
    - Committing one op when it settles.
- The example
    - A bar chart on the page.
