# optimize.py
import time
from collections import defaultdict
from typing import List, Dict
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

# Create router
router = APIRouter(prefix="/api", tags=["Optimization"])


# Pydantic Models for API
class VehicleInput(BaseModel):
    name: str
    weight: float  # max weight capacity
    length: float
    breadth: float
    height: float


class ProductInput(BaseModel):
    name: str
    weight: float
    length: float
    breadth: float
    height: float
    quantity: int


class PackingRequest(BaseModel):
    vehicle: VehicleInput
    products: List[ProductInput]


class PackingResult(BaseModel):
    packed_items: List[Dict]
    utilization: Dict
    elapsed_time: float
    summary: str


# Space Splitting Algorithm
class Space3D:
    """Represents available 3D space in the container"""
    def __init__(self, x, y, z, w, d, h):
        self.x = x  # corner position
        self.y = y
        self.z = z
        self.w = w  # dimensions
        self.d = d
        self.h = h
        self.volume = w * d * h
    
    def can_fit(self, item_w, item_d, item_h):
        """Check if item dimensions fit in this space"""
        return item_w <= self.w and item_d <= self.d and item_h <= self.h


def split_space(space, item_w, item_d, item_h):
    """
    After placing an item, split remaining space into new spaces
    Returns list of new available spaces
    """
    new_spaces = []
    
    # Space to the right (along X)
    if space.w > item_w:
        new_spaces.append(Space3D(
            space.x + item_w, space.y, space.z,
            space.w - item_w, space.d, space.h
        ))
    
    # Space to the front (along Y)
    if space.d > item_d:
        new_spaces.append(Space3D(
            space.x, space.y + item_d, space.z,
            item_w, space.d - item_d, space.h
        ))
    
    # Space above (along Z)
    if space.h > item_h:
        new_spaces.append(Space3D(
            space.x, space.y, space.z + item_h,
            item_w, item_d, space.h - item_h
        ))
    
    return new_spaces


