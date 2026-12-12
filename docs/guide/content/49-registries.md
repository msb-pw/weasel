# 49. Registries

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Where registered things live, who can see them, and how to read a registry back.

    The example: A side example: a panel that lists every action, tool, and binding live on the canvas.

    Reference: the [ontology](ontology.md), [§2.3](ontology.md#23-registries-registry) and
    [§15.3](ontology.md#153-the-registry-catalog). Also draws on: `RegistryDemo`, `ToolReflectionDemo`.

- Why registries
    - Data that survives JSON needs names for functions.
- The catalog
    - A table of registries by scope: module, scene, provider, component, renderer.
- Registrants and shadowing
    - Stacking per id; what unregistering restores.
- Reflection
    - Listing, subscribing, and describing: how palettes, menus, and devtools read the same data.
- Isolation
    - Two hosts on one page.
- The example
    - A live registry inspector.
