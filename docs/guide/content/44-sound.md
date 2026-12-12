# 44. Sound

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    An audio engine that books sound ahead on the audio clock, with synth voices, buses, and positions in space.

    The example: A side example: Boxes clicks when a box snaps, and a lab plays a pattern.

    Reference: the [ontology](ontology.md), [§8.10](ontology.md#810-sound-audio). Also draws on:
    `packages/audio/README.md`, `AudioDemo`, `ScoreDemo`.

- Why frames cannot trigger sound
    - Lookahead scheduling on the audio clock.
- The engine
    - Voices, buses, loading, and playing.
- Synth voices
    - Notes and noise; worklet voices.
- Patterns and notes
- Space
    - Positions in 2D and 3D.
- Effects and analysis
- Sound from an action
    - Where in the pipeline a sound belongs.
- The example
    - A snap click.
