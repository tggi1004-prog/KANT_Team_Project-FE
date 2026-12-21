"use client";

import { useCart } from "@/components/cart/useCart";

export default function CartPage() {
  const { carts, removeFromCart, changeQuantity } = useCart();

  return (
    <div>
      <h1>장바구니</h1>
      {carts.length === 0 ? (
        <p>장바구니가 비어있습니다</p>
      ) : (
        carts.map((item) => (
          <div key={item.id}>
            <span>{item.name}</span>
            <button onClick={() => changeQuantity(item.id, -1)}>-</button>
            <span>{item.quantity}</span>
            <button onClick={() => changeQuantity(item.id, 1)}>+</button>
            <span>{item.price}</span>
            <button onClick={() => removeFromCart(item.id)}>삭제</button>
          </div>
        ))
      )}
    </div>
  );
}
