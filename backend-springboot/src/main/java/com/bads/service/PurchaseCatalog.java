package com.bads.service;

import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class PurchaseCatalog {
    private final Map<String, Item> items = Map.of(
        "EXPORT_SINGLE", new Item(1000, "One HD ad export"),
        "EXPORT_PACK", new Item(2500, "Three HD ad exports"),
        "PRO_SUBSCRIPTION", new Item(5000, "Pro monthly subscription"),
        "BUSINESS_SUBSCRIPTION", new Item(15000, "Business monthly subscription"),
        "BOOST_1000", new Item(5000, "Ad boost · 1,000 people"),
        "BOOST_3000", new Item(10000, "Ad boost · 3,000 people")
    );

    public Item find(String purchaseType) {
        return items.get(purchaseType);
    }

    public record Item(long amount, String productName) {}
}
