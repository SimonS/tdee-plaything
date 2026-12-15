import { type JSX, useState, useEffect } from "react";
import { logo, solid } from "./logo.module.css";

type Meal = "Breakfast" | "Dinner" | "Tea";

const mealAt = (date: Date): Meal => {
  const hour = date.getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 17) return "Dinner";
  return "Tea";
};

// The build can't know the visitor's hour, so the meal fills in after hydration.
const useCurrentMeal = (): Meal | undefined => {
  const [meal, setMeal] = useState<Meal>();
  useEffect(() => setMeal(mealAt(new Date())), []);
  return meal;
};

export const Logo = (): JSX.Element => {
  const meal = useCurrentMeal();
  const word = (name: Meal) => (
    <span className={name === meal ? solid : undefined}>{name}</span>
  );

  return (
    <a href="/" className={logo}>
      {word("Breakfast")}
      {word("Dinner")}
      {word("Tea")}
    </a>
  );
};

export default Logo;
