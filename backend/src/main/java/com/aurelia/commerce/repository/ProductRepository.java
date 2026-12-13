package com.aurelia.commerce.repository;

import java.util.List;
import java.util.Optional;

import com.aurelia.commerce.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, Long> {
    @EntityGraph(attributePaths = "category")
    @Query("""
            SELECT p FROM Product p JOIN p.category c
            WHERE (:includeInactive = true OR p.active = true)
              AND (:categoryId = 0 OR c.id = :categoryId)
              AND (LOWER(p.name) LIKE :pattern ESCAPE '!' OR LOWER(p.description) LIKE :pattern ESCAPE '!')
            """)
    Page<Product> search(boolean includeInactive, long categoryId, String pattern, Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Optional<Product> findByIdAndActiveTrue(long id);

    @EntityGraph(attributePaths = "category")
    List<Product> findByIdIn(List<Long> ids);

    boolean existsByCategoryId(long categoryId);
    long countByActiveTrueAndStockLessThanEqual(int stock);
}
