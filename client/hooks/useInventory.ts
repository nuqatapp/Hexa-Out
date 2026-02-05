import { useState, useEffect, useCallback } from "react";
import { BoosterInventory, BoosterType, DEFAULT_INVENTORY, BOOSTER_PRICES } from "@/constants/shop";
import { loadInventory, saveInventory } from "@/storage/inventory";
import { loadProgress, saveProgress } from "@/storage/progress";

interface UseInventoryReturn {
  inventory: BoosterInventory;
  coins: number;
  loading: boolean;
  buyBooster: (type: BoosterType) => Promise<boolean>;
  useBooster: (type: BoosterType) => Promise<boolean>;
  canAfford: (type: BoosterType) => boolean;
  refresh: () => Promise<void>;
}

export function useInventory(): UseInventoryReturn {
  const [inventory, setInventory] = useState<BoosterInventory>(DEFAULT_INVENTORY);
  const [coins, setCoins] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [inv, progress] = await Promise.all([loadInventory(), loadProgress()]);
    setInventory(inv);
    setCoins(progress.coins);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const buyBooster = useCallback(
    async (type: BoosterType): Promise<boolean> => {
      const price = BOOSTER_PRICES[type];
      if (coins < price) {
        return false;
      }

      const newCoins = coins - price;
      const newInventory = { ...inventory, [type]: inventory[type] + 1 };

      const progress = await loadProgress();
      progress.coins = newCoins;
      await Promise.all([saveProgress(progress), saveInventory(newInventory)]);

      setCoins(newCoins);
      setInventory(newInventory);
      return true;
    },
    [coins, inventory]
  );

  const useBoosterFn = useCallback(
    async (type: BoosterType): Promise<boolean> => {
      if (inventory[type] <= 0) {
        return false;
      }

      const newInventory = { ...inventory, [type]: inventory[type] - 1 };
      await saveInventory(newInventory);
      setInventory(newInventory);
      return true;
    },
    [inventory]
  );

  const canAfford = useCallback(
    (type: BoosterType): boolean => {
      return coins >= BOOSTER_PRICES[type];
    },
    [coins]
  );

  return {
    inventory,
    coins,
    loading,
    buyBooster,
    useBooster: useBoosterFn,
    canAfford,
    refresh,
  };
}
