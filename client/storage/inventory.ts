import AsyncStorage from "@react-native-async-storage/async-storage";
import { BoosterInventory, DEFAULT_INVENTORY, BoosterType } from "@/constants/shop";

// ─── CONSTANTS & VALIDATION ──────────────────────────────────────────────────

const INVENTORY_KEY = "hexa_out_inventory";

const BOOSTER_KEYS: BoosterType[] = ["hint", "plus1", "drill", "hammer", "bomb"];

function isValidInventory(data: unknown): data is Partial<BoosterInventory> {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  for (const key of BOOSTER_KEYS) {
    if (key in d && (typeof d[key] !== "number" || d[key] < 0)) return false;
  }
  return true;
}

// ─── LOAD / SAVE ─────────────────────────────────────────────────────────────

export async function loadInventory(): Promise<BoosterInventory> {
  try {
    const json = await AsyncStorage.getItem(INVENTORY_KEY);
    if (json) {
      const parsed = JSON.parse(json);
      if (!isValidInventory(parsed)) {
        return { ...DEFAULT_INVENTORY };
      }
      return { ...DEFAULT_INVENTORY, ...parsed };
    }
  } catch (_) {}
  return { ...DEFAULT_INVENTORY };
}

export async function saveInventory(inventory: BoosterInventory): Promise<void> {
  try {
    await AsyncStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  } catch (_) {}
}

// ─── BOOSTER OPERATIONS ──────────────────────────────────────────────────────

export async function addBooster(type: BoosterType): Promise<BoosterInventory> {
  const inventory = await loadInventory();
  inventory[type] += 1;
  await saveInventory(inventory);
  return inventory;
}

export async function useBooster(type: BoosterType): Promise<BoosterInventory | null> {
  const inventory = await loadInventory();
  if (inventory[type] <= 0) {
    return null;
  }
  inventory[type] -= 1;
  await saveInventory(inventory);
  return inventory;
}
