import AsyncStorage from "@react-native-async-storage/async-storage";
import { BoosterInventory, DEFAULT_INVENTORY, BoosterType } from "@/constants/shop";

const INVENTORY_KEY = "hexa_away_inventory";

export async function loadInventory(): Promise<BoosterInventory> {
  try {
    const json = await AsyncStorage.getItem(INVENTORY_KEY);
    if (json) {
      return { ...DEFAULT_INVENTORY, ...JSON.parse(json) };
    }
  } catch (error) {
    console.warn("Failed to load inventory:", error);
  }
  return DEFAULT_INVENTORY;
}

export async function saveInventory(inventory: BoosterInventory): Promise<void> {
  try {
    await AsyncStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  } catch (error) {
    console.warn("Failed to save inventory:", error);
  }
}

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
