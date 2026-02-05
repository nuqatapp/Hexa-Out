export type BoosterType = "plus1" | "drill" | "hammer" | "bomb";

export interface BoosterInfo {
  id: BoosterType;
  name: string;
  description: string;
  price: number;
  icon: string;
}

export const BOOSTER_PRICES: Record<BoosterType, number> = {
  plus1: 20,
  drill: 60,
  hammer: 80,
  bomb: 120,
};

export const BOOSTERS: BoosterInfo[] = [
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
    description: "Remove 1 selected tile",
    price: BOOSTER_PRICES.drill,
    icon: "target",
  },
  {
    id: "hammer",
    name: "Hammer",
    description: "Smash 1 selected tile",
    price: BOOSTER_PRICES.hammer,
    icon: "tool",
  },
  {
    id: "bomb",
    name: "Bomb",
    description: "Remove selected tile plus neighbors",
    price: BOOSTER_PRICES.bomb,
    icon: "zap-off",
  },
];

export interface BoosterInventory {
  plus1: number;
  drill: number;
  hammer: number;
  bomb: number;
}

export const DEFAULT_INVENTORY: BoosterInventory = {
  plus1: 0,
  drill: 0,
  hammer: 0,
  bomb: 0,
};
