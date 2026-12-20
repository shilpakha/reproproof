"use client";
import { useState, useEffect } from "react";
import { Button } from "../../components/ui/button";
export default function Store() {
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const [epoch, bump] = useState(0);
  const [fixed, setFixed] = useState(false),
    [cart, add] = useState(false),
    [coupon, apply] = useState(false),
    [paid, checkout] = useState(false);
  function reset() {
    bump((x) => x + 1);
    add(false);
    apply(false);
    checkout(false);
  }
  return (
    <section data-ready={ready} data-fixture="cart-01" className="box grid gap-4">
      <small id="cart" className="text-violet-700">
        DEMO STORE · CART-01
      </small>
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
      <Button data-record="add" disabled={cart} onClick={() => add(true)}>
        Add headphones
      </Button>
      <details key={epoch}>
        <summary>Optional checkout settings</summary>
        <label>
          Coupon code
          <input data-testid="coupon" autoComplete="off" placeholder="SAVE10" />
        </label>
        <label>
          Delivery{" "}
          <select data-testid="delivery">
            <option value="standard">Standard</option>
            <option value="express">Express</option>
          </select>
        </label>
        <div>
          <label>
            <input
              style={{ width: "auto", height: "auto" }}
              type="checkbox"
              data-testid="gift"
              onChange={(e) => {
                e.target.disabled = true;
              }}
            />{" "}
            Gift wrap
          </label>
        </div>
        <nav className="flex gap-4 underline">
          <a href="#cart">Cart</a>
          <a href="#checkout">Total</a>
        </nav>
      </details>
      <Button
        data-record="apply"
        disabled={!cart || coupon || paid}
        onClick={() => apply(true)}
      >
        Apply SAVE10
      </Button>
      <Button
        data-record="pay"
        disabled={!cart || paid}
        onClick={() => checkout(true)}
      >
        Checkout
      </Button>
      <p data-stage={paid ? "checkout" : "cart"} id="checkout" aria-live="polite">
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
