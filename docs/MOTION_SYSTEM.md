# Motion system

The shared campaign controller rotates Field, Grid and Drift every 6.5 seconds. Chapter buttons and arrow keys work alongside a Play/Pause control and an elapsed-time line. Rotation pauses offscreen, when the tab is hidden and during interaction with chapter controls or product links. The reduced-motion setting starts the campaign paused. The selected artwork decodes before the new frame wipes over the previous one.

The shared motion module registers GSAP Core, ScrollTrigger and Flip from local assets. The homepage's six Object Studies pin on viewports at least 900px wide and 640px tall. ScrollTrigger scrubs alternating photo wipes and updates the chapter index. The index can take the visitor directly to any object. Narrow and short screens use inline object panels and a light photo parallax. Reduced motion shows all six scenes in normal reading order and keeps navigation as ordinary section links.

Card photos reveal a specific alternate composition on hover and offer an Angle button for touch and keyboard use. Flip handles collection reordering and Studio tile changes. Shopping controls update independently of animation.

The Shopify theme uses the shared campaign and six-study motion alongside native product links and gallery media. Merchants can disable automatic rotation. Use the `custom.alternate_view` image metafield or the second product image for a card's alternate composition. The Theme Editor suppresses autoplay and pinned scenes. Responsive GSAP contexts revert inline motion and pin spacing when the layout or motion preference changes.
