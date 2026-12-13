package com.aurelia.commerce.service;

import java.util.List;
import java.util.Locale;

import com.aurelia.commerce.dto.CatalogueDtos.*;
import com.aurelia.commerce.entity.Category;
import com.aurelia.commerce.entity.Product;
import com.aurelia.commerce.exception.CommerceException;
import com.aurelia.commerce.repository.CategoryRepository;
import com.aurelia.commerce.repository.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CatalogueService {
    private final ProductRepository products;
    private final CategoryRepository categories;

    public CatalogueService(ProductRepository products, CategoryRepository categories) {
        this.products = products;
        this.categories = categories;
    }

    public Listing<ProductView> search(boolean admin, String search, long categoryId, String sort, int page, int size) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100 || categoryId < 0 || search.length() > 150) {
            throw new IllegalArgumentException("Invalid catalogue filters or pagination.");
        }
        Sort ordering = switch (sort) {
            case "price-asc" -> Sort.by("price");
            case "price-desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "newest" -> Sort.by(Sort.Direction.DESC, "id");
            case "name" -> Sort.by("name");
            case "stock" -> {
                if (!admin) throw new IllegalArgumentException("Unsupported sort.");
                yield Sort.by("stock");
            }
            default -> throw new IllegalArgumentException("Unsupported sort.");
        };
        if (!sort.equals("newest")) ordering = ordering.and(Sort.by("id"));

        String escaped = search.strip().toLowerCase(Locale.ROOT).replace("!", "!!")
                .replace("%", "!%").replace("_", "!_");
        return Listing.of(products.search(admin, categoryId, "%" + escaped + "%", PageRequest.of(page, size, ordering))
                .map(ProductView::of));
    }

    public List<CategoryView> categories() {
        return categories.findAllByOrderByNameAsc().stream().map(CategoryView::of).toList();
    }

    public ProductView publicProduct(long id) {
        return products.findByIdAndActiveTrue(id).map(ProductView::of)
                .orElseThrow(() -> CommerceException.missing("Product not found."));
    }

    public ProductView adminProduct(long id) {
        return ProductView.of(product(id));
    }

    @Transactional
    public ProductView create(ProductInput form) {
        return ProductView.of(products.save(new Product(category(form.categoryId()), form.name(), form.description(),
                form.imageUrl(), form.price(), form.stock(), form.active())));
    }

    @Transactional
    public ProductView update(long id, ProductInput form) {
        Product product = product(id);
        if (form.version() == null || product.version() != form.version()) {
            throw CommerceException.conflict("Product stock or details changed. Reload before editing.");
        }
        product.revise(category(form.categoryId()), form.name(), form.description(),
                form.imageUrl(), form.price(), form.stock(), form.active());
        products.flush();
        return ProductView.of(product);
    }

    @Transactional
    public void deactivate(long id) {
        product(id).deactivate();
    }

    @Transactional
    public CategoryView addCategory(CategoryInput form) {
        return CategoryView.of(categories.save(new Category(form.name())));
    }

    @Transactional
    public CategoryView renameCategory(long id, CategoryInput form) {
        var category = category(id);
        category.rename(form.name());
        return CategoryView.of(category);
    }

    @Transactional
    public void deleteCategory(long id) {
        Category category = category(id);
        if (products.existsByCategoryId(id)) {
            throw CommerceException.conflict("Move products to another category before deleting this one.");
        }
        categories.delete(category);
    }

    private Product product(long id) {
        return products.findById(id).orElseThrow(() -> CommerceException.missing("Product not found."));
    }

    private Category category(long id) {
        return categories.findById(id).orElseThrow(() -> CommerceException.missing("Category not found."));
    }
}
