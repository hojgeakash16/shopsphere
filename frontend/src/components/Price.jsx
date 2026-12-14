import { rupees } from '../api.js';

export default function Price({ product }) {
  const { pricePaise, mrpPaise } = product;
  const off = mrpPaise > pricePaise ? Math.round((1 - pricePaise / mrpPaise) * 100) : 0;
  return (
    <div className="price">
      <strong>{rupees(pricePaise)}</strong>
      {off > 0 && <><s>{rupees(mrpPaise)}</s><em>{off}% off</em></>}
    </div>
  );
}
