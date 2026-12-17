import Replay from "../replay";
export default function Demo() {
  return (
    <div className="wrap hero">
      <div>
        <div className="eyebrow">INTERACTIVE DEMO / RP-104</div>
        <h1>Where did the discount go?</h1>
        <p className="lead">
          A 10% coupon should bring a ₹1,000 order down to ₹900. Checkout still
          shows ₹1,000.
        </p>
        <p>
          Switch between the original recording and the reduced test. Opening
          reviews and delivery help made no difference. The remaining three
          actions reproduced the same failure five times.
        </p>
        <p className="mt-5 text-sm">
          These are illustrative results. This demo runs no browser jobs.
        </p>
      </div>
      <Replay />
    </div>
  );
}
