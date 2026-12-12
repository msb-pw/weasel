# 41. Time and the animator

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Clocks hold time; the animator moves values toward targets on one frame loop. Offsets add, holds stand in, and
    leaving never moves the value.

    The example: A side example: a panel that eases open, and a readout driven by a spring.

    Reference: the [ontology](ontology.md), [§8.1](ontology.md#81-clocks-clock),
    [§8.2](ontology.md#82-the-animator-animator), and [§8.3](ontology.md#83-targets-and-holds-animator). Also draws
    on: `ClockDemo`, `AnimatorDemo`, `EasingsDemo`, `blits-seam.md`.

- A clock
    - A position moved by a rate; seeking, loops, and shown time.
    - A registry of clocks on one frame loop, stopped while unseen.
- The animator
    - `useAnimator`; pause, time scale, and running backward.
- Primitives
    - `tween`, `spring`, `decay`, `physics`, `loop`, `stagger`.
- Targets
    - A value with a committed state and a shown state.
    - Offsets add: an animation commits its destination first and shows the distance left.
    - Interrupting: a second animation bends the first; a spring picks up the velocity.
- Holds
    - A value shown in place of the committed one; weights and partial axes.
- Leaving
    - Cancel and release never move the value.
- Many values
    - Target tables.
- Elements
    - `createElementTarget`, and handing a run to the compositor.
- The kernel underneath
    - blits: what it does and where the seam is.
- The example
    - UI motion first, with no scene involved.
