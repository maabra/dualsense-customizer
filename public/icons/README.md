# Part pictures

`dualsense-parts-v2.webp` holds the pictures shown on the part cards. They are rendered from the supplied controller model by `scripts/render-part-icons.mjs` (`npm run part-icons`), not image-generated, and are not official Sony UI assets.

Each picture is centered on its visible pixels and scaled equally on both axes in a 264×198 cell. The order is defined by `iconKeys` in `src/part-icons.js`: the eight groups, then the individual pieces.

Three things differ from the controller on purpose. Black parts are drawn in graphite so they stand out on the dark cards, button symbols have more contrast, and the stick and trigger pairs sit closer together so they can be larger.
