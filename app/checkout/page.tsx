"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

export default function CheckoutPage() {
  const { carts, selectedTotal } = useCart();
  const orderItems = carts.filter((item) => item.selected);

  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const canSubmit =
    recipientName.trim() !== "" && phone.trim() !== "" && address.trim() !== "";

  return (
    <div>
      <h1>주문서</h1>

      <div>
        <label>
          받는 사람 이름
          <input
            placeholder="받는 사람 이름"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
          />
        </label>
        <label>
          전화번호
          <input
            placeholder="전화번호"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <label>
          주소
          <input
            placeholder="주소"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>
      </div>

      {/* 주문 상품 목록 */}
      <div>
        {orderItems.map((item) => (
          <div key={item.id}>
            <span>{item.name}</span>
            <span>
              {item.quantity}개 · {(item.price * item.quantity).toLocaleString()}원
            </span>
          </div>
        ))}
      </div>

      <p>총 결제금액: {selectedTotal.toLocaleString()}원</p>

      {/* 결제 */}
      <button disabled={!canSubmit}>
        {/* TODO: 결제 연동 */}
        결제하기
      </button>
    </div>
  );
}
