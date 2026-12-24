import { type JSX, useState, useEffect } from "react";
import { logo, solid } from "./logo.module.css";

type Meal = "Breakfast" | "Dinner" | "Tea";

const mealAt = (date: Date): Meal => {
  const hour = date.getHours();
  if (hour < 5) return "Tea";
  if (hour < 11) return "Breakfast";
  if (hour < 17) return "Dinner";
  return "Tea";
};

const useCurrentMeal = (): Meal | undefined => {
  const [meal, setMeal] = useState<Meal>();
  // Stryker disable next-line ArrayDeclaration: a constant dependency runs the effect once, as none does
  useEffect(() => setMeal(mealAt(new Date())), []);
  return meal;
};

const MealWord = ({ meal, current }: { meal: Meal; current?: Meal }) => (
  <span className={meal === current ? solid : undefined}>{meal}</span>
);

export const Logo = (): JSX.Element => {
  const current = useCurrentMeal();

  return (
    <a href="/" className={logo}>
      <MealWord meal="Breakfast" current={current} />
      <MealWord meal="Dinner" current={current} />
      <MealWord meal="Tea" current={current} />
    </a>
  );
};

export default Logo;