def optimize_packing(products, vehicle):
    """
    Packing algorithm using space splitting
    """
    start_time = time.time()
    
    # Vehicle data
    vehicle_w = float(vehicle.length)
    vehicle_d = float(vehicle.breadth)
    vehicle_h = float(vehicle.height)
    vehicle_volume = vehicle_w * vehicle_d * vehicle_h
    max_weight = float(vehicle.weight)
    
    # Prepare items - expand by quantity
    all_items = []
    for product in products:
        item_data = {
            'name': product.name,
            'w': float(product.length),
            'd': float(product.breadth),
            'h': float(product.height),
            'weight': float(product.weight),
            'volume': float(product.length * product.breadth * product.height)
        }
        for i in range(product.quantity):
            all_items.append(item_data.copy())
    
    # Sort by volume (largest first)
    all_items.sort(key=lambda x: x['volume'], reverse=True)
    
    print(f"📦 Total items to pack: {len(all_items)}")
    print(f"🚚 Vehicle: {vehicle.name} ({vehicle_w}x{vehicle_d}x{vehicle_h})")
    
    # Initialize packing
    packed_items = []
    total_volume_used = 0.0
    total_weight_used = 0.0
    
    # Start with entire container as one space
    available_spaces = [Space3D(0, 0, 0, vehicle_w, vehicle_d, vehicle_h)]
    
    # Pack each item
    for idx, item in enumerate(all_items):
        item_w = item['w']
        item_d = item['d']
        item_h = item['h']
        item_weight = item['weight']
        item_volume = item['volume']
        
        # Check weight limit
        if total_weight_used + item_weight > max_weight:
            print(f"⚠️  Weight limit reached at item {idx+1}")
            break
        
        # Try all 6 orientations
        best_space_idx = -1
        best_orientation = None
        best_rotation = 0
        min_waste = float('inf')
        
        orientations = [
            (item_w, item_d, item_h, 0),  # original
            (item_w, item_h, item_d, 1),  # rotate Y-Z
            (item_d, item_w, item_h, 2),  # rotate X-Y
            (item_d, item_h, item_w, 3),  # rotate X-Z
            (item_h, item_w, item_d, 4),  # rotate X-Y-Z
            (item_h, item_d, item_w, 5),  # rotate Y-X-Z
        ]
        
        for w, d, h, rot in orientations:
            for space_idx, space in enumerate(available_spaces):
                if space.can_fit(w, d, h):
                    waste = space.volume - (w * d * h)
                    if waste < min_waste:
                        min_waste = waste
                        best_space_idx = space_idx
                        best_orientation = (w, d, h)
                        best_rotation = rot
        
        # If no space found, skip this item
        if best_space_idx == -1:
            print(f"❌ Cannot fit item {idx+1}: {item['name']}")
            continue
        
        # Place the item
        space = available_spaces[best_space_idx]
        w, d, h = best_orientation
        
        packed_items.append({
            'item_number': idx + 1,
            'product_name': item['name'],
            'position': (space.x, space.y, space.z),
            'dimensions': (w, d, h),
            'weight': item_weight,
            'rotation_type': best_rotation
        })
        
        total_volume_used += item_volume
        total_weight_used += item_weight
        
        # Split space and update available spaces
        new_spaces = split_space(space, w, d, h)
        available_spaces.pop(best_space_idx)
        available_spaces.extend(new_spaces)
        available_spaces.sort(key=lambda s: s.volume)
    
    elapsed = time.time() - start_time
    
    # Calculate metrics
    space_util = (total_volume_used / vehicle_volume * 100) if vehicle_volume > 0 else 0
    weight_util = (total_weight_used / max_weight * 100) if max_weight > 0 else 0
    
    utilization = {
        'space_utilization_percent': round(space_util, 2),
        'weight_utilization_percent': round(weight_util, 2),
        'occupied_volume': round(total_volume_used, 2),
        'total_volume': round(vehicle_volume, 2),
        'remaining_volume': round(vehicle_volume - total_volume_used, 2),
        'occupied_weight': round(total_weight_used, 2),
        'total_weight': round(max_weight, 2),
        'remaining_weight': round(max_weight - total_weight_used, 2),
        'items_packed': len(packed_items),
        'total_items_requested': len(all_items)
    }
    
    print(f"✅ Packed {len(packed_items)}/{len(all_items)} items")
    print(f"   Space: {space_util:.1f}% | Weight: {weight_util:.1f}%")
    
    return packed_items, utilization, elapsed


@router.post("/optimize", response_model=PackingResult)
async def optimize_packing_endpoint(request: PackingRequest):
    """
    Simple packing optimization endpoint
    
    Request body:
    {
        "vehicle": {
            "name": "Truck A",
            "weight": 1000,
            "length": 10,
            "breadth": 8,
            "height": 6
        },
        "products": [
            {
                "name": "Box A",
                "weight": 50,
                "length": 2,
                "breadth": 2,
                "height": 2,
                "quantity": 5
            },
            {
                "name": "Box B",
                "weight": 30,
                "length": 1.5,
                "breadth": 1.5,
                "height": 1.5,
                "quantity": 3
            }
        ]
    }
    """
    print(f"\n{'='*60}")
    print(f"⚡ PACKING OPTIMIZATION STARTED")
    print(f"{'='*60}")
    
    # Validation
    if not request.products:
        raise HTTPException(status_code=400, detail="No products provided")
    
    for product in request.products:
        if product.quantity <= 0:
            raise HTTPException(
                status_code=400,
                detail=f"Quantity must be positive for '{product.name}'"
            )
    
    # Run optimization
    packed_items, utilization, elapsed_time = optimize_packing(
        request.products, 
        request.vehicle
    )
    
    summary = f"Packed {utilization['items_packed']}/{utilization['total_items_requested']} items | Space: {utilization['space_utilization_percent']}% | Weight: {utilization['weight_utilization_percent']}%"
    
    print(f"{'='*60}\n")
    
    return PackingResult(
        packed_items=packed_items,
        utilization=utilization,
        elapsed_time=round(elapsed_time, 3),
        summary=summary
    )