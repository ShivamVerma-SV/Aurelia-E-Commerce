INSERT INTO categories (id, name) VALUES (1, 'Bags'), (2, 'Travel'), (3, 'Tech');

INSERT INTO products (category_id, name, description, image_url, price, stock, active)
VALUES
    (1, 'Utility Pouch', 'A compact ripstop organizer for chargers, cords, and the small essentials that tend to disappear in your bag.',
        '/images/utility-pouch.webp', 890.00, 18, TRUE),
    (3, 'Studio Headphones', 'Charcoal over-ear wireless headphones with cushioned ear cups for work, commutes, and quiet hours.',
        '/images/studio-headphones.webp', 4990.00, 4, TRUE),
    (2, 'Field Bottle', 'A brushed stainless steel insulated bottle with a sturdy carry loop and a screw-top lid.',
        '/images/field-bottle.webp', 1290.00, 26, TRUE),
    (1, 'Transit Pack', 'An olive canvas daypack with a cushioned back, a zippered front pocket, and room for daily carry.',
        '/images/transit-pack.webp', 3490.00, 14, TRUE);
