# Automatic Shelf Space Calculation

## Overview

The system now automatically calculates shelf space utilization based on inventory quantities and product specifications. This ensures accurate space tracking without manual updates.

## How It Works

### Calculation Formula

The space calculation uses the following logic:

1. **Baseline Quantity**: Uses the product's `reorder_point` as the baseline (minimum 50 units)
   - This represents the quantity for which `optimal_shelf_space` is defined

2. **Space Per Unit**: 
   ```
   space_per_unit = optimal_shelf_space / baseline_quantity
   ```

3. **Total Space for Product**:
   ```
   product_space = space_per_unit × quantity × 1.1
   ```
   - The 1.1 multiplier (10% buffer) accounts for:
     - Spacing between items
     - Accessibility requirements
     - Display considerations

4. **Location Total Space**:
   - Sum of all product spaces in that location
   - Automatically adjusts `total_space` if `used_space` exceeds it

### Example

For a product with:
- `optimal_shelf_space`: 12.5 sq ft
- `reorder_point`: 50 units
- Current `quantity`: 100 units

Calculation:
- Baseline: 50 units
- Space per unit: 12.5 / 50 = 0.25 sq ft/unit
- Product space: 0.25 × 100 × 1.1 = 27.5 sq ft

## Automatic Updates

Space utilization is automatically recalculated when:

1. **Inventory Created**: New inventory entry added
2. **Inventory Updated**: Quantity or location changed
3. **Inventory Deleted**: Entry removed
4. **Bulk Import**: CSV/Excel import triggers recalculation for all affected locations
5. **Manual Recalculation**: API endpoint available for bulk updates

## API Endpoints

### Recalculate All Locations
```http
POST /api/space-utilization/recalculate
```

Recalculates space utilization for all locations with inventory.

### Update Inventory (triggers auto-recalculation)
```http
PUT /api/inventory/{inventory_id}
```

Updates inventory and automatically recalculates space for both old and new locations.

### Delete Inventory (triggers auto-recalculation)
```http
DELETE /api/inventory/{inventory_id}
```

Deletes inventory and automatically recalculates space for the affected location.

## Benefits

1. **Accuracy**: Space calculations are always based on current inventory
2. **Real-time**: Updates happen automatically when inventory changes
3. **Realistic**: Uses product-specific baselines rather than fixed assumptions
4. **Flexible**: Handles edge cases (empty locations, missing products, etc.)
5. **Efficient**: Only recalculates affected locations

## Edge Cases Handled

- **Empty Locations**: Sets used space to 0
- **Missing Products**: Skips products that don't exist
- **Zero/Invalid Quantities**: Returns 0 space usage
- **Overflow**: Automatically increases total_space if used exceeds it
- **Location Changes**: Updates both old and new locations

## Configuration

The calculation can be adjusted by modifying:

- **Buffer Multiplier**: Currently 1.1 (10% buffer) in `calculate_product_space_usage()`
- **Minimum Baseline**: Currently 50 units minimum
- **Total Space Buffer**: Currently 1.2x (20% buffer) when used exceeds total

These values can be tuned based on your store's specific requirements.

