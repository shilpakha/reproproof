"use client";
import { useState } from "react";
import { Button } from "../../components/ui/button";
export default function Store() {
  const [fixed, setFixed] = useState(false),
    [cart, add] = useState(false),
    [coupon, apply] = useState(false),
    [paid, checkout] = useState(false);
  function reset() {
    add(false);
    apply(false);
    checkout(false);
  }
  return (
    <section className="box grid gap-4">
      <small className="text-violet-700">DEMO STORE · CART-01</small>
      <h1>Studio headphones</h1>
      <p>₹1,000 · SAVE10 gives 10% off. No real purchase.</p>
      <label>
        <input
          style={{ width: "auto", height: "auto" }}
          type="checkbox"
          checked={fixed}
          onChange={(e) => {
            reset();
            setFixed(e.target.checked);
          }}
        />{" "}
        Use fixed checkout
      </label>
      <Button disabled={cart} onClick={() => add(true)}>
        Add headphones
      </Button>
      <Button disabled={!cart || coupon || paid} onClick={() => apply(true)}>
        Apply SAVE10
      </Button>
      <Button disabled={!cart || paid} onClick={() => checkout(true)}>
        Checkout
      </Button>
      <p aria-live="polite">
        {paid ? "Checkout total" : "Cart total"}{" "}
        <strong data-testid="total">
          {!cart ? "₹0" : coupon && (!paid || fixed) ? "₹900" : "₹1,000"}
        </strong>
      </p>
      <button className="underline" onClick={reset}>
        Reset cart
      </button>
    </section>
  );
}
