export type BoosterType = "hint" | "plus1" | "drill" | "hammer" | "bomb";

export interface BoosterInfo {
  id: BoosterType;
  name: string;
  description: string;
  price: number;
  icon: string;
}

export const BOOSTER_PRICES: Record<BoosterType, number> = {
  hint: 5,
  plus1: 20,
  drill: 60,
  hammer: 80,
  bomb: 120,
};

export const BOOSTERS: BoosterInfo[] = [
  {
    id: "hint",
    name: "Hint",
    description: "Shows which tile can slide out",
    price: BOOSTER_PRICES.hint,
    icon: "help-circle",
  },
  {
    id: "plus1",
    name: "+1 Life",
    description: "Adds 1 life, max 5",
    price: BOOSTER_PRICES.plus1,
    icon: "heart",
  },
  {
    id: "drill",
    name: "Drill",
    description: "Tap a dark tile to remove it + 1 more",
    price: BOOSTER_PRICES.drill,
    icon: "target",
  },
  {
    id: "hammer",
    name: "Hammer",
    description: "Smash tile + 2 neighbors",
    price: BOOSTER_PRICES.hammer,
    icon: "tool",
  },
  {
    id: "bomb",
    name: "Bomb",
    description: "Remove half of all tiles",
    price: BOOSTER_PRICES.bomb,
    icon: "zap-off",
  },
];

export interface BoosterInventory {
  hint: number;
  plus1: number;
  drill: number;
  hammer: number;
  bomb: number;
}

export const DEFAULT_INVENTORY: BoosterInventory = {
  hint: 0,
  plus1: 0,
  drill: 0,
  hammer: 0,
  bomb: 0,
};
