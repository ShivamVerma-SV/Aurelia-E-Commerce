package com.aurelia.commerce.service;

import java.util.ArrayList;
import java.util.List;

import com.aurelia.commerce.cart.GstPricing;
import com.aurelia.commerce.cart.ShoppingCart;
import com.aurelia.commerce.dto.CatalogueDtos.Listing;
import com.aurelia.commerce.dto.OrderDtos.*;
import com.aurelia.commerce.enums.OrderStatus;
import com.aurelia.commerce.exception.CommerceException;
import com.aurelia.commerce.repository.CartRepository;
import com.aurelia.commerce.repository.InventoryRepository;
import com.aurelia.commerce.repository.OrderRepository;
import com.aurelia.commerce.repository.OrderRepository.Header;
import com.aurelia.commerce.strategy.PaymentMethod;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class OrderService {
    private final CartRepository carts;
    private final InventoryRepository inventory;
    private final OrderRepository orders;
    private final GstPricing pricing;
    private final PaymentMethod payment;

    public OrderService(CartRepository carts, InventoryRepository inventory, OrderRepository orders,
                        GstPricing pricing, PaymentMethod payment) {
        this.carts = carts;
        this.inventory = inventory;
        this.orders = orders;
        this.pricing = pricing;
        this.payment = payment;
    }

    @Transactional
    public Details checkout(long customer, Checkout form) {
        carts.lock(customer);
        var previous = orders.findRequest(customer, form.requestKey().toString());
        if (previous.isPresent()) return details(header(previous.get(), customer));

        var lines = new ShoppingCart(carts.items(customer)).lines();
        if (lines.isEmpty()) throw CommerceException.conflict("Add something to the cart before checkout.");

        var stock = inventory.lock(lines.stream().map(ShoppingCart.Line::productId).toList());
        List<Item> snapshots = new ArrayList<>(lines.size());
        for (var line : lines) {
            var product = stock.get(line.productId());
            if (product == null || !product.active() || product.quantity() < line.quantity()) {
                String name = product == null ? "A product" : product.name();
                throw CommerceException.conflict(name + " is no longer available in the requested quantity.");
            }
            snapshots.add(new Item(product.id(), product.name(), product.price(), line.quantity()));
        }
        var totals = pricing.calculate(snapshots.stream().map(Item::amount).toList());

        for (var item : snapshots) inventory.adjust(item.productId(), -item.quantity());
        long id = orders.insert(customer, form, payment.code(), totals, snapshots);
        carts.clear(customer);
        return details(header(id, customer));
    }

    public Listing<OrderSummary> list(long customer, int page, int size) {
        return list(customer, null, page, size);
    }

    public Listing<OrderSummary> list(long customer, OrderStatus status, int page, int size) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Invalid order pagination.");
        }
        return orders.list(customer, status, page, size);
    }

    public Details get(long id, long customer) {
        return details(header(id, customer));
    }

    public Dashboard dashboard() {
        return orders.dashboard();
    }

    @Transactional
    public Details cancel(long id, long customer) {
        return transition(id, customer, OrderStatus.CANCELLED);
    }

    @Transactional
    public Details changeStatus(long id, OrderStatus status) {
        return transition(id, 0, status);
    }

    private Details transition(long id, long customer, OrderStatus status) {
        if (!orders.lock(id)) throw CommerceException.missing("Order not found.");
        var current = header(id, customer);
        var previous = current.summary().status();
        if (previous == status) return details(current);
        if (!previous.nextStatuses().contains(status)) {
            throw CommerceException.conflict("Cannot move an order from " + previous + " to " + status + ".");
        }
        if (status == OrderStatus.CANCELLED) {
            var items = orders.items(id);
            inventory.lock(items.stream().map(Item::productId).toList());
            for (var item : items) inventory.adjust(item.productId(), item.quantity());
        }
        orders.updateStatus(id, status);
        return details(header(id, customer));
    }

    private Header header(long id, long customer) {
        return orders.get(id).filter(order -> customer == 0 || order.summary().customerId() == customer)
                .orElseThrow(() -> CommerceException.missing("Order not found."));
    }

    private Details details(Header header) {
        return new Details(header.summary(), header.address(), header.payment(), orders.items(header.summary().id()));
    }
}
