package com.aurelia.commerce.service;

import com.aurelia.commerce.repository.CategoryRepository;
import com.aurelia.commerce.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CatalogueServiceTest {
    @Mock ProductRepository products;
    @Mock CategoryRepository categories;

    @Test
    void searchEscapesWildcardsAndUsesIdToBreakPriceTies() {
        var page = PageRequest.of(1, 12, Sort.by(Sort.Direction.DESC, "price").and(Sort.by("id")));
        when(products.search(false, 8, "%cable!%!_!!%", page)).thenReturn(Page.empty(page));
        var listing = new CatalogueService(products, categories).search(false, " CABLE%_! ", 8, "price-desc", 1, 12);
        assertEquals(1, listing.page());
        assertEquals(0, listing.totalItems());
        verify(products).search(false, 8, "%cable!%!_!!%", page);
    }
}
