package com.aurelia.commerce.controller;

import java.util.List;

import com.aurelia.commerce.dto.CatalogueDtos.*;
import com.aurelia.commerce.service.CatalogueService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class CatalogueController {
    private final CatalogueService catalogue;

    public CatalogueController(CatalogueService catalogue) {
        this.catalogue = catalogue;
    }

    @GetMapping({"/products", "/products/search"})
    Listing<ProductView> products(@RequestParam(defaultValue = "") String q,
                                  @RequestParam(defaultValue = "0") long category,
                                  @RequestParam(defaultValue = "newest") String sort,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "12") int size) {
        return catalogue.search(false, q, category, sort, page, size);
    }

    @GetMapping("/products/{id}")
    ProductView product(@PathVariable long id) {
        return catalogue.publicProduct(id);
    }

    @GetMapping("/categories")
    List<CategoryView> categories() {
        return catalogue.categories();
    }
}
