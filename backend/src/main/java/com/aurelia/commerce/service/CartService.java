package com.aurelia.commerce.service;

import java.util.function.Consumer;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.aurelia.commerce.cart.GstPricing;
import com.aurelia.commerce.cart.ShoppingCart;
import com.aurelia.commerce.dto.CartDtos.*;
import com.aurelia.commerce.entity.Product;
import com.aurelia.commerce.exception.CommerceException;
import com.aurelia.commerce.repository.CartRepository;
import com.aurelia.commerce.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private final CartRepository carts;
    private final ProductRepository products;
    private final GstPricing pricing;

    public CartService(CartRepository carts, ProductRepository products, GstPricing pricing) {
        this.carts = carts;
        this.products = products;
        this.pricing = pricing;
    }

    @Transactional(readOnly = true)
    public Summary get(long customer) {
        return summary(new ShoppingCart(carts.items(customer)));
    }

    @Transactional
    public Summary add(long customer, Add form) {
        return changeQuantity(customer, form.productId(), cart -> cart.add(form.productId(), form.quantity()));
    }

    @Transactional
    public Summary update(long customer, long product, Update form) {
        return changeQuantity(customer, product, cart -> cart.update(product, form.quantity()));
    }

    @Transactional
    public Summary remove(long customer, long product) {
        carts.lock(customer);
        var cart = new ShoppingCart(carts.items(customer));
        cart.remove(product);
        carts.remove(customer, product);
        return summary(cart);
    }

    @Transactional
    public Summary clear(long customer) {
        carts.lock(customer);
        var cart = new ShoppingCart(carts.items(customer));
        cart.clear();
        carts.clear(customer);
        return summary(cart);
    }

    private Summary changeQuantity(long customer, long product, Consumer<ShoppingCart> update) {
        carts.lock(customer);
        var cart = new ShoppingCart(carts.items(customer));
        update.accept(cart);
        var summary = summary(cart);
        var line = summary.items().stream().filter(item -> item.productId() == product).findFirst().orElseThrow();
        if (!line.available()) {
            throw CommerceException.conflict("Only " + line.stock() + " available for " + line.name() + ".");
        }
        var changed = new ShoppingCart.Line(product, line.quantity());
        carts.save(customer, changed);
        return summary;
    }

    private Summary summary(ShoppingCart cart) {
        var lines = cart.lines();
        var ids = lines.stream().map(ShoppingCart.Line::productId).toList();
        var index = products.findByIdIn(ids).stream().collect(Collectors.toMap(Product::id, Function.identity()));
        var items = lines.stream().map(line -> {
            Product product = index.get(line.productId());
            if (product == null) throw CommerceException.missing("Product not found.");
            int stock = product.active() ? product.stock() : 0;
            return new Item(product.id(), product.name(), product.imageUrl(), product.price(), line.quantity(),
                    line.amount(product.price()), stock, stock >= line.quantity());
        }).toList();
        return new Summary(items, pricing.calculate(items.stream().map(Item::amount).toList()));
    }
}
