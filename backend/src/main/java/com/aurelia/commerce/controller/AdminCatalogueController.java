package com.aurelia.commerce.controller;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import com.aurelia.commerce.dto.CatalogueDtos.*;
import com.aurelia.commerce.service.CatalogueService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@SecurityRequirement(name = "bearerAuth")
@RestController
@RequestMapping("/api/v1/admin")
public class AdminCatalogueController {
    private final CatalogueService catalogue;

    public AdminCatalogueController(CatalogueService catalogue) {
        this.catalogue = catalogue;
    }

    @GetMapping("/products")
    Listing<ProductView> products(@RequestParam(defaultValue = "") String q,
                                  @RequestParam(defaultValue = "newest") String sort,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "20") int size) {
        return catalogue.search(true, q, 0, sort, page, size);
    }

    @GetMapping("/products/{id}")
    ProductView product(@PathVariable long id) {
        return catalogue.adminProduct(id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    ProductView create(@Valid @RequestBody ProductInput form) {
        return catalogue.create(form);
    }

    @PutMapping("/products/{id}")
    ProductView update(@PathVariable long id, @Valid @RequestBody ProductInput form) {
        return catalogue.update(id, form);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deactivate(@PathVariable long id) {
        catalogue.deactivate(id);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    CategoryView addCategory(@Valid @RequestBody CategoryInput form) {
        return catalogue.addCategory(form);
    }

    @PutMapping("/categories/{id}")
    CategoryView renameCategory(@PathVariable long id, @Valid @RequestBody CategoryInput form) {
        return catalogue.renameCategory(id, form);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteCategory(@PathVariable long id) {
        catalogue.deleteCategory(id);
    }
}
