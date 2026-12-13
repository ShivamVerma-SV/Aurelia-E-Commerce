# User interface

The storefront uses deep navy, warm neutral surfaces and product photography. The same type scale and spacing carry over to account, checkout, and administration pages. The home page uses Instrument Serif for the display heading and DM Sans for forms, navigation, and product information. Both fonts are served locally.

| Token | Value | Use |
| --- | --- | --- |
| Navy | `#002060` | Primary interaction and hover |
| Ink | `#0B1F42` | Text, navigation and primary buttons |
| Paper | `#FCFBF8` | Main background |
| Tint | `#F0EEE7` | Banners, table headers and quiet surfaces |
| Rust | `#AA4C30` | Focus outline and wordmark accent |

The customer navigation follows catalogue, product details, bag, checkout, and order history. The administrator has a direct path from the dashboard to catalogue edits, category management, inventory, and orders. Native forms, buttons, links, and confirmation dialogs support keyboard navigation. Inline feedback and live notifications surface validation, loading, and operation results.

## Live captures

The browser tests captured these screens from the local Angular, Spring Boot, and MySQL application with seeded products and test accounts.

- [Storefront](screenshots/storefront.webp) and [mobile storefront](screenshots/storefront-mobile.webp)
- [Shopping bag and GST breakdown](screenshots/shopping-bag.webp)
- [Cash on Delivery confirmation](screenshots/order-confirmation.webp)
- [Administrator dashboard](screenshots/admin-dashboard.webp)

## Storefront assets

Built-in ImageGen produced product imagery for the fictional demo catalogue. The bundled [WebP files](../frontend/public/images) cover the hero, Transit Pack, Field Bottle, Studio Headphones, and Utility Pouch.

**Hero prompt**

> Wide landscape editorial retail photograph. A single beautiful deep olive technical canvas commuter backpack, understated streamlined rectangular shape with a subtle red cord zip pull, on a rough limestone plinth in an urban concrete architectural setting, sunlight from upper right, deep muted shadows, architectural lines, palette of warm grey stone and olive. Product on right two thirds, texture sharp and true to life. No people, no text or marks. Premium independent everyday carry retailer, natural editorial magazine photography.

**Product prompt**

> One seamless 2x2 contact sheet with four exactly equal square quadrants and zero gutters. Product mockup photography, overhead angled premium ecommerce product on warm offwhite stone paper, muted palette, natural side shadows. Each completely distinct item centered well inside its own quadrant with ample margins to allow cutting the sheet into four square images. Top-left deep olive technical canvas commuter backpack with a red cord zip pull. Top-right brushed silver insulated water bottle with a black cap. Bottom-left sleek charcoal wireless over-ear headphones, bottom-right neatly arranged indigo ripstop rectangular cable organizer pouch with a subtle zipper. Identical studio paper behind each, realistically textured items. No text, no logos, no graphics or divider lines.
